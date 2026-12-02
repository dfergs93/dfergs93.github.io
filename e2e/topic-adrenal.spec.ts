import { expect, test, type Page } from '@playwright/test';

// The adrenal page (plan 1a-ii): the site's first flowchart calculator. Written blind by the
// page worker against the selectors of e2e/topic.spec.ts and the brief's flow selectors; the
// integrator runs it.

const URL = '/guidelines/adrenal/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the adrenal page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Incidental adrenal mass');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Abdomen');
  await expect(page.locator('.topic-meta')).toContainText('ACR white paper 2017');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'calculator', 'categories', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Calculator', 'Categories', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-not li')).toHaveText([
    'Under 1 cm in short axis: in general, need not be pursued',
    'Imaging for suspected adrenal disease',
    'Under 18',
    'Multiple metastases elsewhere: further workup unlikely to change management',
    'Unfit for treatment, or limited life expectancy: workup may be unnecessary',
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Mayo-Smith WW');
  await expect(page.locator('#source-2 .cite')).toContainText('Rowe NE');
});

test('a marker opens its pop-up with the places in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('ACR adrenal 2017');
  await expect(pop.locator('.ref-place')).toHaveText(['p4: Five Common Principles', 'p3: Figure 1']);
  // A journal article has one address: one Open link.
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacr.2017.05.001');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('the CUA comparison names its own source', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#background h3 .ref-mark')).toHaveText('2');
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test.describe('the calculator', () => {
  const calc = (page: Page) => page.locator('.chart-calc');
  const button = (page: Page, key: string, value: string) => calc(page).locator(`button[data-set="${key}"][data-val="${value}"]`).first(); // a flow choice is drawn as its branch (several nodes may ask the same field)
  const flow = (page: Page) => calc(page).locator('.chart-flow');
  const branch = (page: Page, id: string) => flow(page).locator(`button[data-branch="${id}"]`);
  const end = (page: Page, id: string) => flow(page).locator(`[data-end="${id}"]`);
  const headline = (page: Page) => calc(page).locator('.chart-result .headline');
  const input = (page: Page, key: string) => calc(page).locator(`input[name="${key}"]`);

  test('the flowchart is the calculator: a mass on any CT walks to its advice', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'study', 'mass').click();
    await button(page, 'features', 'none').click();
    await input(page, 'size').fill('2.5');
    await button(page, 'prior', 'none').click();
    await branch(page, 'cancer-new-no').click(); // the question on this path (three nodes ask it)
    await expect(headline(page)).toHaveText('Consider adrenal CT now');
    await expect(calc(page).locator('.chart-result .subject')).toHaveText('No benign features, 2.5 cm, no prior imaging, no cancer history');
    await expect(end(page, 'adrenal-ct')).toHaveClass(/\bhit\b/);
    await expect(branch(page, 'size-small-2-4')).toHaveClass(/\bhit\b/);
    await expect(branch(page, 'cancer-new-no')).toHaveClass(/\bhit\b/);
    await expect(flow(page).locator('[data-end].hit')).toHaveCount(1);
  });

  test('adrenal CT numbers walk to the washout result, its computed branch lit', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'study', 'adrenal-ct').click();
    await input(page, 'unenh').fill('25');
    await input(page, 'size').fill('2.5');
    await input(page, 'enh').fill('80');
    await input(page, 'delayed').fill('40');
    await expect(headline(page)).toHaveText('Benign adenoma, no follow-up');
    await expect(calc(page).locator('.chart-result .subject')).toContainText('absolute washout 72.7%');
    await expect(end(page, 'apw-adenoma')).toHaveClass(/\bhit\b/);
    // `apw` is worked out by the module, not entered: the page lights it from the result's `at`.
    await expect(branch(page, 'apw-ge60')).toHaveClass(/\bhit\b/);
    await expect(flow(page).locator('[data-end].hit')).toHaveCount(1);
  });

  test('threshold edges: 4.0 cm is in the ≥ 4 cm band; 10 HU unenhanced is an adenoma', async ({ page }) => {
    await page.goto(`${URL}?study=mass&features=none&size=4&cancer=no`);
    await expect(headline(page)).toHaveText('Consider resection (without biopsy)');
    await expect(branch(page, 'size-ge4')).toHaveClass(/\bhit\b/);
    await expect(end(page, 'resect')).toHaveClass(/\bhit\b/);
    await page.goto(`${URL}?study=mass&features=none&size=3.9&prior=none&cancer=no`);
    await expect(headline(page)).toHaveText('Consider adrenal CT now');
    await expect(branch(page, 'size-1-4')).toHaveClass(/\bhit\b/);
    await page.goto(`${URL}?study=adrenal-ct&unenh=10`);
    await expect(headline(page)).toHaveText('Benign adenoma, no follow-up');
    await expect(end(page, 'ct-adenoma')).toHaveClass(/\bhit\b/);
    await page.goto(`${URL}?study=adrenal-ct&unenh=10.1`);
    await expect(headline(page)).toHaveText('Still needed: size.');
    await expect(branch(page, 'unenh-gt10')).toHaveClass(/\bhit\b/);
  });

  test('a typed size overrides a tapped size branch', async ({ page }) => {
    await page.goto(URL);
    await branch(page, 'study-mass').click();
    await branch(page, 'features-none').click();
    await branch(page, 'size-ge4').click();
    await branch(page, 'cancer-large-no').click();
    await expect(input(page, 'size')).toHaveValue('');
    await expect(headline(page)).toHaveText('Consider resection (without biopsy)');
    await expect(calc(page).locator('.chart-result .copy')).toBeDisabled();
    await input(page, 'size').fill('2.5');
    await expect(branch(page, 'size-1-4')).toHaveClass(/\bhit\b/);
    await expect(branch(page, 'size-ge4')).not.toHaveClass(/\bhit\b/);
    await expect(end(page, 'resect')).not.toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('Still needed: prior imaging.');
  });

  test('avid enhancement adds the pheochromocytoma note', async ({ page }) => {
    await page.goto(`${URL}?study=adrenal-ct&unenh=35&size=2.5&enh=150&delayed=60`);
    await expect(headline(page)).toHaveText('Benign adenoma, no follow-up');
    await expect(calc(page).locator('.chart-result .notes li').first()).toHaveText(
      'Avid enhancement (over 120 HU): consider pheochromocytoma; serum catecholamines are recommended.',
    );
  });

  test("junk in the address shows the module's message and lights nothing", async ({ page }) => {
    await page.goto(`${URL}?size=abc`);
    await expect(headline(page)).toHaveText('Still needed: study.');
    await expect(flow(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?study=foo&unenh=abc`);
    await expect(headline(page)).toHaveText('Still needed: study.');
    await expect(flow(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?study=mass&features=none&size=0`);
    await expect(headline(page)).toHaveText('Size must be greater than 0 cm.');
    await expect(flow(page).locator('[data-end].hit')).toHaveCount(0);
  });

  test('Copy puts the report line on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${URL}?study=mass&features=none&size=2.5&prior=none&cancer=no`);
    await calc(page).locator('.chart-result .copy').click();
    await expect(calc(page).locator('.chart-result .copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'ACR 2017 incidental adrenal mass (no benign features, 2.5 cm, no prior imaging, no cancer history): Consider adrenal CT now.',
    );
  });

  test('no horizontal scroll at 320 px with the calculator in use', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${URL}?study=adrenal-ct&unenh=25&size=2.5&enh=80&delayed=40`);
    await expect(end(page, 'apw-adenoma')).toHaveClass(/\bhit\b/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the flowchart shows and markers link to Sources', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.chart-flow')).toBeVisible();
    await expect(page.locator('.chart-flow [data-end="apw-adenoma"]')).toBeAttached();
    await expect(page.locator('.chart-result')).toBeHidden();
    await expect(page.locator('.ref-mark').first()).toHaveAttribute('href', '#source-1');
  });
});
