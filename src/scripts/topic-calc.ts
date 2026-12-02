// The chart calculator on a topic page: the module computes, chartTarget says what to
// light, and this draws it. A tapped cell sets the choices it stands for; until a size is
// typed it shows that cell's advice (no report line). A typed size always wins.

import { fromAddress } from '../../shared/calculators/address.ts';
import { bandFor, chartTarget } from '../../shared/calculators/chart.ts';
import { applies, parseField, type Calculator, type ChartTable, type Choices, type Values } from '../../shared/calculators/types.ts';

const COPY_FEEDBACK_MS = 1600;

type Tapped = { table: string; row: string; column: string; band?: string };

export function initTopicCalc(root: HTMLElement, calc: Calculator): void {
  const drawn = calc.chart!;
  if (drawn.kind !== 'tables') return; // flowcharts: plan 1a-ii, Task 2
  const chart = drawn;
  const fields = calc.groups.flatMap((g) => g.fields);
  const sizeKeys = new Set(chart.tables.flatMap((t) => [...(t.sizeKey ? [t.sizeKey] : []), ...(t.bandKey ? [t.bandKey] : [])]));
  const inputs = new Map([...root.querySelectorAll<HTMLInputElement>('[data-input]')].map((i) => [i.dataset.input!, i]));
  const result = root.querySelector<HTMLElement>('.chart-result')!;
  const tablesBox = root.querySelector<HTMLElement>('.chart-tables')!;

  const { choices: fromUrl, raw: rawFromUrl } = fromAddress(calc, location.search);
  const choices: Record<string, string | undefined> = { ...fromUrl };
  for (const [key, value] of Object.entries(rawFromUrl)) {
    const input = inputs.get(key);
    if (input) input.value = value;
  }
  let tapped: Tapped | undefined;
  let report: string | undefined;

  const values = (): Values =>
    Object.fromEntries([...inputs].map(([key, input]) => [key, parseField(input.value.replace(',', '.'))]));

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
    const target = chartTarget(chart, picked, v);
    const table: ChartTable = chart.tables.find((t) => t.id === target.table) ?? chart.tables[0]!;
    const tap = tapped && tapped.table === table.id ? tapped : undefined;
    const sizeTyped = table.sizeKey !== undefined && v[table.sizeKey] !== undefined;
    const bandTyped = table.bandKey !== undefined && v[table.bandKey] !== undefined;
    const benign = outcome.status === 'ok' && outcome.exit !== undefined;

    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-set]')) {
      const key = b.dataset.set!;
      b.setAttribute('aria-pressed', String(choices[key] === b.dataset.val));
      const field = fields.find((f) => f.key === key)!;
      b.disabled = !applies(field, picked);
    }
    for (const [key, input] of inputs) input.disabled = !applies(fields.find((f) => f.key === key)!, picked);
    for (const box of root.querySelectorAll<HTMLElement>('.chart-table')) box.hidden = box.dataset.table !== table.id;
    tablesBox.classList.toggle('is-dim', benign);

    // What to light: the rows still possible, the column, and the one cell (or band).
    // A typed size wins; a tapped column or band stands in while its size is blank.
    const rows = target.rows.length < table.rows.length ? target.rows : [];
    const column = target.column ?? (!sizeTyped ? tap?.column : undefined);
    const oneRow = target.rows.length === 1 ? target.rows[0] : undefined;
    let band: string | undefined;
    if (oneRow !== undefined && column !== undefined) {
      if (bandTyped) band = bandFor(table, oneRow, column, v[table.bandKey!]);
      else if (tap?.band !== undefined && tap.row === oneRow && tap.column === column) band = tap.band;
    }
    const fromTap = (column !== undefined && target.column === undefined) || (band !== undefined && !bandTyped);
    let hit: Tapped | undefined;
    if (!benign && outcome.status === 'ok' && outcome.at && 'table' in outcome.at) hit = outcome.at;
    else if (!benign && fromTap && oneRow !== undefined && column !== undefined) {
      const cell = table.rows.find((r) => r.id === oneRow)!.cells.find((c) => c.column === column)!;
      if (!cell.bands) hit = { table: table.id, row: oneRow, column };
      else if (band !== undefined) hit = { table: table.id, row: oneRow, column, band };
    }
    for (const el of root.querySelectorAll<HTMLElement>(`[data-table="${table.id}"].cell, [data-table="${table.id}"].band, [data-table="${table.id}"].rl`)) {
      const isRowLabel = el.classList.contains('rl');
      const inRow = rows.includes(el.dataset.row!);
      const inCol = !isRowLabel && column !== undefined && el.dataset.column === column;
      const isHit =
        hit !== undefined && el.dataset.row === hit.row && el.dataset.column === hit.column &&
        (el.classList.contains('band') ? el.dataset.band === hit.band : !el.classList.contains('has-bands') && hit.band === undefined);
      el.classList.toggle('hit', !benign && isHit && !isRowLabel);
      el.classList.toggle('on-row', !benign && inRow && !isHit);
      el.classList.toggle('on-col', !benign && inCol && !isHit && !inRow);
    }

    if (outcome.status === 'ok') {
      showResult(outcome.subject ?? '', outcome.headline, outcome.notes ?? [], false, outcome.report);
      return;
    }
    if (hit) {
      // Read from a tapped cell or band: its own advice, without a report line until the sizes are typed.
      const row = table.rows.find((r) => r.id === hit.row)!;
      const cell = row.cells.find((c) => c.column === hit.column)!;
      const bandInfo = cell.bands?.find((b) => b.id === hit.band);
      const columnLabel = table.columns.find((c) => c.id === hit.column)!.label;
      const missing = !sizeTyped ? 'size' : (fields.find((f) => f.key === table.bandKey)?.label.toLowerCase() ?? 'size');
      showResult(
        [row.label, columnLabel, bandInfo?.label].filter(Boolean).join(', '),
        bandInfo?.text ?? cell.text,
        [`Enter the ${missing} for a report line.`],
        false,
        undefined,
      );
      return;
    }
    showResult('', outcome.message, [], true, undefined);
  }

  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const set = target.closest<HTMLButtonElement>('button[data-set]');
    if (set && !set.disabled) {
      const key = set.dataset.set!;
      const isTab = key === chart.tabs;
      choices[key] = choices[key] === set.dataset.val && !isTab ? undefined : set.dataset.val;
      if (isTab) tapped = undefined;
      update(key);
      return;
    }
    const cellEl = target.closest<HTMLElement>('button.cell, button.band');
    if (cellEl) {
      const table = chart.tables.find((t) => t.id === cellEl.dataset.table)!;
      const row = table.rows.find((r) => r.id === cellEl.dataset.row)!;
      // The table's own choice (e.g. type: solid) and the row's.
      for (const [key, allowed] of Object.entries(table.when)) if (!allowed.includes(choices[key] ?? '')) choices[key] = allowed[0];
      Object.assign(choices, row.choices);
      const column = cellEl.dataset.column!;
      const band = cellEl.dataset.band;
      const v = values();
      const here = chartTarget(chart, choices as Choices, v);
      // A typed size that falls elsewhere gives way to the tap.
      if (here.column !== column && table.sizeKey) inputs.get(table.sizeKey)!.value = '';
      if (band && table.bandKey && here.band !== band) inputs.get(table.bandKey)!.value = '';
      tapped = { table: table.id, row: row.id, column, ...(band ? { band } : {}) };
      update();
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
    // A typed size in another column than the tapped one replaces the tap. A typed band size
    // takes over from a tapped band while it is there (update() decides).
    if (tapped && sizeKeys.has(input.dataset.input!) && input.value.trim() !== '') {
      const table = chart.tables.find((t) => t.id === tapped!.table);
      if (table?.sizeKey === input.dataset.input) {
        const here = chartTarget(chart, choices as Choices, values());
        if (here.column !== undefined && here.column !== tapped.column) tapped = undefined;
      }
    }
    update(input.dataset.input);
  });

  root.classList.add('is-live');
  update();
}
