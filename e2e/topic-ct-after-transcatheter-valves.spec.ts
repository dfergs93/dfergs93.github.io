import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/ct-after-transcatheter-valves/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the CT after transcatheter valve replacement page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CT after transcatheter valve replacement');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCCT 2019/2025 (TAVR)');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Sources']);
  await expect(page.locator('#categories h3')).toHaveText([/^HALT and leaflet motion/, /^After TAVR/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Budde RPJ');
  await expect(page.locator('#source-2 .cite')).toContainText('Blanke P');
});

test('HALT is graded per leaflet in four tiers, edges as SCCT 2025 gives them', async ({ page }) => {
  await page.goto(URL);
  const rows = page.locator('#categories table').nth(0).locator('tbody tr');
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0).locator('td')).toHaveText(['1', '≤ 25%']);
  await expect(rows.nth(1).locator('td')).toHaveText(['2', '25–50%']);
  await expect(rows.nth(2).locator('td')).toHaveText(['3', '50–75%']);
  await expect(rows.nth(3).locator('td')).toHaveText(['4', '> 75%']);
  await expect(page.locator('#categories')).toContainText('The HALT score adds the leaflets’ scores, up to 12.');
});

test('routine CT after TAVR is not recommended, and the scan covers the full cardiac cycle', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#categories')).toContainText('Routine CT after TAVR is not recommended.');
  await expect(page.locator('#categories')).toContainText('CT should be considered with clinical concern for valve thrombosis, infective endocarditis or structural valve degeneration.');
  await expect(page.locator('#categories')).toContainText('ECG-gated, covering the full cardiac cycle (CAR).');
  await expect(page.locator('#categories').getByRole('link', { name: 'TAVR planning CT' })).toHaveAttribute('href', /tavr/);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('SCCT prosthetic valves 2025');
  await expect(pop).toContainText('p380: §14.1');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jcct.2025.04.007');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
