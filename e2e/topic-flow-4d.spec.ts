import { expect, test, type Page } from '@playwright/test';

// The Flow quantification page (4D flow CMR consensus 2023; SCMR 2024 congenital reporting). Its
// calculator is the flow-4d quick view shown in the Calculator section (notes/flow-4d.md §5: Qp:Qs,
// collateral flow and regurgitant fractions are numbers with no guideline table to light), so the
// selectors are quick-calc.spec's.

const URL = '/cardiac/flow-4d/';
const AT_OR_OVER = '1.5 or more: haemodynamically significant if sustained (ACC/AHA 2025; ESC 2020: over 1.5).';
const UNDER = 'Under 1.5: significant only with chamber enlargement distal to the shunt (ACC/AHA 2025).';
const HEART_RATE = 'Enter the heart rate: flows are per minute, regurgitant volumes per beat.';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Flow quantification page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Flow quantification (phase contrast and 4D flow)');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('4D flow CMR consensus');
  await expect(page.locator('.topic-meta')).toContainText('2023 · SCMR 2024 congenital reporting');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['calculator', 'categories', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Calculator', 'Categories', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  // No Applies to section on this page (layout.json).
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Bissell MM');
  await expect(page.locator('#source-2 .cite')).toContainText('Grosse-Wortmann L');
});

test.describe('the calculator (the flow-4d quick view, on the page)', () => {
  const panel = (page: Page) => page.locator('#calculator .quick-calc');
  const field = (page: Page, name: string) => panel(page).locator(`input[name="${name}"]`);
  const circulation = (page: Page, option: 'Two ventricles' | 'Fontan') =>
    panel(page).getByRole('group', { name: 'Circulation', exact: true }).getByRole('radio', { name: option, exact: true });
  async function fill(page: Page, values: Record<string, string>) {
    for (const [name, value] of Object.entries(values)) await field(page, name).fill(value);
  }

  test('two ventricles: RPA + LPA over the ascending aorta gives 1.40, named, against the ACC/AHA line', async ({ page }) => {
    await page.goto(URL);
    await expect(panel(page).locator('.quick-message')).toHaveText('Choose the circulation: two ventricles or Fontan.');
    // Vessel fields stay shut until a circulation is chosen.
    await expect(field(page, 'ao')).toBeDisabled();
    await circulation(page, 'Two ventricles').check();
    await expect(field(page, 'svc')).toBeDisabled();
    await fill(page, { ao: '5', rpa: '4', lpa: '3' });
    await expect(panel(page).locator('.quick-subject')).toHaveText('Two ventricles: Qp from RPA + LPA, Qs from the ascending aorta (ASD, PAPVC or VSD)');
    await expect(panel(page).locator('.quick-headline')).toHaveText('1.40');
    await expect(panel(page).locator('.quick-label')).toHaveText('Qp:Qs');
    await expect(panel(page).locator('.quick-note')).toHaveText(UNDER);
    await expect(panel(page).locator('.quick-details')).toContainText('RPA 57% · LPA 43%');
    await expect(panel(page).locator('.quick-source')).toHaveText('SCMR 2024 · ACC/AHA 2025 · ASE/SCMR 2017');
    // No band words or colours: the old page called this an L→R shunt.
    await expect(panel(page)).not.toContainText(/shunt\)|No shunt|R→L|L→R|asymmetric/);
    // The page links nowhere else for the full calculator: it is the full page.
    await expect(panel(page).locator('.quick-full')).toHaveCount(0);
  });

  test('exactly 1.5 is at the line (ACC/AHA ≥ 1.5); just under it never shows as 1.50', async ({ page }) => {
    await page.goto(URL);
    await circulation(page, 'Two ventricles').check();
    await fill(page, { ao: '4', mpa: '6' });
    await expect(panel(page).locator('.quick-subject')).toHaveText('Two ventricles: Qp from the main PA, Qs from the ascending aorta (ASD or PAPVC)');
    await expect(panel(page).locator('.quick-headline')).toHaveText('1.50');
    await expect(panel(page).locator('.quick-note')).toHaveText(AT_OR_OVER);
    await fill(page, { mpa: '5.99' });
    await expect(panel(page).locator('.quick-headline')).toHaveText('1.498');
    await expect(panel(page).locator('.quick-note')).toHaveText(UNDER);
  });

  test('Fontan: veins over cavae, collateral flow both ways, and a branch difference over 20% flagged', async ({ page }) => {
    await page.goto(URL);
    await circulation(page, 'Two ventricles').check();
    await fill(page, { mpa: '6' });
    await circulation(page, 'Fontan').check();
    // The main PA doesn't apply in a Fontan: shut and cleared.
    await expect(field(page, 'mpa')).toBeDisabled();
    await expect(field(page, 'mpa')).toHaveValue('');
    await fill(page, { ao: '4.8', svc: '1.5', ivc: '2.5', rpa: '2.8', lpa: '1.2', rpv: '2.7', lpv: '2.1' });
    await expect(panel(page).locator('.quick-subject')).toHaveText('Fontan: Qp from the pulmonary veins, Qs from SVC + IVC');
    await expect(panel(page).locator('.quick-headline')).toHaveText('1.20');
    await expect(panel(page).locator('.quick-note')).toHaveCount(0);
    const details = panel(page).locator('.quick-details');
    await expect(details).toContainText('Collateral flow, pulmonary veins − (RPA + LPA): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return');
    await expect(details).toContainText('Collateral flow, ascending aorta − (SVC + IVC): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return');
    await expect(details).toContainText('RPA and LPA differ by 40% of branch flow, over 20% (beyond 60:40): maldistribution in Fontan patients (Alsaied 2018).');
    await expect(details).not.toContainText(/avg|average/i);
  });

  test('Fontan: a branch difference of exactly 20% (60:40) is not flagged', async ({ page }) => {
    await page.goto(URL);
    await circulation(page, 'Fontan').check();
    await fill(page, { rpa: '3', lpa: '2' });
    await expect(panel(page).locator('.quick-headline')).toHaveText('60% : 40%');
    await expect(panel(page).locator('.quick-details')).not.toContainText('maldistribution');
    await fill(page, { rpa: '3.01', lpa: '1.99' });
    await expect(panel(page).locator('.quick-details')).toContainText('RPA 60.2% · LPA 39.8% (difference over 20%)');
  });

  test('junk in the address is not read: the module asks for the circulation', async ({ page }) => {
    await page.goto(`${URL}?circ=biv&ao=abc`);
    await expect(field(page, 'ao')).toHaveValue('');
    await expect(panel(page).locator('.quick-message')).toHaveText('Choose the circulation: two ventricles or Fontan.');
    await expect(panel(page).locator('.quick-headline')).toHaveCount(0);
  });

  test('a zero aortic flow is refused; regurgitation asks for the heart rate and never shows NaN', async ({ page }) => {
    await page.goto(URL);
    await circulation(page, 'Two ventricles').check();
    await fill(page, { ao: '0', mpa: '5' });
    await expect(panel(page).locator('.quick-message')).toHaveText('Ascending aorta flow must be more than 0 L/min.');
    await fill(page, { mpa: '', ao: '4.2', ar: '30' });
    await expect(panel(page).locator('.quick-message')).toHaveText(HEART_RATE);
    await fill(page, { hr: '60' });
    await expect(panel(page).locator('.quick-headline')).toHaveText('30%');
    await expect(panel(page).locator('.quick-label')).toHaveText('Aortic RF');
    await expect(panel(page)).not.toContainText('NaN');
  });

  test('the notes under it say which lesions the vessels fit and where the grades are', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('#calculator li')).toContainText([
      'These give Qp:Qs for an ASD or PAPVC (either Qp) or a VSD (RPA + LPA only). A duct or a combined shunt needs other vessels (Measurement).',
    ]);
    await expect(page.locator('#calculator li', { hasText: 'Fractions are not graded here' }).locator('a')).toHaveAttribute('href', /valve-grading/);
  });
});

test('Categories: significant at a sustained Qp:Qs ≥ 1.5 (ACC/AHA 2025); ESC 2020 differs', async ({ page }) => {
  await page.goto(URL);
  const row = page.locator('#categories tr', { has: page.locator('td', { hasText: /^Haemodynamically significant$/ }) });
  await expect(row).toContainText('sustained Qp:Qs ≥ 1.5');
  await expect(page.locator('#categories li')).toContainText(['ESC 2020 differs: a significant left-to-right shunt is Qp:Qs > 1.5 (its ASD, VSD and duct recommendations).']);
});

test('Measurement: Qp and Qs by lesion, as SCMR 2024 Table 3 gives them', async ({ page }) => {
  await page.goto(URL);
  const row = (lesion: RegExp) => page.locator('#measurement tr', { has: page.locator('td', { hasText: lesion }) });
  await expect(row(/^VSD$/)).not.toContainText('main PA');
  await expect(row(/^Duct \(PDA\)$/)).toContainText('RPA + LPA distal to the duct');
  await expect(row(/^Duct \(PDA\)$/)).toContainText('RPA + LPA proximal to the duct');
  await expect(page.locator('#measurement li')).toContainText(['Without congenital heart disease, RPA:LPA ≈ 55:45 (Alsaied 2018, from earlier studies).']);
});

test('Technique: the local-practice plane is labelled, and the 4D flow VENC table is the 2023 update’s', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique li')).toContainText(['Local practice: 1–2 cm from the valve.']);
  const venc = (label: RegExp) => page.locator('#technique tr', { has: page.locator('td', { hasText: label }) });
  await expect(venc(/^Aorta and pulmonary artery$/)).toContainText('150');
  await expect(venc(/^Stenosis suspected/)).toContainText('Consider 250');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await expect(ref.locator('.ref-mark')).toHaveText('5');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA ACHD 2025');
  await expect(pop).toContainText('Table 5'); // the pop-up keeps the label up to its first comma
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
