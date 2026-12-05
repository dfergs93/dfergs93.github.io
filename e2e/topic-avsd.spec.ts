import { expect, test, type Page } from '@playwright/test';

// The Atrioventricular septal defect page (ACC/AHA 2025 ACHD guideline), rebuilt in plan 1h from
// the old cardiac site's congenital/avsd page and the batch 5 audit. No calculator and no Applies
// to section (layout.json). Management keeps the AVSD's own closure and surgery classes and links
// to Shunt closure for the PVR tiers and Eisenmenger physiology.

const URL = '/cardiac/avsd/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the AVSD page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Atrioventricular septal defect');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([/^Forms/, /^Rastelli types of complete AVSD/]);
  await expect(page.locator('#management h3')).toHaveText([/^Closure and surgery/, /^ESC 2020 and CCS 2022 differ/, /^Follow-up/]);
  await expect(page.locator('#background h3')).toHaveText([/^Anatomy/, /^Associations/, /^Repair and after/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz M');
});

test('the forms: partial, transitional and complete, with their valve orifices', async ({ page }) => {
  await page.goto(URL);
  const forms = page.locator('#categories table').nth(0);
  await expect(forms.locator('tbody tr td:first-child')).toHaveText([/^Partial/, /^Transitional \(intermediate\)/, /^Complete/]);
  await expect(forms.locator('tbody tr').nth(0)).toContainText('separate left and right orifices');
  await expect(forms.locator('tbody tr').nth(1)).toContainText('Pressure-restrictive VSD');
  await expect(forms.locator('tbody tr').nth(1)).toContainText('two functional orifices');
  await expect(forms.locator('tbody tr').nth(2)).toContainText('one common orifice');
  await expect(page.locator('#categories')).toContainText('common AV junction');
  const rastelli = page.locator('#categories table').nth(1);
  await expect(rastelli.locator('tbody tr td:first-child')).toHaveText(['A (the commonest)', 'B', 'C']);
  await expect(page.locator('#categories')).not.toContainText('symmetric');
});

test('closure: class 1 at Qp:Qs ≥ 1.5 and/or chamber dilatation with PVR ≤ 2 WU, and the left AV valve line', async ({ page }) => {
  await page.goto(URL);
  const closure = page.locator('#management table').nth(0);
  await expect(closure.locator('tbody tr td:first-child')).toHaveText(['1', '1', '1', '2b']);
  const shunt = closure.locator('tbody tr').nth(0);
  await expect(shunt).toContainText('Qp:Qs ≥ 1.5');
  await expect(shunt).toContainText('and/or significant or progressive atrial or ventricular dilatation');
  await expect(shunt).toContainText('PVR ≤ 2 WU');
  await expect(closure.locator('tbody tr').nth(2)).toContainText('LV end-systolic diameter ≥ 40 mm');
  await expect(closure.locator('tbody tr').nth(2)).toContainText('LVEF < 60%');
  await expect(page.locator('#management')).not.toContainText('virtually all');
  await expect(page.locator('#management')).toContainText('ESC 2020 differs');
  await expect(page.locator('#management')).toContainText('LVESD ≥ 45 mm');
});

test('follow-up: ACC/AHA Table 15 intervals by stage, with no CMR interval', async ({ page }) => {
  await page.goto(URL);
  const follow = page.locator('#management table').nth(1);
  await expect(follow.locator('tbody tr td:first-child')).toHaveText(['ACHD cardiologist', 'ECG', 'Transthoracic echo']);
  await expect(follow.locator('tbody tr').nth(0).locator('td')).toHaveText(['ACHD cardiologist', '24–36', '12–24', '6–12', '3–6']);
  await expect(page.locator('#management')).toContainText('Table 15 gives no CMR interval');
});

test('Down syndrome figures are the right way round, and the right AV valve has no cleft', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#background')).toContainText('About half of all AVSDs occur in Down syndrome');
  await expect(page.locator('#background')).toContainText('about a quarter of people with Down syndrome have an AVSD');
  await expect(page.locator('#reporting')).toContainText('Right AV valve: residual stenosis or regurgitation after repair');
  await expect(page.locator('#reporting')).toContainText('not mitral and tricuspid');
});

test('links: Shunt closure for the PVR tiers, the congenital CMR protocol and the overview', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management a', { hasText: 'Shunt closure and pulmonary hypertension' })).toHaveAttribute('href', /shunt-closure/);
  await expect(page.locator('#technique a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#technique a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(page.locator('#technique')).toContainText('Qp from total pulmonary venous flow');
  await expect(page.locator('#technique')).not.toContainText('Dark blood');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Closure and surgery' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA ACHD 2025');
  await expect(pop).toContainText('§4.1.3 rec 5 (e157)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
