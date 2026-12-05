import { expect, test, type Page } from '@playwright/test';

// The Ventricular septal defect page (ACC/AHA 2025 ACHD guideline), rebuilt in plan 1h from the
// old cardiac site's congenital/vsd page and the batch 5 audit. No calculator and no Applies to
// section (layout.json). Management keeps the VSD's own closure classes and links to Shunt
// closure for the PVR tiers and Eisenmenger physiology.

const URL = '/cardiac/vsd/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the VSD page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ventricular septal defect');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([/^Types by location/, /^Isolated VSDs in adults/]);
  await expect(page.locator('#management h3')).toHaveText([/^Closure/, /^ESC 2020 and CCS 2022 differ/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz M');
});

test('the types keep ESC 2020 shares and locations, with no share for inlet defects', async ({ page }) => {
  await page.goto(URL);
  const types = page.locator('#categories table').nth(0);
  await expect(types.locator('tbody tr td:first-child')).toHaveText([/^Perimembranous/, /^Muscular/, /^Outlet/, /^Inlet/]);
  await expect(types.locator('tbody tr td:nth-child(2)')).toHaveText(['80%', 'Up to 15–20%', '5%', '–']);
  await expect(types.locator('tbody tr', { hasText: 'Outlet (supracristal' })).toContainText('beneath the aortic and pulmonary valves');
  await expect(types).not.toContainText('Endocardial cushion');
  await expect(page.locator('#categories')).toContainText('without a common atrioventricular junction');
});

test('the moderate restrictive VSD is ACC/AHA 2025’s description, Qp:Qs ≥ 1.5 but < 2', async ({ page }) => {
  await page.goto(URL);
  const spectrum = page.locator('#categories table').nth(1);
  await expect(spectrum.locator('tbody tr td:first-child')).toHaveText([
    'Pressure- and volume-restrictive',
    'Pressure-restrictive, not volume-restrictive',
    'Large nonrestrictive',
    'Previously closed',
  ]);
  await expect(spectrum.locator('tbody tr').nth(0)).toContainText('> 64 mm Hg');
  await expect(spectrum.locator('tbody tr').nth(1)).toContainText('Qp:Qs ≥ 1.5 but < 2');
  await expect(spectrum.locator('tbody tr').nth(2)).toContainText('typically associated with Eisenmenger syndrome in adults');
});

test('closure: class 1 needs Qp:Qs ≥ 1.5, LV dilatation and PVR ≤ 2 WU; no band at 2.0', async ({ page }) => {
  await page.goto(URL);
  const closure = page.locator('#management table').nth(0);
  await expect(closure.locator('tbody tr td:first-child')).toHaveText(['1', '2a', '2b', '3: No benefit']);
  const class1 = closure.locator('tbody tr').nth(0);
  await expect(class1).toContainText('Qp:Qs ≥ 1.5');
  await expect(class1).toContainText('significant or progressive LV dilatation');
  await expect(class1).toContainText('PVR ≤ 2 WU');
  await expect(closure.locator('tbody tr').nth(3)).toContainText('Qp:Qs < 1.5 and no other indication');
  await expect(page.locator('#management')).not.toContainText('2.0');
  await expect(page.locator('#management')).toContainText('ESC 2020 differs');
  await expect(page.locator('#management')).toContainText('CCS 2022 differs');
});

test('links: Shunt closure for the PVR tiers, the congenital CMR protocol and the overview', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management a', { hasText: 'Shunt closure and pulmonary hypertension' })).toHaveAttribute('href', /shunt-closure/);
  await expect(page.locator('#technique a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#technique a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(page.locator('#technique')).toContainText('Qp from RPA + LPA');
  await expect(page.locator('#technique')).not.toContainText('Dark blood');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Closure' }).first().locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA ACHD 2025');
  await expect(pop).toContainText('§4.1.2 rec 4 (e153)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
