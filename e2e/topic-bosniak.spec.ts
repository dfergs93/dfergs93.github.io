import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/bosniak/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Cystic renal masses page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cystic renal masses');
  await expect(page.locator('.topic-head .crumb')).toHaveText('GU & pelvis');
  await expect(page.locator('.topic-meta')).toContainText('Bosniak classification v2019');
  await expect(page.locator('.topic-meta')).toContainText('Checked: pending');
  expect(await sectionIds(page)).toEqual(['applies-to', 'calculator', 'categories', 'management', 'measurement', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Calculator', 'Categories', 'Management', 'Measurement', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveText(['Cystic renal masses: under about 25% enhancing tissue', 'CT or MRI']);
  await expect(page.locator('.scope-not li')).toHaveText([
    'Infection, inflammation or vascular lesions',
    'Necrotic solid masses',
    /^Solid masses: Incidental renal mass$/,
    /^Syndromes that predispose to RCC/,
    'Previous RCC, or another cancer that could spread to the kidney',
    'Under 18 (CAR 2019)',
    'Ultrasound, except to call a simple cyst Bosniak I',
  ]);
  await expect(page.locator('.scope-not a', { hasText: 'Incidental renal mass' })).toHaveAttribute('href', '/guidelines/renal-mass/');
  await expect(page.locator('#source-1 .cite')).toContainText('Silverman SG');
  await expect(page.locator('#source-2 .cite')).toContainText('Kirkpatrick');
  await expect(page.locator('#source-3 .cite')).toContainText('Herts BR');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('Bosniak 2019');
  // PMC gives the paper no print pages, so places are by table and section.
  await expect(pop).toContainText('Table 2');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1148/radiol.2019182646');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test("the CAR 2019 notes name CAR's own source number", async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management h3', { hasText: 'CAR 2019 differs' }).locator('.ref-mark')).toHaveText('2');
  await expect(page.locator('#measurement h3', { hasText: 'CAR 2019 differs' }).locator('.ref-mark')).toHaveText('2');
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test.describe('the calculator', () => {
  const calc = (page: Page) => page.locator('.chart-calc');
  const flow = (page: Page) => calc(page).locator('.chart-flow');
  const branch = (page: Page, id: string) => flow(page).locator(`button[data-branch="${id}"]`);
  const end = (page: Page, id: string) => flow(page).locator(`[data-end="${id}"]`);
  const headline = (page: Page) => calc(page).locator('.chart-result .headline');

  test('the flowchart is the calculator: a simple cyst at CT', async ({ page }) => {
    await page.goto(URL);
    for (const id of ['nodule-none', 'wall-thin', 'septa-few', 'study-ct', 'ct-homog', 'fluid-water-ce']) await branch(page, id).click();
    await expect(headline(page)).toHaveText('Bosniak I: simple cyst, no follow-up');
    await expect(calc(page).locator('.chart-result .subject')).toHaveText('CT, homogeneous, −9 to 20 HU with contrast');
    await expect(end(page, 'i')).toHaveClass(/\bhit\b/);
    await expect(flow(page).locator('[data-end].hit')).toHaveCount(1);
    await expect(branch(page, 'fluid-water-ce')).toHaveClass(/\bhit\b/);
    await expect(branch(page, 'study-mri')).not.toHaveClass(/\bhit\b/);
  });

  test('an enhancing nodule ends it at the first question: Bosniak IV', async ({ page }) => {
    await page.goto(URL);
    await branch(page, 'nodule-acute').click();
    await expect(headline(page)).toHaveText('Bosniak IV: the large majority are malignant; consider urology consultation');
    await expect(end(page, 'iv')).toHaveClass(/\bhit\b/);
  });

  test('the thickness edge: 3 mm is IIF, ≥ 4 mm is III', async ({ page }) => {
    await page.goto(`${URL}?nodule=none&wall=minimal`);
    await expect(headline(page)).toHaveText('Bosniak IIF: generally imaging at 6 and 12 months, then yearly to 5 years');
    await expect(end(page, 'iif')).toHaveClass(/\bhit\b/);
    await branch(page, 'wall-thick').click();
    await expect(headline(page)).toHaveText('Bosniak III: intermediate chance of cancer; consider urology consultation');
    await expect(end(page, 'iii')).toHaveClass(/\bhit\b/);
    await expect(end(page, 'iif')).not.toHaveClass(/\bhit\b/);
  });

  test('the protrusion edge: obtuse ≤ 3 mm is III, obtuse ≥ 4 mm is IV', async ({ page }) => {
    await page.goto(`${URL}?nodule=obtuse3`);
    await expect(end(page, 'iii')).toHaveClass(/\bhit\b/);
    await branch(page, 'nodule-obtuse4').click();
    await expect(end(page, 'iv')).toHaveClass(/\bhit\b/);
    await expect(end(page, 'iii')).not.toHaveClass(/\bhit\b/);
  });

  test('MRI: heterogeneous T1 hyperintensity is IIF, from the address', async ({ page }) => {
    await page.goto(`${URL}?nodule=none&wall=thin&septa=few&study=mri&t1=hetero`);
    await expect(headline(page)).toHaveText('Bosniak IIF: generally imaging at 6 and 12 months, then yearly to 5 years');
    await expect(branch(page, 't1-hetero')).toHaveClass(/\bhit\b/);
    await expect(end(page, 'iif')).toHaveClass(/\bhit\b/);
  });

  test("junk in the address shows the module's message and lights nothing", async ({ page }) => {
    await page.goto(`${URL}?nodule=abc`);
    await expect(headline(page)).toHaveText('Still needed: enhancing protrusion from the wall or a septum.');
    await expect(flow(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?nodule=none&wall=3`);
    await expect(headline(page)).toHaveText('Still needed: thickest enhancing wall or septum.');
    await expect(flow(page).locator('[data-end].hit')).toHaveCount(0);
  });

  test('Copy puts the report line on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${URL}?nodule=none&wall=thin&septa=few&study=ct&ct=homog&fluid=over20`);
    await expect(headline(page)).toHaveText('Bosniak II: no follow-up');
    await calc(page).locator('.chart-result .copy').click();
    await expect(calc(page).locator('.chart-result .copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'Bosniak II: no follow-up (Bosniak 2019; CT, homogeneous, > 20 HU, not enhancing, renal mass CT).',
    );
  });

  test('no horizontal scroll at 320 px with the calculator in use', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${URL}?nodule=none&wall=thin&septa=few&study=ct&ct=homog&fluid=tstc`);
    await expect(end(page, 'ii')).toHaveClass(/\bhit\b/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});
