import { expect, test, type Page } from '@playwright/test';

// The Fontan circulation page (ACC/AHA 2025 ACHD guideline): replaces the old cardiac site's
// congenital/fontan page, rewritten to the guidelines after the batch 5 audit (anticoagulation by
// ACC/AHA recs 12-13, not "persistent AF"; CMR every 2-3 years by AHA 2019, not yearly; collateral
// flow by SCMR 2024 Table 4 with no 20% line; the > 20% branch difference from Alsaied 2018; no
// "EF > 40%"; coverage mid-liver to arch, not inguinal). Its calculator section shows the flow-4d
// quick view (the module is unchanged in plan 1i), so the calculator selectors are quick-calc's,
// as in topic-flow-4d.spec. No Applies to. Technique links to the congenital CMR page and the
// overview (still the old page).

const URL = '/cardiac/fontan/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Fontan page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fontan circulation');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['calculator', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Calculator', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz');
  await expect(page.locator('#source-3 .cite')).toContainText('Rychik');
});

test.describe('the calculator (the flow-4d quick view, on the Fontan page)', () => {
  const panel = (page: Page) => page.locator('#calculator .quick-calc');
  const field = (page: Page, name: string) => panel(page).locator(`input[name="${name}"]`);
  const circulation = (page: Page, option: 'Two ventricles' | 'Fontan') =>
    panel(page).getByRole('group', { name: 'Circulation', exact: true }).getByRole('radio', { name: option, exact: true });
  async function fill(page: Page, values: Record<string, string>) {
    for (const [name, value] of Object.entries(values)) await field(page, name).fill(value);
  }

  test('the section links to the flow calculator, and the quick view has no link of its own', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('#calculator a', { hasText: 'Flow quantification' })).toHaveAttribute('href', '/cardiac/flow-4d/#calculator');
    await expect(page.locator('#calculator')).toContainText('flagging a difference over 20% (beyond 60:40)');
    await expect(panel(page).locator('.quick-full')).toHaveCount(0);
  });

  test('Fontan: veins over cavae, collateral flow both ways, and a branch difference over 20% flagged', async ({ page }) => {
    await page.goto(URL);
    await expect(panel(page).locator('.quick-message')).toHaveText('Choose the circulation: two ventricles or Fontan.');
    await circulation(page, 'Fontan').check();
    await fill(page, { ao: '4.8', svc: '1.5', ivc: '2.5', rpa: '2.8', lpa: '1.2', rpv: '2.7', lpv: '2.1' });
    await expect(panel(page).locator('.quick-subject')).toHaveText('Fontan: Qp from the pulmonary veins, Qs from SVC + IVC');
    await expect(panel(page).locator('.quick-headline')).toHaveText('1.20');
    await expect(panel(page).locator('.quick-label')).toHaveText('Qp:Qs');
    const details = panel(page).locator('.quick-details');
    await expect(details).toContainText('Collateral flow, pulmonary veins − (RPA + LPA): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return');
    await expect(details).toContainText('Collateral flow, ascending aorta − (SVC + IVC): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return');
    await expect(details).toContainText('RPA and LPA differ by 40% of branch flow, over 20% (beyond 60:40): maldistribution in Fontan patients (Alsaied 2018).');
    await expect(details).not.toContainText(/avg|average/i);
  });

  test('Fontan: a branch difference of exactly 20% (60:40) is not flagged; just over it is', async ({ page }) => {
    await page.goto(URL);
    await circulation(page, 'Fontan').check();
    await fill(page, { rpa: '3', lpa: '2' });
    await expect(panel(page).locator('.quick-headline')).toHaveText('60% : 40%');
    await expect(panel(page).locator('.quick-details')).not.toContainText('maldistribution');
    await fill(page, { rpa: '3.01', lpa: '1.99' });
    await expect(panel(page).locator('.quick-details')).toContainText('RPA 60.2% · LPA 39.8% (difference over 20%)');
    await expect(panel(page).locator('.quick-details')).toContainText('maldistribution in Fontan patients (Alsaied 2018)');
  });

  test('junk in the address is not read: the module asks for the circulation and shows no result', async ({ page }) => {
    await page.goto(`${URL}?circ=fontan&rpa=abc`);
    await expect(field(page, 'rpa')).toHaveValue('');
    await expect(panel(page).locator('.quick-message')).toHaveText('Choose the circulation: two ventricles or Fontan.');
    await expect(panel(page).locator('.quick-headline')).toHaveCount(0);
  });
});

test('anticoagulation follows ACC/AHA recs 12-13, with ESC 2020 attributed', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  const table = m.locator('table').nth(0);
  await expect(table.locator('tbody tr td:first-child')).toHaveText(['1', '1']);
  await expect(table.locator('tbody tr').nth(0)).toContainText('A known or suspected thrombus, an atriopulmonary Fontan, a history of thromboembolism, or a history of sustained atrial flutter or fibrillation');
  await expect(table.locator('tbody tr').nth(1)).toContainText('Aspirin or anticoagulation');
  await expect(m).toContainText('Sustained atrial flutter or fibrillation: lasting more than 30 s.');
  await expect(m).toContainText('ESC 2020 differs: anticoagulation is indicated with atrial thrombus, atrial arrhythmias or thromboembolic events');
  await expect(m).not.toContainText('persistent atrial fibrillation');
});

test('surveillance: liver imaging at least annually, CMR every 2–3 years in adults, never "yearly in young children"', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  const followUp = m.locator('table').nth(1);
  await expect(followUp.locator('tbody tr td:first-child')).toHaveText(['ACHD cardiologist', 'ECG', 'TTE']);
  await expect(followUp.locator('tbody tr').nth(2).locator('td')).toHaveText(['TTE', 'N/A', '12', '12', '6–12']);
  const aha = m.locator('table').nth(2);
  await expect(aha.locator('tbody tr').nth(0).locator('td')).toHaveText(['Cardiac MRI', 'Once every 3 years', 'Every 2–3 years', 'Every 2–3 years']);
  await expect(m).toContainText('Liver imaging and laboratory evaluation: at least annually in adults');
  await expect(m).toContainText('ACC/AHA 2025 sets no routine CMR interval');
  await expect(m).not.toContainText('yearly in young children');
});

test('flows follow SCMR 2024 Table 4, with no 20% collateral line and no 0.4 ratio or EF 40% cut-off', async ({ page }) => {
  await page.goto(URL);
  const ms = page.locator('#measurement');
  const flows = ms.locator('table').nth(0);
  await expect(flows.locator('tbody tr td:first-child')).toHaveText(['Qp', 'Qs', 'Aortopulmonary collateral flow']);
  await expect(flows.locator('tbody tr').nth(2).locator('td')).toHaveText(['Aortopulmonary collateral flow', 'Pulmonary veins − (RPA + LPA)', 'Ascending aorta − Qs']);
  await expect(ms).toContainText('Report Qp, Qs and collateral flow each absolute, as % of systemic flow and as % of pulmonary venous return.');
  await expect(ms).toContainText('A difference of more than 20% between RPA and LPA flow (beyond 60:40 either way) is maldistribution (Alsaied 2018).');
  await expect(ms).not.toContainText('Total PA flow');
  await expect(ms).not.toContainText('Significant collaterals');
  await expect(ms).not.toContainText('0.4');
  await expect(ms).not.toContainText(/EF\s*>\s*40/);
  await expect(ms).not.toContainText('Expect Qp:Qs');
  await expect(ms).not.toContainText(/retrograde/i);
});

test('reporting names the Fontan type and leaves out the old template defaults', async ({ page }) => {
  await page.goto(URL);
  const r = page.locator('#reporting');
  await expect(r.locator('tbody tr td:first-child').first()).toHaveText('Fontan type');
  await expect(r).toContainText('an atriopulmonary Fontan is one of the class 1 indications for anticoagulation');
  await expect(r).not.toContainText('Single common atrium');
  await expect(r).not.toContainText('No connection to atrium');
});

test('technique links to the congenital CMR page and the overview, covers mid-liver to arch, and gives Fontan CT angiography', async ({ page }) => {
  await page.goto(URL);
  const t = page.locator('#technique');
  await expect(t.locator('a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /cmr-congenital-4d-flow|congenital_4dflow/);
  await expect(t.locator('a', { hasText: 'Congenital heart disease overview' })).toHaveAttribute('href', 'https://dfergs93.github.io/cardiac-imaging-resources/congenital/');
  await expect(t).toContainText('from the mid-liver to the top of the aortic arch');
  await expect(t).not.toContainText(/inguinal/i);
  await expect(t).toContainText('should use protocols that avoid false-negative or false-positive results (class 1)');
  await expect(t).toContainText('dual injection (upper and lower extremities)');
  await expect(page.locator('.topic a[href*="anomalous"]')).toHaveCount(0);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'Antithrombotic therapy' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('§4.4.5 rec 12 (e201)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
