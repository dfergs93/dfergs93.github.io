import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/cardiac-ct-ccta/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Coronary CT angiography page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Coronary CT angiography');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('CAR/CSTR cardiac CT, part 1 2024 · CAD-RADS 2.0');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('#categories h3')).toHaveText([/^Plaque burden \(P\)/, /^High-risk plaque \(HRP\)/]);
  await expect(page.locator('#management h3')).toHaveText([/^Stable chest pain/, /^Acute chest pain/]);
  await expect(page.locator('#reporting h3')).toHaveText([/^The CAD-RADS code/]);
  await expect(page.locator('#technique h3')).toHaveText([/^Preparation/, /^Contrast/, /^Problems and fixes/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Nguyen ET');
  await expect(page.locator('#source-2 .cite')).toContainText('Cury RC');
});

test('every CAD-RADS category has its stenosis band, with left main at 50% in 4B', async ({ page }) => {
  await page.goto(URL);
  const table = page.locator('#categories table').nth(0);
  // Rows in order: 0, 1, 2, 3, 4A, 4B, 5, N.
  const row = (n: number) => table.locator('tbody tr').nth(n).locator('td');
  await expect(row(0)).toHaveText(['0', '0%: no plaque and no stenosis', 'Absence of CAD']);
  await expect(row(1)).toContainText(['1', '1–24% (minimal), or plaque with positive remodeling and no stenosis']);
  await expect(row(3)).toHaveText(['3', '50–69% (moderate)', 'Moderate stenosis']);
  await expect(row(4)).toContainText(['4A', '70–99% (severe), without left main ≥ 50% or 3-vessel obstructive (≥ 70%) disease']);
  await expect(row(5)).toHaveText(['4B', 'Left main ≥ 50%, or 3-vessel obstructive (≥ 70%) disease', 'Severe stenosis']);
  await expect(row(7)).toHaveText(['N', 'Non-diagnostic study', /Obstructive CAD can.t be excluded/]);
  await expect(page.locator('#categories')).toContainText('A stenosis ≥ 50% in a diagnostic segment is graded, and N is added as a modifier (e.g. 3/P2/N).');
});

test('plaque burden bands meet at their CAC edges (100/101, 300/301, 999/over 1000)', async ({ page }) => {
  await page.goto(URL);
  const table = page.locator('#categories table').nth(1);
  const row = (n: number) => table.locator('tbody tr').nth(n).locator('td');
  await expect(row(0)).toContainText(['P1', 'Mild', '1–100', '≤ 2']);
  await expect(row(1)).toContainText(['P2', 'Moderate', '101–300', '3–4']);
  await expect(row(2)).toContainText(['P3', 'Severe', '301–999', '5–7']);
  await expect(row(3)).toContainText(['P4', 'Extensive', '> 1000', '≥ 8']);
  await expect(page.locator('#categories')).toContainText('HRP: one plaque with two or more of these features.');
});

test('stable and acute chest pain give their own next steps', async ({ page }) => {
  await page.goto(URL);
  const stable = page.locator('#management table').nth(0);
  const acute = page.locator('#management table').nth(1);
  const sRow = (n: number) => stable.locator('tbody tr').nth(n).locator('td');
  const aRow = (n: number) => acute.locator('tbody tr').nth(n).locator('td');
  await expect(sRow(3)).toContainText(['3', 'Consider functional assessment']);
  await expect(sRow(4)).toContainText(['4A', 'Consider ICA or functional assessment']);
  await expect(sRow(5)).toContainText(['4B', 'ICA is recommended']);
  await expect(sRow(1).nth(2).locator('.cell-item')).toHaveText(['Consider non-atherosclerotic causes of symptoms', 'P1: consider preventive treatment', 'P2: preventive treatment', 'P3–P4: aggressive preventive treatment']);
  await expect(aRow(5)).toContainText(['4B', 'Likely', 'Hospital admission with cardiology consultation']);
  await expect(aRow(6).nth(2)).toContainText('Expedited ICA and revascularization if acute occlusion is suspected');
  await expect(aRow(7).nth(2)).toContainText('Additional or alternative evaluation for ACS is needed');
});

test('the CAD-RADS code is written with slashes in CAD-RADS order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#reporting')).toContainText('e.g. CAD-RADS 3/P3/HRP/S');
  await expect(page.locator('#reporting')).toContainText('Modifier order: N, HRP, I, S, G, E.');
  // smartypants curls the apostrophe.
  await expect(page.locator('#reporting')).toContainText('The CAD-RADS code may be given, but it doesn’t replace the conclusion (CAR).');
  await expect(page.locator('#reporting table tbody tr td:first-child')).toHaveText(['N', 'HRP', 'I', 'S', 'G', 'E']);
});

test('technique carries the contraindications and the contrast safety link', async ({ page }) => {
  await page.goto(URL);
  const drugs = page.locator('#technique table').nth(0);
  await expect(drugs.locator('tbody tr').nth(0)).toContainText('Hypotension (systolic < 100 mmHg)');
  await expect(drugs.locator('tbody tr').nth(2)).toContainText('Erectile dysfunction drug in the last 24–48 h');
  await expect(page.locator('#technique')).toContainText('Target vascular enhancement: 250–300 HU.');
  await expect(page.locator('#technique').getByRole('link', { name: 'Contrast safety' })).toBeVisible();
  await expect(page.locator('#technique')).not.toContainText('oxygen');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'Plaque burden' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('CAR/CSTR cardiac CT 2024, part 1');
  await expect(pop).toContainText('p495: Coronary CTA');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1177/08465371241233240');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
