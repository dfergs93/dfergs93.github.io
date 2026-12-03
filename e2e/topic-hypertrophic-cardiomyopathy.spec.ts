import { expect, test, type Page } from '@playwright/test';

// The Hypertrophic cardiomyopathy page (AHA/ACC 2024 HCM guideline): a new page written from the
// stage 2 gap hypertrophic-cardiomyopathy-by-cmr. No calculator and no Applies to section
// (layout.json): Categories and Technique, each linking to the cardiomyopathy protocol page.

const URL = '/cardiac/hypertrophic-cardiomyopathy/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the HCM page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hypertrophic cardiomyopathy');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('AHA/ACC HCM guideline 2024');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Technique', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([
    /^Diagnosis by wall thickness/,
    /^Sudden death risk factors on imaging/,
    /^ICD recommendations that use these findings/,
    /^LVOT obstruction/,
    /^When CMR is recommended/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Ommen SR');
});

test('wall-thickness thresholds keep their conditions', async ({ page }) => {
  await page.goto(URL);
  const adults = page.locator('#categories table').nth(0);
  await expect(adults.locator('tbody tr').nth(0).locator('td')).toHaveText([
    '≥ 15 mm',
    'Can establish the clinical diagnosis, in the absence of another cause of the hypertrophy',
  ]);
  await expect(adults.locator('tbody tr').nth(1).locator('td').nth(0)).toHaveText('13–14 mm');
  await expect(adults.locator('tbody tr').nth(1).locator('td').nth(1)).toContainText('family members of a patient with HCM, or with a positive genetic test');
  const children = page.locator('#categories table').nth(1);
  await expect(children.locator('tbody tr td:first-child')).toHaveText(['> 2.5', '> 2']);
  await expect(page.locator('#categories')).toContainText('SAM of the mitral valve and hyperdynamic LV function are common but not pathognomonic, and not required for the diagnosis.');
});

test('the imaging risk factors: extensive LGE ≥ 15% of LV mass, apical aneurysm, massive LVH, EF under 50%', async ({ page }) => {
  await page.goto(URL);
  const risk = page.locator('#categories table').nth(2);
  await expect(risk.locator('tbody tr td:first-child')).toHaveText(['Massive LVH', 'LV systolic dysfunction', 'LV apical aneurysm', 'Extensive LGE']);
  await expect(risk.locator('tbody tr', { hasText: 'Extensive LGE' })).toContainText('Replacement fibrosis ≥ 15% of LV mass, quantified or estimated visually');
  await expect(risk.locator('tbody tr', { hasText: 'Massive LVH' })).toContainText('Wall thickness ≥ 30 mm in any segment, by echo or CMR');
  await expect(risk.locator('tbody tr', { hasText: 'LV apical aneurysm' })).toContainText('with transmural scar or LGE, whatever its size');
  await expect(risk.locator('tbody tr', { hasText: 'LV systolic dysfunction' }).locator('td').nth(1)).toHaveText('EF < 50% by echo or CMR');
  await expect(page.locator('#categories')).toContainText('no consensus on the optimal quantification technique');
  const icd = page.locator('#categories table').nth(3);
  await expect(icd.locator('tbody tr td:first-child')).toHaveText(['2a', '2a', '2b', '2b']);
  await expect(icd.locator('tbody tr').nth(2)).toContainText('ICD may be considered with extensive LGE on contrast-enhanced CMR');
});

test('LVOT obstruction thresholds and the CMR recommendations with their classes', async ({ page }) => {
  await page.goto(URL);
  const lvot = page.locator('#categories table').nth(4);
  await expect(lvot.locator('tbody tr').nth(0).locator('td')).toHaveText(['≥ 30 mm Hg', 'Obstruction is considered present']);
  await expect(lvot.locator('tbody tr').nth(1).locator('td').nth(1)).toContainText('Generally considered capable of causing symptoms');
  await expect(page.locator('#categories')).toContainText('provocative maneuvers are recommended');
  const recs = page.locator('#categories table').nth(5);
  await expect(recs.locator('tbody tr td:first-child')).toHaveText(['1', '1', '1', '1', '1', '2b']);
  await expect(recs.locator('tbody tr').nth(5)).toContainText('every 3–5 years');
  await expect(recs.locator('tbody tr').nth(5)).toContainText('may be considered');
});

test('both sections link to the cardiomyopathy protocol page', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#categories a', { hasText: 'Cardiomyopathy CMR protocol' })).toHaveAttribute('href', /cardiomyopathy/);
  await expect(page.locator('#technique a', { hasText: 'Cardiomyopathy CMR protocol' })).toHaveAttribute('href', /cardiomyopathy/);
  await expect(page.locator('#technique')).toContainText('several quantification methods are used, which can give different results');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'Sudden death risk factors' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('Table 8 (e1265)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1161/CIR.0000000000001250');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
