import { expect, test, type Page } from '@playwright/test';

// The Myocarditis page (updated Lake Louise criteria, 2018): a new page written from the stage 2
// gap myocarditis-by-cmr. No calculator and no Applies to section (layout.json): Categories
// and Technique, each linking to the cardiomyopathy protocol page's section.

const URL = '/cardiac/myocarditis/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the myocarditis page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Myocarditis');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('Lake Louise CMR criteria 2018');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Technique', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([
    /^Main criteria: 2 out of 2/,
    /^LGE in myocarditis/,
    /^Supportive criteria/,
    /^Original criteria \(2009\)/,
    /^What CMR does and doesn’t show|^What CMR does and doesn't show/,
  ]);
  await expect(page.locator('#technique h3')).toHaveText([/^Report/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Ferreira VM');
});

test('the main criteria need one T2-based and one T1-based criterion, with the pre-test condition', async ({ page }) => {
  await page.goto(URL);
  const main = page.locator('#categories table').nth(0);
  await expect(main.locator('tbody tr')).toHaveCount(5);
  await expect(main.locator('tbody tr td:first-child')).toHaveText(['T2-based', 'T2-based', 'T1-based', 'T1-based', 'T1-based']);
  await expect(main.locator('tbody tr').nth(0).locator('td').nth(2)).toHaveText('Regional high T2 signal, or a global T2 signal ratio ≥ 2.0');
  await expect(main.locator('tbody tr').nth(4).locator('td').nth(2)).toHaveText('Areas of high signal in a non-ischemic distribution');
  const cat = page.locator('#categories');
  await expect(cat).toContainText(
    'With a significant clinical pre-test probability, CMR gives strong evidence for acute myocardial inflammation if at least one T2-based and at least one T1-based criterion are positive.',
  );
  await expect(cat).toContainText('The criteria suit only patients with suspected active or acute inflammation.');
  await expect(cat).toContainText('is considered mandatory');
  await expect(cat).toContainText('an area of at least 10 contiguous pixels');
  await expect(cat).toContainText('the areas of T1 abnormality should extend beyond those seen on LGE');
  // The ECV bands live only on the ECV page (B4-cmr-cardiomyopathy-23): linked, never copied.
  await expect(cat.locator('a', { hasText: 'Extracellular volume (ECV)' })).toHaveAttribute('href', /ecv/);
  await expect(cat).not.toContainText('30–32%');
  await expect(cat.locator('a', { hasText: 'Cardiomyopathy CMR protocol' })).toHaveAttribute('href', /cardiomyopathy/);
});

test('supportive and original criteria, and what CMR does not establish', async ({ page }) => {
  await page.goto(URL);
  const supportive = page.locator('#categories table').nth(1);
  await expect(supportive.locator('tbody tr td:first-child')).toHaveText(['Pericardium', 'LV function']);
  await expect(page.locator('#categories')).toContainText('Effusion alone does not prove pericarditis: it may simply reflect coexisting heart failure.');
  const original = page.locator('#categories table').nth(2);
  await expect(original.locator('tbody tr').nth(1).locator('td')).toHaveText([
    'Early gadolinium enhancement (EGE)',
    'Myocardium to skeletal muscle signal ratio (EGE ratio) ≥ 4.0',
  ]);
  await expect(page.locator('#categories')).toContainText('In most cases CMR does not define the cause of the inflammation.');
  await expect(page.locator('#categories')).toContainText('LGE alone cannot reliably tell a recent from a remote episode.');
});

test('technique links to the protocol and the report table lists the five targets', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a', { hasText: 'Cardiomyopathy CMR protocol' })).toHaveAttribute('href', /cardiomyopathy/);
  await expect(page.locator('#technique')).toContainText('at least one sequence from each of the T1 and T2 categories');
  await expect(page.locator('#technique')).toContainText('cine and mapping alone may be considered');
  const report = page.locator('#technique table').nth(0);
  await expect(report.locator('tbody tr td:first-child')).toHaveText([
    'Ventricular function',
    'Edema',
    'Hyperemia and capillary leak',
    'Necrosis and fibrosis',
    'Pericardium',
  ]);
  await expect(report.locator('tbody tr').nth(4)).toContainText('Thickness, if over 3 mm');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'Main criteria' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('p51 (manuscript PDF): Table 3');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2018.09.072');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
