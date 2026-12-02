import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/renal-mass/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Incidental renal mass page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Incidental renal mass');
  await expect(page.locator('.topic-head .crumb')).toHaveText('GU & pelvis');
  await expect(page.locator('.topic-meta')).toContainText('CAR incidental renal mass recommendations 2019');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Sources']);
  await expect(page.locator('#management h3')).toHaveText([
    /^Found on CT without contrast/,
    /^Found on contrast-enhanced CT/,
    /^Solid, or too small to characterize/,
    /^Containing fat/,
    /^ACR 2017 differs/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Kirkpatrick');
  await expect(page.locator('#source-2 .cite')).toContainText('Herts BR');
});

test('cystic masses link to the Bosniak page', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#categories a', { hasText: 'Cystic renal masses' })).toHaveAttribute('href', '/guidelines/bosniak/#categories');
  await expect(page.locator('#management a', { hasText: 'Cystic renal masses' })).toHaveAttribute('href', '/guidelines/bosniak/#management');
});

test("an angiomyolipoma under 4 cm keeps CAR 2019's wording, with no local rule (owner, 2026-11-30)", async ({ page }) => {
  await page.goto(URL);
  const fat = page.locator('#management');
  await expect(fat).toContainText(/Under 4\.0 cm, imaging follow-up isn.t mandatory, but management is debated/);
  await expect(fat).toContainText('Agree the management of angiomyolipomas under 4.0 cm with your local urologists.');
  await expect(page.getByText(/local practice/i)).toHaveCount(0);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Containing fat' }).locator('[data-ref]');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('CAR renal 2019');
  await expect(pop).toContainText('journal p129: Flowchart 6');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.carj.2019.03.002');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
