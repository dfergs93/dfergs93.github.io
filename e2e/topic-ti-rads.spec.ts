import { expect, test, type Page } from '@playwright/test';

// The Thyroid nodules page (ACR TI-RADS 2017). The calculator needs the three contract additions
// in notes/ti-rads.md §5: rows picked by the point total (`derive`), bands with ranges in cm, and
// echogenic foci as a choose-all-that-apply field (`?foci=macro,punctate`).

const URL = '/guidelines/ti-rads/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Thyroid nodules page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thyroid nodules');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Head & neck · Neuro');
  await expect(page.locator('.topic-meta')).toContainText('ACR TI-RADS 2017');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'calculator', 'categories', 'measurement', 'reporting', 'differs', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Calculator', 'Categories', 'Measurement', 'Reporting', 'Other guidelines differ', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveText(['Thyroid nodules on ultrasound, cystic ones included', 'Adults']);
  await expect(page.locator('.scope-not li')).toHaveText(['Children and adolescents', /^Cervical lymph nodes: judged by their own features/, /^Follow-up of a nodule already sampled/]);
  // Children have a page of their own in a later round: no link until it exists.
  await expect(page.locator('#applies-to a[href*="thyroid-nodules-children"]')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Tessler FN');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('ACR TI-RADS 2017');
  await expect(pop).toContainText('journal p588: Overview of ACR TI-RADS');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacr.2017.01.046');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('the lexicon atlas opens at its page', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').nth(1);
  await ref.locator('.ref-mark').click();
  await expect(ref.locator('.ref-mark')).toHaveText('2');
  await expect(ref.locator('.ref-pop').getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', /TI-RADS-Atlas\.pdf#page=3$/);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test.describe('the calculator', () => {
  const calc = (page: Page) => page.locator('.chart-calc');
  const button = (page: Page, key: string, value: string) => calc(page).locator(`button[data-set="${key}"][data-val="${value}"]`);
  const cell = (page: Page, row: string) => calc(page).locator(`.cell[data-table="levels"][data-row="${row}"][data-column="advice"]`);
  const band = (page: Page, row: string, id: string) =>
    calc(page).locator(`.band[data-table="levels"][data-row="${row}"][data-column="advice"][data-band="${id}"]`);
  const headline = (page: Page) => calc(page).locator('.chart-result .headline');
  const subject = (page: Page) => calc(page).locator('.chart-result .subject');
  const size = (page: Page) => calc(page).locator('input[name="size"]');
  const TR4 = 'comp=solid&echo=hypo&shape=wider&margin=smooth&foci=none'; // 2 + 2 = 4 points

  test('the chart is the calculator: the features set the level, the size the band', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'comp', 'solid').click();
    await button(page, 'echo', 'hypo').click();
    await button(page, 'shape', 'wider').click();
    await button(page, 'margin', 'smooth').click();
    await button(page, 'foci', 'none').click();
    await expect(headline(page)).toHaveText('Still needed: maximum diameter.');
    await size(page).fill('1.2');
    await expect(band(page, 'tr4', 'follow')).toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.hit')).toHaveCount(1);
    await expect(headline(page)).toHaveText('Ultrasound at 1, 2, 3 and 5 years');
    await expect(subject(page)).toHaveText('TR4 moderately suspicious, 4 points, 1.2 cm');
  });

  test('the size edges are the chart’s “at or above”, not rounded: 1.49 cm follow-up, 1.5 cm FNA', async ({ page }) => {
    await page.goto(`${URL}?${TR4}&size=1.49`);
    await expect(band(page, 'tr4', 'follow')).toHaveClass(/\bhit\b/);
    await size(page).fill('1.5');
    await expect(band(page, 'tr4', 'fna')).toHaveClass(/\bhit\b/);
    await expect(band(page, 'tr4', 'follow')).not.toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('FNA recommended');
    await size(page).fill('0.99');
    await expect(band(page, 'tr4', 'below')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('No FNA or follow-up');
  });

  test('echogenic foci add: macrocalcifications with punctate foci make a solid isoechoic nodule TR5', async ({ page }) => {
    await page.goto(`${URL}?comp=solid&echo=iso&shape=wider&margin=smooth&size=1.2`);
    await button(page, 'foci', 'macro').click();
    await button(page, 'foci', 'punctate').click();
    await expect(button(page, 'foci', 'macro')).toHaveAttribute('aria-pressed', 'true');
    await expect(button(page, 'foci', 'punctate')).toHaveAttribute('aria-pressed', 'true');
    await expect(band(page, 'tr5', 'fna')).toHaveClass(/\bhit\b/);
    await expect(subject(page)).toHaveText('TR5 highly suspicious, 7 points, 1.2 cm');
    // None is chosen alone: it clears the others.
    await button(page, 'foci', 'none').click();
    await expect(button(page, 'foci', 'macro')).toHaveAttribute('aria-pressed', 'false');
    await expect(band(page, 'tr3', 'below')).toHaveClass(/\bhit\b/);
  });

  test('TR5 at 5–9 mm: follow-up, with FNA by shared decision in the notes', async ({ page }) => {
    await page.goto(`${URL}?comp=solid&echo=hypo&shape=taller&margin=smooth&foci=none&size=0.7`);
    await expect(band(page, 'tr5', 'follow')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('Ultrasound every year for up to 5 years');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('FNA may be appropriate in some circumstances, by shared decision');
  });

  test('spongiform is TR1 whatever else is chosen', async ({ page }) => {
    await page.goto(`${URL}?comp=spongiform&echo=hypo&foci=punctate&size=2`);
    await expect(cell(page, 'tr1')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('No FNA');
    await expect(subject(page)).toHaveText('TR1 benign, 0 points, 2 cm');
    await expect(calc(page).locator('.chart-result .notes')).toContainText('reconsider spongiform');
  });

  test('1 point is counted as TR2', async ({ page }) => {
    await page.goto(`${URL}?comp=cystic&echo=anechoic&shape=wider&margin=smooth&foci=macro`);
    await expect(cell(page, 'tr2')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('No FNA');
    await expect(calc(page).locator('.chart-result .notes')).toContainText(/1 point isn.t on the chart/);
  });

  test("address prefill ignores junk and shows the module's message; nothing is lit", async ({ page }) => {
    await page.goto(`${URL}?comp=nodular&size=abc`);
    await expect(headline(page)).toHaveText('Still needed: composition, echogenicity, shape, margin, echogenic foci.');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?${TR4}&size=0`);
    await expect(headline(page)).toHaveText('Size must be greater than 0 cm.');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?${TR4}&size=15`);
    await expect(headline(page)).toHaveText('Enter the size in centimetres (e.g. 1.5, not 15).');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  test('anechoic with a solid nodule is refused', async ({ page }) => {
    await page.goto(`${URL}?comp=solid&echo=anechoic&shape=wider&margin=smooth&foci=none&size=3`);
    await expect(headline(page)).toHaveText(/^Anechoic is only for cystic or almost completely cystic nodules/);
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  test('Copy puts the report line on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${URL}?comp=solid&echo=hypo&shape=wider&margin=lobulated&foci=punctate&size=1.8`);
    await calc(page).locator('.chart-result .copy').click();
    await expect(calc(page).locator('.chart-result .copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'ACR TI-RADS 2017 (1.8 cm; solid or almost completely solid 2, hypoechoic 2, wider-than-tall 0, lobulated or irregular margin 2, punctate echogenic foci 3): TR5, 9 points. FNA recommended.',
    );
  });

  test('no horizontal scroll at 320 px with the calculator in use', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${URL}?${TR4}&size=1.2`);
    await expect(calc(page).locator('.band.hit')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the chart shows and markers link to Sources', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.chart-table[data-table="levels"]')).toBeVisible();
    await expect(page.locator('.chart-controls')).toBeHidden();
    await expect(page.locator('.ref-mark').first()).toHaveAttribute('href', '#source-1');
  });
});

test('the echogenic foci field says several may be chosen (integration, 1b)', async ({ page }) => {
  await page.goto('/guidelines/ti-rads/');
  await expect(page.locator('.chart-calc .field', { has: page.locator('[data-set="foci"]') }).locator('.fhint')).toHaveText('All that apply: their points add.');
});
