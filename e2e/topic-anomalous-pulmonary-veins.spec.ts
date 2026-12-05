import { expect, test, type Page } from '@playwright/test';

// The Anomalous pulmonary venous connections page (plan 2c): a new page from the gap
// anomalous-pulmonary-venous-connections, by ACC/AHA 2025 §4.1.4 (recs 1-8, Tables 16-17), with
// ESC 2020 on attributed lines and SCMR 2024's report elements. No calculator and no Applies to.
// Technique links to the congenital CMR page and the overview's which-test section.

const URL = '/cardiac/anomalous-pulmonary-veins/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anomalous pulmonary venous connections');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-05');
  expect(await sectionIds(page)).toEqual(['categories', 'technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Technique', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz');
});

test('the connections, the scimitar vein and the comparison with an ASD', async ({ page }) => {
  await page.goto(URL);
  const c = page.locator('#categories');
  const connections = c.locator('table').nth(0);
  await expect(connections.locator('tbody tr td:first-child')).toHaveText(['Most common isolated APVC', 'Most common isolated APVC', 'Scimitar vein']);
  await expect(connections.locator('tbody tr').nth(2)).toContainText('A right-sided, typically right inferior, pulmonary vein to the IVC');
  await expect(c).toContainText('ESC 2020 differs: the most common connection is the right upper pulmonary vein to the SVC.');
  const vsAsd = c.locator('table').nth(1);
  await expect(vsAsd.locator('tbody tr td:first-child')).toHaveText([
    'Shunt direction',
    'Risk of paradoxical embolism',
    'Risk of hypoxaemia',
    'Shunt size changes over time',
    'RV volume overload',
    'Risk of PAH',
    'Transcatheter option',
  ]);
  await expect(c).toContainText('though this has not been formally studied');
  await expect(c.locator('a', { hasText: 'Atrial septal defect' }).first()).toHaveAttribute('href', '/cardiac/asd/#categories');
});

test('repair criteria keep the ACC/AHA classes and Qp:Qs 1.5 on both sides', async ({ page }) => {
  await page.goto(URL);
  const repair = page.locator('#categories table').nth(2);
  await expect(repair.locator('tbody tr td:first-child')).toHaveText(['1', '1', '2a', '3: No benefit']);
  await expect(repair.locator('tbody tr').nth(0)).toContainText('Cardiac symptoms and/or reduced functional capacity, with RV volume overload, and Qp:Qs ≥ 1.5');
  await expect(repair.locator('tbody tr').nth(2)).toContainText('PAH by invasive measurement, or objective exercise intolerance');
  await expect(repair.locator('tbody tr').nth(3)).toContainText('Normal to mildly enlarged RV, and Qp:Qs < 1.5');
  await expect(page.locator('#categories')).toContainText('ESC 2020 differs: indications for surgery follow the principles for ASD closure');
  await expect(page.locator('#categories a', { hasText: 'Atrial septal defect' }).nth(1)).toHaveAttribute('href', '/cardiac/asd/#management');
});

test('technique: CMR is the test, follow-up intervals and imaging after repair, with its links', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t.locator('a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', '/cardiac/cmr-congenital-4d-flow/#technique');
  await expect(t.locator('a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', '/cardiac/chd-overview/#technique');
  await expect(t).toContainText('CMR is recommended to assess the pulmonary venous anatomy, RV size and function, and Qp:Qs (class 1).');
  await expect(t).toContainText('CT angiography may also be used when CMR is not feasible.');
  const fu = t.locator('table').nth(0);
  await expect(fu.locator('tbody tr td:first-child')).toHaveText(['ACHD cardiologist', 'ECG', 'TTE']);
  await expect(fu.locator('tbody tr').nth(2).locator('td')).toHaveText(['TTE', '36–60', '24', '12', '12']);
  await expect(t).toContainText('Repaired APVCs with dyspnoea on exertion and/or reduced functional capacity: CMR or CT angiography is recommended');
  await expect(t).toContainText('No symptoms and no echocardiographic 2D Doppler abnormality: cross-sectional imaging is not indicated.');
  await expect(t).toContainText('Scimitar syndrome: as for PAPVC, plus the scimitar vein, including its distance to the cavoatrial junction and its relation to the diaphragm.');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'When to repair' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('§4.1.4 rec 5 (e159)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

for (const width of [320, 768, 1280]) {
  test(`no horizontal scroll at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(URL);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}
