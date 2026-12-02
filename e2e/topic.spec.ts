import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/fleischner/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Fleischner page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Incidental pulmonary nodules');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Chest');
  await expect(page.locator('.topic-meta')).toContainText('Fleischner Society 2017');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-01');
  expect(await sectionIds(page)).toEqual(['applies-to', 'calculator', 'categories', 'measurement', 'differs', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Calculator', 'Categories', 'Measurement', 'Other guidelines differ', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-not li')).toHaveText([/Lung cancer screening CT/, 'Known primary cancer', 'Immunosuppression', 'Under 35']);
  await expect(page.locator('#source-1 .cite')).toContainText('MacMahon H');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('Fleischner 2017');
  await expect(pop).toContainText('journal p239: Risk Estimation and Tobacco');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1148/radiol.2017161659');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('an online PDF source opens at its page', async ({ page }) => {
  await page.goto(URL);
  const pop = page.locator('#differs [data-ref] .ref-pop');
  await page.locator('#differs .ref-mark').click();
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', /Lung-Screening-Standards-Protocols\.pdf#page=15$/);
  await expect(page.locator('#differs .ref-mark')).toHaveText('2');
});

test('reference pop-up stays on screen at 320 px and closes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  for (const ref of await page.locator('[data-ref]').all()) {
    await ref.locator('.ref-mark').click();
    const box = (await ref.locator('.ref-pop').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await page.locator('h1').click();
    await expect(ref.locator('.ref-pop')).toBeHidden();
  }
});

test('a hover-opened pop-up stays open while the pointer moves to its Open link (final review)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'phone', 'hover is a desktop pointer');
  await page.goto(URL);
  const ref = page.locator('#differs [data-ref]');
  await ref.scrollIntoViewIfNeeded();
  const mark = (await ref.locator('.ref-mark').boundingBox())!;
  await page.mouse.move(mark.x + mark.width / 2, mark.y + mark.height / 2);
  const open = ref.locator('.ref-pop a', { hasText: 'Open' });
  await expect(open).toBeVisible();
  const target = (await open.boundingBox())!;
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 12 });
  await page.waitForTimeout(250);
  await expect(open).toBeVisible();
});

test('sub-tables and notes name their own sources; marker labels stay short (final review)', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#calculator h3 [data-ref]')).toHaveCount(2);
  for (const label of await page.locator('.ref-mark').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''))) {
    expect(label.length).toBeLessThanOrEqual(60);
  }
});

test('references stay short: one line per place in a pop-up, no list of places under a source (owner, 2026-12-01)', async ({ page }) => {
  await page.goto(URL);
  await page.locator('#calculator > h2 .ref-mark').click();
  const pop = page.locator('#calculator > h2 .ref-pop');
  await expect(pop.locator('.ref-place')).toHaveText(['journal p230: Table', 'journal p237: Recommendation 4', 'journal p231: Figure 2; Figure 1']);
  // A journal article has one address: one Open link, not one per line.
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(page.locator('#sources .places')).toHaveCount(0);
  // Each source is its citation and its link, nothing under them.
  for (const li of await page.locator('#sources li').all()) await expect(li.locator(':scope > *')).toHaveCount(2);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('headings step down clearly: title, section, sub-heading, text (owner, 2026-12-01)', async ({ page }) => {
  await page.goto(URL);
  const size = (sel: string) => page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const [h1, h2, h3, text] = [await size('.topic-head h1'), await size('#calculator > h2'), await size('#calculator > h3'), await size('#measurement li')];
  // Each step at least 1.2 times the next, as on the old guidelines site (32 / 25 / 20 / 16 px).
  expect(h1 / h2).toBeGreaterThanOrEqual(1.2);
  expect(h2 / h3).toBeGreaterThanOrEqual(1.2);
  expect(h3 / text).toBeGreaterThanOrEqual(1.2);
  // Sub-headings read as headings: as written, in the text colour, not small grey capitals.
  for (const sel of ['#calculator > h3', '.scope-use h3']) {
    const s = await page.locator(sel).first().evaluate((el) => ({ transform: getComputedStyle(el).textTransform, size: parseFloat(getComputedStyle(el).fontSize) }));
    expect(s.transform).toBe('none');
    expect(s.size).toBe(h3);
  }
  const ink = await page.evaluate(() => getComputedStyle(document.body).color);
  await expect(page.locator('#calculator > h3').first()).toHaveCSS('color', ink);
  // Room above a sub-heading: Notes clears the result panel, the partial-CT heading the notes.
  const gapAbove = (sel: string) =>
    page.locator(sel).evaluate((el) => el.getBoundingClientRect().top - el.previousElementSibling!.getBoundingClientRect().bottom);
  expect(await gapAbove('#calculator > h3:nth-of-type(1)')).toBeGreaterThanOrEqual(20);
  expect(await gapAbove('#calculator > h3:nth-of-type(2)')).toBeGreaterThanOrEqual(20);
});

test.describe('the calculator', () => {
  const calc = (page: Page) => page.locator('.chart-calc');
  const button = (page: Page, key: string, value: string) => calc(page).locator(`button[data-set="${key}"][data-val="${value}"]`);
  const cell = (page: Page, table: string, row: string, column: string) =>
    calc(page).locator(`.cell[data-table="${table}"][data-row="${row}"][data-column="${column}"]`);
  const headline = (page: Page) => calc(page).locator('.chart-result .headline');
  const size = (page: Page) => calc(page).locator('input[name="size"]');

  test('the table is the calculator', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'type', 'solid').click();
    await button(page, 'count', 'single').click();
    await button(page, 'risk', 'high').click();
    await size(page).fill('7');
    await expect(cell(page, 'solid', 'single-high', '6-8')).toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.hit')).toHaveCount(1);
    await expect(headline(page)).toHaveText('CT at 6–12 months, then CT at 18–24 months');
    await expect(calc(page).locator('.chart-result .subject')).toHaveText('Single solid nodule, 7 mm, high risk');
  });

  test('a typed size overrides a tapped column', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'type', 'solid').click();
    await cell(page, 'solid', 'multiple-low', 'gt8').click();
    await expect(size(page)).toHaveValue('');
    await expect(headline(page)).toHaveText('CT at 3–6 months, then consider CT at 18–24 months');
    await expect(calc(page).locator('.chart-result .copy')).toBeDisabled();
    await expect(cell(page, 'solid', 'multiple-low', 'gt8')).toHaveClass(/\bhit\b/);
    await size(page).fill('7');
    await expect(cell(page, 'solid', 'multiple-low', '6-8')).toHaveClass(/\bhit\b/);
    await expect(cell(page, 'solid', 'multiple-low', 'gt8')).not.toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.chart-result .copy')).toBeEnabled();
  });

  test('a part-solid nodule lights the band its solid part falls in', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'type', 'part-solid').click();
    await button(page, 'count', 'single').click();
    await size(page).fill('12');
    await calc(page).locator('input[name="solid"]').fill('7');
    await expect(calc(page).locator('.band[data-band="c-6-8"]')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('Consider CT at 3–6 months; if it persists, highly suspicious');
  });

  test('benign stays no follow-up until cleared', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'benign', 'calcified').click();
    await expect(headline(page)).toHaveText('No follow-up');
    await expect(calc(page).locator('.chart-tables')).toHaveClass(/\bis-dim\b/);
    await button(page, 'type', 'part-solid').click();
    await expect(headline(page)).toHaveText('No follow-up');
    await button(page, 'benign', 'calcified').click();
    await expect(button(page, 'benign', 'calcified')).toHaveAttribute('aria-pressed', 'false');
    await expect(calc(page).locator('.chart-tables')).not.toHaveClass(/\bis-dim\b/);
    await expect(headline(page)).toHaveText('Still needed: number, average diameter.');
  });

  test('a tapped band is read even when the nodule size is typed (final review)', async ({ page }) => {
    await page.goto(`${URL}?type=part-solid&count=single&size=10&solid=3`);
    await expect(calc(page).locator('.band[data-band="c-lt6"]')).toHaveClass(/\bhit\b/);
    await calc(page).locator('.band[data-band="c-gt8"]').click();
    await expect(calc(page).locator('.band[data-band="c-gt8"]')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('PET/CT, biopsy or resection');
    await expect(calc(page).locator('input[name="solid"]')).toHaveValue('');
    await expect(calc(page).locator('.chart-result .copy')).toBeDisabled();
  });

  test('a tapped band stays lit when its solid part is typed (final review)', async ({ page }) => {
    await page.goto(URL);
    await button(page, 'type', 'part-solid').click();
    await calc(page).locator('.band[data-band="c-6-8"]').click();
    await expect(calc(page).locator('.band[data-band="c-6-8"]')).toHaveClass(/\bhit\b/);
    await calc(page).locator('input[name="solid"]').fill('7');
    await expect(calc(page).locator('.band[data-band="c-6-8"]')).toHaveClass(/\bhit\b/);
    await expect(headline(page)).toHaveText('Consider CT at 3–6 months; if it persists, highly suspicious');
    await size(page).fill('12');
    await expect(calc(page).locator('.band[data-band="c-6-8"]')).toHaveClass(/\bhit\b/);
    await expect(calc(page).locator('.chart-result .copy')).toBeEnabled();
  });

  for (const theme of ['dark', 'light']) {
    test(`the lit cell and band are readable in ${theme} (at least 4.5:1; final review)`, async ({ page }) => {
      await page.goto(`${URL}?type=part-solid&count=single&size=12&solid=7`);
      if (theme === 'light') await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
      await expect(calc(page).locator('.band.hit')).toHaveCount(1);
      // Colours ease for 120 ms (base.css); read them once settled.
      await page.waitForTimeout(400);
      const ratios = await page.evaluate(() => {
        const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
        // The first background that isn't transparent, from the element up.
        const backdrop = (el: Element | null): string => {
          for (; el; el = el.parentElement) {
            const c = getComputedStyle(el).backgroundColor;
            const v = rgb(c);
            if (v.length < 4 || v[3]! > 0) return c;
          }
          return 'rgb(0, 0, 0)';
        };
        const lum = ([r, g, b]: number[]) =>
          [r!, g!, b!].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
        const ratio = (fg: string, bg: string) => {
          const [a, b] = [lum(rgb(fg)), lum(rgb(bg))].sort((x, y) => y - x);
          return (a! + 0.05) / (b! + 0.05);
        };
        const band = document.querySelector<HTMLElement>('.band.hit')!;
        const bg = backdrop(band);
        return [ratio(getComputedStyle(band).color, bg), ratio(getComputedStyle(band.querySelector('b')!).color, bg)];
      });
      for (const r of ratios) expect(r).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('address prefill fills the calculator', async ({ page }) => {
    await page.goto(`${URL}?type=solid&count=single&risk=high&size=7`);
    await expect(size(page)).toHaveValue('7');
    await expect(button(page, 'risk', 'high')).toHaveAttribute('aria-pressed', 'true');
    await expect(cell(page, 'solid', 'single-high', '6-8')).toHaveClass(/\bhit\b/);
  });

  test("address prefill ignores unknown values and shows the module's message", async ({ page }) => {
    await page.goto(`${URL}?type=foo&size=abc`);
    await expect(headline(page)).toHaveText('Still needed: nodule type, number, average diameter.');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
    await page.goto(`${URL}?type=solid&count=single&risk=low&size=0.7`);
    await expect(headline(page)).toHaveText('Enter the size in millimetres (e.g. 7, not 0.7).');
    await expect(calc(page).locator('.hit')).toHaveCount(0);
  });

  test('Copy puts the report line on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${URL}?type=solid&count=single&risk=low&size=7`);
    await calc(page).locator('.chart-result .copy').click();
    await expect(calc(page).locator('.chart-result .copied')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'Fleischner 2017 (single solid nodule, 7 mm average diameter, low risk): CT at 6–12 months, then consider CT at 18–24 months.',
    );
  });

  test('no horizontal scroll at 320 px with the calculator in use', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${URL}?type=part-solid&count=single&size=12&solid=4`);
    await expect(calc(page).locator('.band.hit')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the tables show and markers link to Sources', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.chart-table[data-table="solid"]')).toBeVisible();
    await expect(page.locator('.chart-table[data-table="subsolid"]')).toBeVisible();
    await expect(page.locator('.chart-controls')).toBeHidden();
    await expect(page.locator('.chart-result')).toBeHidden();
    await expect(page.locator('.ref-mark').first()).toHaveAttribute('href', '#source-1');
  });
});
