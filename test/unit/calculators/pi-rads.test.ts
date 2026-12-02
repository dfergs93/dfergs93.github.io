import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { chartTarget } from '../../../shared/calculators/chart.ts';
import { BIOPSY, piRads } from '../../../shared/calculators/pi-rads.ts';
import type { ChartTables, Choices, Outcome, Values } from '../../../shared/calculators/types.ts';

const run = (choices: Choices, values: Values = {}): Outcome => piRads.compute(values, undefined, choices);
const ok = (out: Outcome) => {
  if (out.status !== 'ok') throw new Error(`expected advice, got ${out.status}: ${out.message}`);
  return out;
};
const category = (choices: Choices, values: Values = {}) => ok(run(choices, values)).headline;
const fields = piRads.groups.flatMap((g) => g.fields);
const s = (n: number) => `s${n}`;

// PI-RADS v2.1 (ACR 2019), Section III, "PI-RADS Assessment", p11 (PDF p18), by hand:
//
// Peripheral zone: DWI decides; DCE + raises DWI 3 to 4.
//   DWI   1  2  3       4  5
//   PI-RADS 1  2  3 (DCE −) / 4 (DCE +)  4  5
//
// Transition zone: T2W decides.
//   T2W 1: 1 (any DWI)
//   T2W 2: DWI ≤ 3 → 2; DWI ≥ 4 → 3
//   T2W 3: DWI ≤ 4 → 3; DWI 5 → 4
//   T2W 4: 4; T2W 5: 5
//
// "Assessment Without Adequate DWI" (p16, PDF p23), either zone: T2W decides; T2W 3 with
// DCE + → 4, with DCE − → 3. "Without Adequate DCE": peripheral zone by DWI alone; transition
// zone as its table. Both inadequate: staging only (no category).
const PZ: Record<number, [number, number, number]> = {
  // DWI: [DCE −, DCE +, DCE X]
  1: [1, 1, 1],
  2: [2, 2, 2],
  3: [3, 4, 3],
  4: [4, 4, 4],
  5: [5, 5, 5],
};
const TZ: Record<number, [number, number, number, number, number]> = {
  // T2W: [DWI 1, 2, 3, 4, 5]
  1: [1, 1, 1, 1, 1],
  2: [2, 2, 2, 3, 3],
  3: [3, 3, 3, 3, 4],
  4: [4, 4, 4, 4, 4],
  5: [5, 5, 5, 5, 5],
};
const NO_DWI: Record<number, [number, number]> = {
  // T2W: [DCE −, DCE +]
  1: [1, 1],
  2: [2, 2],
  3: [3, 4],
  4: [4, 4],
  5: [5, 5],
};

type AuditCase = { id: string; inputs: { zone: string; dwi_score: string; t2wi_score: string; dce_positive: string }; expected: { category: string } };
const CASES: AuditCase[] = JSON.parse(readFileSync('docs/audit/batch-2/cases/pirads.json', 'utf8')).cases;

const fromAuditCase = (c: AuditCase): Choices => ({
  zone: c.inputs.zone === 'peripheral' ? 'pz' : 'tz',
  t2: s(Number(c.inputs.t2wi_score)),
  dwi: s(Number(c.inputs.dwi_score)),
  dce: c.inputs.dce_positive === 'yes' ? 'pos' : 'neg',
});

describe('PI-RADS v2.1', () => {
  test("the audit's 20 cases give the v2.1 category", () => {
    expect(CASES).toHaveLength(20);
    // Two cases were run to show which version the old calculator followed; their expected
    // value is v2's. v2.1 gives 3 for T2W 2 with DWI 4 (the v2.1 change), 3 for T2W 3 with DWI 4.
    const V21: Record<string, string> = { 'v2-tz-t2w2-dwi4': '3' };
    for (const c of CASES) {
      expect(category(fromAuditCase(c)), c.id).toBe(`PI-RADS ${V21[c.id] ?? c.expected.category}`);
    }
  });

  test('peripheral zone: the table by hand (DWI × DCE)', () => {
    for (const [d, row] of Object.entries(PZ)) {
      (['neg', 'pos', 'x'] as const).forEach((dce, i) => {
        expect(category({ zone: 'pz', dwi: s(Number(d)), dce }), `DWI ${d}, DCE ${dce}`).toBe(`PI-RADS ${row[i]}`);
      });
    }
  });

  test('transition zone: the table by hand (T2W × DWI), with any DCE or none', () => {
    for (const [t, row] of Object.entries(TZ)) {
      row.forEach((want, i) => {
        for (const dce of [undefined, 'neg', 'pos', 'x']) {
          expect(category({ zone: 'tz', t2: s(Number(t)), dwi: s(i + 1), dce }), `T2W ${t}, DWI ${i + 1}, DCE ${dce}`).toBe(`PI-RADS ${want}`);
        }
      });
    }
  });

  test('without adequate DWI: either zone, T2W × DCE', () => {
    for (const zone of ['pz', 'tz']) {
      for (const [t, row] of Object.entries(NO_DWI)) {
        (['neg', 'pos'] as const).forEach((dce, i) => {
          expect(category({ zone, t2: s(Number(t)), dwi: 'x', dce }), `${zone} T2W ${t}, DCE ${dce}`).toBe(`PI-RADS ${row[i]}`);
        });
      }
    }
  });

  test('every edge of the upgrades, both sides (B2-pi-rads-04, -14, -17, -18)', () => {
    // Peripheral zone: only DWI 3 moves, and only with a positive DCE.
    expect(category({ zone: 'pz', dwi: 's2', dce: 'pos' })).toBe('PI-RADS 2');
    expect(category({ zone: 'pz', dwi: 's3', dce: 'neg' })).toBe('PI-RADS 3');
    expect(category({ zone: 'pz', dwi: 's3', dce: 'pos' })).toBe('PI-RADS 4');
    expect(category({ zone: 'pz', dwi: 's4', dce: 'pos' })).toBe('PI-RADS 4');
    // Transition zone T2W 2: DWI 3 stays 2, DWI 4 is 3.
    expect(category({ zone: 'tz', t2: 's2', dwi: 's3' })).toBe('PI-RADS 2');
    expect(category({ zone: 'tz', t2: 's2', dwi: 's4' })).toBe('PI-RADS 3');
    // Transition zone T2W 3: DWI 4 stays 3, DWI 5 is 4.
    expect(category({ zone: 'tz', t2: 's3', dwi: 's4' })).toBe('PI-RADS 3');
    expect(category({ zone: 'tz', t2: 's3', dwi: 's5' })).toBe('PI-RADS 4');
    // DWI never lowers or raises T2W 1, 4 or 5.
    expect(category({ zone: 'tz', t2: 's1', dwi: 's5' })).toBe('PI-RADS 1');
    expect(category({ zone: 'tz', t2: 's4', dwi: 's1' })).toBe('PI-RADS 4');
    expect(category({ zone: 'tz', t2: 's5', dwi: 's1' })).toBe('PI-RADS 5');
    // Without DWI: T2W 3 moves with DCE +, T2W 2 and 4 don't.
    expect(category({ zone: 'pz', t2: 's2', dwi: 'x', dce: 'pos' })).toBe('PI-RADS 2');
    expect(category({ zone: 'pz', t2: 's3', dwi: 'x', dce: 'pos' })).toBe('PI-RADS 4');
    expect(category({ zone: 'tz', t2: 's3', dwi: 'x', dce: 'neg' })).toBe('PI-RADS 3');
    expect(category({ zone: 'tz', t2: 's4', dwi: 'x', dce: 'pos' })).toBe('PI-RADS 4');
  });

  test("the peripheral zone matches the old calculator, whose logic there the audit ruled correct (B2-pi-rads-03)", () => {
    // guideline_calculators.js: PZ → dwi === 3 ? (dce ? 4 : 3) : dwi, whatever T2W.
    const old = (d: number, positive: boolean) => (d === 3 ? (positive ? 4 : 3) : d);
    for (let d = 1; d <= 5; d++) {
      for (const positive of [false, true]) {
        for (let t = 1; t <= 5; t++) {
          expect(category({ zone: 'pz', t2: s(t), dwi: s(d), dce: positive ? 'pos' : 'neg' })).toBe(`PI-RADS ${old(d, positive)}`);
        }
      }
    }
  });

  test("the old calculator's two transition zone errors are fixed (B2-pi-rads-04)", () => {
    // Old: T2W 3 + DWI 4 → 4 (over-call); T2W 2 + DWI 4 or 5 → 2 (under-call).
    expect(category({ zone: 'tz', t2: 's3', dwi: 's4' })).toBe('PI-RADS 3');
    expect(category({ zone: 'tz', t2: 's2', dwi: 's4' })).toBe('PI-RADS 3');
    expect(category({ zone: 'tz', t2: 's2', dwi: 's5' })).toBe('PI-RADS 3');
  });

  describe('DWI and DCE both inadequate: no category, staging only (p16)', () => {
    test('an answer outside the tables, whatever the zone or T2W', () => {
      for (const choices of [{ dwi: 'x', dce: 'x' }, { zone: 'pz', dwi: 'x', dce: 'x' }, { zone: 'tz', t2: 's4', dwi: 'x', dce: 'x' }] as Choices[]) {
        const out = ok(run(choices));
        expect(out).toMatchObject({ headline: 'No PI-RADS category', exit: 'staging-only', textHeadline: true });
        expect(out.at).toBeUndefined();
        expect(out.notes).toContain('With neither DWI nor DCE adequate, assessment should be limited to staging (extraprostatic extension).');
      }
    });
    test('its report line says why', () => {
      expect(ok(run({ zone: 'pz', dwi: 'x', dce: 'x' })).report).toBe(
        'PI-RADS v2.1 (peripheral zone; DWI X, DCE X): no category; DWI and DCE inadequate or absent, assessment limited to staging.',
      );
    });
  });

  test('DCE X: the peripheral zone is DWI alone; the transition zone is unchanged (p16, p24)', () => {
    expect(category({ zone: 'pz', dwi: 's3', dce: 'x' })).toBe('PI-RADS 3');
    expect(category({ zone: 'pz', dwi: 's4', dce: 'x' })).toBe('PI-RADS 4');
    expect(category({ zone: 'tz', t2: 's2', dwi: 's5', dce: 'x' })).toBe('PI-RADS 3');
  });

  describe('what is still needed', () => {
    test.each([
      [{}, 'Still needed: zone, DWI.'],
      [{ zone: 'pz' }, 'Still needed: DWI, DCE.'],
      [{ zone: 'pz', dwi: 's4' }, 'Still needed: DCE.'],
      [{ zone: 'pz', dwi: 'x' }, 'Still needed: T2W, DCE.'],
      [{ zone: 'pz', dwi: 'x', dce: 'pos' }, 'Still needed: T2W.'],
      [{ zone: 'tz' }, 'Still needed: T2W, DWI.'],
      [{ zone: 'tz', t2: 's3' }, 'Still needed: DWI.'],
      [{ zone: 'tz', dwi: 's3' }, 'Still needed: T2W.'],
      [{ zone: 'tz', t2: 's3', dwi: 'x' }, 'Still needed: DCE.'],
      [{ t2: 's3', dwi: 's3', dce: 'pos' }, 'Still needed: zone.'],
      [{ dwi: 'x' }, 'Still needed: zone, T2W, DCE.'],
    ] as [Choices, string][])('%o', (choices, message) => expect(run(choices)).toEqual({ status: 'incomplete', message }));

    test('T2W is not needed in the peripheral zone, nor DCE in the transition zone', () => {
      expect(category({ zone: 'pz', dwi: 's5', dce: 'neg' })).toBe('PI-RADS 5');
      expect(category({ zone: 'tz', t2: 's5', dwi: 's1' })).toBe('PI-RADS 5');
    });

    test('values that are not options count as unchosen (an address may carry anything)', () => {
      expect(run({ zone: 'cz', t2: '3', dwi: 's6', dce: 'yes' })).toEqual({ status: 'incomplete', message: 'Still needed: zone, DWI.' });
      expect(run({ zone: 'pz', dwi: 's3', dce: 'maybe' })).toEqual({ status: 'incomplete', message: 'Still needed: DCE.' });
    });
  });

  describe('PSA density (B2-pi-rads-22, -23, -25)', () => {
    const pz3 = { zone: 'pz', dwi: 's3', dce: 'neg' };
    const notes = (choices: Choices, values: Values) => ok(run(choices, values)).notes ?? [];

    test("the document's example: PSA 12.1, 42 mL gives 0.29 (Appendix I, p28)", () => {
      expect(notes(pz3, { psa: 12.1, volume: 42 })).toContain('PSA density 0.29 ng/mL/mL. It doesn’t change the category.');
    });

    test('it never changes the category, at any value', () => {
      for (const [p, v] of [[1, 100], [4.99, 50], [5, 50], [7.49, 50], [7.5, 50], [40, 20]]) {
        expect(category(pz3, { psa: p, volume: v })).toBe('PI-RADS 3');
        expect(category({ zone: 'tz', t2: 's2', dwi: 's1' }, { psa: p, volume: v })).toBe('PI-RADS 2');
      }
    });

    test('no bands (owner, B2-pi-rads-23): the value only, and CAR’s range under PI-RADS 3', () => {
      const lines = notes(pz3, { psa: 4.99, volume: 50 });
      expect(lines).toContain('PSA density 0.10 ng/mL/mL. It doesn’t change the category.');
      expect(lines).toContain('CAR: for PI-RADS 3, PSA density thresholds of about 0.10–0.15 have been suggested for biopsy.');
      expect(lines.join(' ')).not.toMatch(/low risk|intermediate risk|higher risk|deferred/i);
      // CAR's range is given for PI-RADS 3 only.
      expect(notes({ zone: 'pz', dwi: 's4', dce: 'neg' }, { psa: 4.99, volume: 50 }).join(' ')).not.toContain('CAR:');
      // And under PI-RADS 3 even without a density.
      expect(notes(pz3, {})).toContain('CAR: for PI-RADS 3, PSA density thresholds of about 0.10–0.15 have been suggested for biopsy.');
    });

    test('a tiny density is not shown as 0.00', () => {
      expect(notes(pz3, { psa: 0.1, volume: 40 })).toContain('PSA density < 0.01 ng/mL/mL. It doesn’t change the category.');
    });

    test('one of the two alone gives no density, and says what is missing', () => {
      expect(notes(pz3, { psa: 6 })).toContain('PSA density: enter both PSA and prostate volume.');
      expect(notes(pz3, { volume: 40 })).toContain('PSA density: enter both PSA and prostate volume.');
      expect(notes(pz3, {}).join(' ')).not.toContain('enter both');
    });

    test.each([
      [{ psa: 0, volume: 40 }, 'PSA must be greater than 0 ng/mL.'],
      [{ psa: -2, volume: 40 }, 'PSA must be greater than 0 ng/mL.'],
      [{ psa: 6, volume: 0 }, 'Prostate volume must be greater than 0 mL.'],
      [{ psa: 6, volume: -40 }, 'Prostate volume must be greater than 0 mL.'],
      [{ volume: 0 }, 'Prostate volume must be greater than 0 mL.'],
      [{ psa: 6, volume: 4000 }, 'Check the prostate volume: 4000 mL.'],
      [{ psa: 200000, volume: 40 }, 'Check the PSA: 200000 ng/mL.'],
    ] as [Values, string][])('refuses %o', (values, message) => {
      expect(run(pz3, values)).toEqual({ status: 'invalid', message });
      // Refused before anything else, even with no scores yet.
      expect(run({}, values)).toEqual({ status: 'invalid', message });
    });

    test('the edges of what is accepted', () => {
      expect(category(pz3, { psa: 0.01, volume: 1000 })).toBe('PI-RADS 3');
      expect(category(pz3, { psa: 100000, volume: 0.5 })).toBe('PI-RADS 3');
    });
  });

  describe('the result', () => {
    test('says what was entered, in the report template’s order (T2W, DWI, DCE)', () => {
      const subject = (choices: Choices) => ok(run(choices)).subject;
      expect(subject({ zone: 'pz', dwi: 's3', dce: 'pos' })).toBe('Peripheral zone: DWI 3, DCE positive');
      expect(subject({ zone: 'pz', t2: 's2', dwi: 's4', dce: 'neg' })).toBe('Peripheral zone: T2W 2, DWI 4, DCE negative');
      expect(subject({ zone: 'tz', t2: 's2', dwi: 's4' })).toBe('Transition zone: T2W 2, DWI 4');
      expect(subject({ zone: 'tz', t2: 's3', dwi: 'x', dce: 'pos' })).toBe('Transition zone: T2W 3, DWI X, DCE positive');
    });

    test('the report line', () => {
      const report = (choices: Choices) => ok(run(choices)).report;
      expect(report({ zone: 'pz', dwi: 's3', dce: 'pos' })).toBe('PI-RADS v2.1 (peripheral zone; DWI 3, DCE positive): PI-RADS 4, high.');
      expect(report({ zone: 'tz', t2: 's2', dwi: 's5', dce: 'neg' })).toBe('PI-RADS v2.1 (transition zone; T2W 2, DWI 5, DCE negative): PI-RADS 3, intermediate.');
      expect(report({ zone: 'pz', t2: 's1', dwi: 's1', dce: 'x' })).toBe('PI-RADS v2.1 (peripheral zone; T2W 1, DWI 1, DCE X): PI-RADS 1, very low.');
      expect(report({ zone: 'pz', t2: 's5', dwi: 'x', dce: 'neg' })).toBe('PI-RADS v2.1 (peripheral zone; T2W 5, DWI X, DCE negative): PI-RADS 5, very high.');
    });

    test('each category: its meaning (p10) and PI-RADS v2.1’s biopsy line (owner, B2-pi-rads-08)', () => {
      const want: Record<number, [string, string]> = {
        1: ['Very low', 'Very low: clinically significant cancer is highly unlikely to be present.'],
        2: ['Low', 'Low: clinically significant cancer is unlikely to be present.'],
        3: ['Intermediate', 'Intermediate: the presence of clinically significant cancer is equivocal.'],
        4: ['High', 'High: clinically significant cancer is likely to be present.'],
        5: ['Very high', 'Very high: clinically significant cancer is highly likely to be present.'],
      };
      for (let n = 1; n <= 5; n++) {
        const out = ok(run({ zone: 'pz', dwi: s(n), dce: 'neg' }));
        const biopsy = n === 3 ? BIOPSY.three : BIOPSY.clear;
        expect(out.label).toBe(want[n]![0]);
        expect(out.note).toBe(biopsy);
        expect(out.notes?.slice(0, 2)).toEqual([want[n]![1], biopsy]);
      }
      expect(BIOPSY.clear).toBe('PI-RADS v2.1: biopsy should be considered for 4 or 5, not for 1 or 2.');
      expect(BIOPSY.three).toBe('PI-RADS v2.1: for 3, biopsy may or may not be appropriate, depending on factors other than the MRI.');
    });

    test('no "targeted biopsy recommended" grading, which no source gives (B2-pi-rads-08)', () => {
      for (let n = 1; n <= 5; n++) {
        const out = ok(run({ zone: 'pz', dwi: s(n), dce: 'neg' }));
        expect([out.note, ...(out.notes ?? [])].join(' ')).not.toMatch(/recommended|targeted/i);
      }
    });

    test('scored without DWI: the limitation and the repeat, in the notes (p15)', () => {
      expect(ok(run({ zone: 'pz', t2: 's3', dwi: 'x', dce: 'pos' })).notes).toEqual([
        'High: clinically significant cancer is likely to be present.',
        BIOPSY.clear,
        'Scored without DWI: a substantial limitation, to state clearly in the report.',
        'Inadequate DWI should usually prompt a repeat, if the cause can be remedied.',
      ]);
      expect(ok(run({ zone: 'pz', dwi: 's3', dce: 'x' })).notes?.join(' ')).not.toContain('without DWI');
    });

    test('no working lines', () => expect(ok(run({ zone: 'pz', dwi: 's3', dce: 'pos' })).details).toEqual([]));
  });

  describe('the fields', () => {
    test('zone, then the template’s order: T2W, DWI, DCE; then PSA and volume', () => {
      expect(fields.map((f) => f.key)).toEqual(['zone', 't2', 'dwi', 'dce', 'psa', 'volume']);
      expect(fields.every((f) => f.when === undefined)).toBe(true);
    });

    test('scores are bare numbers: the v2.1 definitions are on the page (B2-pi-rads-05)', () => {
      const labels = (key: string) => {
        const f = fields.find((x) => x.key === key);
        return f?.kind === 'choice' ? f.options.map((o) => [o.value, o.label]) : [];
      };
      const scores = [1, 2, 3, 4, 5].map((n) => [s(n), String(n)]);
      expect(labels('t2')).toEqual(scores);
      expect(labels('dwi')).toEqual([...scores, ['x', 'X']]);
      expect(labels('dce')).toEqual([['neg', 'Negative'], ['pos', 'Positive'], ['x', 'X']]);
      expect(labels('zone')).toEqual([['pz', 'Peripheral zone'], ['tz', 'Transition zone']]);
    });

    test('the DCE hint gives v2.1’s three conditions for a positive (B2-pi-rads-13)', () => {
      expect(fields.find((f) => f.key === 'dce')?.hint).toBe(
        'Positive: focal, earlier than or at the same time as nearby normal tissue, and matching a suspicious T2W or DWI finding. X: inadequate or not done. Transition zone: used only when DWI is X.',
      );
    });

    test('choice values are address-ready and unique', () => {
      for (const f of fields) {
        expect(f.key).toMatch(/^[a-z][a-z0-9_]*$/);
        if (f.kind !== 'choice') continue;
        const values = f.options.map((o) => o.value);
        expect(new Set(values).size).toBe(values.length);
        for (const v of values) expect(v).toMatch(/^[a-z][a-z0-9-]*$/);
      }
    });
  });

  test('says what it is; the quick view links to its topic page', () => {
    expect(piRads).toMatchObject({ id: 'pi-rads', implements: 'PI-RADS v2.1', citation: { short: 'ACR PI-RADS v2.1' } });
    expect(piRads.link).toBeUndefined();
  });

  describe('the chart', () => {
    const chart = piRads.chart as ChartTables;

    test('three tables: peripheral zone, transition zone, without adequate DWI; the zone is the tab', () => {
      expect(chart.kind).toBe('tables');
      expect(chart.tabs).toBe('zone');
      expect(chart.tables.map((t) => [t.id, t.rows.length, t.columns.length])).toEqual([
        ['pz', 5, 3],
        ['tz', 5, 5],
        ['nodwi', 5, 2],
      ]);
    });

    test('every cell is reachable and says what compute says there', () => {
      let checked = 0;
      for (const table of chart.tables) {
        for (const row of table.rows) {
          for (const cell of row.cells) {
            const column = table.columns.find((c) => c.id === cell.column)!;
            // The table's own choices (first allowed value), then the row's and the column's.
            const choices: Record<string, string> = Object.fromEntries(Object.entries(table.when).map(([k, v]) => [k, v[0]!]));
            Object.assign(choices, row.choices, column.choices);
            const out = ok(run(choices));
            expect(out.headline, `${table.id}|${row.id}|${cell.column}`).toBe(cell.text);
            expect(out.at).toEqual({ table: table.id, row: row.id, column: cell.column });
            // The chart lights the same cell for the same choices.
            expect(chartTarget(chart, choices, {})).toEqual({ table: table.id, rows: [row.id], column: cell.column });
            checked++;
          }
        }
      }
      // 5 × 3 peripheral + 5 × 5 transition + 5 × 2 without DWI.
      expect(checked).toBe(50);
    });

    test('the without-DWI table is the same for both zones', () => {
      const table = chart.tables.find((t) => t.id === 'nodwi')!;
      for (const row of table.rows) {
        for (const cell of row.cells) {
          const column = table.columns.find((c) => c.id === cell.column)!;
          for (const zone of ['pz', 'tz']) {
            const out = ok(run({ zone, dwi: 'x', ...row.choices, ...column.choices }));
            expect(out.at).toEqual({ table: 'nodwi', row: row.id, column: cell.column });
            expect(out.headline).toBe(cell.text);
          }
        }
      }
    });

    test('each table has its own line under it', () => {
      expect(chart.tables.map((t) => t.note)).toEqual([
        'DWI sets the category. A positive DCE raises DWI 3 to PI-RADS 4; with DCE X, DWI alone decides. Tap a cell to read it.',
        'T2W sets the category. DWI 4 or 5 raises T2W 2 to PI-RADS 3; DWI 5 raises T2W 3 to PI-RADS 4. DCE plays no part. Tap a cell to read it.',
        'DWI X, either zone: T2W sets the category, and a positive DCE raises T2W 3 to PI-RADS 4. DCE X as well: no category. Tap a cell to read it.',
      ]);
    });

    test('DWI picks the table once chosen: a score the zone’s table, X the without-DWI table', () => {
      expect(chartTarget(chart, { zone: 'tz', dwi: 's4' }, {})).toMatchObject({ table: 'tz', column: 's4' });
      expect(chartTarget(chart, { zone: 'pz', dwi: 's4' }, {})).toMatchObject({ table: 'pz', rows: ['s4'] });
      expect(chartTarget(chart, { zone: 'pz', dwi: 'x' }, {})).toMatchObject({ table: 'nodwi' });
      expect(chartTarget(chart, { zone: 'tz', dwi: 'x', dce: 'pos' }, {})).toMatchObject({ table: 'nodwi', column: 'pos' });
      // Both inadequate: the without-DWI table, no column (compute's exit dims it).
      expect(chartTarget(chart, { zone: 'pz', dwi: 'x', dce: 'x' }, {}).column).toBeUndefined();
      // No zone yet: nothing lit.
      expect(chartTarget(chart, { dwi: 's3' }, {})).toEqual({ rows: [] });
    });

    // CONTRACT CHANGE (notes §5): un-skip when chartTarget falls back to the first table whose
    // `when` can still hold. Until then a zone tab with DWI unchosen finds no table, and the page
    // shows the first (peripheral zone) table, under the transition zone tab too.
    test('with DWI still unchosen, the zone tab shows its own table and narrows its rows', () => {
      expect(chartTarget(chart, { zone: 'tz' }, {})).toEqual({ table: 'tz', rows: ['s1', 's2', 's3', 's4', 's5'] });
      expect(chartTarget(chart, { zone: 'tz', t2: 's2' }, {})).toEqual({ table: 'tz', rows: ['s2'] });
      expect(chartTarget(chart, { zone: 'pz', dce: 'pos' }, {})).toEqual({ table: 'pz', rows: ['s1', 's2', 's3', 's4', 's5'], column: 'pos' });
    });
  });
});
