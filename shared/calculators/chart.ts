// What a chart lights for the choices and sizes entered so far. Pure, so the topic page,
// its tests and later the assistant agree on it.

import type { ChartBand, ChartColumn, ChartTable, ChartTables, Choices, Values } from './types.ts';

export type ChartTarget = { table?: string; rows: string[]; column?: string; band?: string };

const holds = (when: ChartTable['when'], choices: Choices) =>
  Object.entries(when).every(([key, allowed]) => {
    const chosen = choices[key];
    return chosen !== undefined && allowed.includes(chosen);
  });

const inRange = (mm: number, r: Pick<ChartColumn | ChartBand, 'minMm' | 'maxMm'>) =>
  (r.minMm === undefined || mm >= r.minMm) && (r.maxMm === undefined || mm <= r.maxMm);

/** A size in whole millimetres, or undefined for a blank, zero or negative entry. */
const wholeMm = (raw: number | undefined) => (raw !== undefined && raw > 0 ? Math.round(raw) : undefined);

export function chartTarget(chart: ChartTables, choices: Choices, values: Values): ChartTarget {
  if (chart.tabs !== undefined && choices[chart.tabs] === undefined) return { rows: [] };
  const table = chart.tables.find((t) => holds(t.when, choices));
  if (!table) return { rows: [] };
  const rows = table.rows.filter((r) => Object.entries(r.choices).every(([k, v]) => choices[k] === undefined || choices[k] === v));
  const target: ChartTarget = { table: table.id, rows: rows.map((r) => r.id) };
  const size = table.sizeKey === undefined ? undefined : wholeMm(values[table.sizeKey]);
  const column = size === undefined ? undefined : table.columns.find((c) => inRange(size, c));
  if (!column) return target;
  target.column = column.id;
  if (rows.length !== 1 || table.bandKey === undefined) return target;
  const bands = rows[0]!.cells.find((c) => c.column === column.id)?.bands;
  const part = wholeMm(values[table.bandKey]);
  const band = bands && part !== undefined ? bands.find((b) => inRange(part, b)) : undefined;
  if (band) target.band = band.id;
  return target;
}

/** The band of one row's cell that a second size (e.g. the solid part) falls in. */
export function bandFor(table: ChartTable, rowId: string, columnId: string, raw: number | undefined): string | undefined {
  const mm = wholeMm(raw);
  const bands = table.rows.find((r) => r.id === rowId)?.cells.find((c) => c.column === columnId)?.bands;
  return mm === undefined || !bands ? undefined : bands.find((b) => inRange(mm, b))?.id;
}
