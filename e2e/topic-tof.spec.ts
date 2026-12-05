import { expect, test, type Page } from '@playwright/test';

// The Tetralogy of Fallot page (ACC/AHA 2025 ACHD guideline): replaces the old cardiac site's
// congenital/tof page, rewritten to the guidelines after the batch 5 audit (PR graded by Table 27
// with moderate PR for valve replacement at RF > 25%, valve replacement by recs 9-16 with no
// RVEDVi or RF > 40% trigger, QRS >= 180 ms from Table 32 with no "< 160 ms" normal, SCMR 2025
// normal limits by sex). No calculator and no Applies to. Management links to the normal values;
// Technique links to the congenital CMR page and the overview; Management links
// to the TPVR planning CT page (plan 3a).

const URL = '/cardiac/tof/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the TOF page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tetralogy of Fallot');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz');
});

test('pulmonary regurgitation is graded by Table 27, with ESC and CCS differences', async ({ page }) => {
  await page.goto(URL);
  const pr = page.locator('#categories table').nth(0);
  await expect(pr.locator('tbody tr td:first-child')).toHaveText(['Mild', 'Moderate', 'Severe']);
  await expect(pr.locator('tbody tr td:nth-child(2)')).toHaveText(['< 20%', '20–40%', '> 40%']);
  await expect(page.locator('#categories')).toContainText('moderate PR is a CMR regurgitant fraction (RF) > 25%');
  await expect(page.locator('#categories')).toContainText('ESC 2020 differs: severe PR is a CMR RF > 30–40%.');
  await expect(page.locator('#categories')).toContainText('CCS 2022 differs: severe PR is severe PR on echocardiography, or a CMR RF > 25%.');
});

test('valve replacement follows ACC/AHA recs, with no RVEDVi or RF > 40% trigger', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  const pvr = m.locator('table').nth(0);
  await expect(pvr.locator('tbody tr td:first-child')).toHaveText(['1', '2a', '2a', '2b', '2b']);
  await expect(pvr.locator('tbody tr').nth(1)).toContainText('RVESVi > 80 mL/m²');
  await expect(pvr.locator('tbody tr').nth(1)).toContainText('RVEDV ≥ 2 × LVEDV');
  await expect(pvr.locator('tbody tr').nth(1)).toContainText('RVEF ≤ 46%');
  await expect(pvr.locator('tbody tr').nth(1)).toContainText('LVEF ≤ 50%');
  await expect(m).toContainText('Current statements and risk scores leave indexed RVEDV out of the timing criteria');
  await expect(m).toContainText('ESC 2020 differs: without symptoms, with severe PR and/or RVOT obstruction, replacement should be considered (IIa)');
  await expect(m).toContainText('CCS 2022 differs: without symptoms, with severe PR, replacement is reasonable (weak)');
  await expect(m).not.toContainText('150–160');
  await expect(m.locator('a', { hasText: 'Cardiac MRI technique and normal values' })).toHaveAttribute('href', '/cardiac/cardiac-mri-sequences/#measurement');
  await expect(m.locator('a', { hasText: 'Transcatheter pulmonary valve planning CT' })).toHaveAttribute('href', /\/cardiac\/tpvr-ct\/#measurement$/);
  await expect(m).toContainText('How to scan and measure before a transcatheter pulmonary valve:');
});

test('QRS 180 ms is a Table 32 risk factor, and CMR intervals follow ACC/AHA', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  await expect(m.locator('table').nth(1).locator('tbody tr').nth(0)).toHaveText('QRS duration ≥ 180 ms');
  await expect(m).toContainText('The supportive text gives the QRS factor as > 180 ms.');
  await expect(m).not.toContainText('160 ms');
  const fu = m.locator('table').nth(2);
  await expect(fu.locator('tbody tr td:nth-child(2)')).toHaveText(['3–5 years', '2–3 years']);
});

test('normal limits are SCMR 2025 by sex, and the aortic root is measured gated', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#measurement table').nth(0);
  await expect(t.locator('tbody tr').nth(0).locator('td')).toHaveText(['RVEDV/BSA (mL/m²)', '49–117', '47–99']);
  await expect(t.locator('tbody tr').nth(2).locator('td')).toHaveText(['RVEF (%)', '44–77', '49–77']);
  await expect(page.locator('#measurement')).not.toContainText('80–110');
  await expect(page.locator('#measurement')).toContainText('Measure the root on ECG-gated images');
});

test('reporting covers repaired TOF, and override has no 25-50% range', async ({ page }) => {
  await page.goto(URL);
  const r = page.locator('#reporting');
  await expect(r).toContainText('Pulmonary valve or RV-to-PA conduit: morphology, RF and regurgitant volume.');
  await expect(r).toContainText('Residual atrial or ventricular septal defects, with Qp:Qs.');
  await expect(r).toContainText('Native T1, ECV and LGE, if acquired.');
  await expect(r).toContainText('With more than half of the aorta connected to the RV, TOF coexists with double outlet RV');
  await expect(r).not.toContainText('25-50');
  await expect(r).not.toContainText('25–50');
});

test('technique links to the congenital CMR page and the overview, and warns on CMR gradients', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t.locator('a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /cmr-congenital-4d-flow|congenital_4dflow/);
  await expect(t.locator('a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(t).toContainText('perpendicular to the long axis of the proximal main PA');
  await expect(t).toContainText('errors are typically underestimates');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Pulmonary valve replacement' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('§4.3.5 rec 9 (e182)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
