import { chartTarget } from '../../../shared/calculators/chart.ts';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { liRads, MANAGEMENT } from '../../../shared/calculators/li-rads.ts';
import type { Choices, Outcome, Values } from '../../../shared/calculators/types.ts';

const run = (choices: Choices, values: Values): Outcome => liRads.compute(values, undefined, choices);
const ok = (out: Outcome) => {
  if (out.status !== 'ok') throw new Error(`expected advice, got ${out.status}: ${out.message}`);
  return out;
};
const category = (choices: Choices, values: Values) => ok(run(choices, values)).headline;
const fields = liRads.groups.flatMap((g) => g.fields);

// The CT/MRI diagnostic table (LI-RADS CT/MRI v2018 core, p8, PDF p11), by hand:
//                 No APHE           Nonrim APHE
//                 < 20    ≥ 20      < 10    10–19                   ≥ 20
// None            LR-3    LR-3      LR-3    LR-3                    LR-4
// One             LR-3    LR-4      LR-4    capsule LR-4,           LR-5
//                                           washout or growth LR-5
// Two or more     LR-4    LR-4      LR-4    LR-5                    LR-5

type AuditCase = {
  id: string;
  inputs: Record<string, string>;
  expected: { category?: string };
};
const CASES: AuditCase[] = JSON.parse(readFileSync('docs/audit/batch-1/cases/lirads.json', 'utf8')).cases;

/** The old form's inputs, as the module takes them: step 1 in the algorithm's order, a count of features. */
function fromAuditCase(c: AuditCase): { choices: Choices; values: Values } {
  const i = c.inputs;
  const present = (['washout', 'enhancing_capsule', 'threshold_growth'] as const).filter((k) => i[k] === 'yes');
  const name = { washout: 'washout', enhancing_capsule: 'capsule', threshold_growth: 'growth' } as const;
  let first: string | undefined;
  if (i.tumor_in_vein === 'yes') first = 'tiv';
  else if (i.benign_features === 'definitely_benign') first = 'lr1';
  else if (i.benign_features === 'probably_benign') first = 'lr2';
  return {
    choices: {
      first,
      aphe: i.aphe === 'yes' ? 'nonrim' : 'none',
      features: present.length === 0 ? 'none' : present.length === 1 ? 'one' : 'two',
      which: present.length === 1 ? name[present[0]!] : undefined,
    },
    values: { size: i.size_mm === undefined ? undefined : Number(i.size_mm) },
  };
}

// The old form had one "LR-M features" switch; the module asks targetoid or not (B1-li-rads-05).
// Rim APHE was an option of the old APHE question; it is a targetoid feature (core p20, p22).
const STEP1_OVERRIDES: Record<string, string> = {
  'v2018-lrm-targetoid': 'targetoid',
  'v2018-lrm-nontargetoid-meets-lr5': 'nontargetoid',
  'v2018-rim-aphe-option': 'targetoid',
};
const EXPECTED_OVERRIDES: Record<string, string> = { 'v2018-rim-aphe-option': 'LR-M' };

describe('LI-RADS CT/MRI v2018', () => {
  test("the audit's 44 cases give the source's category", () => {
    expect(CASES).toHaveLength(44);
    for (const c of CASES) {
      const { choices, values } = fromAuditCase(c);
      const step1 = STEP1_OVERRIDES[c.id];
      const out = run(step1 ? { ...choices, first: step1 } : choices, values);
      const expected = EXPECTED_OVERRIDES[c.id] ?? c.expected.category;
      if (expected === undefined) {
        // The one case with no size: the source needs a size to place it in the table.
        expect(c.id).toBe('v2018-no-size');
        expect(out).toEqual({ status: 'incomplete', message: 'Still needed: largest dimension.' });
        continue;
      }
      expect(ok(out).headline, c.id).toBe(expected);
    }
  });

  test('the three 10–19 mm over-calls of the old calculator are fixed (B1-li-rads-04, -12)', () => {
    expect(category({ aphe: 'none', features: 'one' }, { size: 15 })).toBe('LR-3');
    expect(category({ aphe: 'nonrim', features: 'none' }, { size: 15 })).toBe('LR-3');
    expect(category({ aphe: 'nonrim', features: 'one', which: 'capsule' }, { size: 15 })).toBe('LR-4');
    expect(category({ aphe: 'nonrim', features: 'one', which: 'washout' }, { size: 15 })).toBe('LR-5');
    expect(category({ aphe: 'nonrim', features: 'one', which: 'growth' }, { size: 15 })).toBe('LR-5');
    expect(category({ aphe: 'nonrim', features: 'two' }, { size: 15 })).toBe('LR-5');
  });

  describe('the size edges: 10 and 20 mm, compared as entered (no rounding rule in LI-RADS)', () => {
    test('nonrim APHE with washout: < 10 mm LR-4, from 10 mm LR-5', () => {
      const c = { aphe: 'nonrim', features: 'one', which: 'washout' };
      expect(category(c, { size: 9 })).toBe('LR-4');
      expect(category(c, { size: 9.6 })).toBe('LR-4');
      expect(category(c, { size: 9.99 })).toBe('LR-4');
      expect(category(c, { size: 10 })).toBe('LR-5');
      expect(category(c, { size: 10.4 })).toBe('LR-5');
    });
    test('nonrim APHE, no other feature: < 20 mm LR-3, from 20 mm LR-4', () => {
      const c = { aphe: 'nonrim', features: 'none' };
      expect(category(c, { size: 19 })).toBe('LR-3');
      expect(category(c, { size: 19.6 })).toBe('LR-3');
      expect(category(c, { size: 20 })).toBe('LR-4');
    });
    test('nonrim APHE, capsule only: < 10 mm LR-4, 10–19 mm LR-4, from 20 mm LR-5', () => {
      const c = { aphe: 'nonrim', features: 'one', which: 'capsule' };
      expect(category(c, { size: 9.9 })).toBe('LR-4');
      expect(category(c, { size: 19.9 })).toBe('LR-4');
      expect(category(c, { size: 20 })).toBe('LR-5');
    });
    test('no APHE, one feature: < 20 mm LR-3, from 20 mm LR-4', () => {
      const c = { aphe: 'none', features: 'one' };
      expect(category(c, { size: 19.9 })).toBe('LR-3');
      expect(category(c, { size: 20 })).toBe('LR-4');
    });
    test('the lit cell follows the same edges', () => {
      const at = (choices: Choices, size: number) => ok(run(choices, { size })).at;
      expect(at({ aphe: 'nonrim', features: 'none' }, 9.6)).toEqual({ table: 'dx', row: 'none', column: 'nonrim-lt10' });
      expect(at({ aphe: 'nonrim', features: 'none' }, 10)).toEqual({ table: 'dx', row: 'none', column: 'nonrim-10-19' });
      expect(at({ aphe: 'nonrim', features: 'none' }, 19.6)).toEqual({ table: 'dx', row: 'none', column: 'nonrim-10-19' });
      expect(at({ aphe: 'none', features: 'two' }, 19.6)).toEqual({ table: 'dx', row: 'two', column: 'none-lt20' });
      expect(at({ aphe: 'none', features: 'two' }, 20)).toEqual({ table: 'dx', row: 'two', column: 'none-ge20' });
    });
  });

  describe('which feature: asked only for the 10–19 mm nonrim APHE cell with one feature', () => {
    test('needed there', () => {
      expect(run({ aphe: 'nonrim', features: 'one' }, { size: 12 })).toEqual({ status: 'incomplete', message: 'Still needed: which feature.' });
    });
    test('not needed elsewhere', () => {
      expect(category({ aphe: 'nonrim', features: 'one' }, { size: 8 })).toBe('LR-4');
      expect(category({ aphe: 'nonrim', features: 'one' }, { size: 25 })).toBe('LR-5');
      expect(category({ aphe: 'none', features: 'one' }, { size: 12 })).toBe('LR-3');
    });
    test('ignored where it does not apply (no APHE), named in the report where it does', () => {
      expect(run({ aphe: 'none', features: 'one', which: 'capsule' }, { size: 12 })).toEqual(run({ aphe: 'none', features: 'one' }, { size: 12 }));
      expect(ok(run({ aphe: 'nonrim', features: 'one', which: 'growth' }, { size: 25 })).report).toBe(
        'LI-RADS CT/MRI v2018 (25 mm observation, nonrim APHE, one additional major feature, threshold growth): LR-5, definitely HCC.',
      );
    });
  });

  describe('invalid and missing entries', () => {
    test('what is still needed', () => {
      expect(run({}, {})).toEqual({ status: 'incomplete', message: 'Still needed: arterial phase, largest dimension, additional major features.' });
      expect(run({ aphe: 'nonrim' }, {})).toEqual({ status: 'incomplete', message: 'Still needed: largest dimension, additional major features.' });
      expect(run({ aphe: 'nonrim', features: 'two' }, {})).toEqual({ status: 'incomplete', message: 'Still needed: largest dimension.' });
    });
    test('unknown choices (from the address) count as unchosen', () => {
      expect(run({ aphe: 'rim', features: 'three', first: 'lr6' }, { size: 15 })).toEqual({
        status: 'incomplete',
        message: 'Still needed: arterial phase, additional major features.',
      });
      expect(run({ aphe: 'nonrim', features: 'one', which: 'hemorrhage' }, { size: 15 })).toEqual({
        status: 'incomplete',
        message: 'Still needed: which feature.',
      });
    });
    test('zero, negative, centimetres and absurd sizes are refused', () => {
      const c = { aphe: 'nonrim', features: 'two' };
      expect(run(c, { size: 0 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 mm.' });
      expect(run(c, { size: -5 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 mm.' });
      expect(run(c, { size: 1.5 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 15, not 1.5).' });
      expect(run(c, { size: 0.8 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 8, not 0.8).' });
      expect(run(c, { size: 2.9 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 29, not 2.9).' });
      expect(run(c, { size: 301 })).toEqual({ status: 'invalid', message: 'Check the size: 301 mm is larger than a liver.' });
      expect(category(c, { size: 300 })).toBe('LR-5');
      expect(category(c, { size: 3.5 })).toBe('LR-4');
      expect(category(c, { size: 2 })).toBe('LR-4');
    });
    test('a bad size is refused even before the choices are made', () => {
      expect(run({}, { size: -1 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 mm.' });
    });
  });

  describe('step 1, before the table (core p8)', () => {
    const exit = (first: string) => ok(run({ first }, {}));

    test('each choice ends it, whatever else is set, with no cell lit', () => {
      const all = { aphe: 'nonrim', features: 'two' };
      for (const [first, cat, id] of [
        ['nc', 'LR-NC', 'lr-nc'],
        ['tiv', 'LR-TIV', 'lr-tiv'],
        ['lr1', 'LR-1', 'lr-1'],
        ['lr2', 'LR-2', 'lr-2'],
        ['targetoid', 'LR-M', 'lr-m'],
      ] as const) {
        for (const [choices, values] of [
          [{ first }, {}],
          [{ first, ...all }, { size: 25 }],
        ] as [Choices, Values][]) {
          const out = ok(run(choices, values));
          expect(out).toMatchObject({ headline: cat, exit: id });
          expect(out.at).toBeUndefined();
        }
      }
    });

    test('a targetoid mass is LR-M even when the table would give LR-5 (rim APHE is targetoid)', () => {
      expect(category({ first: 'targetoid', aphe: 'nonrim', features: 'two' }, { size: 30 })).toBe('LR-M');
    });

    test('a nontargetoid LR-M feature gives LR-M only when LR-5 criteria are not met (core p22, p28)', () => {
      const lr5 = ok(run({ first: 'nontargetoid', aphe: 'nonrim', features: 'one', which: 'washout' }, { size: 25 }));
      expect(lr5).toMatchObject({ headline: 'LR-5', at: { table: 'dx', row: 'one', column: 'nonrim-ge20' } });
      expect(lr5.notes).toContain('A nontargetoid LR-M feature doesn’t override LR-5 criteria: LR-5.');
      expect(lr5.subject).toBe('25 mm, nonrim APHE, nonperipheral washout, nontargetoid LR-M feature');
      for (const [choices, values] of [
        [{ first: 'nontargetoid', aphe: 'nonrim', features: 'none' }, { size: 25 }],
        [{ first: 'nontargetoid', aphe: 'nonrim', features: 'one', which: 'capsule' }, { size: 15 }],
        [{ first: 'nontargetoid', aphe: 'nonrim', features: 'two' }, { size: 8 }],
        [{ first: 'nontargetoid', aphe: 'none', features: 'two' }, { size: 40 }],
      ] as [Choices, Values][]) {
        const out = ok(run(choices, values));
        expect(out).toMatchObject({ headline: 'LR-M', exit: 'lr-m' });
        expect(out.at).toBeUndefined();
      }
    });

    test('a nontargetoid LR-M feature: LR-M at once when the entries already rule LR-5 out', () => {
      expect(category({ first: 'nontargetoid', aphe: 'none' }, {})).toBe('LR-M');
      expect(category({ first: 'nontargetoid', features: 'none' }, {})).toBe('LR-M');
      expect(category({ first: 'nontargetoid', aphe: 'nonrim' }, { size: 9 })).toBe('LR-M');
      expect(run({ first: 'nontargetoid', aphe: 'nonrim' }, { size: 25 })).toEqual({ status: 'incomplete', message: 'Still needed: additional major features.' });
    });

    test('management and the share of HCC for each (core p14; manual ch8, ch11)', () => {
      expect(exit('nc').notes?.slice(0, 2)).toEqual([
        'Not categorizable. A major feature can’t be assessed because images are missing or degraded.',
        'Repeat or alternative diagnostic imaging, usually in ≤ 3 months; MDD if no alternative imaging is appropriate.',
      ]);
      expect(exit('tiv').notes).toContain('Report the likely cause: next to a targetoid mass, may be non-HCC malignancy; next to an LR-5 mass, definitely HCC; otherwise probably HCC.');
      expect(exit('lr1').note).toBe('Return to surveillance, usually in 6 months.');
      expect(exit('lr2').notes?.[0]).toBe('Probably benign. About 13% are HCC.');
      expect(exit('lr2').note).toBe('Return to surveillance in 6 months; consider repeat diagnostic imaging in ≤ 6 months.');
      expect(exit('targetoid').notes?.[0]).toBe('Probably or definitely malignant, not HCC-specific. About 36% are HCC; about 93% are malignant.');
      expect(exit('targetoid').note).toBe('MDD for tailored workup and staging; biopsy should be considered.');
    });

    test('reports', () => {
      expect(exit('tiv').report).toBe('LI-RADS CT/MRI v2018: LR-TIV, tumor in vein.');
      expect(exit('lr1').report).toBe('LI-RADS CT/MRI v2018: LR-1, definitely benign.');
      expect(exit('targetoid').report).toBe('LI-RADS CT/MRI v2018 (targetoid mass): LR-M, probably or definitely malignant, not HCC-specific.');
      expect(ok(run({ first: 'nontargetoid', aphe: 'none' }, {})).report).toBe(
        'LI-RADS CT/MRI v2018 (nontargetoid LR-M feature, not meeting LR-5 criteria): LR-M, probably or definitely malignant, not HCC-specific.',
      );
    });
  });

  describe('the advice for table categories (B1-li-rads-06, -17, -18)', () => {
    const at = (choices: Choices, size: number) => ok(run(choices, { size }));

    test('LR-3 is repeat or alternative diagnostic imaging in 3–6 months, not routine surveillance', () => {
      const out = at({ aphe: 'none', features: 'none' }, 15);
      expect(out.headline).toBe('LR-3');
      expect(out.note).toBe('Repeat or alternative diagnostic imaging in 3–6 months; MDD if helpful.');
      expect(out.notes?.join(' ')).not.toMatch(/surveillance/i);
      expect(out.notes?.[0]).toBe('Intermediate probability of malignancy. About 38% are HCC.');
    });
    test('LR-4 gives the ≤ 3 month interval', () => {
      expect(at({ aphe: 'nonrim', features: 'none' }, 25).note).toBe(
        'MDD for tailored workup, which may include imaging, biopsy, or occasionally treatment without biopsy. If neither biopsy nor treatment is planned, repeat or alternative imaging in ≤ 3 months.',
      );
    });
    test('LR-5: about 94% HCC, MDD, biopsy not needed', () => {
      const out = at({ aphe: 'nonrim', features: 'two' }, 25);
      expect(out.notes?.[0]).toBe('Definitely HCC. About 94% are HCC.');
      expect(out.note).toBe(MANAGEMENT['LR-5']);
    });
    test('ancillary features: one category, up to LR-4, never to LR-5 (core p9; B1-li-rads-22)', () => {
      expect(at({ aphe: 'none', features: 'none' }, 15).notes).toContain('Ancillary features (optional): favouring malignancy only, LR-4; favouring benignity only, LR-2.');
      expect(at({ aphe: 'nonrim', features: 'none' }, 25).notes).toContain('Ancillary features (optional): favouring benignity only, LR-3. They can’t raise LR-4 to LR-5.');
      expect(at({ aphe: 'nonrim', features: 'two' }, 25).notes).toContain('Ancillary features (optional): favouring benignity only, LR-4.');
    });
    test('the label and note show in the quick view; the headline is the category', () => {
      expect(at({ aphe: 'nonrim', features: 'one', which: 'capsule' }, 15)).toMatchObject({
        headline: 'LR-4',
        label: 'Probably HCC',
        subject: '15 mm, nonrim APHE, enhancing capsule',
        details: [],
      });
      expect(at({ aphe: 'nonrim', features: 'one', which: 'capsule' }, 15).textHeadline).toBeUndefined();
    });
    test('the report line', () => {
      expect(at({ aphe: 'nonrim', features: 'one', which: 'capsule' }, 15).report).toBe(
        'LI-RADS CT/MRI v2018 (15 mm observation, nonrim APHE, one additional major feature, enhancing capsule): LR-4, probably HCC.',
      );
      expect(at({ aphe: 'none', features: 'two' }, 19.6).report).toBe(
        'LI-RADS CT/MRI v2018 (19.6 mm observation, no APHE, two or more additional major features): LR-4, probably HCC.',
      );
      expect(at({ aphe: 'nonrim', features: 'none' }, 8).report).toBe(
        'LI-RADS CT/MRI v2018 (8 mm observation, nonrim APHE, no additional major feature): LR-3, intermediate probability of malignancy.',
      );
    });
  });

  test('the fields: keys are address parameters; step 1 is optional; which applies to nonrim APHE with one feature', () => {
    expect(fields.map((f) => f.key)).toEqual(['first', 'aphe', 'size', 'features', 'which']);
    expect(fields[0]).toMatchObject({ kind: 'choice', optional: true, label: 'Before the table' });
    const aphe = fields.find((f) => f.key === 'aphe');
    expect(aphe?.kind === 'choice' && aphe.options.map((o) => o.value)).toEqual(['none', 'nonrim']);
    expect(fields.find((f) => f.key === 'which')?.when).toEqual({ aphe: ['nonrim'], features: ['one'] });
    expect(liRads).toMatchObject({ id: 'li-rads', implements: 'LI-RADS CT/MRI v2018' });
    expect(liRads.link).toBeUndefined();
  });

  test('the chart: every cell and band is reachable and says what compute says there', () => {
    const chart = liRads.chart!;
    if (chart.kind !== 'tables') throw new Error('LI-RADS is a table chart');
    expect(chart.tabs).toBeUndefined();
    const [table] = chart.tables;
    expect(chart.tables).toHaveLength(1);
    let checked = 0;
    for (const row of table!.rows) {
      for (const cell of row.cells) {
        const column = table!.columns.find((c) => c.id === cell.column)!;
        for (const size of [column.minMm ?? 1, column.maxMm ?? 150]) {
          const choices = { ...column.choices, ...row.choices };
          if (cell.bands) {
            for (const band of cell.bands) {
              const which = band.id === 'capsule' ? ['capsule'] : ['washout', 'growth'];
              for (const w of which) {
                const out = ok(run({ ...choices, which: w }, { size }));
                expect(out.headline, `${row.id}|${cell.column}|${band.id}|${w}|${size}`).toBe(band.text);
                expect(out.at).toEqual({ table: 'dx', row: row.id, column: cell.column, band: band.id });
              }
              checked++;
            }
            continue;
          }
          const out = ok(run(choices, { size }));
          expect(out.headline, `${row.id}|${cell.column}|${size}`).toBe(cell.text);
          expect(out.at).toEqual({ table: 'dx', row: row.id, column: cell.column });
          checked++;
        }
      }
    }
    // 3 rows × 5 columns, one cell split in two bands: 16 targets, each at both of its edges.
    expect(checked).toBe(32);
  });

  test('the table matches the core, cell by cell', () => {
    const chart = liRads.chart!;
    if (chart.kind !== 'tables') throw new Error('LI-RADS is a table chart');
    const grid = chart.tables[0]!.rows.map((r) => r.cells.map((c) => c.bands?.map((b) => `${b.label}: ${b.text}`).join(' / ') ?? c.text));
    expect(grid).toEqual([
      ['LR-3', 'LR-3', 'LR-3', 'LR-3', 'LR-4'],
      ['LR-3', 'LR-4', 'LR-4', 'Capsule: LR-4 / Washout or threshold growth: LR-5', 'LR-5'],
      ['LR-4', 'LR-4', 'LR-4', 'LR-5', 'LR-5'],
    ]);
    expect(chart.tables[0]!.columns.map((c) => [c.label, c.sub, c.choices])).toEqual([
      ['No APHE', '< 20 mm', { aphe: 'none' }],
      ['No APHE', '≥ 20 mm', { aphe: 'none' }],
      ['Nonrim APHE', '< 10 mm', { aphe: 'nonrim' }],
      ['Nonrim APHE', '10–19 mm', { aphe: 'nonrim' }],
      ['Nonrim APHE', '≥ 20 mm', { aphe: 'nonrim' }],
    ]);
  });
});

// The page shades the column chartTarget picks; the module lights the cell compute names.
// LI-RADS sets no rounding rule, so just under an edge they must still agree (integration, 1a-ii).
test.each([9.6, 9.99, 10, 19.6, 19.99, 20])('at %s mm the shaded column is the column compute lights', (size) => {
  const chart = liRads.chart!;
  if (chart.kind !== 'tables') throw new Error('LI-RADS is a table chart');
  const choices = { aphe: 'nonrim', features: 'two' };
  const outcome = liRads.compute({ size }, 'size', choices);
  expect(outcome.status).toBe('ok');
  const at = outcome.status === 'ok' && outcome.at && 'column' in outcome.at ? outcome.at.column : undefined;
  expect(chartTarget(chart, choices, { size }).column).toBe(at);
});
