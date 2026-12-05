import { expect, test, type Page } from '@playwright/test';

// The Transposition of the great arteries page (ACC/AHA 2025 ACHD guideline): replaces the old
// cardiac site's congenital/tga page, rewritten to the guidelines after the batch 5 audit (baffle
// leaks shunt either way, the PAs lie in front of the aorta after the LeCompte manoeuvre, CMR
// gradients only with caution, atrial switch, arterial switch and Rastelli by ACC/AHA 2025 with
// CMR intervals). No calculator and no Applies to. Technique links to the congenital CMR page and
// the overview (still the old page). The DORV page links to #categories and #management.

const URL = '/cardiac/tga/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the TGA page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Transposition of the great arteries');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz');
});

test('categories name the three repairs and the EF values the guidelines attach to the systemic RV', async ({ page }) => {
  await page.goto(URL);
  const c = page.locator('#categories');
  await expect(c.locator('table').nth(1).locator('tbody tr td:first-child')).toHaveText([
    'Atrial switch (Mustard or Senning)',
    'Arterial switch',
    'Rastelli, for d-TGA with a VSD and pulmonary stenosis',
  ]);
  await expect(c.locator('table').nth(1).locator('tbody tr').nth(1)).toContainText('both branch PAs draped in front of it');
  await expect(c.locator('table').nth(2).locator('tbody tr td:first-child')).toHaveText(['40–50%', '> 40%', '≥ 45%']);
  await expect(c).not.toContainText('EDV critical');
});

test('atrial switch management: leaks shunt either way, with ESC and CCS differences', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  const atrial = m.locator('table').nth(0);
  await expect(atrial.locator('tbody tr td:first-child')).toHaveText(['1', '1', '1', '1', '2a']);
  await expect(m).toContainText('left-to-right shunting causing LV volume overload, right-to-left shunting with cyanosis');
  await expect(m).toContainText('CCS 2022 differs: an asymptomatic baffle leak with a significant left-to-right shunt (Qp:Qs ≥ 1.5)');
  await expect(m).toContainText('ESC 2020 differs: with severe systemic TR and no significant ventricular systolic dysfunction (EF > 40%)');
});

test('arterial switch management: root replacement is 2b with growth > 3 mm/year, and ESC and CCS use 55 mm', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  const sw = m.locator('table').nth(1);
  await expect(sw.locator('tbody tr td:first-child')).toHaveText(['1', '2a', '2a', '2b']);
  await expect(m).toContainText('Rapid root growth: dilatation > 3 mm/year.');
  await expect(m).toContainText('no aortic dissection has been reported at any diameter');
  await expect(m).toContainText('ESC 2020 differs: neo-aortic root surgery should be considered when the root is > 55 mm');
  await expect(m).toContainText('CCS 2022 differs: repair of an aortic root or ascending aortic dilation ≥ 55 mm is reasonable (weak)');
});

test('CMR intervals by repair follow ACC/AHA', async ({ page }) => {
  await page.goto(URL);
  const fu = page.locator('#management table').nth(2);
  await expect(fu.locator('tbody tr td:first-child')).toHaveText(['Atrial switch', 'Atrial switch', 'Arterial switch', 'Arterial switch', 'Rastelli', 'Rastelli']);
  await expect(fu.locator('tbody tr td:nth-child(3)')).toHaveText([
    'Every 3–5 years',
    'Every 1–3 years',
    'May be every 3–5 years',
    'Every 1–2 years is likely appropriate',
    'Every 3–5 years',
    'Every 1–3 years',
  ]);
  await expect(fu.locator('tbody tr').nth(2)).toContainText('Neo-aortic diameter < 5 cm');
});

test('reporting covers atrial switch, arterial switch and Rastelli, with no "both ventricles normal" default', async ({ page }) => {
  await page.goto(URL);
  const r = page.locator('#reporting');
  await expect(r.locator('h3')).toHaveText([/Every TGA CMR/, /After an atrial switch/, /After an arterial switch/, /After a Rastelli repair/]);
  await expect(r).toContainText('Systemic and pulmonary venous baffles: anatomy, with any external compression, stretching, stenosis, upstream dilatation or baffle leak.');
  await expect(r).toContainText('Branch PA differential flow volumes.');
  await expect(r).toContainText('Residual VSD and Qp:Qs.');
  await expect(r).not.toContainText('Both ventricles normal');
});

test('technique links to the congenital CMR page and the overview, and gradients come with a caution', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t.locator('a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /cmr-congenital-4d-flow|congenital_4dflow/);
  await expect(t.locator('a', { hasText: 'Congenital heart disease overview' })).toHaveAttribute('href', 'https://dfergs93.github.io/cardiac-imaging-resources/congenital/');
  await expect(t).toContainText('errors are typically underestimates');
  await expect(t).toContainText('No symptoms: a baseline gated cardiac CT of coronary anatomy and patency is reasonable (class 2a).');
  await expect(page.locator('#background')).toContainText('bidirectional shunting with cyanosis and a risk of paradoxical emboli');
  await expect(page.locator('.topic')).not.toContainText('behind aorta');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'After an arterial switch' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('§4.4.1.2 rec 7 (e195)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
