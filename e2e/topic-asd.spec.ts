import { expect, test, type Page } from '@playwright/test';

// The Atrial septal defect page (ACC/AHA 2025 ACHD guideline): replaces the old cardiac site's
// congenital/asd page, rewritten to the guidelines after the batch 5 audit (shares 80/15/5/<1/1,
// no 1.5–2.0 "monitoring" band, no 2.0 closure line, TTE after device closure). No calculator
// and no Applies to. Management links to Shunt closure for the PVR tiers; Technique links to
// the congenital CMR page and the overview; categories link to anomalous veins (plan 2c).

const URL = '/cardiac/asd/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the ASD page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Atrial septal defect');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz');
});

test('the types carry the guideline shares', async ({ page }) => {
  await page.goto(URL);
  const types = page.locator('#categories table');
  await expect(types.locator('tbody tr td:first-child')).toHaveText([
    'Secundum',
    'Primum, also known as partial AVSD',
    'Superior sinus venosus',
    'Inferior sinus venosus',
    'Unroofed coronary sinus',
  ]);
  await expect(types.locator('tbody tr td:nth-child(2)')).toHaveText(['80%', '15%', '5%', '< 1%', '1%']);
  await expect(page.locator('#categories')).toContainText('ESC 2020 differs: unroofed coronary sinus < 1%.');
  await expect(page.locator('#categories')).toContainText('Partial anomalous pulmonary venous return is the most commonly associated lesion.');
});

test('closure keeps the ACC/AHA trigger, with no monitoring band and no 2.0 line', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  await expect(m.locator('a', { hasText: 'Shunt closure and pulmonary hypertension' })).toHaveAttribute('href', '/cardiac/shunt-closure/#management');
  const closure = m.locator('table').nth(0);
  await expect(closure.locator('tbody tr td:first-child')).toHaveText(['1', '1', '1', '2b']);
  await expect(closure.locator('tbody tr').nth(0)).toContainText('Significant left-to-right shunt (Qp:Qs ≥ 1.5) and RV dilation, no PAH (PVR ≤ 2 WU) and no significant LV disease');
  await expect(m).toContainText('Paradoxical embolism: closure is indicated whatever the defect size, chamber size or Qp:Qs, in the absence of significant PAH or LV disease.');
  await expect(m).toContainText('CCS 2022 differs: with RV enlargement, a Qp:Qs measurement might not be needed.');
  await expect(m).not.toContainText('warrants monitoring');
  await expect(m).not.toContainText('2.0');
});

test('follow-up after device closure is by TTE, with ACC/AHA intervals by stage', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  await expect(m).toContainText('Then TTE at 1, 6 and 12 months, and every 1–2 years after that.');
  const fu = m.locator('table').nth(1);
  await expect(fu.locator('tbody tr td:first-child')).toHaveText(['ACHD cardiologist', 'ECG', 'TTE']);
  await expect(fu.locator('tbody tr').nth(2).locator('td')).toHaveText(['TTE', '36–60', '12–24', '12', '12']);
  await expect(m).toContainText('such as suspected device erosion');
});

test('rims at 5 mm, balloon sizing and the reporting list', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#measurement')).toContainText(/A rim ≥\s5 mm favours transcatheter closure of a secundum ASD; a rim <\s5 mm is .deficient./);
  await expect(page.locator('#measurement')).toContainText('Balloon test occlusion is a different test');
  await expect(page.locator('#measurement')).toContainText('diastolic septal flattening, a D-shaped LV');
  await expect(page.locator('#reporting')).toContainText('Size: the longest and shortest diameters on en-face views.');
  await expect(page.locator('#reporting')).toContainText('Whether the RV is dilated: RV dilation is one of the conditions for class 1 closure.');
});

test('technique links to the congenital CMR page and the overview; categories link to anomalous veins', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t.locator('a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /cmr-congenital-4d-flow|congenital_4dflow/);
  await expect(t.locator('a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(t).toContainText('Unrepaired ASD: CMR, TEE or cardiac CT is recommended');
  await expect(page.locator('#categories a', { hasText: 'Anomalous pulmonary venous connections' })).toHaveAttribute('href', /\/cardiac\/anomalous-pulmonary-veins\/#categories$/);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Closure' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('§4.1.1 rec 5 (e149)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
