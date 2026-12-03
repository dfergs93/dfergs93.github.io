import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/cmr-stress-perfusion/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the stress perfusion page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stress perfusion CMR');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCMR CMR protocols 2020 · regadenoson and adenosine labels');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveCount(5);
  await expect(page.locator('.scope-not li')).toHaveText([/^Chronic coronary disease without a change in clinical or functional status on optimized GDMT/]);
  await expect(page.locator('#applies-to')).toContainText('ESC 2024 differs: it selects by pre-test likelihood.');
  await expect(page.locator('#applies-to')).not.toContainText('pre/post revascularization');
  await expect(page.locator('#reporting h3')).toHaveText([
    /^Defect or dark-banding artifact/,
    /^Pitfall: balanced ischemia/,
    /^Coronary territories/,
    /^Perfusion and LGE together/,
    /^LGE transmurality and recovery of function/,
  ]);
  await expect(page.locator('#technique h3')).toHaveText([
    /^Stress agents/,
    /^Is the stress adequate\?/,
    /^Contraindications and warnings/,
    /^Dobutamine and atropine contraindications/,
    /^Before the scan/,
    /^Reversal and emergency drugs/,
    /^Protocol/,
    /^Perfusion acquisition/,
    /^Contrast/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Kramer CM');
  await expect(page.locator('#source-2 .cite')).toContainText('LEXISCAN (regadenoson)');
  await expect(page.locator('#source-3 .cite')).toContainText('ADENOSCAN (adenosine)');
});

test('each stress agent has its own dose and contrast timing, with the label beside SCMR', async ({ page }) => {
  await page.goto(URL);
  const agents = page.locator('#technique table').nth(0);
  const row = (agent: string) => agents.locator('tbody tr', { hasText: agent }).locator('td');
  await expect(row('Adenosine').nth(1)).toHaveText('140 µg/kg/min for 2–4 min');
  await expect(row('Adenosine').nth(2)).toHaveText('Contrast in the last minute of the infusion');
  await expect(row('Adenosine').nth(3)).toContainText('for 6 min (total 0.84 mg/kg)');
  await expect(row('Regadenoson').nth(2)).toHaveText('Contrast about 45–60 s after the injection');
  await expect(row('Regadenoson').nth(3)).toHaveText('5 mL (0.4 mg) IV within 10 s, then a 5 mL saline flush at once');
  await expect(row('Dobutamine').nth(1)).toContainText('85% × (220 − age)');
  await expect(page.locator('#technique')).not.toContainText('4–6 min');
  await expect(page.locator('#technique')).toContainText('consider an increase up to 210 µg/kg/min, depending on institutional and local norms (SCMR 2020)');
});

test('asthma: adenosine is contraindicated, regadenoson carries a warning, and SCMR differs', async ({ page }) => {
  await page.goto(URL);
  const cells = page.locator('#technique table').nth(1).locator('tbody tr', { hasText: 'Bronchospasm' }).locator('td');
  await expect(cells.nth(1)).toContainText('Contraindicated: known or suspected bronchoconstrictive or bronchospastic lung disease (e.g. asthma)');
  await expect(cells.nth(2)).toContainText('A warning, not a contraindication');
  await expect(cells.nth(3)).toHaveText('Contraindication: active bronchoconstrictive or bronchospastic disease with regular use of inhalers');
  const sinus = page.locator('#technique table').nth(1).locator('tbody tr', { hasText: 'Sinus node' }).locator('td');
  await expect(sinus.nth(3)).toHaveText('Contraindication: sinus bradycardia < 40 bpm');
  await expect(page.locator('#technique')).not.toContainText('severe asthma');
});

test('hold times follow the labels: 12 h of no caffeine and 2 days of no dipyridamole before regadenoson', async ({ page }) => {
  await page.goto(URL);
  const prep = page.locator('#technique table').nth(3);
  const caffeine = prep.locator('tbody tr', { hasText: 'Caffeine' }).locator('td');
  await expect(caffeine.nth(2)).toContainText('None for at least 12 h before');
  await expect(caffeine.nth(3)).toContainText('chocolate');
  const dipy = prep.locator('tbody tr', { hasText: 'Dipyridamole' }).locator('td');
  await expect(dipy.nth(1)).toContainText('at least five half-lives');
  await expect(dipy.nth(2)).toHaveText('At least 2 days, when possible');
  await expect(dipy.nth(3)).toHaveText('Optimally 12–24 h');
  await expect(page.locator('#technique')).not.toContainText('day of scan');
});

test('reversal gives the label dose of aminophylline and SCMR’s caution', async ({ page }) => {
  await page.goto(URL);
  const reversal = page.locator('#technique table').nth(4);
  await expect(reversal.locator('tbody tr').nth(0)).toContainText('50–250 mg by slow IV injection (50–100 mg over 30–60 s)');
  await expect(reversal.locator('tbody tr').nth(2)).toContainText('aminophylline is arrhythmogenic, so use it with caution');
  await expect(page.locator('#technique')).toContainText('Immediately at hand (SCMR): a β-blocker (e.g. esmolol or metoprolol), nitroglycerin, aminophylline, bronchodilators, oxygen.');
});

test('the protocol runs stress before rest and times LGE after the second injection', async ({ page }) => {
  await page.goto(URL);
  const protocol = page.locator('#technique table').nth(5);
  await expect(protocol.locator('tbody tr td:nth-child(2)')).toHaveText([
    'Scouts: transaxial, coronal, sagittal',
    'Cines: LV structure and function',
    'Stress perfusion',
    'Rest perfusion (optional)',
    'LGE',
  ]);
  await expect(protocol.locator('tbody tr').nth(3)).toContainText('At least 10 min after stress');
  await expect(protocol.locator('tbody tr').nth(4)).toContainText('about 5 min after the second injection');
  await expect(page.locator('#technique')).toContainText('Dark-blood HASTE, axial, for morphology. Local practice');
  await expect(page.locator('#technique')).not.toContainText('long axis perfusion');
  const contrast = page.locator('#technique table').nth(6);
  await expect(contrast.locator('tbody tr', { hasText: 'Whole study' })).toContainText('0.1–0.2 mmol/kg, including any LGE top-up');
});

test('reporting separates a true defect from dark banding and drops the old rules', async ({ page }) => {
  await page.goto(URL);
  const banding = page.locator('#reporting table').nth(0);
  await expect(banding.locator('tbody tr', { hasText: 'Width' }).locator('td')).toHaveText(['Width', 'More than 2 pixels', 'About 1 pixel']);
  const territories = page.locator('#reporting table').nth(1);
  await expect(territories.locator('tbody tr td:first-child')).toHaveText(['LAD', 'RCA, when it is dominant', 'LCx (generally)']);
  await expect(page.locator('#reporting')).not.toContainText('limited to 1 slice');
  await expect(page.locator('#reporting')).not.toContainText('candidate for revascularization');
  await expect(page.locator('#reporting')).not.toContainText('Septal perforators');
  const kim = page.locator('#reporting table').nth(3);
  await expect(kim.locator('tbody tr').nth(3).locator('td')).toHaveText(['51–75%', '10% (13 of 124)']);
});

test('a marker opens its pop-up with the label section, at its PDF page, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#technique h3', { hasText: 'Reversal and emergency drugs' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('2');
  await expect(pop).toContainText('p9: §10 Overdosage');
  await expect(pop.getByRole('link', { name: 'Open' }).nth(1)).toHaveAttribute('href', /022161s015lbl\.pdf#page=9$/);
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
