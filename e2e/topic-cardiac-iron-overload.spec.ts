import { expect, test, type Page } from '@playwright/test';

// Cardiac iron overload (SCMR, T2* at 1.5 T), a new page written from findings
// B4-cardiac-mri-sequences-09 and -23. No calculator. The owner ruled on -23 (2026-11-30) that
// T2* is given at 1.5 T only: the page carries no 3 T thresholds.

const URL = '/cardiac/cardiac-iron-overload/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the cardiac iron overload page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cardiac iron overload');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCMR/EACVI mapping consensus 2017 · T2* at 1.5 T');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['categories', 'technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Technique', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([
    /^Myocardial T2\* at 1\.5 T/,
    /^1\.5 T only/,
    /^What T2\* predicts in thalassemia major/,
    /^Next steps in thalassemia major/,
  ]);
  await expect(page.locator('#technique h3')).toHaveText([/^SCMR protocol for siderotic cardiomyopathy/, /^T2\* acquisition/, /^Measurement/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Messroghli DR');
  await expect(page.locator('#source-3 .cite')).toContainText('Pennell DJ');
});

test('the three T2* bands at 1.5 T keep the source’s edges, and no 3 T threshold is given', async ({ page }) => {
  await page.goto(URL);
  const bands = page.locator('#categories table').nth(0);
  await expect(bands.locator('thead th')).toHaveText(['T2* at 1.5 T', 'Risk (SCMR/EACVI 2017)', 'Cardiac iron (AHA 2013)']);
  await expect(bands.locator('tbody tr').nth(0).locator('td')).toHaveText(['> 20 ms', 'Low', 'Normal']);
  await expect(bands.locator('tbody tr').nth(1).locator('td')).toHaveText(['10–20 ms', 'Intermediate', 'Mild to moderate loading']);
  await expect(bands.locator('tbody tr').nth(2).locator('td')).toHaveText(['< 10 ms', 'High', 'Severe loading']);
  await expect(page.locator('#categories')).toContainText('The 3-tier model is for images acquired at 1.5 T with a ≥ 8-point gradient-echo sequence.');
  await expect(page.locator('#categories')).toContainText('T2* for iron overload should be measured at 1.5 T.');
  await expect(page.locator('#categories')).toContainText('The 20 ms threshold applies only at 1.5 T.');
  // The owner's ruling on B4-cardiac-mri-sequences-23: 1.5 T only, no 3 T grading.
  await expect(page.locator('#categories')).not.toContainText('5.5');
  await expect(page.locator('#categories')).not.toContainText('> 12 ms');
});

test('the next steps in thalassemia major keep their hedges', async ({ page }) => {
  await page.goto(URL);
  const next = page.locator('#categories table').nth(1);
  await expect(next.locator('tbody tr').nth(0)).toContainText('if > 20 ms, myocarditis should be considered as a cause');
  await expect(next.locator('tbody tr').nth(1)).toContainText('Annual T2* CMR is typical; individual patient factors decide how often');
  await expect(next.locator('tbody tr').nth(2).locator('td').nth(1)).toHaveText('May need a scan every 6 months');
});

test('the technique gives the multi-echo acquisition and the septal measurement, and links to the protocol page', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a[href="/cardiac/cmr-cardiomyopathy/#technique"]')).toHaveCount(1);
  await expect(page.locator('#technique ol li')).toHaveCount(4);
  await expect(page.locator('#technique')).toContainText('6–9 echoes from about 2 ms to about 18 ms, about 2 ms apart (SCMR 2020)');
  await expect(page.locator('#technique')).toContainText('One full-thickness ROI in the interventricular septum of the mid-ventricular slice');
  await expect(page.locator('#technique')).toContainText('Keep it away from the cardiac veins');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'Myocardial T2*' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('p4: Normal/reference ranges');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1186/s12968-017-0389-8');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
