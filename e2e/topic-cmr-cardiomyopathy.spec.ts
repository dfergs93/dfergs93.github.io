import { expect, test, type Page } from '@playwright/test';

// The Cardiomyopathy CMR protocol page (SCMR 2020 protocols lead; no calculator). The four
// disease pages of plan 1g link to its Categories (LGE patterns) and Technique sections.

const URL = '/cardiac/cmr-cardiomyopathy/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the cardiomyopathy protocol page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cardiomyopathy CMR protocol');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCMR CMR protocols 2020 · post-processing 2020');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'categories', 'technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Categories', 'Technique', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveCount(4);
  await expect(page.locator('.scope-use li').first()).toHaveText('Characterizing ischemic and non-ischemic cardiomyopathy');
  await expect(page.locator('.scope-not li')).toHaveText([/^Ischemia testing/, /^Cardiac masses/, /^Congenital heart disease/]);
  await expect(page.locator('.scope-not a', { hasText: 'Stress perfusion CMR' })).toHaveAttribute('href', '/cardiac/cmr-stress-perfusion/');
  await expect(page.locator('#categories h3')).toHaveText([/^LGE patterns/, /^Ischemic or non-ischemic/]);
  await expect(page.locator('#technique h3')).toHaveText([/^Protocol/, /^By question/, /^Optional sequences/, /^Problems and fixes/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Kramer CM');
  await expect(page.locator('#source-5 .cite')).toContainText('Ferreira VM');
  await expect(page.locator('#source-6 .cite')).toContainText('Ommen SR');
});

test('the LGE pattern table drops LBBB and tetralogy and gives the HCM extent threshold', async ({ page }) => {
  await page.goto(URL);
  const lge = page.locator('#categories table').nth(0);
  const row = (pattern: string | RegExp) => lge.locator('tbody tr', { has: page.locator('td:first-child', { hasText: pattern }) });
  await expect(lge.locator('tbody tr')).toHaveCount(11);
  await expect(lge.locator('tbody tr td:first-child')).toHaveText([
    'Subendocardial; may extend transmurally',
    /^Mid-wall \(.midwall stripe.\)$/,
    'Subepicardial and mid-wall',
    'Patchy subepicardial or mid-wall',
    'Subepicardial or layered',
    'Ring-like and/or subepicardial',
    /^Diffuse: global subendocardial or transmural/,
    'Subendocardial',
    'RV insertion points',
    'Patchy mid-wall',
    'Pericardial',
  ]);
  await expect(row(/^Mid-wall/)).toContainText('Laminopathy (LMNA)');
  await expect(row('RV insertion points')).toContainText('Pulmonary hypertension');
  await expect(row('RV insertion points')).toContainText('Also seen in HCM and sarcoidosis');
  await expect(row('Patchy mid-wall').locator('td').nth(2)).toContainText(/≥\s15% of LV mass, quantified or estimated visually/);
  await expect(row(/^Diffuse/).locator('td').nth(2)).toContainText('ECV > 0.40 is highly suggestive (amyloid consensus)');
  await expect(page.locator('#categories')).not.toContainText('LBBB');
  await expect(page.locator('#categories')).not.toContainText('TOF');
  await expect(page.locator('#categories')).not.toContainText('never endocardial-dominant');
  await expect(page.locator('#categories')).toContainText('Non-ischemic LGE usually spares the subendocardium: mid-wall or epicardial.');
  await expect(page.locator('#categories')).toContainText('Consider a non-ischemic cause when subendocardial involvement is global.');
  // The ECV bands live on the ECV page only (B4-cmr-cardiomyopathy-23).
  await expect(page.locator('#categories a[href="/cardiac/ecv/#categories"]')).toHaveCount(1);
  await expect(page.locator('#categories')).not.toContainText('Borderline');
});

test('the protocol waits 10 min for LGE, times the post-contrast map and labels local practice', async ({ page }) => {
  await page.goto(URL);
  const protocol = page.locator('#technique table').nth(0);
  await expect(protocol.locator('tbody tr')).toHaveCount(14);
  const step = (n: string) => protocol.locator('tbody tr', { has: page.locator(`td:first-child:text-is("${n}")`) });
  await expect(step('11')).toContainText('At least 10 min after contrast; may be < 10 min with lower doses');
  await expect(step('13')).toContainText('10–30 min after contrast, for ECV');
  await expect(step('13')).toContainText('Hematocrit immediately before the scan if possible, otherwise within 24 h');
  for (const n of ['7', '8', '9']) await expect(step(n)).toContainText('Local practice');
  await expect(protocol.locator('tbody tr', { hasText: 'Gadolinium' })).toContainText("0.1 mmol/kg (Local practice): the low end of SCMR’s 0.1–0.2 mmol/kg for LGE and for ECV");
  const byQuestion = page.locator('#technique table').nth(1);
  await expect(byQuestion.locator('tbody tr')).toHaveCount(6);
  await expect(byQuestion.locator('tbody tr', { hasText: 'Amyloidosis' })).toContainText('Not gadobenate');
  const fixes = page.locator('#technique table').nth(3);
  await expect(fixes.locator('tbody tr', { hasText: 'Cine: gradient echo' })).toContainText('Local practice');
  await expect(fixes.locator('tbody tr', { hasText: 'LGE still failing or doubtful' })).toContainText('Local practice');
  await expect(page.locator('#technique')).not.toContainText('cineDL');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#technique h3', { hasText: 'Protocol' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('p8: LGE item 2');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1186/s12968-020-00607-1');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
