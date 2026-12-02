import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/li-rads/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the LI-RADS page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('LI-RADS');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Abdomen');
  await expect(page.locator('.topic-meta')).toContainText('LI-RADS CT/MRI v2018 · treatment response v2024');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'calculator', 'categories', 'management', 'measurement', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Calculator', 'Categories', 'Management', 'Measurement', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li').first()).toHaveText('Cirrhosis, chronic hepatitis B, or current or prior HCC');
  await expect(page.locator('.scope-not li')).toHaveText([
    'Patients without these risk factors',
    'Under 18',
    'Cirrhosis from congenital hepatic fibrosis',
    /^Cirrhosis from a vascular disorder/,
    'Single-phase CT or MRI',
    /^Path-proven malignancy/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('LI-RADS v2018 core');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('LI-RADS v2018 core');
  await expect(pop).toContainText('p8: Step 1');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', /acr\.org\/Clinical-Resources\/Clinical-Tools-and-Reference\/Reporting-and-Data-Systems\/LI-RADS/);
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test.describe('the calculator', () => {
  const calc = (page: Page) => page.locator('.chart-calc');
  const button = (page: Page, key: string, value: string) => calc(page).locator(`button[data-set="${key}"][data-val="${value}"]`);
  const cell = (page: Page, row: string, column: string) => calc(page).locator(`.cell[data-table="dx"][data-row="${row}"][data-column="${column}"]`);
  const band = (page: Page, id: string) => calc(page).locator(`.band[data-table="dx"][data-row="one"][data-column="nonrim-10-19"][data-band="${id}"]`);
  const headline = (page: Page) => calc(page).locator('.chart-result .headline');
  const size = (page: Page) => calc(page).locator('input[name="size"]');

  test('the table is the calculator: the 10–19 mm cell is set by the feature', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'aphe', 'nonrim').click();
    await button(page, 'features', 'one').click();
    await size(page).fill('15');
    await expect(headline(page)).toHaveText('Still needed: which feature.');
    await button(page, 'which', 'washout').click();
    await expect(band(page, 'washout-growth')).toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.hit')).toHaveCount(1);
    await expect(headline(page)).toHaveText('LR-5');
    await expect(calc(page).locator('.chart-result .subject')).toHaveText('15 mm, nonrim APHE, nonperipheral washout');
    await button(page, 'which', 'capsule').click();
    await expect(band(page, 'capsule')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('LR-4');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('Probably HCC. About 74% are HCC.');
  });

  test('the size edges: 9.6 mm stays under 10, 10 mm is 10–19, 20 mm is ≥ 20', async ({ page }) => {
    await page.goto(`${URL}?aphe=nonrim&features=none&size=9.6`);
    await expect(cell(page, 'none', 'nonrim-lt10')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('LR-3');
    await size(page).fill('10');
    await expect(cell(page, 'none', 'nonrim-10-19')).toHaveClass(/\bhit\b/);
    await expect(cell(page, 'none', 'nonrim-lt10')).not.toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('LR-3');
    await size(page).fill('20');
    await expect(cell(page, 'none', 'nonrim-ge20')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('LR-4');
  });

  test('no APHE uses one column under 20 mm', async ({ page }) => {
    await page.goto(`${URL}?aphe=none&features=one&size=19`);
    await expect(cell(page, 'one', 'none-lt20')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('LR-3');
    await size(page).fill('20');
    await expect(cell(page, 'one', 'none-ge20')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('LR-4');
  });

  test('a tapped cell sets its row and column choices', async ({ page }) => {
    await page.goto(URL);
    await cell(page, 'two', 'nonrim-ge20').click();
    await expect(button(page, 'aphe', 'nonrim')).toHaveAttribute('aria-pressed', 'true');
    await expect(button(page, 'features', 'two')).toHaveAttribute('aria-pressed', 'true');
    await expect(headline(page)).toHaveText('LR-5');
    await expect(calc(page).locator('.chart-result .copy')).toBeDisabled();
    await size(page).fill('25');
    await expect(cell(page, 'two', 'nonrim-ge20')).toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.chart-result .copy')).toBeEnabled();
  });

  test('step 1 before the table: tumor in vein ends it and dims the table', async ({ page }) => {
    await page.goto(`${URL}?aphe=nonrim&features=two&size=30`);
    await expect(headline(page)).toHaveText('LR-5');
    await button(page, 'first', 'tiv').click();
    await expect(headline(page)).toHaveText('LR-TIV');
    await expect(calc(page).locator('.chart-tables')).toHaveClass(/\bis-dim\b/);
    await expect(calc(page).locator('.hit')).toHaveCount(0);
    await button(page, 'first', 'tiv').click();
    await expect(headline(page)).toHaveText('LR-5');
  });

  test('a nontargetoid LR-M feature does not override LR-5 criteria', async ({ page }) => {
    await page.goto(`${URL}?first=nontargetoid&aphe=nonrim&features=one&which=washout&size=25`);
    await expect(headline(page)).toHaveText('LR-5');
    await expect(cell(page, 'one', 'nonrim-ge20')).toHaveClass(/\bhit\b/);
    await page.goto(`${URL}?first=nontargetoid&aphe=none&features=two&size=25`);
    await expect(headline(page)).toHaveText('LR-M');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  test("junk in the address shows the module's message and lights nothing", async ({ page }) => {
    await page.goto(`${URL}?aphe=rim&features=lots&size=abc`);
    await expect(headline(page)).toHaveText('Still needed: arterial phase, largest dimension, additional major features.');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?aphe=nonrim&features=two&size=1.5`);
    await expect(headline(page)).toHaveText('Enter the size in millimetres (e.g. 15, not 1.5).');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  test('Copy puts the report line on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${URL}?aphe=nonrim&features=one&which=capsule&size=15`);
    await calc(page).locator('.chart-result .copy').click();
    await expect(calc(page).locator('.chart-result .copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'LI-RADS CT/MRI v2018 (15 mm observation, nonrim APHE, one additional major feature, enhancing capsule): LR-4, probably HCC.',
    );
  });

  test('no horizontal scroll at 320 px with the calculator in use', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${URL}?aphe=nonrim&features=one&which=washout&size=15`);
    await expect(calc(page).locator('.band.hit')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the table shows and markers link to Sources', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.chart-table[data-table="dx"]')).toBeVisible();
    await expect(page.locator('.chart-controls')).toBeHidden();
    await expect(page.locator('.chart-result')).toBeHidden();
    await expect(page.locator('.ref-mark').first()).toHaveAttribute('href', '#source-1');
  });
});
