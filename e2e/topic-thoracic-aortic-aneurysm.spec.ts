import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/thoracic-aortic-aneurysm/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Thoracic aorta page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thoracic aorta');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Vascular');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA aortic disease guideline 2022');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-05');
  expect(await sectionIds(page)).toEqual(['management', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Sources']);
  await expect(page.locator('#management h3')).toHaveText([
    /^Definitions/,
    /^How to measure/,
    /^Report: CT and MRI/,
    /^Root and ascending aorta: surgery/,
    /^At valve or other cardiac surgery/,
    /^Bicuspid valve/,
    /^Genetic aortopathies/,
    /^Loeys-Dietz syndrome/,
    /^ACTA2 and PRKG1/,
    /^Arch, descending and thoracoabdominal aorta/,
    /^Surveillance/,
    /^EACVI 2023/,
    /^CAR 2024/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Isselbacher');
  await expect(page.locator('#source-2 .cite')).toContainText('Evangelista');
  await expect(page.locator('#source-3 .cite')).toContainText('Hamel');
  await expect(page.locator('#source-4 .cite')).toContainText('Nguyen ET');
});

test('the root and ascending thresholds keep their edges, populations and classes (ACC/AHA 2022)', async ({ page }) => {
  await page.goto(URL);
  const row = (heading: string, text: string) =>
    page.locator('#management h3', { hasText: heading }).locator('xpath=following-sibling::table[1]').locator('tr', { hasText: text });
  await expect(row('Root and ascending aorta: surgery', 'No symptoms, maximum diameter ≥ 5.5 cm')).toContainText('Indicated');
  await expect(row('Root and ascending aorta: surgery', 'No symptoms, maximum diameter ≥ 5.0 cm')).toContainText('2a');
  await expect(row('Root and ascending aorta: surgery', '≥ 0.3 cm/y in 2 consecutive years, or ≥ 0.5 cm in 1 year')).toContainText('Indicated');
  await expect(row('Bicuspid valve', '5.0–5.4 cm, no other risk factor')).toContainText('2b');
  await expect(row('At valve or other cardiac surgery', 'bicuspid valve')).toContainText('≥ 4.5 cm');
  await expect(row('Loeys-Dietz syndrome', 'TGFB3')).toContainText('≥ 5.0 cm');
  await expect(row('Definitions', 'Aneurysm')).toContainText('≥ 4.5 cm');
  // No threshold on the page is local practice.
  await expect(page.getByText(/local practice/i)).toHaveCount(0);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Bicuspid valve' }).locator('[data-ref]');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA aortic 2022');
  await expect(pop).toContainText('§6.1.3.2 Replacement of the aorta with a BAV');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1161/CIR.0000000000001106');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test("CAR's referral guideline opens at its PDF page", async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'CAR 2024' }).locator('[data-ref]').first();
  await expect(ref.locator('.ref-mark')).toHaveText('3');
  await ref.locator('.ref-mark').click();
  await expect(ref.locator('.ref-pop').getByRole('link', { name: 'Open' })).toHaveAttribute('href', /Cardiovascular_Referral_Guideline\.pdf#page=25$/);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('the 1.5 times rule defines an aneurysm, and the valve page is linked for ESC/EACTS 2025 (final review)', async ({ page }) => {
  await page.goto('/guidelines/thoracic-aortic-aneurysm/');
  await expect(page.locator('#management')).toContainText('aneurysm by the conventional definition');
  await expect(page.locator('#management a', { hasText: 'Valve disease' })).toHaveAttribute('href', /\/cardiac\/valve-grading\/#management$/);
});
