// The calculator contract. Each calculator is written once as a module and
// used by every place that runs it: the front page's quick view now, the
// calculator pages (stage 3) and the assistant (stage 4) later.
//
// Fields are numbers or choices (Fleischner added choices: nodule type, number,
// risk), and a field may apply only when certain choices hold. Results are still
// display strings; stage 4 will want machine-readable values, so extend it then.

/**
 * When a field applies: every named choice field holds one of the listed values.
 * Plain data, so a page or the assistant can read it without running code.
 */
export type When = Readonly<Record<string, readonly string[]>>;

/** One numeric input. `key` is also its address parameter (e.g. `?hct=40`). */
export type NumberField = {
  kind?: 'number';
  key: string;
  label: string;
  unit: string;
  /** min, max and step are typing hints, as on the current pages, not validation. */
  min: number;
  max: number;
  step: number;
  placeholder: string;
  /** How to measure or choose, for the full page and the assistant; the quick view leaves it out. */
  hint?: string;
  when?: When;
};

export type ChoiceOption = { value: string; label: string };

/** Pick one of a few options (shown as a radio group). `key` is its address parameter. */
export type ChoiceField = {
  kind: 'choice';
  key: string;
  label: string;
  options: readonly ChoiceOption[];
  /**
   * May be left unchosen (e.g. Fleischner's benign features). The quick view, whose radios
   * can't be unticked, adds a leading "None"; the topic page draws toggle buttons.
   */
  optional?: boolean;
  /** As for a number field: for the full page and the assistant, not the quick view. */
  hint?: string;
  when?: When;
};

export type Field = NumberField | ChoiceField;

export type FieldGroup = { label?: string; fields: readonly Field[] };

/** Parsed number fields; an empty or unreadable field, or one that doesn't apply, is `undefined`. */
export type Values = Readonly<Record<string, number | undefined>>;

/** Chosen options by field key; nothing chosen, or a field that doesn't apply, is `undefined`. */
export type Choices = Readonly<Record<string, string | undefined>>;

export type Outcome =
  | { status: 'incomplete'; message: string }
  | { status: 'invalid'; message: string }
  | {
      status: 'ok';
      /** What the result is for, shown above it (e.g. the choices made), so a wrong tap shows. */
      subject?: string;
      headline: string;
      label?: string;
      /** One short line under the result, in the quick view too (e.g. what an ECV band means). */
      note?: string;
      /**
       * Comments that qualify the advice, for the full page and the assistant. The quick view
       * leaves them out: explanations belong on the page (owner, 2026-11-25).
       */
      notes?: readonly string[];
      /** The headline is a sentence (advice), not a number: it wraps at reading size. */
      textHeadline?: boolean;
      details: readonly string[];
      /** Text the Copy button puts on the clipboard, for the report. */
      report?: string;
      /** Values to write into other fields (two-way converters). */
      fill?: Readonly<Record<string, string>>;
      /** The chart cell (and band), or the flowchart end, this advice comes from, for the page to light. */
      at?: { table: string; row: string; column: string; band?: string } | { flow: string; end: string };
      /** An answer that is not a cell of the chart (e.g. 'benign'). */
      exit?: string;
    };

/**
 * A column. It may stand for a size range (min and max are inclusive whole millimetres after
 * rounding; a missing one is open), for choices (LI-RADS's "nonrim APHE"; tapping a cell sets
 * them), for both, or for neither: an outcome column whose cells hold the criteria.
 */
export type ChartColumn = {
  id: string;
  label: string;
  sub?: string;
  minMm?: number;
  maxMm?: number;
  choices?: Readonly<Record<string, string>>;
};
/** A band inside a cell, set by a second size (Fleischner's solid part). */
export type ChartBand = { id: string; label: string; text: string; minMm?: number; maxMm?: number };
export type ChartCell = { column: string; text: string; bands?: readonly ChartBand[] };
/** A row stands for the choices it names; tapping it sets them. */
export type ChartRow = { id: string; label: string; choices: Readonly<Record<string, string>>; cells: readonly ChartCell[] };
export type ChartTable = {
  id: string;
  label: string;
  when: When;
  /** The number field whose size picks the column, when the columns are size ranges. */
  sizeKey?: string;
  /** The number field whose size picks a band inside a cell. */
  bandKey?: string;
  /**
   * How a typed size is counted in whole mm against the columns: 'round' to the nearest mm
   * (Fleischner's rule, the default) or 'floor' (LI-RADS, which sets no rounding rule:
   * 9.6 mm is under 10).
   */
  sizeCount?: 'round' | 'floor';
  columns: readonly ChartColumn[];
  rows: readonly ChartRow[];
  /** The line under the table (how sizes are measured, what tapping does). */
  note?: string;
};
/**
 * The guideline's own table(s), as plain data: the topic page draws it and lights it, the
 * quick view ignores it, the assistant can cite it. `tabs` names the choice field whose
 * options pick the table.
 */
export type ChartTables = { kind: 'tables'; tabs?: string; tables: readonly ChartTable[] };

/**
 * A number branch's range, in the field's own unit, as entered (no rounding). Each bound says
 * whether the edge is in: `{ lte: 10 }` is "10 HU or less", `{ gt: 10 }` "over 10 HU".
 */
export type FlowRange = { gt?: number; gte?: number; lt?: number; lte?: number };
/**
 * One way out of a question. A choice branch stands for `value` of the node's choice field; a
 * number branch for `range` of its number field. `next` is another node's id or an end's id.
 */
export type FlowBranch = { id: string; label: string; value?: string; range?: FlowRange; next: string };
/** A question in the flowchart; `key` is the field it reads. */
export type FlowNode = { id: string; text: string; key: string; branches: readonly FlowBranch[] };
/** Where a path ends: the advice, worded as the module's headline gives it there. */
export type FlowEnd = { id: string; text: string };
/**
 * The guideline's flowchart, as plain data (adrenal first). The page draws the questions in
 * order and lights the path walked and the end reached; `start` is the first node's id.
 */
export type ChartFlow = {
  kind: 'flow';
  id: string;
  label: string;
  start: string;
  nodes: readonly FlowNode[];
  ends: readonly FlowEnd[];
  /** The line under the flowchart. */
  note?: string;
};

export type Chart = ChartTables | ChartFlow;

export type Calculator = {
  /** The registry id of the resource this calculator belongs to. */
  id: string;
  title: string;
  /** The guideline and version it implements, or 'none'. */
  implements: string;
  /** Where the formula and any thresholds come from; local practice says so. */
  citation: { full: string; short: string };
  /** Replaces the quick view's "Full calculator →" link, e.g. when the resource's page has none. */
  link?: { text: string; href: string };
  groups: readonly FieldGroup[];
  chart?: Chart;
  /**
   * Values worked out from the typed ones, for flowchart questions that ask about them (the
   * adrenal washout percentages). The page walks the flow with typed and derived values
   * together; compute works them out itself. Pure.
   */
  derive?(values: Values, choices: Choices): Values;
  /**
   * Pure: no DOM. `changed` is the key of the field just changed, when it matters.
   * `choices` comes last so number-only calculators can ignore it.
   */
  compute(values: Values, changed?: string, choices?: Choices): Outcome;
};

/** Whether `field` applies, given the choices made so far. */
export function applies(field: Field, choices: Choices): boolean {
  return Object.entries(field.when ?? {}).every(([key, allowed]) => {
    const chosen = choices[key];
    return chosen !== undefined && allowed.includes(chosen);
  });
}

/** A field's text as a number; blank or anything that isn't a finite number is `undefined`. */
export function parseField(raw: string): number | undefined {
  const text = raw.trim();
  if (!text) return undefined;
  const n = Number(text);
  return Number.isFinite(n) ? n : undefined;
}
