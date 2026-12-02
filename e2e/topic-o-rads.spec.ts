import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/o-rads/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Ovaries and adnexa page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ovaries and adnexa');
  await expect(page.locator('.topic-head .crumb')).toHaveText('GU & pelvis');
  await expect(page.locator('.topic-meta')).toContainText('ACR O-RADS US v2022 · MRI 2024');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Sources']);
  await expect(page.locator('#categories h3')).toHaveText([/^O-RADS US v2022/, /^Classic benign lesions on US/, /^US terms/, /^O-RADS MRI/]);
  await expect(page.locator('#management h3')).toHaveText([/^By O-RADS US score/, /^O-RADS US 2: cysts/, /^O-RADS US 2: classic benign lesions/]);
  await expect(page.locator('#source-1 .cite')).toContainText('O-RADS');
  await expect(page.locator('#source-4 .cite')).toContainText('O-RADS');
});

test('every O-RADS US and MRI score has its risk, from the ACR tables', async ({ page }) => {
  await page.goto(URL);
  const us = page.locator('#categories table').nth(0);
  // Rows in score order, 0 to 5.
  const usRow = (score: string) => us.locator('tbody tr').nth(Number(score));
  await expect(usRow('2')).toContainText('Almost certainly benign: < 1%');
  await expect(usRow('3')).toContainText('Low risk: 1 to < 10%');
  await expect(usRow('4')).toContainText('Intermediate risk: 10 to < 50%');
  await expect(usRow('5')).toContainText('High risk: ≥ 50%');
  await expect(usRow('5')).toContainText('Unilocular cyst with ≥ 4 papillary projections');
  const mri = page.locator('#categories table').nth(3);
  const mriRow = (score: string) => mri.locator('tbody tr').nth(Number(score));
  await expect(mriRow('2')).toContainText('Almost certainly benign: < 0.5%');
  await expect(mriRow('3')).toContainText('Low risk: about 5%');
  await expect(mriRow('4')).toContainText('Intermediate risk: about 50%');
  await expect(mriRow('5')).toContainText('High risk: about 90%');
});

test('O-RADS US 2 cysts are managed by size and menopausal status, at each size edge', async ({ page }) => {
  await page.goto(URL);
  const cysts = page.locator('#management table').nth(1);
  const row = (n: number) => cysts.locator('tbody tr').nth(n).locator('td');
  await expect(row(0)).toHaveText(['Simple cyst ≤ 3 cm', 'Not applicable (see follicle, score 1)', 'None']);
  await expect(row(1)).toHaveText(['Simple cyst over 3 cm to 5 cm', 'None', 'Follow-up US in 12 months']);
  await expect(row(2)).toHaveText(['Simple cyst over 5 cm but < 10 cm', 'Follow-up US in 12 months', 'Follow-up US in 12 months']);
  await expect(row(4)).toHaveText(['Unilocular smooth non-simple cyst, or bilocular smooth cyst, over 3 cm but < 10 cm', 'Follow-up US in 6 months', 'Follow-up US in 6 months']);
  await expect(page.locator('#management')).toContainText('Stable: follow-up US at 24 months from the first exam.');
});

test('O-RADS 3 and 4 name the US specialist and MRI options', async ({ page }) => {
  await page.goto(URL);
  const scores = page.locator('#management table').nth(0);
  // Rows in score order, 0 to 5.
  const row = (score: string) => scores.locator('tbody tr').nth(Number(score));
  await expect(row('3')).toContainText('if not surgically excised, consider follow-up US within 6 months');
  await expect(row('4')).toContainText('options include a US specialist (if available), MRI with an O-RADS MRI score');
  await expect(row('5')).toContainText('Clinical: gyn-oncologist');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'O-RADS US v2022' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('O-RADS US v2022');
  await expect(pop).toContainText('p1: Assessment Categories');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', /O-RADS--Ultrasound-v2022-Assessment-Categories\.pdf#page=1$/);
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('the classic benign lesions sub-heading opens the table at page 2', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'classic benign lesions' }).locator('[data-ref]');
  await ref.locator('.ref-mark').click();
  await expect(ref.locator('.ref-pop').getByRole('link', { name: 'Open' })).toHaveAttribute('href', /#page=2$/);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('each lesion in a score cell is its own line, a wrap indented under it (final review, 1c)', async ({ page }) => {
  await page.goto('/guidelines/o-rads/');
  const row = page.locator('#categories tr', { hasText: 'Almost certainly benign' }).first();
  await expect(row.locator('.cell-item')).toHaveCount(5);
  const indent = await row.locator('.cell-item').first().evaluate((el) => getComputedStyle(el).textIndent);
  expect(parseFloat(indent)).toBeLessThan(0);
});
