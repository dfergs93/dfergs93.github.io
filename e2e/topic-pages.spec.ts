import { expect, test } from '@playwright/test';

// Every topic page, whatever its calculator (final review of plan 1a-ii).
const PAGES = ['fleischner', 'li-rads', 'adrenal', 'bosniak', 'renal-mass', 'pi-rads', 'ti-rads', 'breast-biopsy', 'o-rads', 'obstetric-ultrasound', 'breast-screening', 'thoracic-aortic-aneurysm'];
// Cardiac pages live under /cardiac/ (plan 1e).
const CARDIAC = ['cardiac-ct-ccta', 'ct-after-transcatheter-valves', 'tavr-ct', 'tmvr-ct', 'ttvr-ct', 'tpvr-ct', 'laao-ct', 'laao-follow-up-ct', 'valve-grading', 'cardiac-mri-sequences', 'cmr-stress-perfusion', 'cmr-masses', 'ecv', 'flow-4d', 'cmr-cardiomyopathy', 'myocarditis', 'hypertrophic-cardiomyopathy', 'cardiac-amyloidosis', 'cardiac-iron-overload', 'cardiac-sarcoidosis', 'chd-overview', 'anomalous-pulmonary-veins', 'cmr-congenital-4d-flow', 'shunt-closure', 'asd', 'vsd', 'avsd', 'tof', 'tga', 'cctga', 'dorv', 'fontan', 'coarctation', 'ebstein'];

for (const width of [1280, 768]) {
  for (const id of [...PAGES, ...CARDIAC]) {
    test(`${id}: no horizontal scroll at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${CARDIAC.includes(id) ? 'cardiac' : 'guidelines'}/${id}/`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }
}

for (const id of ['adrenal', 'bosniak']) {
  test(`${id}: a choice the flowchart asks is drawn once, as its branches`, async ({ page }) => {
    await page.goto(`/guidelines/${id}/`);
    const twice = await page.evaluate(() => {
      const asked = new Set([...document.querySelectorAll<HTMLElement>('.flow-branch[data-set]')].map((b) => b.dataset.set!));
      return [...document.querySelectorAll<HTMLElement>('.chart-fields [data-set]')].map((b) => b.dataset.set!).filter((k) => asked.has(k));
    });
    expect(twice).toEqual([]);
  });
}

for (const theme of ['dark', 'light']) {
  test(`dimmed flow questions stay readable in ${theme} (at least 4.5:1)`, async ({ page }) => {
    await page.goto('/guidelines/bosniak/');
    if (theme === 'light') await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.locator('.chart-flow button.flow-branch').first().click();
    await expect(page.locator('.chart-flow .off').first()).toBeVisible();
    await page.waitForTimeout(400);
    const worst = await page.evaluate(() => {
      const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
      const backdrop = (el: Element | null): number[] => {
        for (; el; el = el.parentElement) {
          const v = rgb(getComputedStyle(el).backgroundColor);
          if (v.length < 4 || v[3]! > 0) return v.slice(0, 3);
        }
        return [0, 0, 0];
      };
      // What the eye sees: the text colour blended over its backdrop by every opacity above it.
      const alpha = (el: Element | null) => {
        let a = 1;
        for (; el; el = el.parentElement) a *= Number(getComputedStyle(el).opacity);
        return a;
      };
      const lum = ([r, g, b]: number[]) =>
        [r!, g!, b!].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0);
      let min = Infinity;
      for (const el of document.querySelectorAll<HTMLElement>('.chart-flow .off .flow-q, .chart-flow .off .flow-label, .chart-flow .flow-end.off')) {
        const bg = backdrop(el);
        const a = alpha(el);
        const fg = rgb(getComputedStyle(el).color).slice(0, 3).map((c, i) => c * a + bg[i]! * (1 - a));
        const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
        min = Math.min(min, (hi! + 0.05) / (lo! + 0.05));
      }
      return min;
    });
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
}
