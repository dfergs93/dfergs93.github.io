import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/laao-follow-up-ct/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the CT after LAAO page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CT after LAAO');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('Korsholm CT position statement 2024');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-05');
  expect(await sectionIds(page)).toEqual(['categories', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Sources']);
  await expect(page.locator('#categories h3')).toHaveText([
    /^Device position/,
    /^Peri-device leak/,
    /^Device-related thrombus/,
    /^Surrounding structures and pericardium/,
    /^When to scan/,
    /^The scan/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Korsholm K');
  await expect(page.locator('#source-1 .cite')).toContainText('Position statement on cardiac computed tomography following left atrial appendage occlusion');
  await expect(page.locator('#source-2 .cite')).toContainText('Saw J');
  await expect(page.locator('#source-3 .cite')).toContainText('Goldsweig AM');
  await expect(page.locator('#source-4 .cite')).toContainText('Part 1');
});

test('the report table lists the five things to report', async ({ page }) => {
  await page.goto(URL);
  const rows = page.locator('#categories table').first().locator('tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(rows.locator('td:first-child')).toHaveText([
    'Device position',
    'Residual leak',
    'Device-related thrombus (DRT)',
    'Surrounding structures',
    'Pericardium',
  ]);
});

test('HAT is graded 0 to 3, with 3 mm as the thickness edge, and grades 2 and 3 read as DRT', async ({ page }) => {
  await page.goto(URL);
  const rows = page.locator('#categories table', { hasText: 'Pedunculated' }).locator('tbody tr');
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0).locator('td')).toHaveText(['0', /^Watchman series only/, 'Low grade: not considered DRT']);
  await expect(rows.nth(1).locator('td')).toHaveText(['1', '≤ 3 mm thick; or > 3 mm with a smooth surface and continuity with the LA wall', 'Low grade: not considered DRT']);
  await expect(rows.nth(2).locator('td')).toHaveText(['2', '> 3 mm with an irregular surface and/or no continuity with the LA wall', 'High grade: considered DRT']);
  await expect(rows.nth(3).locator('td')).toHaveText(['3', 'Pedunculated, any size', 'High grade: considered DRT']);
  await expect(page.locator('#categories')).toContainText('High-grade HAT: repeat imaging after 1–3 months, to monitor the response to anticoagulation.');
});

test('LAA patency and implantation depth keep their thresholds, and TEE sizes stay TEE sizes', async ({ page }) => {
  await page.goto(URL);
  const categories = page.locator('#categories');
  await expect(categories).toContainText('LAA patency: the distal LAA > 100 HU and/or an LAA-to-LA HU ratio > 0.25.');
  await expect(categories).toContainText('≥ 0.25; Figure 7 gives > 0.25.');
  await expect(categories).toContainText('Depth > 10 mm may be associated with a higher risk of DRT');
  await expect(categories).toContainText('on TEE, a width > 3 or 5 mm is considered large.');
  await expect(categories).toContainText('SCAI/HRS 2023: TEE or cardiac CT is recommended at 45–90 days, for device surveillance (PDL and DRT).');
  await expect(categories).toContainText('Unlike planning, delayed scans are not routinely done after LAAO');
  await expect(categories.getByRole('link', { name: 'LAAO planning CT' })).toHaveAttribute('href', /\/cardiac\/laao-ct\/#technique$/);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#categories > h2 .ref-mark')).toHaveText(['1']);
  await expect(page.locator('#categories h3', { hasText: 'Peri-device leak' }).locator('.ref-mark')).toHaveText(['1', '2', '3']);
  await expect(page.locator('#categories h3', { hasText: 'The scan' }).locator('.ref-mark')).toHaveText(['1', '4']);
  const ref = page.locator('#categories h3', { hasText: 'Device-related thrombus' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('Korsholm 2024');
  await expect(pop).toContainText('journal p1755: Detection of DRT and HAT');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.jcin.2024.04.050');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
