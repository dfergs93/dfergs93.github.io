import { expect, test, type Page } from '@playwright/test';

// The Extracellular volume (ECV) page (SCMR/EACVI 2017 mapping consensus; bands local practice).
// Its calculator is the front page's ECV quick view shown in the Calculator section
// (notes/ecv.md §5: the module gives a number; the local bands it falls in are one table, in
// Categories), so the selectors are quick-calc.spec's.

const URL = '/cardiac/ecv/';
const WORKED = { hct: '42', pre_myo: '1000', pre_blood: '1600', post_myo: '450', post_blood: '300' };

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the ECV page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Extracellular volume (ECV)');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCMR/EACVI mapping consensus 2017 · bands: local practice');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['calculator', 'categories', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Calculator', 'Categories', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  // No Applies to section on this page (layout.json).
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Messroghli DR');
  await expect(page.locator('#source-5 .cite')).toContainText('Dorbala S');
});

test.describe('the calculator (the ECV quick view, on the page)', () => {
  const panel = (page: Page) => page.locator('#calculator .quick-calc');
  async function fill(page: Page, values: Record<string, string>) {
    for (const [name, value] of Object.entries(values)) await panel(page).locator(`input[name="${name}"]`).fill(value);
  }

  test('the hand-worked example gives 26.2%, Normal, with its line, the working and the source', async ({ page }) => {
    await page.goto(URL);
    await expect(panel(page).locator('.quick-message')).toHaveText('Enter all T1 values and hematocrit to calculate ECV.');
    await fill(page, WORKED);
    await expect(panel(page).locator('.quick-headline')).toHaveText('26.2%');
    await expect(panel(page).locator('.quick-label')).toHaveText('Normal');
    await expect(panel(page).locator('.quick-note')).toHaveText('ECV <30%: normal extracellular matrix');
    await expect(panel(page).locator('.quick-details')).toContainText('λ (partition coeff.): 0.451');
    await expect(panel(page).locator('.quick-source')).toHaveText('Formula: Messroghli et al., JCMR 2017 · Bands: local practice');
    // The page links nowhere else for the full calculator: it is the full page.
    await expect(panel(page).locator('.quick-full')).toHaveCount(0);
  });

  test('at the 30% edge the band follows the value as shown: 29.955% shows as 30.0%, Borderline', async ({ page }) => {
    await page.goto(URL);
    await fill(page, { hct: '38', pre_myo: '1000', pre_blood: '1600', post_myo: '423', post_blood: '290' });
    await expect(panel(page).locator('.quick-headline')).toHaveText('30.0%');
    await expect(panel(page).locator('.quick-label')).toHaveText('Borderline');
    await expect(panel(page).locator('.quick-note')).toHaveText('ECV 30–32%: borderline; correlate with clinical context');
  });

  test('above 40% the line names amyloid, scar and necrosis, not severe fibrosis', async ({ page }) => {
    await page.goto(URL);
    await fill(page, { hct: '30', pre_myo: '1100', pre_blood: '1700', post_myo: '350', post_blood: '300' });
    await expect(panel(page).locator('.quick-headline')).toHaveText('49.7%');
    await expect(panel(page).locator('.quick-label')).toHaveText('Markedly elevated');
    await expect(panel(page).locator('.quick-note')).toHaveText(
      'ECV >40%: markedly elevated; suggests amyloid (diffuse fibrosis rarely exceeds 40%); also seen over scar or necrosis',
    );
  });

  test('a fraction hematocrit and an ECV over 100% are refused, never banded', async ({ page }) => {
    await page.goto(URL);
    await fill(page, { ...WORKED, hct: '0.42' });
    await expect(panel(page).locator('.quick-message')).toHaveText('Enter hematocrit as a percentage (e.g. 42, not 0.42).');
    await expect(panel(page).locator('.quick-label')).toHaveCount(0);
    await fill(page, { hct: '42', post_myo: '0.45' });
    await expect(panel(page).locator('.quick-message')).toHaveText('Check the T1 values: this gives an ECV over 100%.');
    await expect(panel(page).locator('.quick-label')).toHaveCount(0);
  });

  test('junk in the address is not read: the module asks for values', async ({ page }) => {
    await page.goto(`${URL}?hct=abc`);
    await expect(panel(page).locator('input[name="hct"]')).toHaveValue('');
    await expect(panel(page).locator('.quick-message')).toHaveText('Enter all T1 values and hematocrit to calculate ECV.');
    await expect(panel(page).locator('.quick-headline')).toHaveCount(0);
  });

  test('Copy gives the hematocrit, all four T1 values and the ECV with its local band', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(URL);
    await fill(page, WORKED);
    await panel(page).locator('.quick-copy').click();
    await expect(panel(page).locator('.quick-copy')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      [
        'T1 Mapping / ECV:',
        '  Hematocrit: 42%',
        '  Pre-contrast T1: myocardium 1000 ms, blood pool 1600 ms',
        '  Post-contrast T1: myocardium 450 ms, blood pool 300 ms',
        '  ECV: 26.2% (Normal, local bands)',
      ].join('\n'),
    );
  });

  test('the page and the front page give the same number and band', async ({ page }) => {
    const edge = { hct: '44', pre_myo: '1050', pre_blood: '1700', post_myo: '300', post_blood: '255' };
    await page.goto(URL);
    await fill(page, edge);
    const onPage = [await panel(page).locator('.quick-headline').textContent(), await panel(page).locator('.quick-label').textContent()];
    expect(onPage).toEqual(['40.0%', 'Elevated']);
    await page.goto('/');
    const row = page.locator('#list-popular li.row[data-id="ecv"]');
    await row.locator('.calc-toggle').click();
    for (const [name, value] of Object.entries(edge)) await row.locator(`.quick-calc input[name="${name}"]`).fill(value);
    await expect(row.locator('.quick-headline')).toHaveText(onPage[0]!);
    await expect(row.locator('.quick-label')).toHaveText(onPage[1]!);
  });
});

test('the bands table is labelled local practice, with each edge in one row', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#categories h3').first()).toContainText('Local practice');
  const row = (label: string) => page.locator('#categories table tr', { hasText: label });
  await expect(page.locator('#categories table tbody tr')).toHaveCount(4);
  await expect(row('Borderline')).toContainText('30–32%');
  await expect(row('Markedly elevated')).toContainText('> 40%');
  await expect(row('Consistent with diffuse fibrosis or edema')).toContainText('> 32–40%');
  await expect(page.locator('#categories')).not.toContainText('severe fibrosis');
  // The old native T1 ranges are gone (B4-ecv-15); point-of-care hematocrit stays as local practice (B4-ecv-14).
  await expect(page.locator('#measurement')).not.toContainText('950');
  await expect(page.locator('#technique li', { hasText: 'point-of-care' })).toContainText('Local practice');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3').first().locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('SCMR/EACVI mapping 2017');
  await expect(pop).toContainText('p7: Reporting');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1186/s12968-017-0389-8');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('the technique link goes to the cardiac MRI technique page', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a', { hasText: 'Cardiac MRI technique' })).toHaveAttribute('href', /cardiac-mri-sequences|cardiac_mri/);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
