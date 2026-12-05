import { expect, test, type Page } from '@playwright/test';

// The Ebstein anomaly page (ACC/AHA 2025 ACHD guideline), rebuilt in plan 1i from the old
// cardiac site's congenital/ebstein page and the batch 5 audit. No calculator and no Applies to
// section (layout.json). Surgery starts from at least moderate TR (ACC/AHA recs 6 and 8); the
// old RVEF < 35% and SaO2 < 90% surgical criteria are gone, ESC's and CCS's < 90% sit under
// Other guidelines differ (owner, B5-ebstein-17).

const URL = '/cardiac/ebstein/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Ebstein page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ebstein anomaly');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['management', 'measurement', 'reporting', 'technique', 'differs', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Measurement', 'Reporting', 'Technique', 'Other guidelines differ', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#management h3')).toHaveText([/^Surgery/, /^Operation/, /^Arrhythmia/, /^Medical therapy/, /^Follow-up/]);
  await expect(page.locator('#differs h3')).toHaveText([/^ESC 2020/, /^CCS 2022/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz M');
});

test('surgery starts from at least moderate TR, with no RVEF or saturation cut-off', async ({ page }) => {
  await page.goto(URL);
  const surgery = page.locator('#management table').nth(0);
  await expect(surgery.locator('tbody tr td:first-child')).toHaveText(['1', '2a', '2b', '2b', '2b']);
  await expect(surgery.locator('tbody tr').nth(0)).toContainText('At least moderate TR, with heart failure, worsening exercise capacity or progressive RV systolic dysfunction');
  await expect(surgery.locator('tbody tr').nth(1)).toContainText('progressive RV enlargement, systemic desaturation from a right-to-left atrial shunt, recurrent arrhythmias and/or paradoxical embolism');
  await expect(page.locator('#management')).toContainText('Precise thresholds for intervention have not been delineated');
  await expect(page.locator('#management')).not.toContainText('35%');
  await expect(page.locator('#management')).not.toContainText('Paradoxical embolism risk');
  await expect(surgery).not.toContainText('90%');
});

test('EP study and ablation keep their classes', async ({ page }) => {
  await page.goto(URL);
  const ep = page.locator('#management table').nth(1);
  await expect(ep.locator('tbody tr td:first-child')).toHaveText(['1', '1', '2a']);
  await expect(ep.locator('tbody tr').nth(0)).toContainText('ventricular preexcitation without symptoms');
  await expect(ep.locator('tbody tr').nth(1)).toContainText('Catheter ablation is recommended');
  await expect(page.locator('#management')).toContainText('Refractory arrhythmias, though uncommon, may be an indication for surgery');
});

test('follow-up gives the CMR intervals and Table 26', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management')).toContainText('A baseline CMR is recommended at transfer to adult care');
  const cmr = page.locator('#management table').nth(2);
  await expect(cmr.locator('tbody tr td:nth-child(2)')).toHaveText(['Can be considered every 36–60 months', 'Every 12–24 months may be appropriate']);
  const t26 = page.locator('#management table').nth(3);
  await expect(t26.locator('tbody tr td:first-child')).toHaveText(['ACHD cardiologist', 'ECG', 'Transthoracic echo']);
  await expect(t26.locator('tbody tr').nth(0)).toHaveText(/12–24\s*12\s*6–12\s*3–6/);
});

test('measurement: displacement by ESC and CCS, functional RV volumes and the total right heart volume index', async ({ page }) => {
  await page.goto(URL);
  const displacement = page.locator('#measurement table').nth(0);
  await expect(displacement.locator('tbody tr td:nth-child(3)')).toHaveText(['≥ 0.8 cm/m²', '> 8 mm/m²']);
  await expect(page.locator('#measurement')).not.toContainText('mitral valve annulus');
  await expect(page.locator('#measurement')).toContainText('The functional RV EF excludes the atrialized portion');
  await expect(page.locator('#measurement')).toContainText('Total right heart volume index');
  await expect(page.locator('#reporting')).not.toContainText('diminished in size');
});

test('other guidelines differ: ESC and CCS, with the < 90% saturation lines', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#differs')).toContainText('ESC 2020 differs: surgical repair is recommended (I) for severe TR');
  await expect(page.locator('#differs')).toContainText('cyanosis (oxygen saturation at rest < 90%) as the leading problem');
  await expect(page.locator('#differs')).toContainText('CCS 2022 differs: tricuspid valve surgery (repair or replacement) is recommended (strong) for symptomatic adults (NYHA class ≥ 2)');
  await expect(page.locator('#differs')).toContainText('desaturation (< 90%) from right-to-left shunting');
});

test('links: the congenital CMR protocol and the overview', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#technique a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(page.locator('#technique')).toContainText('Cardiac CT may be used if CMR is not feasible');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Surgery' }).first().locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA ACHD 2025');
  await expect(pop).toContainText('§4.3.1 rec 6 (e174)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
