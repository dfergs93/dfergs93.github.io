import { applies, type Calculator, type Chart, type ChoiceField, type Choices, type Field, type NumberField, type Outcome, type Values } from './types.ts';

// LI-RADS CT/MRI v2018 (American College of Radiology), the diagnostic algorithm: step 1's
// categories assigned before the table (LR-NC, LR-TIV, LR-1, LR-2, LR-M, in that order),
// then the CT/MRI diagnostic table (core p8, PDF p11). Step 2 (ancillary features) and step 3
// (tiebreaking) adjust the table's category at the radiologist's discretion, so they are notes,
// not inputs. Management and the share of HCC in each category are from the core (p14) and
// manual chapters 8 and 11, as the stage 2 audit traced them (docs/audit/batch-1.md,
// B1-li-rads-04 to -06). Stage 3 design: docs/superpowers/specs/2026-11-30-topic-pages-design.md.
// The wording is clinical text the owner signs off.

// Step 1 before the table, one choice, listed in the algorithm's order: the first that applies
// wins (the core's order puts tumor in vein before LR-1, B1-li-rads-05). LR-M is split: a
// targetoid mass is LR-M; a nontargetoid LR-M feature makes LR-M only when LR-5 criteria are not
// met (core p22, p28), so that choice still reads the table.
const first: ChoiceField = {
  kind: 'choice',
  key: 'first',
  label: 'Before the table',
  optional: true,
  options: [
    { value: 'nc', label: 'Not categorizable' },
    { value: 'tiv', label: 'Tumor in vein' },
    { value: 'lr1', label: 'Definitely benign' },
    { value: 'lr2', label: 'Probably benign' },
    { value: 'targetoid', label: 'Targetoid mass' },
    { value: 'nontargetoid', label: 'Nontargetoid LR-M feature' },
  ],
  hint: 'The first that applies, in this order. Nontargetoid LR-M feature: infiltrative appearance, marked diffusion restriction, necrosis or severe ischemia, or another feature suggesting non-HCC malignancy.',
};

// Rim APHE is not a column: it is a targetoid feature (core p20, p22), so it goes to LR-M.
const aphe: ChoiceField = {
  kind: 'choice',
  key: 'aphe',
  label: 'Arterial phase',
  options: [
    { value: 'none', label: 'No APHE' },
    { value: 'nonrim', label: 'Nonrim APHE' },
  ],
  hint: 'Rim APHE is targetoid: choose Targetoid mass.',
};

const size: NumberField = {
  key: 'size',
  // The label says what to measure: the quick view shows no hints.
  label: 'Largest dimension',
  unit: 'mm',
  min: 1,
  max: 300,
  step: 1,
  placeholder: '15',
  hint: 'Outer edge to outer edge, capsule included',
};

const features: ChoiceField = {
  kind: 'choice',
  key: 'features',
  label: 'Additional major features',
  options: [
    { value: 'none', label: 'None' },
    { value: 'one', label: 'One' },
    { value: 'two', label: 'Two or more' },
  ],
  hint: 'Nonperipheral washout, enhancing capsule, threshold growth. If unsure a feature is present, count it absent.',
};

// The table's one split cell (core p8 footnote; manual ch8 p8-19): 10–19 mm, nonrim APHE and
// exactly one additional major feature is LR-4 if it is the capsule, LR-5 if washout or growth.
// Asked only where it matters; the address may carry it elsewhere, where it is reported only.
const which: ChoiceField = {
  kind: 'choice',
  key: 'which',
  label: 'Which feature',
  options: [
    { value: 'capsule', label: 'Enhancing capsule' },
    { value: 'washout', label: 'Nonperipheral washout' },
    { value: 'growth', label: 'Threshold growth' },
  ],
  hint: 'Sets the 10–19 mm cell: capsule LR-4, washout or threshold growth LR-5.',
  when: { aphe: ['nonrim'], features: ['one'] },
};

const FIELDS: readonly Field[] = [first, aphe, size, features, which];

type Category = 'LR-NC' | 'LR-1' | 'LR-2' | 'LR-3' | 'LR-4' | 'LR-5' | 'LR-M' | 'LR-TIV';

// What each category means, how often it is HCC (manual ch8, pp8-8 to 8-14; LR-TIV p8-13),
// and its suggested management (core p14; ch8 and ch11 pp11-4, 11-5 for the qualifiers).
const MEANING: Record<Category, string> = {
  'LR-NC': 'Not categorizable',
  'LR-1': 'Definitely benign',
  'LR-2': 'Probably benign',
  'LR-3': 'Intermediate probability of malignancy',
  'LR-4': 'Probably HCC',
  'LR-5': 'Definitely HCC',
  'LR-M': 'Probably or definitely malignant, not HCC-specific',
  'LR-TIV': 'Tumor in vein',
};

const SHARE: Record<Category, string> = {
  'LR-NC': 'A major feature can’t be assessed because images are missing or degraded.',
  'LR-1': '0% are HCC or malignant.',
  'LR-2': 'About 13% are HCC.',
  'LR-3': 'About 38% are HCC.',
  'LR-4': 'About 74% are HCC.',
  'LR-5': 'About 94% are HCC.',
  'LR-M': 'About 36% are HCC; about 93% are malignant.',
  'LR-TIV': 'Most are HCC; some are iCCA or cHCC-CCA.',
};

export const MANAGEMENT: Record<Category, string> = {
  'LR-NC': 'Repeat or alternative diagnostic imaging, usually in ≤ 3 months; MDD if no alternative imaging is appropriate.',
  'LR-1': 'Return to surveillance, usually in 6 months.',
  'LR-2': 'Return to surveillance in 6 months; consider repeat diagnostic imaging in ≤ 6 months.',
  'LR-3': 'Repeat or alternative diagnostic imaging in 3–6 months; MDD if helpful.',
  'LR-4': 'MDD for tailored workup, which may include imaging, biopsy, or occasionally treatment without biopsy. If neither biopsy nor treatment is planned, repeat or alternative imaging in ≤ 3 months.',
  'LR-5': 'HCC confirmed: MDD for staging and treatment. Biopsy isn’t needed but may be done (e.g. trials, molecular characterization).',
  'LR-M': 'MDD for tailored workup and staging; biopsy should be considered.',
  'LR-TIV': 'MDD for tailored workup and staging; may include biopsy, to be considered if it isn’t definitely due to HCC or biomarkers suggest a non-HCC malignancy.',
};

// Step 2 (core p9): optional; ≥ 1 ancillary feature favouring malignancy (and none favouring
// benignity) upgrades by one category, up to LR-4; ≥ 1 favouring benignity (and none favouring
// malignancy) downgrades by one; both kinds, no change; never up to LR-5.
const ANCILLARY: Partial<Record<Category, string>> = {
  'LR-1': 'Ancillary features (optional): favouring malignancy only, LR-2.',
  'LR-2': 'Ancillary features (optional): favouring malignancy only, LR-3; favouring benignity only, LR-1.',
  'LR-3': 'Ancillary features (optional): favouring malignancy only, LR-4; favouring benignity only, LR-2.',
  'LR-4': 'Ancillary features (optional): favouring benignity only, LR-3. They can’t raise LR-4 to LR-5.',
  'LR-5': 'Ancillary features (optional): favouring benignity only, LR-4.',
};

const NOTE = {
  nc: 'Only when the possible categories range from LR-1 or LR-2 to LR-4, LR-5 or LR-M.',
  tivCause: 'Report the likely cause: next to a targetoid mass, may be non-HCC malignancy; next to an LR-5 mass, definitely HCC; otherwise probably HCC.',
  tivUnsure: 'Unsure about tumor in vein: don’t call it LR-TIV.',
  lr1: 'E.g. cyst, hemangioma, perfusion alteration, fat deposition or sparing, hypertrophic pseudomass, confluent fibrosis or focal scar; spontaneous disappearance.',
  lr2: 'E.g. a probable cyst, hemangioma, perfusion alteration, fat deposition or sparing, hypertrophic pseudomass, or confluent fibrosis or focal scar; or a distinctive nodule < 20 mm with no major feature, no LR-M feature and no ancillary feature of malignancy.',
  fnh: 'Features of FNH or adenoma: usually LR-3; with caution LR-2; never LR-1.',
  targetoid: 'Targetoid suggests non-HCC malignancy (iCCA, cHCC-CCA) but doesn’t exclude HCC.',
  nontargetoidLrm: 'A nontargetoid LR-M feature gives LR-M only when LR-5 criteria aren’t met.',
  nontargetoidLr5: 'A nontargetoid LR-M feature doesn’t override LR-5 criteria: LR-5.',
  infiltrative: 'Infiltrative appearance: usually HCC.',
} as const;

type At = { table: string; row: string; column: string; band?: string };

/** A choice only counts if it is one of the field's options (an address may carry anything). */
function chosen(field: ChoiceField, choices: Choices): string | undefined {
  const value = choices[field.key];
  return field.options.some((o) => o.value === value) ? value : undefined;
}

/**
 * The table's column. Its edges are as written (< 10, 10–19, < 20, ≥ 20 mm) and LI-RADS gives no
 * rounding rule, so the size is compared as entered: 9.6 mm is under 10, 19.6 mm under 20.
 */
function column(apheValue: string, mm: number): string {
  if (apheValue === 'none') return mm < 20 ? 'none-lt20' : 'none-ge20';
  return mm < 10 ? 'nonrim-lt10' : mm < 20 ? 'nonrim-10-19' : 'nonrim-ge20';
}

/** The table's category for a complete entry, and the cell (or band) it comes from. */
function tableCategory(apheValue: string, mm: number, count: string, one: string | undefined): { category: Category; at: At } {
  const col = column(apheValue, mm);
  const at = (band?: string): At => ({ table: 'dx', row: count, column: col, ...(band ? { band } : {}) });
  if (col === 'nonrim-10-19' && count === 'one') {
    if (one === 'capsule') return { category: 'LR-4', at: at('capsule') };
    if (one === 'washout' || one === 'growth') return { category: 'LR-5', at: at('washout-growth') };
    // `compute` asks for the feature before it gets here.
    throw new Error('the 10–19 mm cell needs the feature');
  }
  const cell = CELLS[count]![col]!;
  return { category: cell, at: at() };
}

// The CT/MRI diagnostic table (core p8): rows are the count of additional major features,
// columns APHE and size. The 10–19 mm, one-feature cell is split (bands).
const CELLS: Record<string, Record<string, Category>> = {
  none: { 'none-lt20': 'LR-3', 'none-ge20': 'LR-3', 'nonrim-lt10': 'LR-3', 'nonrim-10-19': 'LR-3', 'nonrim-ge20': 'LR-4' },
  one: { 'none-lt20': 'LR-3', 'none-ge20': 'LR-4', 'nonrim-lt10': 'LR-4', 'nonrim-ge20': 'LR-5' },
  two: { 'none-lt20': 'LR-4', 'none-ge20': 'LR-4', 'nonrim-lt10': 'LR-4', 'nonrim-10-19': 'LR-5', 'nonrim-ge20': 'LR-5' },
};

const FEATURE_NAME: Record<string, string> = {
  capsule: 'enhancing capsule',
  washout: 'nonperipheral washout',
  growth: 'threshold growth',
};

/**
 * A fractional entry under 3 is far likelier centimetres than a fractional millimetre, and read
 * as millimetres it would fall in the smallest column (as for Fleischner). Whole numbers pass.
 */
function looksLikeCentimetres(raw: number): boolean {
  return raw > 0 && raw < 3 && !Number.isInteger(raw);
}

/** Largest plausible entry: bigger than a liver is a typing slip. */
const MAX_MM = 300;

const CITE = 'LI-RADS CT/MRI v2018';

/** An advice outcome: the category as headline; its meaning, share of HCC and management as notes. */
function outcome(category: Category, subject: string, describedAs: string | undefined, extra: { notes?: string[]; at?: At; exit?: string }): Outcome {
  const meaning = MEANING[category].charAt(0).toLowerCase() + MEANING[category].slice(1);
  return {
    status: 'ok',
    subject,
    headline: category,
    label: MEANING[category],
    note: MANAGEMENT[category],
    notes: [`${MEANING[category]}. ${SHARE[category]}`, MANAGEMENT[category], ...(extra.notes ?? [])],
    details: [],
    report: `${CITE}${describedAs ? ` (${describedAs})` : ''}: ${category}, ${meaning}.`,
    ...(extra.at ? { at: extra.at } : {}),
    ...(extra.exit ? { exit: extra.exit } : {}),
  };
}

// Step 1's categories before the table. The report names the finding only where the category
// doesn't already say it (a targetoid mass).
const STEP1: Record<string, { category: Category; subject: string; describedAs?: string; notes: string[] }> = {
  nc: { category: 'LR-NC', subject: 'Not categorizable', notes: [NOTE.nc] },
  tiv: { category: 'LR-TIV', subject: 'Tumor in vein', notes: [NOTE.tivCause, NOTE.tivUnsure] },
  lr1: { category: 'LR-1', subject: 'Definitely benign', notes: [NOTE.lr1, NOTE.fnh, ANCILLARY['LR-1']!] },
  lr2: { category: 'LR-2', subject: 'Probably benign', notes: [NOTE.lr2, NOTE.fnh, ANCILLARY['LR-2']!] },
  targetoid: { category: 'LR-M', subject: 'Targetoid mass', describedAs: 'targetoid mass', notes: [NOTE.targetoid] },
};

function compute(values: Values, _changed?: string, choices: Choices = {}): Outcome {
  const step1 = chosen(first, choices);
  if (step1 !== undefined && step1 !== 'nontargetoid') {
    const s = STEP1[step1]!;
    return outcome(s.category, s.subject, s.describedAs, { notes: s.notes, exit: s.category.toLowerCase() });
  }
  const nontargetoid = step1 === 'nontargetoid';

  const picked: Choices = { aphe: chosen(aphe, choices), features: chosen(features, choices) };
  const pickedAll: Choices = { ...picked, which: chosen(which, choices) };
  const raw = values.size;

  // A size that can't be read decides nothing: refuse it before anything else.
  if (raw !== undefined) {
    if (raw <= 0) return { status: 'invalid', message: 'Size must be greater than 0 mm.' };
    if (looksLikeCentimetres(raw)) {
      return { status: 'invalid', message: `Enter the size in millimetres (e.g. ${Math.round(raw * 10)}, not ${raw}).` };
    }
    if (raw > MAX_MM) return { status: 'invalid', message: `Check the size: ${raw} mm is larger than a liver.` };
  }

  // A nontargetoid LR-M feature: LR-M as soon as the entries rule LR-5 out (no APHE, under 10 mm,
  // no additional feature, or the capsule alone at 10–19 mm); otherwise the table decides.
  if (nontargetoid) {
    const one = applies(which, pickedAll) ? pickedAll.which : undefined;
    const notLr5 =
      picked.aphe === 'none' ||
      (picked.aphe === 'nonrim' && raw !== undefined && raw < 10) ||
      picked.features === 'none' ||
      (picked.aphe === 'nonrim' && picked.features === 'one' && one === 'capsule' && raw !== undefined && raw >= 10 && raw < 20);
    if (notLr5) return nontargetoidLrm();
  }

  const needsWhich = applies(which, pickedAll) && raw !== undefined && raw >= 10 && raw < 20;
  const missing = FIELDS.filter((f) => {
    if (f === first) return false;
    if (f === which) return needsWhich && pickedAll.which === undefined;
    if (f.kind === 'choice') return picked[f.key] === undefined;
    return values[f.key] === undefined;
  });
  if (missing.length) {
    return { status: 'incomplete', message: `Still needed: ${missing.map((f) => f.label.toLowerCase()).join(', ')}.` };
  }

  const mm = raw!;
  const count = picked.features!;
  const one = applies(which, pickedAll) ? pickedAll.which : undefined;
  const { category, at } = tableCategory(picked.aphe!, mm, count, one);

  if (nontargetoid && category !== 'LR-5') return nontargetoidLrm();

  const apheText = picked.aphe === 'none' ? 'no APHE' : 'nonrim APHE';
  const featureText =
    count === 'none'
      ? 'no additional major feature'
      : count === 'two'
        ? 'two or more additional major features'
        : one
          ? `one additional major feature, ${FEATURE_NAME[one]}`
          : 'one additional major feature';
  const subjectFeature =
    count === 'none' ? 'no other major feature' : count === 'two' ? 'two or more other major features' : one ? FEATURE_NAME[one]! : 'one other major feature';
  const withFeature = nontargetoid ? ', nontargetoid LR-M feature' : '';
  const notes = nontargetoid ? [NOTE.nontargetoidLr5, ANCILLARY[category]!] : [ANCILLARY[category]!];
  return outcome(
    category,
    `${mm} mm, ${apheText}, ${subjectFeature}${withFeature}`,
    `${mm} mm observation, ${apheText}, ${featureText}${withFeature}`,
    { notes, at },
  );
}

/** A nontargetoid LR-M feature where LR-5 criteria aren't met: LR-M (core p22, p28). */
function nontargetoidLrm(): Outcome {
  return outcome('LR-M', 'Nontargetoid LR-M feature', 'nontargetoid LR-M feature, not meeting LR-5 criteria', {
    notes: [NOTE.nontargetoidLrm, NOTE.infiltrative],
    exit: 'lr-m',
  });
}

// The table as the page draws it; the cell texts are the categories above, so the page and
// `compute` can't disagree (tested cell by cell). Column edges are whole millimetres for the
// contract; `compute` compares the size as entered (see `column`).
const COLUMNS = [
  { id: 'none-lt20', label: 'No APHE', sub: '< 20 mm', maxMm: 19, choices: { aphe: 'none' } },
  { id: 'none-ge20', label: 'No APHE', sub: '≥ 20 mm', minMm: 20, choices: { aphe: 'none' } },
  { id: 'nonrim-lt10', label: 'Nonrim APHE', sub: '< 10 mm', maxMm: 9, choices: { aphe: 'nonrim' } },
  { id: 'nonrim-10-19', label: 'Nonrim APHE', sub: '10–19 mm', minMm: 10, maxMm: 19, choices: { aphe: 'nonrim' } },
  { id: 'nonrim-ge20', label: 'Nonrim APHE', sub: '≥ 20 mm', minMm: 20, choices: { aphe: 'nonrim' } },
] as const;

const row = (id: string, label: string) => ({
  id,
  label,
  choices: { features: id },
  cells: COLUMNS.map((c) => {
    if (id === 'one' && c.id === 'nonrim-10-19') {
      return {
        column: c.id,
        text: 'Set by the feature',
        bands: [
          { id: 'capsule', label: 'Capsule', text: 'LR-4' },
          { id: 'washout-growth', label: 'Washout or threshold growth', text: 'LR-5' },
        ],
      };
    }
    return { column: c.id, text: CELLS[id]![c.id]! };
  }),
});

const CHART: Chart = {
  kind: 'tables',
  tables: [
    {
      id: 'dx',
      label: 'Additional major features',
      when: {},
      sizeKey: 'size',
      sizeCount: 'floor', // LI-RADS sets no rounding rule: 9.6 mm is under 10 (see compute)
      columns: COLUMNS,
      rows: [row('none', 'None'), row('one', 'One'), row('two', 'Two or more')],
      note: 'Size: largest dimension, outer edge to outer edge. If unsure a major feature is present, count it absent. Tap a cell to read it.',
    },
  ],
};

export const liRads: Calculator = {
  id: 'li-rads',
  title: 'LI-RADS CT/MRI v2018',
  implements: 'LI-RADS CT/MRI v2018',
  citation: {
    full: 'American College of Radiology. CT/MRI LI-RADS v2018 core. 2018.',
    short: 'ACR LI-RADS v2018',
  },
  groups: [{ fields: FIELDS }],
  chart: CHART,
  compute,
};
