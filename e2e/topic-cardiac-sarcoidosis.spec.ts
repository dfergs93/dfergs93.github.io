import { expect, test, type Page } from '@playwright/test';

// The Cardiac sarcoidosis page (AHA 2024 scientific statement): a new page written from the stage 2
// gap cardiac-sarcoidosis-by-cmr-lge-patterns-oedema-when-fdg-pet. No calculator and no Applies to
// (layout.json): Categories and Technique, each linking to the cardiomyopathy protocol page's
// section. HRS 2014 and JCS 2016 lines are attributed; CAR 2024 gives the referral line.

const URL = '/cardiac/cardiac-sarcoidosis/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the cardiac sarcoidosis page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cardiac sarcoidosis');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('AHA scientific statement 2024');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-05');
  expect(await sectionIds(page)).toEqual(['categories', 'technique', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Technique', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([
    /^Likelihood of cardiac sarcoidosis/,
    /^JCS 2016 criteria/,
    /^CMR result and the next test/,
    /^FDG-PET findings/,
    /^LGE/,
    /^Edema and disease activity/,
  ]);
  await expect(page.locator('#technique h3')).toHaveText([/^CMR/, /^JCS 2016/, /^FDG-PET preparation/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Cheng RK');
  await expect(page.locator('#source-2 .cite')).toContainText('Birnie DH');
  await expect(page.locator('#source-3 .cite')).toContainText('Terasaki F');
});

test('the AHA likelihood categories, with HRS 2014 attributed where it differs', async ({ page }) => {
  await page.goto(URL);
  const likelihood = page.locator('#categories table').nth(0);
  await expect(likelihood.locator('tbody tr td:first-child')).toHaveText([
    'Definite',
    'Highly probable',
    'Probable, with extracardiac sarcoidosis on histology',
    'Probable, without a histological or clinical diagnosis of extracardiac sarcoidosis',
    'Possible or low probability',
  ]);
  await expect(likelihood.locator('tbody tr').nth(3)).toContainText('CMR and FDG-PET findings both consistent with cardiac sarcoidosis');
  const cat = page.locator('#categories');
  await expect(cat).toContainText('Multimodality imaging by itself is insufficient to confirm the diagnosis.');
  await expect(cat).toContainText(
    'HRS 2014 differs: its clinical pathway (probable cardiac sarcoidosis) needs histologically diagnosed extracardiac sarcoidosis',
  );
  await expect(cat.locator('a', { hasText: 'Cardiomyopathy CMR protocol' })).toHaveAttribute('href', /cmr-cardiomyopathy\/#categories$/);
});

test('the JCS 2016 criteria are a table of their own, with isolated cardiac sarcoidosis', async ({ page }) => {
  await page.goto(URL);
  const jcs = page.locator('#categories table').nth(1);
  await expect(jcs.locator('tbody tr td:first-child')).toHaveText(['(a)', '(b)', '(c)', '(d)', '(e)']);
  await expect(jcs.locator('tbody tr').nth(4).locator('td').nth(1)).toHaveText('Delayed contrast enhancement of the myocardium (LGE) on gadolinium-enhanced MRI');
  await expect(jcs.locator('tbody tr').nth(2).locator('td').nth(1)).toContainText('LVEF < 50%');
  const cat = page.locator('#categories');
  await expect(cat).toContainText('Isolated cardiac sarcoidosis without myocardial histology: criterion (d) and at least 3 of the other major criteria.');
  await expect(cat).toContainText('no hilar or mediastinal nodes > 10 mm (short axis)');
});

test('the CMR result decides the next test, by AHA 2024 Figure 2, with CAR and HRS lines', async ({ page }) => {
  await page.goto(URL);
  const next = page.locator('#categories table').nth(2);
  await expect(next.locator('tbody tr td:first-child')).toHaveText(['Normal', 'Inconclusive', 'Consistent with cardiac sarcoidosis']);
  await expect(next.locator('tbody tr').nth(0).locator('td').nth(2)).toContainText('High clinical suspicion: cardiac FDG-PET');
  await expect(next.locator('tbody tr').nth(1).locator('td')).toHaveText(['Inconclusive', 'Nonspecific LGE', 'Cardiac FDG-PET']);
  await expect(next.locator('tbody tr').nth(2).locator('td').nth(2)).toContainText('Diagnosis by CMR alone: consider cardiac FDG-PET to guide treatment decisions');
  const cat = page.locator('#categories');
  await expect(cat).toContainText(
    'FDG-PET should also be done if a high pretest probability remains despite negative, nondiagnostic or equivocal CMR, or when CMR is contraindicated.',
  );
  await expect(cat).toContainText('CAR 2024, suspected cardiac sarcoidosis: FDG-PET-CT is recommended (strong).');
  await expect(cat).toContainText('HRS 2014: in that setting, CMR or FDG-PET is not recommended without an abnormality on initial screening (class III).');
});

test('LGE patterns and edema keep their sources and hedges', async ({ page }) => {
  await page.goto(URL);
  const lge = page.locator('#categories table').nth(3);
  await expect(lge.locator('tbody tr td:first-child')).toHaveText(['Pathology-frequent: seen in > 90% of cases', 'Pathology-rare: rare or absent']);
  await expect(lge.locator('tbody tr').nth(0).locator('td').nth(1)).toHaveText('LV subepicardial, septal, LV multifocal or RV free wall involvement');
  const cat = page.locator('#categories');
  await expect(cat).toContainText('No LGE pattern is sufficient for the diagnosis: even with pathology-frequent LGE, cardiac or extracardiac tissue confirmation may still be helpful.');
  await expect(cat).toContainText('No LGE does not fully exclude cardiac sarcoidosis: early involvement may come before LGE.');
  await expect(cat).toContainText('HRS 2014: many other patterns, even one typical of prior infarction, can also represent cardiac sarcoidosis.');
  await expect(cat).toContainText('JCS 2016: T2-weighted black-blood STIR shows edema (water retention) as high signal (grade B).');
  await expect(cat).toContainText('T2 prolongation on CMR is one of the findings that count');
});

test('technique links to the protocol and adds the sarcoidosis-specific lines', async ({ page }) => {
  await page.goto(URL);
  const tech = page.locator('#technique');
  await expect(tech.locator('a', { hasText: 'Cardiomyopathy CMR protocol' })).toHaveAttribute('href', /cmr-cardiomyopathy\/#technique$/);
  await expect(tech).toContainText('SCMR 2020, cardiac sarcoidosis: LV structure and function, advanced tissue characterization, LGE.');
  await expect(tech).toContainText('Edema: T2-weighted black-blood STIR, before contrast, in the short axis and the 2- and 4-chamber views; slices ≥ 10 mm.');
  await expect(tech).toContainText('a lipid-rich, carbohydrate-deprived (ketogenic) diet for at least 24 h before the scan');
  await expect(tech).toContainText('JCS 2016 differs: fast for 12 h, a low-carbohydrate meal (< 5 g carbohydrate), and heparin immediately before the scan (grade A).');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: 'Likelihood of cardiac sarcoidosis' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('Table 2 (e1205)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1161/CIR.0000000000001240');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
