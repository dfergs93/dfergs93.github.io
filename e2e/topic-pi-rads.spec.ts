import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/pi-rads/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Prostate MRI page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prostate MRI');
  await expect(page.locator('.topic-head .crumb')).toHaveText('GU & pelvis');
  await expect(page.locator('.topic-meta')).toContainText('PI-RADS v2.1 · CAR prostate MRI 2022');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'calculator', 'categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Calculator', 'Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveText([
    'Suspected prostate cancer in a treatment-naive gland',
    'Multiparametric MRI: T2W, DWI and DCE',
    'Biparametric MRI (no DCE): DCE is scored X',
  ]);
  // The build curls apostrophes: match with a regex.
  await expect(page.locator('.scope-not li')).toHaveText([
    /^Suspected recurrence after treatment: PI-RADS criteria don.t apply$/,
    'Progression during surveillance: not addressed by v2.1',
    'Other parts of the body (e.g. the skeleton): not addressed by v2.1',
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('PI-RADS');
  await expect(page.locator('#management h3')).toContainText('CUA 2022 differs');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('PI-RADS v2.1');
  await expect(pop).toContainText('p10: Assessment categories');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', /acr\.org\/Clinical-Resources\/Clinical-Tools-and-Reference\/Reporting-and-Data-Systems\/PI-RADS/);
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test("CAR's white paper opens at its page", async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management > h2 [data-ref]').nth(1);
  await expect(ref.locator('.ref-mark')).toHaveText('2');
  await ref.locator('.ref-mark').click();
  await expect(ref.locator('.ref-pop').getByRole('link', { name: 'Open' })).toHaveAttribute('href', /Prostate-MRI_withSupplement_2026\.pdf#page=7$/);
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

  test('the table is the calculator: a transition zone T2W 2 with DWI 4 is PI-RADS 3 (v2.1)', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'zone', 'tz').click();
    await button(page, 't2', 's2').click();
    await button(page, 'dwi', 's4').click();
    await expect(cell(page, 'tz', 's2', 's4')).toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.hit')).toHaveCount(1);
    await expect(headline(page)).toHaveText('PI-RADS 3');
    await expect(calc(page).locator('.chart-result .subject')).toHaveText('Transition zone: T2W 2, DWI 4');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('Intermediate: the presence of clinically significant cancer is equivocal.');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('PI-RADS v2.1: for 3, biopsy may or may not be appropriate, depending on factors other than the MRI.');
  });

  test('the edges: T2W 2 with DWI 3 stays 2; T2W 3 with DWI 4 stays 3, with DWI 5 is 4', async ({ page }) => {
    await page.goto(`${URL}?zone=tz&t2=s2&dwi=s3`);
    await expect(cell(page, 'tz', 's2', 's3')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 2');
    await button(page, 't2', 's3').click();
    await button(page, 'dwi', 's4').click();
    await expect(cell(page, 'tz', 's3', 's4')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 3');
    await button(page, 'dwi', 's5').click();
    await expect(cell(page, 'tz', 's3', 's5')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 4');
  });

  test('peripheral zone: only a positive DCE raises DWI 3', async ({ page }) => {
    await page.goto(`${URL}?zone=pz&dwi=s3&dce=neg`);
    await expect(cell(page, 'pz', 's3', 'neg')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 3');
    await button(page, 'dce', 'pos').click();
    await expect(cell(page, 'pz', 's3', 'pos')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 4');
    await button(page, 'dce', 'x').click();
    await expect(cell(page, 'pz', 's3', 'x')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 3');
  });

  test('DWI X switches to the without-DWI table, for either zone', async ({ page }) => {
    await page.goto(`${URL}?zone=pz&t2=s3&dwi=x&dce=pos`);
    await expect(calc(page).locator('.chart-table[data-table="nodwi"]')).toBeVisible();
    await expect(calc(page).locator('.chart-table[data-table="pz"]')).toBeHidden();
    await expect(cell(page, 'nodwi', 's3', 'pos')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 4');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('Scored without DWI: a substantial limitation, to state clearly in the report.');
    await button(page, 'zone', 'tz').click();
    await expect(cell(page, 'nodwi', 's3', 'pos')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PI-RADS 4');
  });

  test('DWI and DCE both X: no category, the table dimmed', async ({ page }) => {
    await page.goto(`${URL}?zone=pz&t2=s3&dwi=x&dce=x`);
    await expect(headline(page)).toHaveText('No PI-RADS category');
    await expect(calc(page).locator('.chart-tables')).toHaveClass(/\bis-dim\b/);
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  // Needs the contract change in the notes (§5): with DWI still unchosen, chartTarget falls back
  // to the first table whose `when` can still hold, so the tab shows its own table.
  test('the transition zone tab shows its table before DWI is chosen, and a tapped cell sets its choices', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'zone', 'tz').click();
    await expect(calc(page).locator('.chart-table[data-table="tz"]')).toBeVisible();
    await expect(calc(page).locator('.chart-table[data-table="pz"]')).toBeHidden();
    await cell(page, 'tz', 's3', 's5').click();
    await expect(button(page, 't2', 's3')).toHaveAttribute('aria-pressed', 'true');
    await expect(button(page, 'dwi', 's5')).toHaveAttribute('aria-pressed', 'true');
    await expect(headline(page)).toHaveText('PI-RADS 4');
  });

  test('PSA and volume give the PSA density, without changing the category', async ({ page }) => {
    await page.goto(`${URL}?zone=pz&dwi=s3&dce=neg&psa=12.1&volume=42`);
    await expect(headline(page)).toHaveText('PI-RADS 3');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('PSA density 0.29 ng/mL/mL.');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('CAR: for PI-RADS 3, PSA density thresholds of about 0.10–0.15 have been suggested for biopsy.');
  });

  test("junk in the address shows the module's message and lights nothing", async ({ page }) => {
    await page.goto(`${URL}?zone=cz&dwi=s9&psa=abc`);
    await expect(headline(page)).toHaveText('Still needed: zone, DWI.');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?zone=pz&dwi=s3&dce=pos&psa=-1&volume=40`);
    await expect(headline(page)).toHaveText('PSA must be greater than 0 ng/mL.');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  test('Copy puts the report line on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${URL}?zone=pz&dwi=s3&dce=pos`);
    await calc(page).locator('.chart-result .copy').click();
    await expect(calc(page).locator('.chart-result .copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('PI-RADS v2.1 (peripheral zone; DWI 3, DCE positive): PI-RADS 4, high.');
  });

  test('no horizontal scroll at 320 px with the transition zone table in use', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${URL}?zone=tz&t2=s2&dwi=s5`);
    await expect(calc(page).locator('.cell.hit')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the three tables show and markers link to Sources', async ({ page }) => {
    await page.goto(URL);
    for (const id of ['pz', 'tz', 'nodwi']) await expect(page.locator(`.chart-table[data-table="${id}"]`)).toBeVisible();
    await expect(page.locator('.chart-controls')).toBeHidden();
    await expect(page.locator('.chart-result')).toBeHidden();
    await expect(page.locator('.ref-mark').first()).toHaveAttribute('href', '#source-1');
  });
});
