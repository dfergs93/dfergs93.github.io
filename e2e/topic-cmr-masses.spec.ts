import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/cmr-masses/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the cardiac masses page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cardiac masses');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCMR CMR protocols 2020 · reporting 2022');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'categories', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Categories', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveCount(7);
  await expect(page.locator('.scope-use li').first()).toHaveText('Suspected cardiac mass');
  await expect(page.locator('.scope-not li')).toHaveText([/^Valvular vegetations: echocardiography/, /^Small, highly mobile masses or masses arising from valves/]);
  await expect(page.locator('#applies-to')).toContainText('All seven uses are SCMR class I indications (2020).');
  await expect(page.locator('#categories h3')).toHaveText([
    /^Benign tumors/,
    /^Non-tumor masses/,
    /^Thrombus signal by age/,
    /^Malignant tumors/,
    /^Thrombus or tumor/,
  ]);
  await expect(page.locator('#technique h3')).toHaveText([/^Report/, /^Protocol/, /^Contrast/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Kramer CM');
  await expect(page.locator('#source-2 .cite')).toContainText('Hundley WG');
});

test('the benign table gives iso T1 for myxoma and fibroelastoma and drops unsourced locations', async ({ page }) => {
  await page.goto(URL);
  const benign = page.locator('#categories table').nth(0);
  const row = (mass: string) => benign.locator('tbody tr', { hasText: mass }).locator('td');
  await expect(benign.locator('tbody tr td:first-child')).toHaveText(['Myxoma', 'Lipoma', 'Papillary fibroelastoma', 'Hemangioma', 'Rhabdomyoma', 'Fibroma']);
  await expect(row('Myxoma').nth(2)).toContainText('Iso (Angeli: typically iso to high)');
  await expect(row('Papillary fibroelastoma').nth(2)).toHaveText('Iso');
  await expect(row('Hemangioma').nth(1)).toHaveText('–');
  await expect(row('Rhabdomyoma').nth(1)).toContainText('Atria and ventricles, right and left equally');
  await expect(page.locator('#categories')).not.toContainText('75%, RA 15%');
  await expect(page.locator('#categories')).not.toContainText('RV free wall');
  await expect(page.locator('#categories')).not.toContainText('costophrenic');
  await expect(page.locator('#categories')).not.toContainText('preserves anatomy');
});

test('thrombus never enhances and its signal follows its age', async ({ page }) => {
  await page.goto(URL);
  const nonTumor = page.locator('#categories table').nth(1);
  await expect(nonTumor.locator('tbody tr', { hasText: 'Thrombus' }).locator('td').nth(4)).toContainText('None: no first-pass perfusion, no early and no late enhancement');
  await expect(nonTumor.locator('tbody tr', { hasText: 'Pericardial cyst' }).locator('td').nth(1)).toHaveText('Typically paracardiac');
  const age = page.locator('#categories table').nth(2);
  await expect(age.locator('tbody tr').nth(0).locator('td')).toHaveText(['Acute', 'High', 'High']);
  await expect(age.locator('tbody tr').nth(2).locator('td')).toHaveText(['Chronic', 'Low', 'Low']);
  await expect(page.locator('#categories')).not.toContainText('intermediate on T1 and T2');
  await expect(page.locator('#categories')).toContainText('Serial imaging can help tell a hypoperfused necrotic tumor core from thrombus (SCMR 2020).');
});

test('the protocol is labelled local practice and gives the thrombus-nulling TI', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique')).toContainText('Local practice, built on SCMR 2020’s masses protocol.');
  const protocol = page.locator('#technique table').nth(0);
  await expect(protocol.locator('tbody tr')).toHaveCount(15);
  await expect(protocol.locator('tbody tr').nth(8)).toContainText('For every mass: enhancement shows vascularity');
  await expect(protocol.locator('tbody tr').nth(2)).toContainText('melanoma');
  await expect(page.locator('#technique')).toContainText('TI to null thrombus: about 500–550 ms at 1.5 T and 850–900 ms at 3 T (SCMR 2020).');
  await expect(page.locator('#technique')).not.toContainText('Especially if thrombus/hemangioma suspected');
  await expect(page.locator('#technique')).not.toContainText('< 1 cm');
  const contrast = page.locator('#technique table').nth(1);
  await expect(contrast.locator('tbody tr').nth(0).locator('td')).toHaveText(['Perfusion', '0.05–0.1 mmol/kg', '3–7 mL/s', '30 mL at 3–7 mL/s']);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#technique h3', { hasText: 'Report' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('2');
  await expect(pop).toContainText('p9: C. Masses (5 recommended elements)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1186/s12968-021-00827-z');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
