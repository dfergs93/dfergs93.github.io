import { expect, test, type Page } from '@playwright/test';

// Cardiac amyloidosis (2021 multisociety amyloidosis imaging consensus), a new page written from
// the gap `cardiac-amyloidosis` and finding B4-cmr-cardiomyopathy-25. No calculator. The local
// ECV bands live only on the ECV page (B4-cmr-cardiomyopathy-23): this page links to them.

const URL = '/cardiac/cardiac-amyloidosis/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the cardiac amyloidosis page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cardiac amyloidosis');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('Multisociety amyloidosis imaging consensus 2021');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Technique', 'Sources']);
  // No Applies to section on this page (layout.json).
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([
    /^Typical CMR features/,
    /^Reporting categories/,
    /^Findings and thresholds/,
    /^LGE in AL and ATTR/,
    /^Next tests/,
    /^Diagnosis/,
  ]);
  await expect(page.locator('#technique h3')).toHaveText([/^For amyloidosis/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Dorbala S');
  await expect(page.locator('#source-3 .cite')).toContainText('Garcia-Pavia P');
});

test('the typical CMR features and the reporting categories follow the consensus, and the protocol page is linked', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#categories a[href="/cardiac/cmr-cardiomyopathy/#categories"]')).toHaveCount(1);
  const typical = page.locator('#categories table').nth(0);
  await expect(typical.locator('tbody tr td:first-child')).toHaveText(['LV wall thickness', 'ECV', 'LGE', 'Gadolinium kinetics']);
  await expect(typical.locator('tbody tr', { hasText: 'ECV' }).locator('td').nth(1)).toHaveText('Global ECV > 0.40 (40%)');
  await expect(page.locator('#categories')).toContainText('Any one counts, with all other causes of these findings, including hypertension, reasonably excluded.');
  await expect(page.locator('#categories')).toContainText('ESC 2021 differs: its characteristic CMR findings need both');
  const categories = page.locator('#categories table').nth(1);
  await expect(categories.locator('tbody tr td:first-child')).toHaveText(['Not suggestive', 'Strongly suggestive', 'Equivocal']);
  await expect(categories.locator('tbody tr').nth(1)).toContainText('significantly increased ECV (> 0.40)');
  await expect(page.locator('#categories')).toContainText('Strongly suggestive CMR findings cannot distinguish AL from ATTR.');
});

test('ECV > 0.40 is attributed to the consensus and the local bands are linked, not copied', async ({ page }) => {
  await page.goto(URL);
  const findings = page.locator('#categories table').nth(2);
  const ecv = findings.locator('tbody tr', { hasText: 'highly suggestive' }).locator('td');
  await expect(ecv.nth(0)).toHaveText('ECV');
  await expect(ecv.nth(1)).toHaveText('> 0.40 (40%): highly suggestive of cardiac amyloidosis');
  await expect(ecv.nth(2).locator('a')).toHaveAttribute('href', '/cardiac/ecv/#categories');
  await expect(page.locator('#categories')).not.toContainText('Borderline');
  await expect(page.locator('#categories')).not.toContainText('30–32%');
  const fn = findings.locator('tbody tr', { hasText: 'LV function' }).locator('td');
  await expect(fn.nth(2)).toHaveText('LVEF typically preserved; a reduced LVEF may be seen in advanced cases');
});

test('the next tests are a light-chain work-up and bone scintigraphy, both to consider', async ({ page }) => {
  await page.goto(URL);
  const next = page.locator('#categories table').nth(3);
  await expect(next.locator('thead th')).toHaveText(['To', 'Consider']);
  await expect(next.locator('tbody tr td:first-child')).toHaveText(['Exclude AL amyloidosis', 'Exclude ATTR cardiac amyloidosis']);
  await expect(next.locator('tbody tr').nth(0)).toContainText('serum and urine immunofixation, serum free light chain assay');
  await expect(next.locator('tbody tr').nth(1)).toContainText('Tc-PYP, DPD or HMDP');
  const diagnosis = page.locator('#categories table').nth(4);
  await expect(diagnosis.locator('tbody tr', { hasText: 'ATTR, without biopsy' })).toContainText('no clonal plasma cell process');
  await expect(page.locator('#categories')).toContainText('is not diagnostic of ATTR.');
});

test('the technique is specific to amyloidosis and links to the protocol page', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a[href="/cardiac/cmr-cardiomyopathy/#technique"]')).toHaveCount(1);
  const steps = page.locator('#technique table').nth(0);
  await expect(steps.locator('tbody tr td:first-child')).toHaveText(['Contrast', 'T1 maps', 'ECV', 'TI scout', 'LGE']);
  await expect(steps.locator('tbody tr').nth(0)).toContainText('Not gadobenate (MultiHance)');
  await expect(steps.locator('tbody tr').nth(4)).toContainText('Phase-sensitive reconstruction (PSIR) is preferred');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'Typical CMR features' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('2');
  await expect(pop).toContainText('p731: Table 1');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1161/HCI.0000000000000030');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
