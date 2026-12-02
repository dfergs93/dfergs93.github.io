import type { Calculator, Chart, ChartTable, ChoiceField, Choices, Field, NumberField, Outcome, Values } from './types.ts';

// PI-RADS v2.1 (American College of Radiology, with ESUR and the AdMeTech Foundation, 2019):
// the overall assessment category of a lesion from its sequence scores, by the document's own
// tables: "PI-RADS Assessment", peripheral and transition zone (Section III, p11, PDF p18), and
// "Assessment Without Adequate DWI / DCE" (p16, PDF p23). The stage 2 audit's findings
// (docs/audit/batch-2.md, B2-pi-rads-03 to -05, -14, -17, -18, -25) are what this module fixes:
// - in the transition zone a T2W 3 becomes PI-RADS 4 only with DWI 5 (DWI 4 stays 3), and a
//   T2W 2 becomes PI-RADS 3 with DWI 4 or 5 (the v2.1 change; the old calculator did neither);
// - a sequence may be X, technically inadequate or not done (p15), with the p16 tables: without
//   adequate DWI both zones are scored on T2W, a positive DCE raising T2W 3 to 4; without
//   adequate DCE the peripheral zone is DWI alone; with neither, there is no category (staging
//   only), an answer outside the tables;
// - the score buttons are bare numbers: the v2.1 definitions are on the page (Categories), so no
//   v2 wording can creep back in (B2-pi-rads-05);
// - PSA density (PSA ÷ volume, p12) is worked out when both are typed. It never changes the
//   category (p10: the category is from the MRI alone) and has no bands: the owner ruled the old
//   page's bands out (B2-pi-rads-23); CAR's "about 0.1 to 0.15" for PI-RADS 3 is a note.
// The calculator's results give PI-RADS v2.1's own biopsy line (p10), as the owner ruled
// (B2-pi-rads-08). The wording is clinical text the owner signs off.
//
// Shape: three tables. The zone (tabs) picks peripheral or transition; DWI X picks the
// "without adequate DWI" table, whichever the zone. Rows are the dominant sequence's score,
// columns the score that can change it, cells the category.
// CONTRACT CHANGE (notes §5): the zone tables name `dwi` in their `when`, so while DWI is still
// unchosen no table "holds"; chartTarget must then fall back to the first table whose `when`
// can still hold (each named choice unchosen or allowed), or the transition zone tab would show
// the peripheral zone table until DWI is chosen.

const SCORES = ['s1', 's2', 's3', 's4', 's5'] as const;
type Score = (typeof SCORES)[number];
const scoreOf = (value: Score) => Number(value.slice(1)) as 1 | 2 | 3 | 4 | 5;
const scoreOptions = SCORES.map((value) => ({ value, label: String(scoreOf(value)) }));

const zone: ChoiceField = {
  kind: 'choice',
  key: 'zone',
  label: 'Zone',
  options: [
    { value: 'pz', label: 'Peripheral zone' },
    { value: 'tz', label: 'Transition zone' },
  ],
};

// The report template's order: T2W, DWI, DCE (Appendix I, p27).
const t2: ChoiceField = {
  kind: 'choice',
  key: 't2',
  label: 'T2W',
  options: scoreOptions,
  hint: 'Each zone has its own T2W scale (Categories). Peripheral zone: used only when DWI is X.',
};

const dwi: ChoiceField = {
  kind: 'choice',
  key: 'dwi',
  label: 'DWI',
  options: [...scoreOptions, { value: 'x', label: 'X' }],
  hint: 'One scale for both zones (Categories). X: inadequate or not done.',
};

const dce: ChoiceField = {
  kind: 'choice',
  key: 'dce',
  label: 'DCE',
  options: [
    { value: 'neg', label: 'Negative' },
    { value: 'pos', label: 'Positive' },
    { value: 'x', label: 'X' },
  ],
  hint: 'Positive: focal, earlier than or at the same time as nearby normal tissue, and matching a suspicious T2W or DWI finding. X: inadequate or not done. Transition zone: used only when DWI is X.',
};

const psa: NumberField = {
  key: 'psa',
  label: 'PSA',
  unit: 'ng/mL',
  min: 0,
  max: 1000,
  step: 0.1,
  placeholder: '6.5',
  hint: 'With the volume, for the PSA density. It doesn’t change the category.',
};

const volume: NumberField = {
  key: 'volume',
  label: 'Prostate volume',
  unit: 'mL',
  min: 1,
  max: 500,
  step: 1,
  placeholder: '40',
  hint: 'Ellipsoid or segmentation (Measurement).',
};

const FIELDS: readonly Field[] = [zone, t2, dwi, dce, psa, volume];

type Category = 1 | 2 | 3 | 4 | 5;

// The categories (Section III, p10, PDF p17).
const LABEL: Record<Category, string> = { 1: 'Very low', 2: 'Low', 3: 'Intermediate', 4: 'High', 5: 'Very high' };
const MEANING: Record<Category, string> = {
  1: 'clinically significant cancer is highly unlikely to be present',
  2: 'clinically significant cancer is unlikely to be present',
  3: 'the presence of clinically significant cancer is equivocal',
  4: 'clinically significant cancer is likely to be present',
  5: 'clinically significant cancer is highly likely to be present',
};

// PI-RADS v2.1's only line on management (p10), as the owner ruled for the calculator's results
// (B2-pi-rads-08). The urology pathway is on the page, under "CUA 2022 differs".
export const BIOPSY = {
  clear: 'PI-RADS v2.1: biopsy should be considered for 4 or 5, not for 1 or 2.',
  three: 'PI-RADS v2.1: for 3, biopsy may or may not be appropriate, depending on factors other than the MRI.',
} as const;

const NOTE = {
  // p15: an inadequate DWI "should usually prompt repeat ... if the cause of failure can be
  // remedied"; otherwise it is "a substantial limitation" to "clearly acknowledge" in the report.
  dwiRepeat: 'Inadequate DWI should usually prompt a repeat, if the cause can be remedied.',
  dwiLimit: 'Scored without DWI: a substantial limitation, to state clearly in the report.',
  // p16.
  stagingOnly: 'With neither DWI nor DCE adequate, assessment should be limited to staging (extraprostatic extension).',
  // CAR white paper, Reporting, p7 (owner: "restate CAR's PSA density of about 0.10–0.15").
  carDensity: 'CAR: for PI-RADS 3, PSA density thresholds of about 0.10–0.15 have been suggested for biopsy.',
  densityNeedsBoth: 'PSA density: enter both PSA and prostate volume.',
} as const;

const ZONE_NAME: Record<string, string> = { pz: 'peripheral zone', tz: 'transition zone' };
const DCE_NAME: Record<string, string> = { neg: 'negative', pos: 'positive', x: 'X' };

type At = { table: string; row: string; column: string };

/** A choice only counts if it is one of the field's options (an address may carry anything). */
function chosen(field: ChoiceField, choices: Choices): string | undefined {
  const value = choices[field.key];
  return field.options.some((o) => o.value === value) ? value : undefined;
}

const isScore = (v: string | undefined): v is Score => v !== undefined && (SCORES as readonly string[]).includes(v);

/** Peripheral zone (p11): DWI decides; a positive DCE raises DWI 3 to 4; DCE X leaves DWI 3 at 3 (p16, p24). */
function peripheral(d: Score, c: string): Category {
  const score = scoreOf(d);
  return score === 3 && c === 'pos' ? 4 : score;
}

/** Transition zone (p11; the same without adequate DCE, p16): T2W decides; DWI 4–5 raises T2W 2 to 3; DWI 5 raises T2W 3 to 4. */
function transition(t: Score, d: Score): Category {
  const t2w = scoreOf(t);
  const diffusion = scoreOf(d);
  if (t2w === 2) return diffusion >= 4 ? 3 : 2;
  if (t2w === 3) return diffusion === 5 ? 4 : 3;
  return t2w;
}

/** Without adequate DWI, either zone (p16): T2W decides; a positive DCE raises T2W 3 to 4. */
function withoutDwi(t: Score, c: string): Category {
  const t2w = scoreOf(t);
  return t2w === 3 && c === 'pos' ? 4 : t2w;
}

/** PSA density as the page shows it: two decimals, like the document's example ("0.29", p28). */
function density(value: number): string {
  return value < 0.01 ? '< 0.01' : value.toFixed(2);
}

/** Largest volume taken as typed; over it, a typing slip is far likelier than a prostate. */
const MAX_ML = 1000;
/** Largest PSA taken as typed. */
const MAX_PSA = 100_000;

const CITE = 'PI-RADS v2.1';

function compute(values: Values, _changed?: string, choices: Choices = {}): Outcome {
  // The PSA density's numbers first: a typed value that can't be right is refused, never
  // turned into a density (B2-pi-rads-25: the old page gave "Low risk" for a blank PSA).
  const p = values.psa;
  const v = values.volume;
  if (p !== undefined && p <= 0) return { status: 'invalid', message: 'PSA must be greater than 0 ng/mL.' };
  if (p !== undefined && p > MAX_PSA) return { status: 'invalid', message: `Check the PSA: ${p} ng/mL.` };
  if (v !== undefined && v <= 0) return { status: 'invalid', message: 'Prostate volume must be greater than 0 mL.' };
  if (v !== undefined && v > MAX_ML) return { status: 'invalid', message: `Check the prostate volume: ${v} mL.` };

  const z = chosen(zone, choices);
  const t = chosen(t2, choices);
  const d = chosen(dwi, choices);
  const c = chosen(dce, choices);

  const scores = (): string =>
    [t && `T2W ${scoreOf(t as Score)}`, d && `DWI ${d === 'x' ? 'X' : scoreOf(d as Score)}`, c && `DCE ${DCE_NAME[c]}`].filter(Boolean).join(', ');
  const zoneText = z ? ZONE_NAME[z]! : undefined;
  const subject = () => [zoneText && zoneText.charAt(0).toUpperCase() + zoneText.slice(1), scores()].filter(Boolean).join(': ');
  const described = () => [zoneText, scores()].filter(Boolean).join('; ');

  // Neither DWI nor DCE adequate (p16): no category, whatever the zone or T2W.
  if (d === 'x' && c === 'x') {
    return {
      status: 'ok',
      subject: subject(),
      headline: 'No PI-RADS category',
      textHeadline: true,
      note: 'Staging only (extraprostatic extension).',
      notes: [NOTE.stagingOnly, NOTE.dwiRepeat],
      details: [],
      report: `${CITE} (${described()}): no category; DWI and DCE inadequate or absent, assessment limited to staging.`,
      exit: 'staging-only',
    };
  }

  // What the tables still need: T2W where it decides (transition zone, or DWI X), DCE where it
  // picks the column (peripheral zone, or DWI X).
  const missing: string[] = [];
  if (z === undefined) missing.push('zone');
  if (t === undefined && (z === 'tz' || d === 'x')) missing.push('T2W');
  if (d === undefined) missing.push('DWI');
  if (c === undefined && (z === 'pz' || d === 'x')) missing.push('DCE');
  if (missing.length) return { status: 'incomplete', message: `Still needed: ${missing.join(', ')}.` };

  let category: Category;
  let at: At;
  const notes: string[] = [];
  if (d === 'x') {
    category = withoutDwi(t as Score, c!);
    at = { table: 'nodwi', row: t!, column: c! };
    notes.push(NOTE.dwiLimit, NOTE.dwiRepeat);
  } else if (z === 'pz') {
    category = peripheral(d as Score, c!);
    at = { table: 'pz', row: d!, column: c! };
  } else {
    category = transition(t as Score, d as Score);
    at = { table: 'tz', row: t!, column: d! };
  }

  const biopsy = category === 3 ? BIOPSY.three : BIOPSY.clear;
  const extra: string[] = [];
  if (p !== undefined && v !== undefined) extra.push(`PSA density ${density(p / v)} ng/mL/mL. It doesn’t change the category.`);
  else if (p !== undefined || v !== undefined) extra.push(NOTE.densityNeedsBoth);
  if (category === 3) extra.push(NOTE.carDensity);

  return {
    status: 'ok',
    subject: subject(),
    headline: `PI-RADS ${category}`,
    label: LABEL[category],
    note: biopsy,
    notes: [`${LABEL[category]}: ${MEANING[category]}.`, biopsy, ...notes, ...extra],
    details: [],
    report: `${CITE} (${described()}): PI-RADS ${category}, ${LABEL[category].toLowerCase()}.`,
    at,
  };
}

// The document's tables as the page draws them; every cell's text is what `compute` gives
// there (tested cell by cell).
const cellText = (category: Category) => `PI-RADS ${category}`;
const ZONE_SCORES = ['s1', 's2', 's3', 's4', 's5'];

const PZ: ChartTable = {
  id: 'pz',
  label: 'Peripheral zone',
  when: { zone: ['pz'], dwi: ZONE_SCORES },
  columns: [
    { id: 'neg', label: 'DCE negative', choices: { dce: 'neg' } },
    { id: 'pos', label: 'DCE positive', choices: { dce: 'pos' } },
    { id: 'x', label: 'DCE X', sub: 'inadequate or not done', choices: { dce: 'x' } },
  ],
  rows: SCORES.map((s) => ({
    id: s,
    label: `DWI ${scoreOf(s)}`,
    choices: { dwi: s },
    cells: (['neg', 'pos', 'x'] as const).map((col) => ({ column: col, text: cellText(peripheral(s, col)) })),
  })),
  note: 'DWI sets the category. A positive DCE raises DWI 3 to PI-RADS 4; with DCE X, DWI alone decides. Tap a cell to read it.',
};

const TZ: ChartTable = {
  id: 'tz',
  label: 'Transition zone',
  when: { zone: ['tz'], dwi: ZONE_SCORES },
  columns: SCORES.map((s) => ({ id: s, label: `DWI ${scoreOf(s)}`, choices: { dwi: s } })),
  rows: SCORES.map((s) => ({
    id: s,
    label: `T2W ${scoreOf(s)}`,
    choices: { t2: s },
    cells: SCORES.map((col) => ({ column: col, text: cellText(transition(s, col)) })),
  })),
  note: 'T2W sets the category. DWI 4 or 5 raises T2W 2 to PI-RADS 3; DWI 5 raises T2W 3 to PI-RADS 4. DCE plays no part. Tap a cell to read it.',
};

const NO_DWI: ChartTable = {
  id: 'nodwi',
  label: 'Without adequate DWI',
  when: { zone: ['pz', 'tz'], dwi: ['x'] },
  columns: [
    { id: 'neg', label: 'DCE negative', sub: 'DWI X', choices: { dce: 'neg' } },
    { id: 'pos', label: 'DCE positive', sub: 'DWI X', choices: { dce: 'pos' } },
  ],
  rows: SCORES.map((s) => ({
    id: s,
    label: `T2W ${scoreOf(s)}`,
    choices: { t2: s },
    cells: (['neg', 'pos'] as const).map((col) => ({ column: col, text: cellText(withoutDwi(s, col)) })),
  })),
  note: 'DWI X, either zone: T2W sets the category, and a positive DCE raises T2W 3 to PI-RADS 4. DCE X as well: no category. Tap a cell to read it.',
};

const CHART: Chart = { kind: 'tables', tabs: 'zone', tables: [PZ, TZ, NO_DWI] };

export const piRads: Calculator = {
  id: 'pi-rads',
  title: 'PI-RADS v2.1',
  implements: 'PI-RADS v2.1',
  citation: {
    full: 'American College of Radiology. PI-RADS® Prostate Imaging – Reporting and Data System, Version 2.1. 2019. PSA density note: Chang SD et al. Canadian Association of Radiologists Prostate MRI White Paper. Can Assoc Radiol J 2022;73:626–638.',
    short: 'ACR PI-RADS v2.1',
  },
  groups: [{ fields: FIELDS }],
  chart: CHART,
  compute,
};
