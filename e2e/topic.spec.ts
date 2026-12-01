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
  expect(await sectionIds(page)).toEqual(['applies-to', 'calculator', 'categories', 'measurement', 'differs', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Calculator', 'Categories', 'Measurement', 'Other guidelines differ', 'Background', 'Sources']);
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

test.describe('the calculator', () => {
  const calc = (page: Page) => page.locator('.chart-calc');
  const button = (page: Page, key: string, value: string) => calc(page).locator(`button[data-set="${key}"][data-val="${value}"]`);
  const cell = (page: Page, table: string, row: string, column: string) =>
    calc(page).locator(`.cell[data-table="${table}"][data-row="${row}"][data-column="${column}"]`);
  const headline = (page: Page) => calc(page).locator('.chart-result .headline');
  const size = (page: Page) => calc(page).locator('input[name="size"]');

  test('the table is the calculator', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'type', 'solid').click();
    await button(page, 'count', 'single').click();
    await button(page, 'risk', 'high').click();
    await size(page).fill('7');
    await expect(cell(page, 'solid', 'single-high', '6-8')).toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.hit')).toHaveCount(1);
    await expect(headline(page)).toHaveText('CT at 6–12 months, then CT at 18–24 months');
    await expect(calc(page).locator('.chart-result .subject')).toHaveText('Single solid nodule, 7 mm, high risk');
  });

  test('a typed size overrides a tapped column', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'type', 'solid').click();
    await cell(page, 'solid', 'multiple-low', 'gt8').click();
    await expect(size(page)).toHaveValue('');
    await expect(headline(page)).toHaveText('CT at 3–6 months, then consider CT at 18–24 months');
    await expect(calc(page).locator('.chart-result .copy')).toBeDisabled();
    await expect(cell(page, 'solid', 'multiple-low', 'gt8')).toHaveClass(/\bhit\b/);
    await size(page).fill('7');
    await expect(cell(page, 'solid', 'multiple-low', '6-8')).toHaveClass(/\bhit\b/);
    await expect(cell(page, 'solid', 'multiple-low', 'gt8')).not.toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.chart-result .copy')).toBeEnabled();
  });

  test('a part-solid nodule lights the band its solid part falls in', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'type', 'part-solid').click();
    await button(page, 'count', 'single').click();
    await size(page).fill('12');
    await calc(page).locator('input[name="solid"]').fill('7');
    await expect(calc(page).locator('.band[data-band="c-6-8"]')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('Consider CT at 3–6 months; if it persists, highly suspicious');
  });

  test('benign stays no follow-up until cleared', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'benign', 'calcified').click();
    await expect(headline(page)).toHaveText('No follow-up');
    await expect(calc(page).locator('.chart-tables')).toHaveClass(/\bis-dim\b/);
    await button(page, 'type', 'part-solid').click();
    await expect(headline(page)).toHaveText('No follow-up');
    await button(page, 'benign', 'calcified').click();
    await expect(button(page, 'benign', 'calcified')).toHaveAttribute('aria-pressed', 'false');
    await expect(calc(page).locator('.chart-tables')).not.toHaveClass(/\bis-dim\b/);
    await expect(headline(page)).toHaveText('Still needed: number, average diameter.');
  });

  test('address prefill fills the calculator', async ({ page }) => {
    await page.goto(`${URL}?type=solid&count=single&risk=high&size=7`);
    await expect(size(page)).toHaveValue('7');
    await expect(button(page, 'risk', 'high')).toHaveAttribute('aria-pressed', 'true');
    await expect(cell(page, 'solid', 'single-high', '6-8')).toHaveClass(/\bhit\b/);
  });

  test("address prefill ignores unknown values and shows the module's message", async ({ page }) => {
    await page.goto(`${URL}?type=foo&size=abc`);
    await expect(headline(page)).toHaveText('Still needed: nodule type, number, average diameter.');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?type=solid&count=single&risk=low&size=0.7`);
    await expect(headline(page)).toHaveText('Enter the size in millimetres (e.g. 7, not 0.7).');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  test('Copy puts the report line on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${URL}?type=solid&count=single&risk=low&size=7`);
    await calc(page).locator('.chart-result .copy').click();
    await expect(calc(page).locator('.chart-result .copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'Fleischner 2017 (single solid nodule, 7 mm average diameter, low risk): CT at 6–12 months, then consider CT at 18–24 months.',
    );
  });

  test('no horizontal scroll at 320 px with the calculator in use', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${URL}?type=part-solid&count=single&size=12&solid=4`);
    await expect(calc(page).locator('.band.hit')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the tables show and markers link to Sources', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.chart-table[data-table="solid"]')).toBeVisible();
    await expect(page.locator('.chart-table[data-table="subsolid"]')).toBeVisible();
    await expect(page.locator('.chart-controls')).toBeHidden();
    await expect(page.locator('.chart-result')).toBeHidden();
    await expect(page.locator('.ref-mark').first()).toHaveAttribute('href', '#source-1');
  });
});
