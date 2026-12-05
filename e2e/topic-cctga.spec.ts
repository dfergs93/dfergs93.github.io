import { expect, test, type Page } from '@playwright/test';

// The Congenitally corrected TGA page (ACC/AHA 2025 ACHD guideline), rebuilt in plan 1i from the
// old cardiac site's congenital/cctga page and the batch 5 audit. No calculator and no Applies to
// section (layout.json). Management carries ACC/AHA 2025 §4.4.2 (tricuspid valve replacement,
// pacing, follow-up and CMR intervals) with ESC 2020 and CCS 2022 where they differ.

const URL = '/cardiac/cctga/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the ccTGA page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Congenitally corrected TGA');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['management', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#management h3')).toHaveText([
    /^Tricuspid valve and the systemic RV/,
    /^ESC 2020 and CCS 2022 differ/,
    /^Heart block and pacing/,
    /^Follow-up and imaging/,
    /^Endocarditis prophylaxis/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz M');
});

test('tricuspid valve replacement: class 1 with symptoms, 2a without, both with normal or mildly impaired RV function', async ({ page }) => {
  await page.goto(URL);
  const tv = page.locator('#management table').nth(0);
  await expect(tv.locator('tbody tr td:first-child')).toHaveText(['1', '2a', '2b', '2b']);
  await expect(tv.locator('tbody tr').nth(0)).toContainText('Symptoms, severe systemic TR, and normal or mildly impaired RV systolic function');
  await expect(tv.locator('tbody tr').nth(0)).toContainText('replacement is recommended');
  await expect(tv.locator('tbody tr').nth(1)).toContainText('No symptoms');
  await expect(tv.locator('tbody tr').nth(1)).toContainText('replacement is reasonable');
  await expect(tv.locator('tbody tr').nth(2)).toContainText('GDMT may be reasonable');
  await expect(page.locator('#management')).toContainText('RVEF 40% to 50%');
  // The ESC 2020 table keeps its EF edges: > 40% for I and IIa, ≤ 40% for IIb.
  const esc = page.locator('#management table').nth(1);
  await expect(esc.locator('tbody tr td:first-child')).toHaveText(['I', 'IIa', 'IIb']);
  await expect(esc.locator('tbody tr').nth(0)).toContainText('EF > 40%');
  await expect(esc.locator('tbody tr').nth(2)).toContainText('EF ≤ 40%');
  await expect(page.locator('#management')).toContainText('CCS 2022 differs');
  await expect(page.locator('#management')).toContainText('RVEF < 40%');
});

test('follow-up: Table 39 by stage, and CMR every 3–5 or 1–3 years by severity', async ({ page }) => {
  await page.goto(URL);
  const t39 = page.locator('#management table').nth(4);
  await expect(t39.locator('tbody tr td:first-child')).toHaveText(['ACHD cardiologist', 'ECG', 'TTE']);
  await expect(t39.locator('tbody tr').nth(0).locator('td')).toHaveText(['ACHD cardiologist', 'N/A', '12', '12', '6']);
  const cmr = page.locator('#management table').nth(5);
  await expect(cmr.locator('thead')).toContainText('CMR can be obtained every');
  await expect(cmr.locator('tbody tr').nth(0)).toContainText('Less than moderate');
  await expect(cmr.locator('tbody tr').nth(0)).toContainText('3–5 years');
  await expect(cmr.locator('tbody tr').nth(1)).toContainText('Moderate or greater');
  await expect(cmr.locator('tbody tr').nth(1)).toContainText('1–3 years');
  await expect(page.locator('#management')).toContainText(/physiological pacing/i);
});

test('the audited errors are gone: tricuspid systemic valve, subpulmonary LVOT, no septostomy, no invented reference', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#reporting')).toContainText('The tricuspid valve is the systemic AV valve');
  await expect(page.locator('#reporting')).toContainText('dextrocardia in 20%');
  await expect(page.locator('#reporting')).toContainText('From the facing (posterior) aortic sinuses');
  await expect(page.locator('#technique')).toContainText('systemic RV stroke volume minus aortic forward flow');
  const main = page.locator('main');
  await expect(main).not.toContainText(/systemic mitral/i);
  await expect(main).not.toContainText(/subaortic stenosis/i);
  await expect(main).not.toContainText(/septostomy/i);
  await expect(main).not.toContainText('Fathallah');
  await expect(main).not.toContainText('Down syndrome');
  await expect(page.locator('#management')).toContainText('restricted to patients at high risk');
});

test('links: the congenital CMR protocol and reporting, and the overview', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a', { hasText: 'Congenital heart disease CMR' }).first()).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#technique a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(page.locator('#reporting a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#technique')).toContainText('Qp from RPA + LPA or total pulmonary venous flow');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Tricuspid valve and the systemic RV' }).first().locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA ACHD 2025');
  await expect(pop).toContainText('§4.4.2 rec 4 (e198)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
