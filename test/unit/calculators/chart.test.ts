import { describe, expect, it } from 'vitest';
import { bandFor, chartTarget, flowOpen, flowPath, flowRoute } from '../../../shared/calculators/chart.ts';
import type { Chart, ChartFlow } from '../../../shared/calculators/types.ts';

// Two tables chosen by a tab, like Fleischner's solid and subsolid tables.
const CHART: Chart = {
  kind: 'tables',
  tabs: 'type',
  tables: [
    {
      id: 'solid',
      label: 'Solid',
      when: { type: ['solid'] },
      sizeKey: 'size',
      columns: [
        { id: 'lt6', label: '< 6 mm', maxMm: 5 },
        { id: '6-8', label: '6–8 mm', minMm: 6, maxMm: 8 },
        { id: 'gt8', label: '> 8 mm', minMm: 9 },
      ],
      rows: [
        { id: 'single-low', label: 'Single, low risk', choices: { count: 'single', risk: 'low' }, cells: [] },
        { id: 'single-high', label: 'Single, high risk', choices: { count: 'single', risk: 'high' }, cells: [] },
        { id: 'multiple-low', label: 'Multiple, low risk', choices: { count: 'multiple', risk: 'low' }, cells: [] },
      ],
    },
    {
      id: 'subsolid',
      label: 'Subsolid',
      when: { type: ['ground-glass', 'part-solid'] },
      sizeKey: 'size',
      bandKey: 'solid',
      columns: [
        { id: 'lt6', label: '< 6 mm', maxMm: 5 },
        { id: 'ge6', label: '≥ 6 mm', minMm: 6 },
      ],
      rows: [
        {
          id: 'ps',
          label: 'Single part solid',
          choices: { type: 'part-solid', count: 'single' },
          cells: [
            { column: 'lt6', text: 'a' },
            {
              column: 'ge6',
              text: 'b',
              bands: [
                { id: 'c-lt6', label: '< 6', text: 'b1', maxMm: 5 },
                { id: 'c-ge6', label: '≥ 6', text: 'b2', minMm: 6 },
              ],
            },
          ],
        },
        { id: 'multi', label: 'Multiple', choices: { count: 'multiple' }, cells: [] },
      ],
    },
  ],
};

describe('chartTarget', () => {
  it('lights no table until the tab choice is made', () => {
    expect(chartTarget(CHART, {}, {})).toEqual({ rows: [] });
  });

  it('narrows the rows as choices are made', () => {
    expect(chartTarget(CHART, { type: 'solid' }, {}).rows).toEqual(['single-low', 'single-high', 'multiple-low']);
    expect(chartTarget(CHART, { type: 'solid', count: 'single' }, {}).rows).toEqual(['single-low', 'single-high']);
    expect(chartTarget(CHART, { type: 'solid', count: 'single', risk: 'high' }, {})).toEqual({ table: 'solid', rows: ['single-high'] });
  });

  it('follows the size rounded to the whole millimetre into its column', () => {
    const col = (size: number) => chartTarget(CHART, { type: 'solid' }, { size }).column;
    expect([col(5.4), col(5.5), col(8.4), col(8.5)]).toEqual(['lt6', '6-8', '6-8', 'gt8']);
  });

  it('lights a band only when one row is left and its cell has bands', () => {
    expect(chartTarget(CHART, { type: 'part-solid' }, { size: 10, solid: 7 })).toEqual({ table: 'subsolid', rows: ['ps', 'multi'], column: 'ge6' });
    expect(chartTarget(CHART, { type: 'part-solid', count: 'single' }, { size: 10, solid: 4 })).toEqual({
      table: 'subsolid',
      rows: ['ps'],
      column: 'ge6',
      band: 'c-lt6',
    });
  });

  it('lights no column for a size of 0, a negative or a blank', () => {
    for (const size of [0, -3, undefined]) expect(chartTarget(CHART, { type: 'solid' }, { size }).column).toBeUndefined();
  });
});

describe('bandFor', () => {
  const sub = CHART.tables[1]!;
  it("finds the band a second size falls in, for one row's cell", () => {
    expect(bandFor(sub, 'ps', 'ge6', 4.4)).toBe('c-lt6');
    expect(bandFor(sub, 'ps', 'ge6', 6)).toBe('c-ge6');
  });
  it('gives nothing for a cell without bands, or a blank or zero size', () => {
    expect(bandFor(sub, 'ps', 'lt6', 4)).toBeUndefined();
    expect(bandFor(sub, 'ps', 'ge6', undefined)).toBeUndefined();
    expect(bandFor(sub, 'ps', 'ge6', 0)).toBeUndefined();
  });
});

// A table whose columns stand for a choice and a size range together, like LI-RADS's
// "no APHE" and "nonrim APHE" columns, each split by size.
const CHOICE_COLUMNS: Chart = {
  kind: 'tables',
  tables: [
    {
      id: 'diag',
      label: 'Diagnostic table',
      when: {},
      sizeKey: 'size',
      columns: [
        { id: 'no-lt20', label: '< 20 mm', choices: { aphe: 'no' }, maxMm: 19 },
        { id: 'no-ge20', label: '≥ 20 mm', choices: { aphe: 'no' }, minMm: 20 },
        { id: 'yes-lt10', label: '< 10 mm', choices: { aphe: 'yes' }, maxMm: 9 },
        { id: 'yes-10-19', label: '10–19 mm', choices: { aphe: 'yes' }, minMm: 10, maxMm: 19 },
        { id: 'yes-ge20', label: '≥ 20 mm', choices: { aphe: 'yes' }, minMm: 20 },
      ],
      rows: [
        { id: 'none', label: 'None', choices: { extra: '0' }, cells: [] },
        { id: 'one', label: 'One', choices: { extra: '1' }, cells: [] },
      ],
    },
  ],
};

// Tables without a size: columns picked by choices alone, or a single criteria column.
const NO_SIZE: Chart = {
  kind: 'tables',
  tabs: 'kind',
  tables: [
    {
      id: 'by-modality',
      label: 'Classes',
      when: { kind: ['modality'] },
      columns: [
        { id: 'ct', label: 'CT', choices: { modality: 'ct' } },
        { id: 'mr', label: 'MRI', choices: { modality: 'mr' } },
      ],
      rows: [
        { id: 'i', label: 'I', choices: { cls: 'i' }, cells: [] },
        { id: 'ii', label: 'II', choices: { cls: 'ii' }, cells: [] },
      ],
    },
    {
      id: 'criteria',
      label: 'Criteria',
      when: { kind: ['criteria'] },
      columns: [{ id: 'text', label: 'Features' }],
      rows: [{ id: 'i', label: 'I', choices: { cls: 'i' }, cells: [] }],
    },
  ],
};

describe('chartTarget with columns that stand for choices', () => {
  it('lights no column while the size fits columns of more than one choice', () => {
    expect(chartTarget(CHOICE_COLUMNS, {}, { size: 15 }).column).toBeUndefined();
  });

  it('picks the column of the chosen value that the size falls in', () => {
    const col = (aphe: string, size: number) => chartTarget(CHOICE_COLUMNS, { aphe }, { size }).column;
    expect([col('yes', 9), col('yes', 10), col('yes', 19), col('yes', 20)]).toEqual(['yes-lt10', 'yes-10-19', 'yes-10-19', 'yes-ge20']);
    expect([col('no', 19), col('no', 20)]).toEqual(['no-lt20', 'no-ge20']);
  });

  it('still needs the size to pick a column that is a size range', () => {
    expect(chartTarget(CHOICE_COLUMNS, { aphe: 'yes' }, {}).column).toBeUndefined();
  });

  it('narrows the rows as before', () => {
    expect(chartTarget(CHOICE_COLUMNS, { aphe: 'no', extra: '1' }, { size: 25 })).toEqual({ table: 'diag', rows: ['one'], column: 'no-ge20' });
  });
});

describe('chartTarget for a table without a size', () => {
  it('picks the column from the choices when exactly one is left', () => {
    expect(chartTarget(NO_SIZE, { kind: 'modality' }, {}).column).toBeUndefined();
    expect(chartTarget(NO_SIZE, { kind: 'modality', modality: 'mr', cls: 'ii' }, {})).toEqual({ table: 'by-modality', rows: ['ii'], column: 'mr' });
  });

  it('always lights a single column that stands for nothing', () => {
    expect(chartTarget(NO_SIZE, { kind: 'criteria' }, {})).toEqual({ table: 'criteria', rows: ['i'], column: 'text' });
  });

  it('is not moved by typed numbers', () => {
    expect(chartTarget(NO_SIZE, { kind: 'modality', modality: 'ct' }, { size: 30 }).column).toBe('ct');
  });
});

// Rows picked by a number the module works out (TI-RADS's point total, from `derive`), and
// bands whose ranges are in their field's own unit (cm), compared as entered.
const BY_NUMBER: Extract<Chart, { kind: 'tables' }> = {
  kind: 'tables',
  tables: [
    {
      id: 'levels',
      label: 'Level',
      when: {},
      bandKey: 'size',
      columns: [{ id: 'advice', label: 'By size' }],
      rows: [
        { id: 'low', label: 'Low', choices: {}, range: { key: 'points', lte: 2 }, cells: [{ column: 'advice', text: 'None' }] },
        {
          id: 'high',
          label: 'High',
          choices: {},
          range: { key: 'points', gt: 2 },
          cells: [
            {
              column: 'advice',
              text: 'By size',
              bands: [
                { id: 'big', label: '≥ 1.5 cm', text: 'FNA', range: { gte: 1.5 } },
                { id: 'small', label: '< 1.5 cm', text: 'Watch', range: { lt: 1.5 } },
              ],
            },
          ],
        },
        { id: 'odd', label: 'Odd', choices: { kind: 'odd' }, range: { key: 'points', gt: 2 }, cells: [{ column: 'advice', text: 'Odd' }] },
      ],
    },
  ],
};

describe('rows picked by a number', () => {
  it('keeps every row while the number is blank', () => {
    expect(chartTarget(BY_NUMBER, {}, {})).toEqual({ table: 'levels', rows: ['low', 'high', 'odd'], column: 'advice' });
  });

  it('keeps the rows whose range holds the number, edges as written', () => {
    const rows = (points: number) => chartTarget(BY_NUMBER, { kind: 'plain' }, { points }).rows;
    expect([rows(0), rows(2), rows(2.5), rows(3)]).toEqual([['low'], ['low'], ['high'], ['high']]);
  });

  it('still needs the choices a row stands for', () => {
    expect(chartTarget(BY_NUMBER, { kind: 'odd' }, { points: 1 }).rows).toEqual(['low']);
    expect(chartTarget(BY_NUMBER, {}, { points: 5 }).rows).toEqual(['high', 'odd']);
  });
});

describe('bands with a range in their own unit', () => {
  const table = BY_NUMBER.tables[0]!;
  const band = (size: number | undefined) => chartTarget(BY_NUMBER, { kind: 'plain' }, { points: 3, size }).band;

  it('compares the size as entered, without rounding', () => {
    expect([band(1.49), band(1.5), band(0.01), band(9)]).toEqual(['small', 'big', 'small', 'big']);
    expect([bandFor(table, 'high', 'advice', 1.49), bandFor(table, 'high', 'advice', 1.5)]).toEqual(['small', 'big']);
  });

  it('matches nothing for a blank, zero or negative size, or a cell without bands', () => {
    for (const size of [undefined, 0, -1]) {
      expect(band(size)).toBeUndefined();
      expect(bandFor(table, 'high', 'advice', size)).toBeUndefined();
    }
    expect(bandFor(table, 'low', 'advice', 1)).toBeUndefined();
  });
});

// Tables whose `when` names more than the tab (PI-RADS: the zone, and DWI scored or X).
const ZONES: Chart = {
  kind: 'tables',
  tabs: 'zone',
  tables: [
    {
      id: 'pz',
      label: 'Peripheral zone',
      when: { zone: ['pz'], dwi: ['s1', 's2'] },
      columns: [
        { id: 'neg', label: 'DCE −', choices: { dce: 'neg' } },
        { id: 'pos', label: 'DCE +', choices: { dce: 'pos' } },
      ],
      rows: [
        { id: 's1', label: '1', choices: { dwi: 's1' }, cells: [] },
        { id: 's2', label: '2', choices: { dwi: 's2' }, cells: [] },
      ],
    },
    {
      id: 'tz',
      label: 'Transition zone',
      when: { zone: ['tz'], dwi: ['s1', 's2'] },
      columns: [
        { id: 's1', label: 'DWI 1', choices: { dwi: 's1' } },
        { id: 's2', label: 'DWI 2', choices: { dwi: 's2' } },
      ],
      rows: [
        { id: 's1', label: '1', choices: { t2: 's1' }, cells: [] },
        { id: 's2', label: '2', choices: { t2: 's2' }, cells: [] },
      ],
    },
    {
      id: 'nodwi',
      label: 'Without DWI',
      when: { zone: ['pz', 'tz'], dwi: ['x'] },
      columns: [{ id: 'neg', label: 'DCE −', choices: { dce: 'neg' } }],
      rows: [{ id: 's1', label: '1', choices: { t2: 's1' }, cells: [] }],
    },
  ],
};

describe('a table whose when names more than the tab', () => {
  it('is shown while its other choices are unchosen: the first table that can still hold', () => {
    expect(chartTarget(ZONES, { zone: 'tz' }, {})).toEqual({ table: 'tz', rows: ['s1', 's2'] });
    expect(chartTarget(ZONES, { zone: 'tz', t2: 's2' }, {})).toEqual({ table: 'tz', rows: ['s2'] });
    expect(chartTarget(ZONES, { zone: 'pz', dce: 'pos' }, {})).toEqual({ table: 'pz', rows: ['s1', 's2'], column: 'pos' });
  });

  it('gives way to the table whose when holds once they are chosen', () => {
    expect(chartTarget(ZONES, { zone: 'tz', dwi: 'x' }, {}).table).toBe('nodwi');
    expect(chartTarget(ZONES, { zone: 'tz', dwi: 's2' }, {}).table).toBe('tz');
  });

  it('shows no table for a choice no table can hold, or before the tab', () => {
    expect(chartTarget(ZONES, { zone: 'pz', dwi: 'zz' }, {})).toEqual({ rows: [] });
    expect(chartTarget(ZONES, { dwi: 's1' }, {})).toEqual({ rows: [] });
  });
});

// An adrenal-like flowchart: a size (cm) with a gap at zero, a density (HU), then a choice.
const FLOW: ChartFlow = {
  kind: 'flow',
  id: 'mass',
  label: 'Incidental mass',
  start: 'size',
  nodes: [
    {
      id: 'size',
      text: 'Size?',
      key: 'size',
      branches: [
        { id: 'small', label: '< 1 cm', range: { gt: 0, lt: 1 }, next: 'tiny' },
        { id: 'mid', label: '1–4 cm', range: { gte: 1, lt: 4 }, next: 'hu' },
        { id: 'big', label: '≥ 4 cm', range: { gte: 4 }, next: 'large' },
      ],
    },
    {
      id: 'hu',
      text: 'Unenhanced attenuation?',
      key: 'hu',
      branches: [
        { id: 'fat', label: '≤ 10 HU', range: { lte: 10 }, next: 'adenoma' },
        { id: 'dense', label: '> 10 HU', range: { gt: 10 }, next: 'washout' },
      ],
    },
    {
      id: 'washout',
      text: 'Washout?',
      key: 'washout',
      branches: [
        { id: 'yes', label: 'Yes', value: 'yes', next: 'adenoma' },
        { id: 'no', label: 'No', value: 'no', next: 'refer' },
      ],
    },
  ],
  ends: [
    { id: 'tiny', text: 'No follow-up' },
    { id: 'large', text: 'Resection' },
    { id: 'adenoma', text: 'Adenoma: no follow-up' },
    { id: 'refer', text: 'Further work-up' },
  ],
};

describe('flowPath', () => {
  it('stops at the first question when nothing is answered', () => {
    expect(flowPath(FLOW, {}, {})).toEqual({ steps: [{ node: 'size' }] });
  });

  it('walks numbers and choices to an end', () => {
    expect(flowPath(FLOW, { washout: 'yes' }, { size: 2, hu: 20 })).toEqual({
      steps: [
        { node: 'size', branch: 'mid' },
        { node: 'hu', branch: 'dense' },
        { node: 'washout', branch: 'yes' },
      ],
      end: 'adenoma',
    });
    expect(flowPath(FLOW, { washout: 'no' }, { size: 2, hu: 20 }).end).toBe('refer');
  });

  it('stops at the first question without an answer; that step has no branch', () => {
    expect(flowPath(FLOW, { washout: 'yes' }, { size: 2 })).toEqual({ steps: [{ node: 'size', branch: 'mid' }, { node: 'hu' }] });
    expect(flowPath(FLOW, {}, { size: 2, hu: 20 })).toEqual({
      steps: [{ node: 'size', branch: 'mid' }, { node: 'hu', branch: 'dense' }, { node: 'washout' }],
    });
  });

  it('honours each edge as written: lt and gte, lte and gt, on both sides', () => {
    const size = (size: number) => flowPath(FLOW, {}, { size }).steps[0]!.branch;
    expect([size(0.99), size(1), size(3.99), size(4)]).toEqual(['small', 'mid', 'mid', 'big']);
    const hu = (hu: number) => flowPath(FLOW, {}, { size: 2, hu }).steps[1]!.branch;
    expect([hu(-20), hu(10), hu(10.01)]).toEqual(['fat', 'fat', 'dense']);
  });

  it('reads the raw value, without rounding', () => {
    expect(flowPath(FLOW, {}, { size: 2, hu: 10.4 }).steps[1]!.branch).toBe('dense');
    expect(flowPath(FLOW, {}, { size: 0.6 }).end).toBe('tiny');
  });

  it('stops where a value fits no branch, without an end', () => {
    expect(flowPath(FLOW, {}, { size: 0 })).toEqual({ steps: [{ node: 'size' }] });
    expect(flowPath(FLOW, {}, { size: -2 })).toEqual({ steps: [{ node: 'size' }] });
    expect(flowPath(FLOW, { washout: 'maybe' }, { size: 2, hu: 20 })).toEqual({
      steps: [{ node: 'size', branch: 'mid' }, { node: 'hu', branch: 'dense' }, { node: 'washout' }],
    });
  });

  it('ignores answers off the path', () => {
    expect(flowPath(FLOW, { washout: 'no' }, { size: 5, hu: 0 })).toEqual({ steps: [{ node: 'size', branch: 'big' }], end: 'large' });
  });

  it('follows a tapped branch for a question left blank, and marks the step', () => {
    expect(flowPath(FLOW, {}, { size: 2 }, { hu: 'fat' })).toEqual({
      steps: [{ node: 'size', branch: 'mid' }, { node: 'hu', branch: 'fat', tapped: true }],
      end: 'adenoma',
    });
  });

  it('a typed value overrides a tapped number branch', () => {
    expect(flowPath(FLOW, {}, { size: 2, hu: 30 }, { hu: 'fat' })).toEqual({
      steps: [{ node: 'size', branch: 'mid' }, { node: 'hu', branch: 'dense' }, { node: 'washout' }],
    });
  });

  it('ignores a tap that names no branch of its question', () => {
    expect(flowPath(FLOW, {}, { size: 2 }, { hu: 'nonsense' })).toEqual({ steps: [{ node: 'size', branch: 'mid' }, { node: 'hu' }] });
  });

  it('throws on a malformed chart: a loop, or a next that is neither a question nor an end', () => {
    const loop: ChartFlow = {
      ...FLOW,
      nodes: [
        { id: 'a', text: 'A?', key: 'a', branches: [{ id: 'y', label: 'Yes', value: 'y', next: 'b' }] },
        { id: 'b', text: 'B?', key: 'b', branches: [{ id: 'y', label: 'Yes', value: 'y', next: 'a' }] },
      ],
      start: 'a',
    };
    expect(() => flowPath(loop, { a: 'y', b: 'y' }, {})).toThrow(/loop|twice/i);
    const lost: ChartFlow = { ...FLOW, nodes: [{ id: 'a', text: 'A?', key: 'a', branches: [{ id: 'y', label: 'Yes', value: 'y', next: 'nowhere' }] }], start: 'a' };
    expect(() => flowPath(lost, { a: 'y' }, {})).toThrow(/nowhere/);
  });
});

describe('flowOpen', () => {
  it('keeps everything open before the first answer', () => {
    expect([...flowOpen(FLOW, flowPath(FLOW, {}, {}))].sort()).toEqual(['adenoma', 'hu', 'large', 'refer', 'size', 'tiny', 'washout']);
  });

  it('keeps the path walked and what can still be reached from where it stopped', () => {
    expect([...flowOpen(FLOW, flowPath(FLOW, {}, { size: 2 }))].sort()).toEqual(['adenoma', 'hu', 'refer', 'size', 'washout']);
  });

  it('keeps only the path and its end once an end is reached', () => {
    expect([...flowOpen(FLOW, flowPath(FLOW, {}, { size: 2, hu: 5 }))].sort()).toEqual(['adenoma', 'hu', 'size']);
  });
});

describe('flowRoute', () => {
  // Two ways into the same question.
  const JOIN: ChartFlow = {
    kind: 'flow',
    id: 'join',
    label: 'Join',
    start: 'kind',
    nodes: [
      {
        id: 'kind',
        text: 'Kind?',
        key: 'kind',
        branches: [
          { id: 'a', label: 'A', value: 'a', next: 'x' },
          { id: 'b', label: 'B', value: 'b', next: 'x' },
          { id: 'c', label: 'C', value: 'c', next: 'done' },
        ],
      },
      { id: 'x', text: 'X?', key: 'x', branches: [{ id: 'y', label: 'Y', value: 'y', next: 'done' }] },
    ],
    ends: [{ id: 'done', text: 'Done' }],
  };

  it('gives the branches that lead from the start to a question', () => {
    expect(flowRoute(FLOW, 'washout', {}, {})).toEqual([
      { node: 'size', branch: 'mid' },
      { node: 'hu', branch: 'dense' },
    ]);
    expect(flowRoute(FLOW, 'size', {}, {})).toEqual([]);
  });

  it('keeps the answers already given where they lead there', () => {
    expect(flowRoute(JOIN, 'x', {}, {})).toEqual([{ node: 'kind', branch: 'a' }]);
    expect(flowRoute(JOIN, 'x', { kind: 'b' }, {})).toEqual([{ node: 'kind', branch: 'b' }]);
    expect(flowRoute(JOIN, 'x', { kind: 'c' }, {})).toEqual([{ node: 'kind', branch: 'a' }]);
  });

  it('gives nothing for a question the start cannot reach', () => {
    expect(flowRoute({ ...FLOW, start: 'washout' }, 'hu', {}, {})).toBeUndefined();
  });
});

// LI-RADS sets no rounding rule: its edges are "< 10" and "10–19" mm, so 9.6 mm is under 10
// (9.6 mm nonrim APHE with washout is LR-4, not LR-5). Fleischner rounds to the nearest mm.
describe('how a table counts a size', () => {
  const table = (sizeCount?: 'round' | 'floor'): Chart => ({
    kind: 'tables',
    tables: [{
      id: 't', label: 'T', when: {}, sizeKey: 'size', ...(sizeCount ? { sizeCount } : {}),
      columns: [{ id: 'lt10', label: '< 10', maxMm: 9 }, { id: '10-19', label: '10–19', minMm: 10, maxMm: 19 }, { id: 'ge20', label: '≥ 20', minMm: 20 }],
      rows: [{ id: 'r', label: 'R', choices: {}, cells: [{ column: 'lt10', text: 'a' }, { column: '10-19', text: 'b' }, { column: 'ge20', text: 'c' }] }],
    }],
  });
  const column = (chart: Chart, size: number) => (chart.kind === 'tables' ? chartTarget(chart, {}, { size }).column : undefined);

  it('rounds to the nearest whole mm by default (Fleischner)', () => {
    expect(column(table(), 9.6)).toBe('10-19');
    expect(column(table('round'), 19.5)).toBe('ge20');
  });

  it("counts whole mm down when the table says 'floor' (LI-RADS)", () => {
    expect(column(table('floor'), 9.6)).toBe('lt10');
    expect(column(table('floor'), 9.99)).toBe('lt10');
    expect(column(table('floor'), 10)).toBe('10-19');
    expect(column(table('floor'), 19.9)).toBe('10-19');
    expect(column(table('floor'), 20)).toBe('ge20');
  });

  it('still ignores a blank, zero or negative size', () => {
    expect(column(table('floor'), 0)).toBeUndefined();
    expect(column(table('floor'), -3)).toBeUndefined();
  });
});
