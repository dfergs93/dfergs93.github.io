import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/fleischner/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Fleischner page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Incidental pulmonary nodules');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Chest');
  await expect(page.locator('.topic-meta')).toContainText('Fleischner Society 2017');
  await expect(page.locator('.topic-meta')).toContainText('Checked: pending');
  expect(await sectionIds(page)).toEqual(['applies-to', 'categories', 'measurement', 'differs', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Categories', 'Measurement', 'Other guidelines differ', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-not li')).toHaveText([/Lung cancer screening CT/, 'Known primary cancer', 'Immunosuppression', 'Under 35']);
  await expect(page.locator('#source-1 .cite')).toContainText('MacMahon H');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('Fleischner 2017');
  await expect(pop).toContainText('Risk Estimation and Tobacco, journal p239');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1148/radiol.2017161659');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('an online PDF source opens at its page', async ({ page }) => {
  await page.goto(URL);
  const pop = page.locator('#differs [data-ref] .ref-pop');
  await page.locator('#differs .ref-mark').click();
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', /Lung-Screening-Standards-Protocols\.pdf#page=15$/);
  await expect(page.locator('#differs .ref-mark')).toHaveText('2');
});

test('reference pop-up stays on screen at 320 px and closes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  for (const ref of await page.locator('[data-ref]').all()) {
    await ref.locator('.ref-mark').click();
    const box = (await ref.locator('.ref-pop').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await page.locator('h1').click();
    await expect(ref.locator('.ref-pop')).toBeHidden();
  }
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
