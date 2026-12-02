import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { countedMm, fleischner } from '../../../shared/calculators/fleischner.ts';
import type { Choices, Outcome, Values } from '../../../shared/calculators/types.ts';

const run = (choices: Choices, values: Values): Outcome => fleischner.compute(values, undefined, choices);
const ok = (out: Outcome) => {
  if (out.status !== 'ok') throw new Error(`expected advice, got ${out.status}: ${out.message}`);
  return out;
};
const headline = (choices: Choices, values: Values) => ok(run(choices, values)).headline;

// The table's cells (Radiology 2017;284:228–243, journal p230), in the stage 3 page's shorter wording
// (approved mockup, 2026-11-30; the owner signs it off at the preview).
const SOLID_SINGLE_LOW_6_8 = 'CT at 6–12 months, then consider CT at 18–24 months';
const SOLID_SINGLE_HIGH_6_8 = 'CT at 6–12 months, then CT at 18–24 months';
const SOLID_SINGLE_OVER_8 = 'Consider CT at 3 months, PET/CT, or tissue sampling';
const SOLID_MULTIPLE_LOW_6_UP = 'CT at 3–6 months, then consider CT at 18–24 months';
const SOLID_MULTIPLE_HIGH_6_UP = 'CT at 3–6 months, then at 18–24 months';
const NONE = 'No routine follow-up';
const OPTIONAL_12 = 'Optional CT at 12 months';
const GGN_SINGLE_6_UP = 'CT at 6–12 months; if it persists, CT every 2 years to 5 years';
const PART_SOLID_COMPONENT_UNDER_6 = 'CT at 3–6 months; if unchanged, yearly CT for 5 years';
const PART_SOLID_COMPONENT_6_8 = 'Consider CT at 3–6 months; if it persists, highly suspicious';
const PART_SOLID_COMPONENT_OVER_8 = 'PET/CT, biopsy or resection';
const SUBSOLID_MULTIPLE_UNDER_6 = 'CT at 3–6 months; if stable, consider CT at 2 and 4 years';
const SUBSOLID_MULTIPLE_6_UP = 'CT at 3–6 months, then manage by the most suspicious nodule';

// Each entry was checked by eye against the case's expected text in the audit's case file.
const EXPECTED: Record<string, string> = {
  'f2017-solid-single-low-5-0': NONE,
  'f2017-solid-single-low-5-4': NONE,
  'f2017-solid-single-low-5-6': SOLID_SINGLE_LOW_6_8,
  'f2017-solid-single-low-6-0': SOLID_SINGLE_LOW_6_8,
  'f2017-solid-single-low-8-0': SOLID_SINGLE_LOW_6_8,
  'f2017-solid-single-low-8-4': SOLID_SINGLE_LOW_6_8,
  'f2017-solid-single-low-8-6': SOLID_SINGLE_OVER_8,
  'f2017-solid-single-low-9-0': SOLID_SINGLE_OVER_8,
  'f2017-solid-single-high-5-0': OPTIONAL_12,
  'f2017-solid-single-high-5-6': SOLID_SINGLE_HIGH_6_8,
  'f2017-solid-single-high-6-0': SOLID_SINGLE_HIGH_6_8,
  'f2017-solid-single-high-8-0': SOLID_SINGLE_HIGH_6_8,
  'f2017-solid-single-high-8-4': SOLID_SINGLE_HIGH_6_8,
  'f2017-solid-single-high-9-0': SOLID_SINGLE_OVER_8,
  'f2017-solid-multiple-low-5-0': NONE,
  'f2017-solid-multiple-low-5-6': SOLID_MULTIPLE_LOW_6_UP,
  'f2017-solid-multiple-low-6-0': SOLID_MULTIPLE_LOW_6_UP,
  'f2017-solid-multiple-low-8-0': SOLID_MULTIPLE_LOW_6_UP,
  'f2017-solid-multiple-low-9-0': SOLID_MULTIPLE_LOW_6_UP,
  'f2017-solid-multiple-high-5-0': OPTIONAL_12,
  'f2017-solid-multiple-high-6-0': SOLID_MULTIPLE_HIGH_6_UP,
  'f2017-solid-multiple-high-8-0': SOLID_MULTIPLE_HIGH_6_UP,
  'f2017-solid-multiple-high-8-4': SOLID_MULTIPLE_HIGH_6_UP,
  'f2017-solid-multiple-high-9-0': SOLID_MULTIPLE_HIGH_6_UP,
  'f2017-ggn-single-low-5-0': NONE,
  'f2017-ggn-single-low-5-6': GGN_SINGLE_6_UP,
  'f2017-ggn-single-low-6-0': GGN_SINGLE_6_UP,
  'f2017-ggn-single-high-5-0': NONE,
  'f2017-ggn-single-high-12-0': GGN_SINGLE_6_UP,
  'f2017-partsolid-single-low-5-0': NONE,
  'f2017-partsolid-single-low-5-6': PART_SOLID_COMPONENT_UNDER_6,
  'f2017-partsolid-single-low-6-0': PART_SOLID_COMPONENT_UNDER_6,
  'f2017-partsolid-single-solid-entered-4': PART_SOLID_COMPONENT_UNDER_6,
  'f2017-partsolid-single-solid-7': PART_SOLID_COMPONENT_6_8,
  'f2017-partsolid-single-solid-9': PART_SOLID_COMPONENT_OVER_8,
  'f2017-subsolid-multiple-ggn-5-0': SUBSOLID_MULTIPLE_UNDER_6,
  'f2017-subsolid-multiple-ggn-5-6': SUBSOLID_MULTIPLE_6_UP,
  'f2017-subsolid-multiple-ggn-6-0': SUBSOLID_MULTIPLE_6_UP,
  'f2017-subsolid-multiple-partsolid-5-0': SUBSOLID_MULTIPLE_UNDER_6,
  'f2017-subsolid-multiple-partsolid-8-0': SUBSOLID_MULTIPLE_6_UP,
};

// The old form had one size box; these cases are entered as the paper means them.
const OVERRIDES: Record<string, Values> = {
  'f2017-partsolid-single-low-5-6': { solid: 3 },
  'f2017-partsolid-single-low-6-0': { solid: 3 },
  'f2017-partsolid-single-solid-entered-4': { size: 12, solid: 4 },
  'f2017-partsolid-single-solid-7': { size: 12, solid: 7 },
  'f2017-partsolid-single-solid-9': { size: 15, solid: 9 },
};

type AuditCase = { id: string; inputs: { size_mm: string; nodule_type: string; patient_risk: string; multiplicity: string } };
const CASES: AuditCase[] = JSON.parse(readFileSync('docs/audit/batch-1/cases/fleischner.json', 'utf8')).cases;

describe('Fleischner 2017', () => {
  test("the audit's 40 cases give the paper's advice", () => {
    expect(CASES).toHaveLength(40);
    expect(Object.keys(EXPECTED).sort()).toEqual(CASES.map((c) => c.id).sort());
    for (const c of CASES) {
      const choices = { type: c.inputs.nodule_type, count: c.inputs.multiplicity, risk: c.inputs.patient_risk };
      const values = { size: Number(c.inputs.size_mm), ...OVERRIDES[c.id] };
      expect(headline(choices, values), c.id).toBe(EXPECTED[c.id]);
    }
  });

  test('rounding at the cut-offs', () => {
    expect(countedMm(5.5)).toBe(6);
    const solid = { type: 'solid', count: 'single', risk: 'low' };
    expect(headline(solid, { size: 5.4 })).toBe(NONE);
    expect(headline(solid, { size: 5.5 })).toBe(SOLID_SINGLE_LOW_6_8);
    expect(headline(solid, { size: 5.6 })).toBe(SOLID_SINGLE_LOW_6_8);
    expect(headline(solid, { size: 8.4 })).toBe(SOLID_SINGLE_LOW_6_8);
    expect(headline(solid, { size: 8.5 })).toBe(SOLID_SINGLE_OVER_8);
    const partSolid = { type: 'part-solid', count: 'single' };
    expect(headline(partSolid, { size: 12, solid: 5.4 })).toBe(PART_SOLID_COMPONENT_UNDER_6);
    expect(headline(partSolid, { size: 12, solid: 5.5 })).toBe(PART_SOLID_COMPONENT_6_8);
    expect(headline(partSolid, { size: 12, solid: 8.4 })).toBe(PART_SOLID_COMPONENT_6_8);
    expect(headline(partSolid, { size: 12, solid: 8.5 })).toBe(PART_SOLID_COMPONENT_OVER_8);
  });

  test('a single part-solid nodule under 6 mm needs no solid part', () => {
    const partSolid = { type: 'part-solid', count: 'single' };
    const small = ok(run(partSolid, { size: 5 }));
    expect(small.headline).toBe(NONE);
    expect(small.notes).toContain('Under 6 mm a nodule can’t be called part solid.');
    expect(run(partSolid, { size: 5.6 })).toEqual({ status: 'incomplete', message: 'Still needed: solid part.' });
  });

  test('what is still needed', () => {
    expect(run({}, {})).toEqual({ status: 'incomplete', message: 'Still needed: nodule type, number, average diameter.' });
    expect(run({ type: 'solid' }, {})).toEqual({ status: 'incomplete', message: 'Still needed: number, risk, average diameter.' });
    expect(run({ type: 'solid', count: 'single', risk: 'low' }, {})).toEqual({ status: 'incomplete', message: 'Still needed: average diameter.' });
    expect(run({ type: 'nodular', count: 'single' }, { size: 7 })).toEqual({ status: 'incomplete', message: 'Still needed: nodule type.' });
  });

  test('a size under 1 mm is taken for centimetres', () => {
    const solid = { type: 'solid', count: 'single', risk: 'low' };
    expect(run(solid, { size: 0.6 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 6, not 0.6).' });
    expect(run(solid, { size: 0 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 mm.' });
    expect(run(solid, { size: -2 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 mm.' });
  });

  test('a size or solid part typed in centimetres is refused', () => {
    const solid = { type: 'solid', count: 'single', risk: 'low' };
    expect(run(solid, { size: 1.2 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 12, not 1.2).' });
    expect(run(solid, { size: 1.5 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 15, not 1.5).' });
    expect(run(solid, { size: 2.9 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 29, not 2.9).' });
    expect(headline(solid, { size: 3.5 })).toBe(NONE);
    expect(headline(solid, { size: 2 })).toBe(NONE);
    const partSolid = { type: 'part-solid', count: 'single' };
    expect(run(partSolid, { size: 12, solid: 0.7 })).toEqual({ status: 'invalid', message: 'Enter the solid part in millimetres (e.g. 7, not 0.7).' });
    expect(run(partSolid, { size: 12, solid: 0.4 })).toEqual({ status: 'invalid', message: 'Enter the solid part in millimetres (e.g. 4, not 0.4).' });
    expect(run(partSolid, { size: 15, solid: 1.2 })).toEqual({ status: 'invalid', message: 'Enter the solid part in millimetres (e.g. 12, not 1.2).' });
  });

  test('for multiple nodules the size is the largest; the most suspicious guides management', () => {
    const count = fleischner.groups.flatMap((g) => g.fields).find((f) => f.key === 'count');
    expect(count?.hint).toBe('For multiple nodules, enter the largest. The most suspicious one (which may not be the largest) guides management.');
  });

  test('the size label says how to measure, since the quick view shows no hints (owner, 2026-11-25)', () => {
    const size = fleischner.groups.flatMap((g) => g.fields).find((f) => f.key === 'size');
    expect(size?.label).toBe('Average diameter');
    expect(size?.hint).toBe('Largest, if several');
  });

  test("the solid part field is labelled 'Solid part' (approved mockup, 2026-11-30)", () => {
    const solid = fleischner.groups.flatMap((g) => g.fields).find((f) => f.key === 'solid');
    expect(solid).toMatchObject({ label: 'Solid part', hint: 'Part solid only' });
  });

  test('the solid part must be smaller than the whole nodule', () => {
    const partSolid = { type: 'part-solid', count: 'single' };
    const message = 'The solid part must be smaller than the whole nodule.';
    expect(run(partSolid, { size: 8, solid: 8 })).toEqual({ status: 'invalid', message });
    expect(run(partSolid, { size: 8, solid: 9 })).toEqual({ status: 'invalid', message });
    expect(run(partSolid, { size: 8, solid: 0 })).toEqual({ status: 'invalid', message: 'Solid part must be greater than 0 mm.' });
  });

  test('risk is ignored for subsolid nodules', () => {
    const base = { type: 'ground-glass', count: 'single' };
    const without = run(base, { size: 7 });
    expect(run({ ...base, risk: 'low' }, { size: 7 })).toEqual(without);
    expect(run({ ...base, risk: 'high' }, { size: 7 })).toEqual(without);
  });

  describe('notes', () => {
    const notes = (choices: Choices, values: Values) => ok(run(choices, values)).notes ?? [];
    const PERIFISSURAL =
      'Perifissural or juxtapleural with lymph-node morphology: no follow-up, even over 6 mm. Consider CT at 6–12 months if spiculated, displacing the fissure, or with a cancer history.';
    const MOST_SUSPICIOUS = 'Manage by the most suspicious nodule.';

    test('a small solid nodule in a low-risk patient has none', () => {
      expect(notes({ type: 'solid', count: 'single', risk: 'low' }, { size: 4 })).toEqual([]);
    });
    test('high risk, single solid under 6 mm: the 12-month option', () => {
      expect(notes({ type: 'solid', count: 'single', risk: 'high' }, { size: 4 })).toEqual([
        'Consider CT at 12 months if the morphology is suspicious or it is in an upper lobe.',
      ]);
    });
    test('multiple solid: the most suspicious nodule guides, and from 6 mm the perifissural exception', () => {
      expect(notes({ type: 'solid', count: 'multiple', risk: 'low' }, { size: 4 })).toEqual([MOST_SUSPICIOUS]);
      expect(notes({ type: 'solid', count: 'multiple', risk: 'low' }, { size: 7 })).toEqual([MOST_SUSPICIOUS, PERIFISSURAL]);
    });
    test('single solid from 6 mm: the perifissural exception', () => {
      expect(notes({ type: 'solid', count: 'single', risk: 'high' }, { size: 7 })).toEqual([PERIFISSURAL]);
      expect(notes({ type: 'solid', count: 'single', risk: 'low' }, { size: 12 })).toEqual([PERIFISSURAL]);
    });
    test('single ground glass: suspicious small ones, resection, and the 6-month first scan', () => {
      expect(notes({ type: 'ground-glass', count: 'single' }, { size: 4 })).toEqual([
        'If suspicious, consider CT at 2 and 4 years. New solid part or growth: consider resection.',
      ]);
      expect(notes({ type: 'ground-glass', count: 'single' }, { size: 12 })).toEqual([
        'First CT at 6 months, especially if over 10 mm or with bubbly lucencies.',
        'New solid part or growth: consider resection.',
      ]);
    });
    test('single part solid: highly suspicious from a 6 mm component; over 8 mm the first-scan caution', () => {
      expect(notes({ type: 'part-solid', count: 'single' }, { size: 12, solid: 4 })).toEqual([]);
      expect(notes({ type: 'part-solid', count: 'single' }, { size: 12, solid: 7 })).toEqual([
        'Lobulated, cystic, or a growing solid part: PET/CT, biopsy or resection.',
      ]);
      expect(notes({ type: 'part-solid', count: 'single' }, { size: 15, solid: 9 })).toEqual([
        'Consider CT at 3–6 months to check it persists: nodules that resolve can also have large solid parts.',
      ]);
    });
    test('single part solid under 6 mm: managed like ground glass of that size (owner, 2026-11-25)', () => {
      expect(notes({ type: 'part-solid', count: 'single' }, { size: 5 })).toEqual([
        'Under 6 mm a nodule can’t be called part solid.',
        'Manage as ground glass: if suspicious, consider CT at 2 and 4 years.',
      ]);
    });
    test('multiple ground glass under 6 mm: usually benign; the paper says it of pure ground glass only (owner, 2026-12-01)', () => {
      expect(notes({ type: 'ground-glass', count: 'multiple' }, { size: 4 })).toEqual([
        'Usually benign. Selected high-risk patients: consider CT at 2 and 4 years.',
      ]);
      expect(notes({ type: 'part-solid', count: 'multiple' }, { size: 4 })).toEqual([]);
      expect(notes({ type: 'part-solid', count: 'multiple' }, { size: 8 })).toEqual([]);
    });
  });

  test('no working lines: the subject carries the size counted (owner, 2026-11-25)', () => {
    expect(ok(run({ type: 'solid', count: 'single', risk: 'low' }, { size: 5.6 })).details).toEqual([]);
    expect(ok(run({ type: 'part-solid', count: 'single' }, { size: 12, solid: 4 })).details).toEqual([]);
  });

  test('the result says what it is for and the size counted, so a wrong tap or entry shows (owner, 2026-11-25)', () => {
    const subject = (choices: Choices, values: Values) => ok(run(choices, values)).subject;
    expect(subject({ type: 'solid', count: 'single', risk: 'low' }, { size: 7 })).toBe('Single solid nodule, 7 mm, low risk');
    expect(subject({ type: 'solid', count: 'single', risk: 'low' }, { size: 5.6 })).toBe('Single solid nodule, 6 mm, low risk');
    expect(subject({ type: 'solid', count: 'multiple', risk: 'high' }, { size: 7 })).toBe('Multiple solid nodules, largest 7 mm, high risk');
    expect(subject({ type: 'ground-glass', count: 'single', risk: 'high' }, { size: 7 })).toBe('Single ground-glass nodule, 7 mm');
    expect(subject({ type: 'part-solid', count: 'single' }, { size: 12, solid: 4.4 })).toBe('Single part-solid nodule, 12 mm, solid part 4 mm');
    expect(subject({ type: 'part-solid', count: 'single' }, { size: 5 })).toBe('Single part-solid nodule, 5 mm');
    expect(subject({ type: 'part-solid', count: 'multiple' }, { size: 8 })).toBe('Multiple part-solid nodules, largest 8 mm');
  });

  test('the report line', () => {
    const report = (choices: Choices, values: Values) => ok(run(choices, values)).report;
    expect(report({ type: 'solid', count: 'single', risk: 'low' }, { size: 7 })).toBe(
      'Fleischner 2017 (single solid nodule, 7 mm average diameter, low risk): CT at 6–12 months, then consider CT at 18–24 months.',
    );
    expect(report({ type: 'solid', count: 'multiple', risk: 'high' }, { size: 6.6 })).toBe(
      'Fleischner 2017 (multiple solid nodules, largest 7 mm average diameter, high risk): CT at 3–6 months, then at 18–24 months.',
    );
    expect(report({ type: 'ground-glass', count: 'single' }, { size: 7 })).toBe(
      `Fleischner 2017 (single ground-glass nodule, 7 mm average diameter): ${GGN_SINGLE_6_UP}.`,
    );
    expect(report({ type: 'part-solid', count: 'single' }, { size: 12, solid: 4 })).toBe(
      `Fleischner 2017 (single part-solid nodule, 12 mm average diameter with a 4 mm solid part): ${PART_SOLID_COMPONENT_UNDER_6}.`,
    );
    expect(report({ type: 'part-solid', count: 'multiple' }, { size: 8 })).toBe(
      `Fleischner 2017 (multiple part-solid nodules, largest 8 mm average diameter): ${SUBSOLID_MULTIPLE_6_UP}.`,
    );
  });

  test('says what it is; the quick view links to its topic page, not the paper (stage 3)', () => {
    expect(fleischner).toMatchObject({
      id: 'fleischner',
      implements: 'Fleischner Society 2017',
      citation: { short: 'MacMahon et al., Radiology 2017' },
    });
    expect(fleischner.link).toBeUndefined();
    expect(ok(run({ type: 'solid', count: 'single', risk: 'low' }, { size: 7 })).textHeadline).toBe(true);
  });

  describe('no follow-up for benign features (gap nodules-that-need-no-follow-up-benign-calcificat)', () => {
    const benign = fleischner.groups.flatMap((g) => g.fields).find((f) => f.key === 'benign');

    test('is an optional choice, first, with the three features the paper says need no CT follow-up', () => {
      expect(fleischner.groups[0]!.fields[0]!.key).toBe('benign');
      expect(benign).toMatchObject({ kind: 'choice', label: 'No follow-up needed if', optional: true });
      expect(benign?.kind === 'choice' && benign.options.map((o) => [o.value, o.label])).toEqual([
        ['calcified', 'Benign calcification'],
        ['fat', 'Fat'],
        ['lymph-node', 'Typical lymph node'],
      ]);
    });

    test('a benign feature gives no follow-up whatever else is set, or not set', () => {
      for (const [choices, values] of [
        [{ benign: 'calcified' }, {}],
        [{ benign: 'calcified', type: 'solid', count: 'single', risk: 'high' }, { size: 12 }],
        [{ benign: 'calcified', type: 'part-solid', count: 'single' }, { size: 12 }],
      ] as [Choices, Values][]) {
        const out = ok(run(choices, values));
        expect(out).toMatchObject({ headline: 'No follow-up', exit: 'benign', subject: 'Benign calcification' });
        expect(out.at).toBeUndefined();
      }
      expect(ok(run({ benign: 'fat' }, {})).report).toBe('Fleischner 2017 (fat): No follow-up.');
      expect(ok(run({ benign: 'lymph-node' }, {})).notes?.length).toBe(1);
    });

    test("clearing the benign choice gives the table's advice again", () => {
      const solid = { type: 'solid', count: 'single', risk: 'high' };
      expect(headline({ ...solid, benign: undefined }, { size: 7 })).toBe(SOLID_SINGLE_HIGH_6_8);
      expect(headline({ ...solid, benign: 'nonsense' }, { size: 7 })).toBe(SOLID_SINGLE_HIGH_6_8);
    });
  });

  test('the chart: every cell and band is reachable and says what compute says there', () => {
    const chart = fleischner.chart!;
    if (chart.kind !== 'tables') throw new Error('Fleischner is a table chart');
    expect(chart.tabs).toBe('type');
    const inside = (r: { minMm?: number; maxMm?: number }) => r.minMm ?? (r.maxMm !== undefined ? r.maxMm : 1);
    let checked = 0;
    for (const table of chart.tables) {
      const type = table.id === 'solid' ? 'solid' : undefined;
      for (const row of table.rows) {
        for (const cell of row.cells) {
          const column = table.columns.find((c) => c.id === cell.column)!;
          const size = inside(column) + (table.id === 'subsolid' && column.id === 'ge6' ? 6 : 0);
          const choices = { type: row.choices.type ?? type ?? 'ground-glass', ...row.choices };
          if (cell.bands) {
            for (const band of cell.bands) {
              const out = ok(run(choices, { size, solid: inside(band) }));
              expect(out.headline, `${table.id}|${row.id}|${cell.column}|${band.id}`).toBe(band.text);
              expect(out.at).toEqual({ table: table.id, row: row.id, column: cell.column, band: band.id });
              checked++;
            }
            continue;
          }
          const out = ok(run(choices, { size }));
          expect(out.headline, `${table.id}|${row.id}|${cell.column}`).toBe(cell.text);
          expect(out.at).toEqual({ table: table.id, row: row.id, column: cell.column });
          checked++;
        }
      }
    }
    // 4 solid rows × 3 columns + ground glass 2 + part solid (1 + 3 bands) + multiple 2.
    expect(checked).toBe(20);
  });
});
