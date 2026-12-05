import { expect, test, type Page } from '@playwright/test';

// The Adult congenital heart disease overview (plan 2c): replaces the old cardiac site's
// congenital index (CMR template and general MRI tips, not this round's). This round writes only
// Technique, which test (echo, CMR, CT): CAR/CSTR 2024 part 2 (MRI first, CT when MRI can't be
// done or for coronaries, collaterals and pulmonary vessels), CAR 2024 CV06C (TTE first, for
// suspected pulmonary valve disease only), ACC/AHA 2025 lesion by lesion, and ESC 2020's
// differences, each attributed. No calculator and no Applies to.

const URL = '/cardiac/chd-overview/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the overview shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Adult congenital heart disease: overview');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('CAR/CSTR cardiac CT, part 2 2024 · ACC/AHA ACHD 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked: pending');
  expect(await sectionIds(page)).toEqual(['technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Technique', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Nguyen');
});

test('CAR/CSTR: MRI first, CT when MRI cannot be done, and what CT is used for', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t.locator('h3')).toHaveText([
    /MRI or CT: CAR\/CSTR 2024/,
    /Echo first: CAR 2024, suspected pulmonary valve disease/,
    /By lesion: ACC\/AHA 2025/,
    /Radiation and expertise: ACC\/AHA 2025/,
    /ESC 2020/,
  ]);
  await expect(t).toContainText('MRI is the primary modality for evaluating adults with congenital heart disease.');
  await expect(t).toContainText('Cardiac CT is performed when MRI is contraindicated, such as with a non-MRI-conditional pacemaker, defibrillator or other implanted device.');
  await expect(t).toContainText('CT is also an alternative to MRI for aortopulmonary and veno-venous collaterals, and for the pulmonary arteries and veins.');
  await expect(t.locator('a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', '/cardiac/cmr-congenital-4d-flow/#technique');
});

test("CAR 2024's echo-first order keeps its scope: suspected pulmonary valve disease", async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t).toContainText('CAR 2024, suspected pulmonary valve disease: TTE first (strong).');
  await expect(t).toContainText('(e.g. tetralogy of Fallot): cardiac MRI next (strong).');
  await expect(t).toContainText('do not cover serial imaging, follow-up intervals for known disease, or treatment monitoring');
  // Never merged into one rule for all congenital disease.
  await expect(t).not.toContainText('TTE first, then MRI, then CT');
});

test('ACC/AHA 2025 by lesion: classes, and links to the lesion pages', async ({ page }) => {
  await page.goto(URL);
  const byLesion = page.locator('#technique table').nth(0);
  await expect(byLesion.locator('tbody tr td:first-child')).toHaveText(['1', '1', '1', '1', '2a', '1', '1', '1', '1', '1', '2a', '1', '2a', '1']);
  await expect(byLesion.locator('tbody tr').nth(1)).toContainText('CMR is recommended to assess the pulmonary venous anatomy, RV size and function, and Qp:Qs');
  await expect(byLesion.locator('a', { hasText: 'Unrepaired ASD' })).toHaveAttribute('href', '/cardiac/asd/#technique');
  await expect(byLesion.locator('a', { hasText: 'Anomalous pulmonary venous connections' })).toHaveAttribute('href', '/cardiac/anomalous-pulmonary-veins/#technique');
  await expect(byLesion.locator('a', { hasText: 'Repaired tetralogy of Fallot' })).toHaveAttribute('href', '/cardiac/tof/#technique');
  await expect(byLesion.locator('a', { hasText: 'Fontan circulation' })).toHaveAttribute('href', '/cardiac/fontan/#technique');
  await expect(page.locator('#technique')).toContainText('Processes to limit radiation exposure during imaging and cardiovascular procedures are recommended, to reduce the lifetime cancer risk (class 1).');
});

test('ESC 2020 lines are attributed where they differ', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t).toContainText('ESC 2020 differs: echocardiography remains the first-line imaging modality.');
  await expect(t).toContainText('ESC 2020 differs: adults with congenital heart disease and conventional pacemakers or defibrillators can undergo CMR within guidelines, where local support is available.');
  await expect(t).toContainText('ESC 2020 differs: CT can assess ventricular size and function');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#technique h3', { hasText: 'MRI or CT' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('p509: Congenital heart disease');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1177/08465371241233228');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

for (const width of [320, 768, 1280]) {
  test(`no horizontal scroll at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(URL);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}
