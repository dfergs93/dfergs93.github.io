import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/breast-biopsy/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Breast biopsy page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Breast biopsy: rad-path correlation and follow-up');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Breast');
  await expect(page.locator('.topic-meta')).toContainText('CAR breast intervention and biopsy guideline 2026');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['management', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Sources']);
  await expect(page.locator('#management h3')).toHaveText([/^Follow-up by result/, /^After MRI-guided biopsy/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Flegg');
  await expect(page.locator('#source-1 .cite')).toContainText('Breast Intervention and Biopsy Procedures');
});

test('every result has its next step, from CAR part V', async ({ page }) => {
  await page.goto(URL);
  const row = (result: string) => page.locator('#management tr', { hasText: result });
  await expect(row('Benign, concordant, with a definitive diagnosis')).toContainText('Consider follow-up at 6–12 months');
  await expect(row('Benign, concordant, nonspecific')).toContainText('A 6-month assessment and longer-term follow-up may be prudent');
  await expect(row('Benign, discordant')).toContainText('Repeat biopsy');
  await expect(row('High-risk lesion')).toContainText('Surgical consultation is typically recommended');
  await expect(row('Malignant')).toContainText('Refer to a surgeon or oncologist');
  await expect(row('Insufficient sampling')).toContainText('Repeat biopsy, preferably by a method that takes a larger sample');
  await expect(page.locator('#management')).toContainText('add an addendum to the biopsy report: concordant or discordant');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management > h2 [data-ref]');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('CAR breast 2026, biopsy');
  await expect(pop).toContainText('p8: Radiologic-Pathologic Correlation');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1177/08465371261451254');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('the MRI sub-heading names both of its sources', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management h3', { hasText: 'After MRI-guided biopsy' }).locator('.ref-mark')).toHaveText(['1', '2']);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
