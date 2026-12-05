import { expect, test, type Page } from '@playwright/test';

// The Congenital heart disease CMR page (SCMR: Fratz 2013 protocols, Grosse-Wortmann 2024
// reporting; no calculator). The ASD, VSD and AVSD pages link to its Technique section; flow
// technique and the flow calculator stay on Flow quantification (flow-4d).

const URL = '/cardiac/cmr-congenital-4d-flow/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the congenital CMR page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Congenital heart disease CMR');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('SCMR congenital protocols 2013 · reporting 2024');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['applies-to', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveCount(8);
  await expect(page.locator('.scope-use li').first()).toHaveText('Congenital heart disease, children and adults');
  await expect(page.locator('.scope-use li', { hasText: 'Class II in adults, III in children' })).toContainText('ASD, VSD, AVSD');
  await expect(page.locator('.scope-not li')).toHaveText([/^Acquired heart disease in adults/]);
  await expect(page.locator('.scope-not a', { hasText: 'Cardiomyopathy CMR protocol' })).toHaveAttribute('href', '/cardiac/cmr-cardiomyopathy/');
  await expect(page.locator('#reporting h3')).toHaveText([/^Segmental description/, /^Heterotaxy/, /^Measurements/]);
  await expect(page.locator('#technique h3')).toHaveText([/^Protocol/, /^By lesion/, /^Flow planes/, /^LGE and mapping/, /^Sedation and breathing/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Fratz S');
  await expect(page.locator('#source-2 .cite')).toContainText('Grosse-Wortmann L');
});

test('the segmental report gives each item with its normal wording, without the old template errors', async ({ page }) => {
  await page.goto(URL);
  const seg = page.locator('#reporting table').nth(0);
  await expect(seg.locator('tbody tr')).toHaveCount(12);
  await expect(seg.locator('tbody tr td:first-child')).toHaveText([
    'Cardiac position',
    'Atrial arrangement (situs)',
    'Visceral situs',
    'Systemic veins',
    'Pulmonary veins',
    'Atria',
    'AV connection',
    'Ventricles',
    'VA connection',
    'Coronary arteries',
    'Aorta',
    'Pulmonary arteries',
  ]);
  const row = (item: string) => seg.locator('tbody tr', { has: page.locator(`td:first-child:text-is("${item}")`) });
  await expect(row('Cardiac position').locator('td').nth(2)).toHaveText('Levocardia');
  await expect(row('AV connection')).toContainText('normal offset');
  await expect(row('Ventricles').locator('td').nth(2)).toContainText('Right-hand topology (D-loop)');
  // B5-chd-overview-03: "endocardial cushion" names AVSD; situs is not read from the spleen.
  await expect(page.locator('#reporting')).not.toContainText('endocardial cushion');
  await expect(page.locator('#reporting')).not.toContainText('normal spleen in the left upper quadrant');
  await expect(page.locator('#reporting')).toContainText('avoid one situs label when the viscera and atria are not concordant');
  await expect(page.locator('#reporting a[href="/cardiac/flow-4d/#reporting"]')).toHaveCount(1);
  // anomalous-pulmonary-veins became a page in plan 2c: Reporting links to it.
  await expect(page.locator('#reporting a', { hasText: 'Anomalous pulmonary venous connections' })).toHaveAttribute('href', /\/cardiac\/anomalous-pulmonary-veins\/#categories$/);
});

test('the protocol makes the RV 3-chamber standard, gives flow planes by lesion and drops the liver mapping', async ({ page }) => {
  await page.goto(URL);
  const protocol = page.locator('#technique table').nth(0);
  await expect(protocol.locator('tbody tr')).toHaveCount(11);
  const step = (n: string) => protocol.locator('tbody tr', { has: page.locator(`td:first-child:text-is("${n}")`) });
  await expect(step('4')).toContainText('RV 3-chamber');
  await expect(step('4')).toContainText('Every lesion protocol');
  await expect(step('6')).toContainText('Repaired tetralogy of Fallot, standard');
  await expect(step('–')).toContainText('Optional: not in SCMR 2013');
  await expect(step('9')).toContainText('Report 2D and 4D flow together');
  await expect(step('10')).toContainText('10–20 min after 0.1–0.2 mmol/kg');
  const lesions = page.locator('#technique table').nth(1);
  await expect(lesions.locator('tbody tr')).toHaveCount(10);
  const lesion = (name: string | RegExp) => lesions.locator('tbody tr', { has: page.locator('td:first-child', { hasText: name }) });
  await expect(lesion(/^Coarctation/).locator('td').nth(2)).toHaveText('Ascending aorta, main PA, descending aorta at the diaphragm');
  await expect(lesion(/^Fontan$/).locator('td').nth(2)).toHaveText('Ascending aorta, native main PA, branch PAs, SVC, IVC');
  await expect(lesion('Secundum ASD')).toContainText('en face to the defect');
  await expect(page.locator('#technique')).toContainText('routinely includes the ascending aorta, main PA, RPA, LPA, SVC and descending aorta');
  await expect(page.locator('#technique')).toContainText('SCMR 2013 gives no VSD or AVSD protocol of its own.');
  await expect(page.locator('#technique a[href="/cardiac/flow-4d/#technique"]')).toHaveCount(1);
  await expect(page.locator('#technique a[href="/cardiac/flow-4d/#measurement"]')).toHaveCount(1);
  // B5-chd-overview-21: no source gives liver T1/T2 mapping for congestive hepatopathy.
  await expect(page.locator('#technique')).not.toContainText('hepatopathy');
  await expect(page.locator('#technique')).toContainText('typically under 6 to 8 years');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#technique h3', { hasText: 'Protocol' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('SCMR congenital protocols 2013');
  await expect(pop).toContainText('Examination preparation');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1186/1532-429X-15-51');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
