// The chart calculator on a topic page: the module computes, chart.ts says what to light, and
// this draws it. Tables: a tapped cell sets the choices its row and column stand for; until a
// size is typed it shows that cell's advice (no report line). Flowcharts: a tapped branch sets
// its choice, or stands in for its number until one is typed, in the same way. A typed value
// always wins. An answer outside the chart (an `exit`) dims the chart and lights nothing.

import { fromAddress } from '../../shared/calculators/address.ts';
import { bandFor, chartTarget, flowOpen, flowPath, flowRoute, inFlowRange, type FlowStep } from '../../shared/calculators/chart.ts';
import {
  applies,
  choiceList,
  parseField,
  toggleChoice,
  type Calculator,
  type ChartFlow,
  type ChartTable,
  type ChartTables,
  type ChoiceField,
  type Choices,
  type Field,
  type Outcome,
  type Values,
} from '../../shared/calculators/types.ts';

const COPY_FEEDBACK_MS = 1600;

/** What every chart shares: the inputs, the choices, the result box. */
type Page = {
  calc: Calculator;
  root: HTMLElement;
  fields: readonly Field[];
  inputs: ReadonlyMap<string, HTMLInputElement>;
  choices: Record<string, string | undefined>;
  values(): Values;
  showResult(subject: string, headline: string, notes: readonly string[], pending: boolean, copyable: string | undefined): void;
  update(changed?: string): void;
};

/** One kind of chart on the page: it lights itself for an outcome and takes taps and typing. */
type ChartView = {
  draw(outcome: Outcome, values: Values): void;
  /** A click on the page; true when it was a tap on the chart (handled). */
  tap(target: HTMLElement): boolean;
  /** A number field was typed in. */
  typed(key: string): void;
  /** A choice was set from the buttons above the chart. */
  chose(key: string): void;
};

export function initTopicCalc(root: HTMLElement, calc: Calculator): void {
  const chart = calc.chart!;
  const fields = calc.groups.flatMap((g) => g.fields);
  const inputs = new Map([...root.querySelectorAll<HTMLInputElement>('[data-input]')].map((i) => [i.dataset.input!, i]));
  const result = root.querySelector<HTMLElement>('.chart-result')!;

  const { choices: fromUrl, raw: rawFromUrl } = fromAddress(calc, location.search);
  const choices: Record<string, string | undefined> = { ...fromUrl };
  for (const [key, value] of Object.entries(rawFromUrl)) {
    const input = inputs.get(key);
    if (input) input.value = value;
  }
  let report: string | undefined;

  /** The typed values, plus any the module works out from them (calc.derive). */
  const values = (): Values => {
    const typed: Values = Object.fromEntries([...inputs].map(([key, input]) => [key, parseField(input.value.replace(',', '.'))]));
    return calc.derive ? { ...typed, ...calc.derive(typed, choices as Choices) } : typed;
  };

  /** Clear what no longer applies (a choice can depend on another), as the quick view does. */
  function settle() {
    for (;;) {
      let cleared = false;
      for (const f of fields) {
        if (applies(f, choices as Choices)) continue;
        if (f.kind === 'choice' && choices[f.key] !== undefined) (choices[f.key] = undefined), (cleared = true);
        const input = inputs.get(f.key);
        if (input && input.value) (input.value = ''), (cleared = true);
      }
      if (!cleared) return;
    }
  }

  function showResult(subject: string, headline: string, notes: readonly string[], pending: boolean, copyable: string | undefined) {
    result.querySelector('.subject')!.textContent = subject;
    const h = result.querySelector<HTMLElement>('.headline')!;
    h.textContent = headline;
    h.classList.toggle('pending', pending);
    result.querySelector('.notes')!.replaceChildren(
      ...notes.map((n) => Object.assign(document.createElement('li'), { textContent: n })),
    );
    report = copyable;
    result.querySelector<HTMLButtonElement>('.copy')!.disabled = !copyable;
    result.querySelector('.copied')!.textContent = '';
  }

  function update(changed?: string) {
    settle();
    const v = values();
    const picked = choices as Choices;
    const outcome = calc.compute(v, changed, picked);
    // The buttons above the chart; a flowchart's branch buttons are the chart's own. A button of
    // a choose-all-that-apply field is pressed while its value is in the list.
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-set]:not([data-branch])')) {
      const key = b.dataset.set!;
      const field = fields.find((f) => f.key === key)!;
      const on = field.kind === 'choice' && field.multiple ? choiceList(field, choices[key]).includes(b.dataset.val!) : choices[key] === b.dataset.val;
      b.setAttribute('aria-pressed', String(on));
      b.disabled = !applies(field, picked);
    }
    for (const [key, input] of inputs) input.disabled = !applies(fields.find((f) => f.key === key)!, picked);
    view.draw(outcome, v);
  }

  const page: Page = { calc, root, fields, inputs, choices, values, showResult, update };
  const view = chart.kind === 'tables' ? tableView(page, chart) : flowView(page, chart);
  const tabs = chart.kind === 'tables' ? chart.tabs : undefined;

  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (view.tap(target)) return;
    const set = target.closest<HTMLButtonElement>('button[data-set]');
    if (set && !set.disabled) {
      const key = set.dataset.set!;
      // A tab stays chosen when pressed again (and is never choose-all-that-apply); any other
      // button toggles its value (in or out of the list, for choose-all-that-apply).
      const field = fields.find((f): f is ChoiceField => f.kind === 'choice' && f.key === key)!;
      choices[key] = key === tabs ? set.dataset.val : toggleChoice(field, choices[key], set.dataset.val!);
      view.chose(key);
      update(key);
      return;
    }
    const copy = target.closest<HTMLButtonElement>('.copy');
    if (copy && !copy.disabled && report) {
      const status = result.querySelector<HTMLElement>('.copied')!;
      const text = report;
      const done = () => {
        status.textContent = 'Copied';
        setTimeout(() => (status.textContent = ''), COPY_FEEDBACK_MS);
      };
      try {
        navigator.clipboard.writeText(text).then(done, () => (status.textContent = text));
      } catch {
        status.textContent = text;
      }
    }
  });

  root.addEventListener('input', (e) => {
    const input = (e.target as HTMLElement).closest<HTMLInputElement>('[data-input]');
    if (!input) return;
    view.typed(input.dataset.input!);
    update(input.dataset.input);
  });

  root.classList.add('is-live');
  update();
}

const stands = (them: Readonly<Record<string, string>> | undefined, choices: Choices) =>
  Object.entries(them ?? {}).every(([k, v]) => choices[k] === undefined || choices[k] === v);

type Tapped = { table: string; row: string; column: string; band?: string };

/** The guideline's table(s): the rows still possible, the column, and the one cell (or band). */
function tableView(page: Page, chart: ChartTables): ChartView {
  const { root, fields, inputs, choices } = page;
  const tablesBox = root.querySelector<HTMLElement>('.chart-tables')!;
  const sizeKeys = new Set(chart.tables.flatMap((t) => [...(t.sizeKey ? [t.sizeKey] : []), ...(t.bandKey ? [t.bandKey] : [])]));
  let tapped: Tapped | undefined;

  return {
    draw(outcome, v) {
      const picked = choices as Choices;
      const target = chartTarget(chart, picked, v);
      const table: ChartTable = chart.tables.find((t) => t.id === target.table) ?? chart.tables[0]!;
      const tap = tapped && tapped.table === table.id ? tapped : undefined;
      const sizeTyped = table.sizeKey !== undefined && v[table.sizeKey] !== undefined;
      const bandTyped = table.bandKey !== undefined && v[table.bandKey] !== undefined;
      const exit = outcome.status === 'ok' && outcome.exit !== undefined;

      for (const box of root.querySelectorAll<HTMLElement>('.chart-table')) box.hidden = box.dataset.table !== table.id;
      for (const note of tablesBox.querySelectorAll<HTMLElement>('[data-note-for]')) note.hidden = !note.dataset.noteFor!.split(' ').includes(table.id);
      tablesBox.classList.toggle('is-dim', exit);

      // A typed size wins; a tapped column or band stands in while its size is blank, as long
      // as the choices its column stands for still hold.
      const rows = target.rows.length < table.rows.length ? target.rows : [];
      const tapColumn = tap && stands(table.columns.find((c) => c.id === tap.column)?.choices, picked) ? tap.column : undefined;
      const column = target.column ?? (!sizeTyped ? tapColumn : undefined);
      const oneRow = target.rows.length === 1 ? target.rows[0] : undefined;
      let band: string | undefined;
      if (oneRow !== undefined && column !== undefined) {
        if (bandTyped) band = bandFor(table, oneRow, column, v[table.bandKey!]);
        else if (tap?.band !== undefined && tap.row === oneRow && tap.column === column) band = tap.band;
      }
      // Read from the tap: its column stands in, its band does, or (a table picked by choices
      // alone) the module still needs something the tap can't give.
      const tapHere = tap !== undefined && tap.row === oneRow && tap.column === column;
      const fromTap = (column !== undefined && target.column === undefined) || (band !== undefined && !bandTyped) || (tapHere && outcome.status === 'incomplete');
      let hit: Tapped | undefined;
      if (!exit && outcome.status === 'ok' && outcome.at && 'table' in outcome.at) hit = outcome.at;
      else if (!exit && fromTap && oneRow !== undefined && column !== undefined) {
        const cell = table.rows.find((r) => r.id === oneRow)!.cells.find((c) => c.column === column)!;
        if (!cell.bands) hit = { table: table.id, row: oneRow, column };
        else if (band !== undefined) hit = { table: table.id, row: oneRow, column, band };
      }
      // A table of one column is always in that column: tinting it would say nothing.
      const tintColumn = table.columns.length > 1;
      for (const el of root.querySelectorAll<HTMLElement>(`[data-table="${table.id}"].cell, [data-table="${table.id}"].band, [data-table="${table.id}"].rl`)) {
        const isRowLabel = el.classList.contains('rl');
        const inRow = rows.includes(el.dataset.row!);
        const inCol = tintColumn && !isRowLabel && column !== undefined && el.dataset.column === column;
        const isHit =
          hit !== undefined && el.dataset.row === hit.row && el.dataset.column === hit.column &&
          (el.classList.contains('band') ? el.dataset.band === hit.band : !el.classList.contains('has-bands') && hit.band === undefined);
        el.classList.toggle('hit', !exit && isHit && !isRowLabel);
        el.classList.toggle('on-row', !exit && inRow && !isHit);
        el.classList.toggle('on-col', !exit && inCol && !isHit && !inRow);
      }

      if (outcome.status === 'ok') {
        page.showResult(outcome.subject ?? '', outcome.headline, outcome.notes ?? [], false, outcome.report);
        return;
      }
      if (hit) {
        // Read from a tapped cell or band: its own advice, without a report line until the sizes are typed.
        const row = table.rows.find((r) => r.id === hit.row)!;
        const cell = row.cells.find((c) => c.column === hit.column)!;
        const bandInfo = cell.bands?.find((b) => b.id === hit.band);
        const columnLabel = table.columns.find((c) => c.id === hit.column)!.label;
        const bandLabel = fields.find((f) => f.key === table.bandKey)?.label.toLowerCase() ?? 'size';
        const still =
          table.sizeKey !== undefined && !sizeTyped ? 'Enter the size for a report line.'
          : table.bandKey !== undefined && !bandTyped ? `Enter the ${bandLabel} for a report line.`
          : outcome.message;
        page.showResult([row.label, columnLabel, bandInfo?.label].filter(Boolean).join(', '), bandInfo?.text ?? cell.text, [still], false, undefined);
        return;
      }
      page.showResult('', outcome.message, [], true, undefined);
    },

    tap(target) {
      const cellEl = target.closest<HTMLElement>('button.cell, button.band');
      if (!cellEl) return false;
      const table = chart.tables.find((t) => t.id === cellEl.dataset.table)!;
      const row = table.rows.find((r) => r.id === cellEl.dataset.row)!;
      const column = cellEl.dataset.column!;
      const band = cellEl.dataset.band;
      // The table's own choice (e.g. type: solid), the row's, and the column's.
      for (const [key, allowed] of Object.entries(table.when)) if (!allowed.includes(choices[key] ?? '')) choices[key] = allowed[0];
      Object.assign(choices, row.choices, table.columns.find((c) => c.id === column)?.choices);
      const here = chartTarget(chart, choices as Choices, page.values());
      // A typed size that falls elsewhere gives way to the tap.
      const clear = (key: string | undefined) => {
        const input = key === undefined ? undefined : inputs.get(key);
        if (input) input.value = '';
      };
      if (here.column !== column) clear(table.sizeKey);
      if (band && here.band !== band) clear(table.bandKey);
      tapped = { table: table.id, row: row.id, column, ...(band ? { band } : {}) };
      page.update();
      return true;
    },

    typed(key) {
      // A typed size in another column than the tapped one replaces the tap. A typed band size
      // takes over from a tapped band while it is there (draw decides).
      if (!tapped || !sizeKeys.has(key) || inputs.get(key)!.value.trim() === '') return;
      const table = chart.tables.find((t) => t.id === tapped!.table);
      if (table?.sizeKey !== key) return;
      const here = chartTarget(chart, choices as Choices, page.values());
      if (here.column !== undefined && here.column !== tapped.column) tapped = undefined;
    },

    chose(key) {
      if (key === chart.tabs) tapped = undefined;
    },
  };
}

/**
 * The guideline's flowchart: the branch taken at each question walked is lit, then the end
 * reached; what can no longer be reached is dimmed (`off`).
 */
function flowView(page: Page, flow: ChartFlow): ChartView {
  const { calc, root, fields, inputs, choices } = page;
  const box = root.querySelector<HTMLElement>('.chart-flow')!;
  /** Number branches tapped, by question: each stands in while its number is blank. */
  const taps: Record<string, string> = {};
  const nodeOf = (id: string) => flow.nodes.find((n) => n.id === id)!;
  const branchOf = (step: FlowStep) => nodeOf(step.node).branches.find((b) => b.id === step.branch);
  const and = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

  return {
    draw(outcome, v) {
      const exit = outcome.status === 'ok' && outcome.exit !== undefined;
      // Nothing is lit for an answer outside the chart, or for an entry the module refuses.
      const quiet = exit || outcome.status === 'invalid';
      const path = flowPath(flow, choices as Choices, v, taps);
      let end = path.end;
      const at = outcome.status === 'ok' && outcome.at && 'flow' in outcome.at ? outcome.at : undefined;
      if (at && (at.flow !== flow.id || at.end !== end)) {
        // The module and its chart disagree: a parity bug. The module's answer is the one shown.
        console.warn(`${calc.id}: compute ends at ${at.flow}/${at.end}, the chart walks to ${flow.id}/${end ?? '(no end)'}`);
        end = at.flow === flow.id ? at.end : undefined;
      }
      const taken = new Map(path.steps.filter((s) => s.branch !== undefined).map((s) => [s.node, s.branch!]));
      const open = flowOpen(flow, { steps: path.steps, end });

      box.classList.toggle('is-dim', exit);
      for (const el of box.querySelectorAll<HTMLElement>('.flow-node')) el.classList.toggle('off', !quiet && !open.has(el.dataset.node!));
      for (const el of box.querySelectorAll<HTMLElement>('.flow-end')) {
        el.classList.toggle('hit', !quiet && el.dataset.end === end);
        el.classList.toggle('off', !quiet && !open.has(el.dataset.end!));
      }
      for (const b of box.querySelectorAll<HTMLButtonElement>('.flow-branch')) {
        const lit = !quiet && taken.get(b.dataset.node!) === b.dataset.branch;
        b.classList.toggle('hit', lit);
        b.setAttribute('aria-pressed', String(lit));
      }

      if (outcome.status === 'ok') {
        page.showResult(outcome.subject ?? '', outcome.headline, outcome.notes ?? [], false, outcome.report);
        return;
      }
      const reached = outcome.status === 'incomplete' && end !== undefined ? flow.ends.find((e) => e.id === end) : undefined;
      if (reached) {
        // Reached through a tapped branch (or with something the module still needs): the end's
        // advice, without a report line until the numbers are typed.
        const missing = [...new Set(path.steps.filter((s) => s.tapped).map((s) => nodeOf(s.node).key))].map(
          (key) => fields.find((f) => f.key === key)?.label.toLowerCase() ?? key,
        );
        const still = missing.length ? `Enter the ${and(missing)} for a report line.` : outcome.message;
        const subject = path.steps.flatMap((s) => branchOf(s)?.label ?? []).join(', ');
        page.showResult(subject, reached.text, [still], false, undefined);
        return;
      }
      page.showResult('', outcome.message, [], true, undefined);
    },

    tap(target) {
      const button = target.closest<HTMLButtonElement>('button.flow-branch');
      if (!button) return false;
      const node = nodeOf(button.dataset.node!);
      const v = page.values();
      // A branch off the path also sets the branches that lead to its question.
      const route = flowRoute(flow, node.id, choices as Choices, v, taps) ?? [];
      for (const step of [...route, { node: node.id, branch: button.dataset.branch! }]) {
        const n = nodeOf(step.node);
        const b = branchOf(step)!;
        if (b.range === undefined) {
          if (b.value !== undefined) choices[n.key] = b.value;
          continue;
        }
        taps[n.id] = b.id;
        // A typed number that falls elsewhere gives way to the tap.
        const typed = v[n.key];
        const input = inputs.get(n.key);
        if (typed !== undefined && !inFlowRange(typed, b.range) && input) input.value = '';
      }
      page.update(button.dataset.set);
      return true;
    },

    typed(key) {
      // A typed number that falls outside a tapped branch replaces the tap.
      const x = page.values()[key];
      if (x === undefined) return;
      for (const n of flow.nodes) {
        if (n.key !== key || taps[n.id] === undefined) continue;
        const b = n.branches.find((b) => b.id === taps[n.id]);
        if (!b?.range || !inFlowRange(x, b.range)) delete taps[n.id];
      }
    },

    chose() {},
  };
}
