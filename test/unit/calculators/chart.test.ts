import { describe, expect, it } from 'vitest';
import { bandFor, chartTarget } from '../../../shared/calculators/chart.ts';
import type { Chart } from '../../../shared/calculators/types.ts';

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
