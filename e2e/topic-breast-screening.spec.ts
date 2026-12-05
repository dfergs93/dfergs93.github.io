import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/breast-screening/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Breast cancer screening page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Breast cancer screening');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Breast');
  await expect(page.locator('.topic-meta')).toContainText('BC Cancer Screening Guidelines May 2026');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-05');
  expect(await sectionIds(page)).toEqual(['management', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Sources']);
  await expect(page.locator('#management h3')).toHaveText([
    /^Average risk/,
    /^Higher than average risk/,
    /^High risk/,
    /^Symptoms/,
    /^Two-Spirit, transgender and non-binary patients/,
    /^Abnormal screening mammogram/,
    /^Breast density/,
    /^Other guidelines differ/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('BC Cancer');
  await expect(page.locator('#source-1 .cite')).toContainText('May 2026');
  await expect(page.locator('#source-2 .cite')).toContainText('Hamel C');
});

test("each risk group has BC Cancer's age range and interval", async ({ page }) => {
  await page.goto(URL);
  const row = (text: string) => page.locator('#management tr', { hasText: text }).first();
  await expect(row('39 and younger')).toContainText('Routine screening not recommended');
  await expect(row('50 to 74')).toContainText('Routine, every 2 years');
  await expect(row('40 to 49')).toContainText('Available every 2 years');
  await expect(row('First-degree relative (parent, child, full sibling)')).toContainText('Routine, every year');
  await expect(row('Atypical ductal hyperplasia')).toContainText('Refer for diagnostic imaging');
  await expect(row('Thoracic radiation between ages 10 and 30')).toContainText('25 to 74');
  await expect(row('Very strong family history')).toContainText('30 to 74');
  await expect(row('Very strong family history')).toContainText('Initial referral required if under 40');
  await expect(row('Breast implants')).toContainText('Not eligible for the BC Cancer Breast Screening Program');
});

test("MRI and supplementary imaging appear only in CAR's tables, under Other guidelines differ", async ({ page }) => {
  await page.goto(URL);
  const mri = page.locator('#management table', { hasText: 'MRI' });
  expect(await mri.count()).toBeGreaterThan(0);
  for (const table of await mri.all()) await expect(table.locator('th').nth(1)).toHaveText('CAR 2024');
  const density = page.locator('#management table', { hasText: 'Supplementary imaging' });
  await expect(density.locator('th').nth(1)).toHaveText('CAR 2024');
  await expect(density.locator('tr', { hasText: 'ACR category C' })).toContainText('depending on capacity');
  await expect(density.locator('tr', { hasText: 'ACR category C' })).toContainText('Conditional');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'High risk' }).filter({ hasNotText: 'Higher' }).locator('[data-ref]');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('BC Cancer Screening 2026');
  await expect(pop.locator('.ref-place').first()).toContainText('p7: High Risk');
  await expect(pop.locator('.ref-place').first().getByRole('link', { name: 'Open' })).toHaveAttribute('href', /Screening-Guidelines\.pdf#page=7$/);
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test("CAR's sub-heading marker is the second source and opens its PDF at the page", async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Other guidelines differ' }).locator('[data-ref]');
  await expect(ref.locator('.ref-mark')).toHaveText('2');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop.locator('.ref-name')).toHaveText('CAR breast referral 2024');
  await expect(pop).toContainText('p9: Recommendations; B01A');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', /CAR-Breast-Disease-Referral-Guideline\.pdf#page=\d+$/);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('the anatomy rows name their population, so implants are not read as excluding everyone (final review)', async ({ page }) => {
  await page.goto('/guidelines/breast-screening/');
  const row = page.locator('#management tr', { hasText: 'breast implants' }).first();
  await expect(row).toContainText('Two-Spirit, transgender or non-binary patient with breast implants');
});
