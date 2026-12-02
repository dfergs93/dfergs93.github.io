import { expect, test } from 'vitest';
import { bernoulli } from '../../../shared/calculators/bernoulli.ts';

test.each([
  [4.0, '64.0', '4.00 m/s ↔ 64.0 mmHg'],
  [4.2, '70.6', '4.20 m/s ↔ 70.6 mmHg'],
  [1.5, '9.0', '1.50 m/s ↔ 9.0 mmHg'],
])('a peak velocity of %d m/s fills the gradient with %s mmHg', (vmax, gradient, headline) => {
  expect(bernoulli.compute({ vmax }, 'vmax')).toEqual({ status: 'ok', headline, label: 'Peak gradient', note: MEAN, notes: [PROXIMAL], details: ['ΔP = 4v²'], fill: { gradient } });
});

// B3-bernoulli-03 (owner's rule: proposed fixes kept): 4v² is the peak gradient only.
const MEAN = 'The mean gradient is traced from the Doppler envelope; it can’t be worked out from one velocity.';
const PROXIMAL = 'With a proximal (LVOT) velocity over 1.5 m/s, or a peak velocity under 3.0 m/s, use ΔP = 4(Vmax² − Vproximal²) (ASE/EACVI 2017).';

test('the second field is the peak gradient', () => {
  expect(bernoulli.groups[0]!.fields.map((f) => f.label)).toEqual(['Peak velocity', 'Peak gradient']);
});

test('a converted gradient is labelled peak, with the mean-gradient line, either way round', () => {
  expect(bernoulli.compute({ gradient: 64 }, 'gradient')).toMatchObject({ label: 'Peak gradient', note: MEAN });
});

test.each([
  [64, '4.00'],
  [70.6, '4.20'],
  [0, '0.00'],
  [100, '5.00'],
])('a gradient of %d mmHg fills the velocity with %s m/s', (gradient, vmax) => {
  expect(bernoulli.compute({ gradient }, 'gradient')).toMatchObject({ status: 'ok', fill: { vmax } });
});

test('the field not just typed is ignored', () => {
  expect(bernoulli.compute({ vmax: 4, gradient: 999 }, 'vmax')).toMatchObject({ fill: { gradient: '64.0' } });
});

test.each([
  [{ vmax: 0 }, 'vmax'],
  [{ vmax: -1 }, 'vmax'],
  [{ vmax: undefined }, 'vmax'],
  [{ gradient: -1 }, 'gradient'],
  [{ gradient: undefined }, 'gradient'],
  [{ vmax: 4 }, undefined],
])('%o (changed %s) leaves the other field alone', (values, changed) => {
  expect(bernoulli.compute(values, changed)).toEqual({ status: 'incomplete', message: 'Enter a peak velocity or a peak gradient.' });
});

test('cites its source', () => {
  expect(bernoulli.citation).toEqual({
    full: 'Baumgartner H et al. Recommendations on the echocardiographic assessment of aortic valve stenosis: a focused update from the EACVI and ASE. J Am Soc Echocardiogr 2017;30:372–392.',
    short: 'Baumgartner et al., JASE 2017',
  });
  expect(bernoulli).toMatchObject({ id: 'bernoulli', title: 'Simplified Bernoulli', implements: 'none' });
});

// Parity with the old page's calculator on every conversion it was run on
// (docs/audit/batch-3/cases/bernoulli_old.results.md, 2026-11-27). The audit ruled its formula,
// guards and rounding correct (B3-bernoulli-02) and the module equal to it (B3-bernoulli-15).
// The valve page shows this same module in its Calculator section (plan 1e), so these hold there too.
const OLD_RUNS: [key: 'vmax' | 'gradient', typed: number, filled: string][] = [
  ['vmax', 4.2, '70.6'], ['vmax', 4, '64.0'], ['vmax', 3, '36.0'], ['vmax', 5, '100.0'], ['vmax', 2, '16.0'],
  ['vmax', 2.5, '25.0'], ['vmax', 3.9, '60.8'], ['vmax', 2.9, '33.6'], ['vmax', 3.99, '63.7'], ['vmax', 3.999, '64.0'],
  ['vmax', 4.01, '64.3'], ['vmax', 1.25, '6.3'], ['vmax', 0.1, '0.0'], ['vmax', 0.05, '0.0'], ['vmax', 10, '400.0'],
  ['vmax', 12, '576.0'],
  ['gradient', 70.6, '4.20'], ['gradient', 64, '4.00'], ['gradient', 36, '3.00'], ['gradient', 100, '5.00'],
  ['gradient', 16, '2.00'], ['gradient', 63.9, '4.00'], ['gradient', 35.9, '3.00'], ['gradient', 99.9, '5.00'],
  ['gradient', 64.1, '4.00'], ['gradient', 15.9, '1.99'], ['gradient', 0, '0.00'], ['gradient', 400, '10.00'],
  ['gradient', 500, '11.18'],
];

test('the old page was run on 29 conversions', () => expect(OLD_RUNS).toHaveLength(29));

test.each(OLD_RUNS)('old-page parity: %s = %d fills %s', (key, typed, filled) => {
  const other = key === 'vmax' ? 'gradient' : 'vmax';
  const out = bernoulli.compute({ [key]: typed }, key);
  expect(out).toMatchObject({ status: 'ok', label: 'Peak gradient', fill: { [other]: filled } });
  // The headline pairs the typed value with the filled one, as the old page's two boxes did.
  if (out.status === 'ok') expect(out.headline).toContain(key === 'vmax' ? `${typed.toFixed(2)} m/s` : `${filled} m/s`);
});

test.each([
  ['vmax', 0],
  ['vmax', -4],
  ['vmax', undefined],
  ['gradient', -1],
  ['gradient', undefined],
] as const)('old-page parity: %s = %s gives no result', (key, typed) => {
  expect(bernoulli.compute({ [key]: typed }, key)).toEqual({ status: 'incomplete', message: 'Enter a peak velocity or a peak gradient.' });
});

test('at a cut-off the headline shows the rounded velocity beside the typed gradient (known, B3-bernoulli-15)', () => {
  expect(bernoulli.compute({ gradient: 63.9 }, 'gradient')).toMatchObject({ headline: '4.00 m/s ↔ 63.9 mmHg', fill: { vmax: '4.00' } });
});
