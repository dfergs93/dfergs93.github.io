// What a chart lights for the choices and sizes entered so far. Pure, so the topic page,
// its tests and later the assistant agree on it.

import type { ChartBand, ChartColumn, ChartFlow, ChartRow, ChartTable, ChartTables, Choices, FlowBranch, FlowNode, FlowRange, Values } from './types.ts';

export type ChartTarget = { table?: string; rows: string[]; column?: string; band?: string };

const holds = (when: ChartTable['when'], choices: Choices) =>
  Object.entries(when).every(([key, allowed]) => {
    const chosen = choices[key];
    return chosen !== undefined && allowed.includes(chosen);
  });

/** A table's `when` can still hold: each choice it names is unchosen or allowed. */
const canHold = (when: ChartTable['when'], choices: Choices) =>
  Object.entries(when).every(([key, allowed]) => {
    const chosen = choices[key];
    return chosen === undefined || allowed.includes(chosen);
  });

/** A row or column stays possible while each choice it stands for is unchosen or equal. */
const possible = (stands: Readonly<Record<string, string>> | undefined, choices: Choices) =>
  Object.entries(stands ?? {}).every(([k, v]) => choices[k] === undefined || choices[k] === v);

/** A row picked by a number stays possible while that number is blank or in its range. */
const rowHolds = (row: ChartRow, values: Values) => {
  const x = row.range === undefined ? undefined : values[row.range.key];
  return x === undefined || inFlowRange(x, row.range!);
};

const inRange = (mm: number, r: Pick<ChartColumn | ChartBand, 'minMm' | 'maxMm'>) =>
  (r.minMm === undefined || mm >= r.minMm) && (r.maxMm === undefined || mm <= r.maxMm);

const isSizeRange = (c: ChartColumn) => c.minMm !== undefined || c.maxMm !== undefined;

/** A size in whole millimetres, or undefined for a blank, zero or negative entry. */
const wholeMm = (raw: number | undefined, count: ChartTable['sizeCount'] = 'round') =>
  raw !== undefined && raw > 0 ? (count === 'floor' ? Math.floor(raw) : Math.round(raw)) : undefined;

/**
 * The band of `bands` a second size falls in: by its `range` as entered, or by whole mm. A
 * blank, zero or negative size falls in none.
 */
const bandOf = (bands: readonly ChartBand[] | undefined, raw: number | undefined, count: ChartTable['sizeCount']) => {
  const mm = wholeMm(raw, count);
  if (!bands || mm === undefined) return undefined;
  return bands.find((b) => (b.range ? inFlowRange(raw!, b.range) : inRange(mm, b)));
};

export function chartTarget(chart: ChartTables, choices: Choices, values: Values): ChartTarget {
  if (chart.tabs !== undefined && choices[chart.tabs] === undefined) return { rows: [] };
  // The table whose `when` holds; while some choice it names is unchosen (PI-RADS's DWI), the
  // first that can still hold, so a tab shows its own table from the start.
  const table = chart.tables.find((t) => holds(t.when, choices)) ?? chart.tables.find((t) => canHold(t.when, choices));
  if (!table) return { rows: [] };
  const rows = table.rows.filter((r) => possible(r.choices, choices) && rowHolds(r, values));
  const target: ChartTarget = { table: table.id, rows: rows.map((r) => r.id) };
  // The column: the one left once the choices it stands for and the size are counted. A
  // column that is a size range is picked only by a typed size.
  const size = table.sizeKey === undefined ? undefined : wholeMm(values[table.sizeKey], table.sizeCount);
  const left = table.columns.filter((c) => possible(c.choices, choices) && (size === undefined || inRange(size, c)));
  const column = left.length === 1 && (size !== undefined || !isSizeRange(left[0]!)) ? left[0] : undefined;
  if (!column) return target;
  target.column = column.id;
  if (rows.length !== 1 || table.bandKey === undefined) return target;
  const bands = rows[0]!.cells.find((c) => c.column === column.id)?.bands;
  const band = bandOf(bands, values[table.bandKey], table.sizeCount);
  if (band) target.band = band.id;
  return target;
}

/** The band of one row's cell that a second size (e.g. the solid part) falls in. */
export function bandFor(table: ChartTable, rowId: string, columnId: string, raw: number | undefined): string | undefined {
  const bands = table.rows.find((r) => r.id === rowId)?.cells.find((c) => c.column === columnId)?.bands;
  return bandOf(bands, raw, table.sizeCount)?.id;
}

// Flowcharts. A step is a question reached; its branch is the answer taken there, missing
// while the question is unanswered or its answer fits no branch.

export type FlowStep = { node: string; branch?: string; tapped?: true };
export type FlowPath = { steps: FlowStep[]; end?: string };
/** Branches tapped on the page, by question id: each stands in while its question is blank. */
export type FlowTaps = Readonly<Record<string, string>>;

/** Whether a number falls in a branch's range, edges as written. */
export function inFlowRange(x: number, r: FlowRange): boolean {
  return (r.gt === undefined || x > r.gt) && (r.gte === undefined || x >= r.gte) && (r.lt === undefined || x < r.lt) && (r.lte === undefined || x <= r.lte);
}

/** The node's answer: its number for a question with ranges, else its choice. */
const answerOf = (node: FlowNode, choices: Choices, values: Values): string | number | undefined =>
  node.branches.some((b) => b.range !== undefined) ? values[node.key] : choices[node.key];

const fits = (b: FlowBranch, answer: string | number) =>
  typeof answer === 'number' ? b.range !== undefined && inFlowRange(answer, b.range) : b.value !== undefined && b.value === answer;

/** The branch a node's answer (or, while it is blank, its tap) takes; undefined if none. */
function branchAt(node: FlowNode, choices: Choices, values: Values, taps: FlowTaps): { branch?: FlowBranch; tapped?: true } {
  const answer = answerOf(node, choices, values);
  if (answer !== undefined) return { branch: node.branches.find((b) => fits(b, answer)) };
  const tap = node.branches.find((b) => b.id === taps[node.id]);
  return tap ? { branch: tap, tapped: true } : {};
}

/**
 * The path the answers walk from the start: one step per question reached, ending at the
 * first question left blank or answered outside every branch, or at an end. Numbers are read
 * raw (no rounding). A malformed chart (a loop, a `next` that names nothing) throws.
 */
export function flowPath(flow: ChartFlow, choices: Choices, values: Values, taps: FlowTaps = {}): FlowPath {
  const steps: FlowStep[] = [];
  const seen = new Set<string>();
  for (let id = flow.start; ; ) {
    const node = flow.nodes.find((n) => n.id === id);
    if (!node) {
      if (flow.ends.some((e) => e.id === id)) return { steps, end: id };
      throw new Error(`flow ${flow.id}: ${id} is neither a question nor an end`);
    }
    if (seen.has(id)) throw new Error(`flow ${flow.id}: a loop reaches ${id} twice`);
    seen.add(id);
    const { branch, tapped } = branchAt(node, choices, values, taps);
    if (!branch) {
      steps.push({ node: id });
      return { steps };
    }
    steps.push({ node: id, branch: branch.id, ...(tapped ? { tapped } : {}) });
    id = branch.next;
  }
}

/** Ids (questions and ends) reachable from `from`, itself included. */
function reachable(flow: ChartFlow, from: string): Set<string> {
  const out = new Set<string>();
  for (const queue = [from]; queue.length; ) {
    const id = queue.shift()!;
    if (out.has(id)) continue;
    out.add(id);
    for (const b of flow.nodes.find((n) => n.id === id)?.branches ?? []) queue.push(b.next);
  }
  return out;
}

/**
 * What is still possible on a path: its questions, its end, and, while it has none, every
 * question and end reachable from where it stopped. The page dims the rest.
 */
export function flowOpen(flow: ChartFlow, path: FlowPath): Set<string> {
  const open = new Set(path.steps.map((s) => s.node));
  if (path.end !== undefined) return open.add(path.end);
  const last = path.steps.at(-1);
  if (last) for (const id of reachable(flow, last.node)) open.add(id);
  return open;
}

/**
 * The branches that lead from the start to question `target` (not including it), preferring
 * the branch each question's answer or tap already takes; undefined if it can't be reached.
 * Tapping a question off the path sets these, as tapping a table cell sets its row's choices.
 */
export function flowRoute(flow: ChartFlow, target: string, choices: Choices, values: Values, taps: FlowTaps = {}): FlowStep[] | undefined {
  const seen = new Set<string>();
  const walk = (id: string): FlowStep[] | undefined => {
    if (id === target) return [];
    const node = flow.nodes.find((n) => n.id === id);
    if (!node || seen.has(id)) return undefined;
    seen.add(id);
    const taken = branchAt(node, choices, values, taps).branch;
    for (const b of taken ? [taken, ...node.branches.filter((x) => x !== taken)] : node.branches) {
      const rest = walk(b.next);
      if (rest) return [{ node: id, branch: b.id }, ...rest];
    }
    return undefined;
  };
  return walk(flow.start);
}

/**
 * What is wrong with a flowchart's shape; empty when sound. A branch with neither a value nor
 * a range would silently never match, and a loop or a dangling `next` breaks the walk, so
 * every registered flow is checked by the contract test.
 */
export function flowProblems(flow: ChartFlow): string[] {
  const problems: string[] = [];
  const nodes = new Map(flow.nodes.map((n) => [n.id, n]));
  const ends = new Set(flow.ends.map((e) => e.id));
  if (!nodes.has(flow.start)) problems.push(`start ${flow.start} is not a node`);
  for (const n of flow.nodes) {
    for (const b of n.branches) {
      if (b.value === undefined && b.range === undefined) problems.push(`${n.id}/${b.id} has neither a value nor a range`);
      if (b.value !== undefined && b.range !== undefined) problems.push(`${n.id}/${b.id} has both a value and a range`);
      if (!nodes.has(b.next) && !ends.has(b.next)) problems.push(`${n.id}/${b.id} leads to unknown ${b.next}`);
    }
  }
  const seen = new Set<string>();
  const visit = (id: string, trail: Set<string>) => {
    if (trail.has(id)) {
      problems.push(`loop at ${id}`);
      return;
    }
    if (seen.has(id)) return;
    seen.add(id);
    const node = nodes.get(id);
    if (!node) return;
    const next = new Set(trail).add(id);
    for (const b of node.branches) visit(b.next, next);
  };
  if (nodes.has(flow.start)) visit(flow.start, new Set());
  for (const id of [...nodes.keys(), ...ends]) if (!seen.has(id)) problems.push(`${id} is never reached`);
  return [...new Set(problems)];
}
