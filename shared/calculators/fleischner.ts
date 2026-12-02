import { applies, type Calculator, type Chart, type ChoiceField, type Choices, type Field, type NumberField, type Outcome, type Values } from './types.ts';

// Fleischner Society 2017 guidelines for incidental pulmonary nodules on CT
// (MacMahon et al., Radiology 2017;284:228–243). The advice is the paper's table
// (journal p230) and the notes come from its comments and recommendations, as the
// stage 2 audit traced them (docs/audit/batch-1.md, B1-fleischner-03 to -18).
// Design: docs/superpowers/specs/2026-11-25-fleischner-calculator-design.md, and for the
// stage 3 page (shorter wording, the benign exit, the table as a chart)
// docs/superpowers/specs/2026-11-30-topic-pages-design.md.
// The wording is clinical text the owner signs off.

// Features the paper says need no CT follow-up: central or laminar calcification of a
// healed granuloma (Fig 2, journal p231), fat as in a hamartoma (Fig 1, p231), and a
// perifissural or juxtapleural nodule shaped like an intrapulmonary lymph node (Fig 5,
// p233; p240). Apical scarring is not an option: p240 describes a scar's features but
// gives no follow-up advice, so it is a note on the page (stage 3 ruling).
const benign: ChoiceField = {
  kind: 'choice',
  key: 'benign',
  label: 'No follow-up needed if',
  optional: true,
  options: [
    { value: 'calcified', label: 'Benign calcification' },
    { value: 'fat', label: 'Fat' },
    { value: 'lymph-node', label: 'Typical lymph node' },
  ],
};

const type: ChoiceField = {
  kind: 'choice',
  key: 'type',
  label: 'Nodule type',
  options: [
    { value: 'solid', label: 'Solid' },
    { value: 'ground-glass', label: 'Ground glass' },
    { value: 'part-solid', label: 'Part solid' },
  ],
};

const count: ChoiceField = {
  kind: 'choice',
  key: 'count',
  label: 'Number',
  options: [
    { value: 'single', label: 'Single' },
    { value: 'multiple', label: 'Multiple' },
  ],
  // The column is set by whether any nodule is 6 mm or more (Recommendations 2 and 5,
  // pp234 and 237), so the largest is entered; the most suspicious guides management.
  hint: 'For multiple nodules, enter the largest. The most suspicious one (which may not be the largest) guides management.',
};

// Risk applies to solid nodules only: the paper's subsolid advice is independent of
// the customary risk categories. No age cut-off (owner's ruling, B1-fleischner-15).
const risk: ChoiceField = {
  kind: 'choice',
  key: 'risk',
  label: 'Risk',
  options: [
    { value: 'low', label: 'Low' },
    { value: 'high', label: 'High' },
  ],
  hint: "High: estimated cancer risk ≥ 5% (smoking, other exposures, emphysema or fibrosis, family history, age, and the nodule's size, margins and upper-lobe location).",
  when: { type: ['solid'] },
};

const size: NumberField = {
  key: 'size',
  // The label says how to measure: the quick view shows no hints (owner, 2026-11-25).
  label: 'Average diameter',
  unit: 'mm',
  min: 1,
  max: 100,
  step: 1,
  placeholder: '6',
  hint: 'Largest, if several',
};

// Below 6 mm the paper says a solid part can't be reliably defined, so `compute` asks
// for it only when the whole nodule counts as 6 mm or more.
const solid: NumberField = {
  key: 'solid',
  label: 'Solid part',
  unit: 'mm',
  min: 1,
  max: 100,
  step: 1,
  placeholder: '4',
  hint: 'Part solid only',
  when: { type: ['part-solid'], count: ['single'] },
};

const FIELDS: readonly Field[] = [benign, type, count, risk, size, solid];

/** The table's sizes are averages rounded to the nearest whole millimetre; halves round up. */
export function countedMm(raw: number): number {
  return Math.round(raw);
}

// The table's advice, in the stage 3 page's shorter wording (approved mockup, 2026-11-30).
const ADVICE = {
  none: 'No routine follow-up',
  optional12: 'Optional CT at 12 months',
  solidSingleLow68: 'CT at 6–12 months, then consider CT at 18–24 months',
  solidSingleHigh68: 'CT at 6–12 months, then CT at 18–24 months',
  solidSingleOver8: 'Consider CT at 3 months, PET/CT, or tissue sampling',
  solidMultipleLow: 'CT at 3–6 months, then consider CT at 18–24 months',
  solidMultipleHigh: 'CT at 3–6 months, then at 18–24 months',
  ggnLarge: 'CT at 6–12 months; if it persists, CT every 2 years to 5 years',
  psSmallSolid: 'CT at 3–6 months; if unchanged, yearly CT for 5 years',
  psMidSolid: 'Consider CT at 3–6 months; if it persists, highly suspicious',
  psLargeSolid: 'PET/CT, biopsy or resection',
  psBySolidPart: 'Set by the solid part',
  multiSmall: 'CT at 3–6 months; if stable, consider CT at 2 and 4 years',
  multiLarge: 'CT at 3–6 months, then manage by the most suspicious nodule',
} as const;

const NOTE = {
  highRiskSmall: 'Consider CT at 12 months if the morphology is suspicious or it is in an upper lobe.',
  mostSuspicious: 'Manage by the most suspicious nodule.',
  perifissural:
    'Perifissural or juxtapleural with lymph-node morphology: no follow-up, even over 6 mm. Consider CT at 6–12 months if spiculated, displacing the fissure, or with a cancer history.',
  groundGlassSmall: 'If suspicious, consider CT at 2 and 4 years. New solid part or growth: consider resection.',
  groundGlassFirstScan: 'First CT at 6 months, especially if over 10 mm or with bubbly lucencies.',
  groundGlassResection: 'New solid part or growth: consider resection.',
  partSolidSuspicious: 'Lobulated, cystic, or a growing solid part: PET/CT, biopsy or resection.',
  partSolidLargeComponent: 'Consider CT at 3–6 months to check it persists: nodules that resolve can also have large solid parts.',
  partSolidSmall: 'Under 6 mm a nodule can’t be called part solid.',
  // Recommendation 4 (p236): treated like pure ground-glass nodules of that size (owner, 2026-11-25).
  partSolidSmallLikeGroundGlass: 'Manage as ground glass: if suspicious, consider CT at 2 and 4 years.',
  subsolidMultipleSmall: 'Usually benign. Selected high-risk patients: consider CT at 2 and 4 years.',
} as const;

// One note per benign feature, from the paper's figure captions and p240.
const BENIGN_NOTE: Record<string, string> = {
  calcified: 'Central or laminar calcification, typical of a healed granuloma.',
  fat: 'Internal fat, as in a hamartoma.',
  'lymph-node':
    'Perifissural or juxtapleural, triangular or oval, with a thin line to the pleura. Consider CT at 6–12 months if spiculated, displacing the fissure, or with a cancer history.',
};

type At = { table: string; row: string; column: string; band?: string };
type Advice = { headline: string; notes: string[]; at: At };

const solidColumn = (mm: number) => (mm < 6 ? 'lt6' : mm <= 8 ? '6-8' : 'gt8');

function solidAdvice(single: boolean, high: boolean, mm: number): Advice {
  const at: At = { table: 'solid', row: `${single ? 'single' : 'multiple'}-${high ? 'high' : 'low'}`, column: solidColumn(mm) };
  const notes: string[] = single ? [] : [NOTE.mostSuspicious];
  if (mm < 6) {
    if (single && high) notes.push(NOTE.highRiskSmall);
    return { headline: high ? ADVICE.optional12 : ADVICE.none, notes, at };
  }
  notes.push(NOTE.perifissural);
  if (single) {
    if (mm > 8) return { headline: ADVICE.solidSingleOver8, notes, at };
    return { headline: high ? ADVICE.solidSingleHigh68 : ADVICE.solidSingleLow68, notes, at };
  }
  return { headline: high ? ADVICE.solidMultipleHigh : ADVICE.solidMultipleLow, notes, at };
}

function groundGlassAdvice(mm: number): Advice {
  if (mm < 6) return { headline: ADVICE.none, notes: [NOTE.groundGlassSmall], at: { table: 'subsolid', row: 'ggn', column: 'lt6' } };
  return {
    headline: ADVICE.ggnLarge,
    notes: [NOTE.groundGlassFirstScan, NOTE.groundGlassResection],
    at: { table: 'subsolid', row: 'ggn', column: 'ge6' },
  };
}

function partSolidAdvice(mm: number, componentMm: number | undefined): Advice {
  if (mm < 6 || componentMm === undefined) {
    return { headline: ADVICE.none, notes: [NOTE.partSolidSmall, NOTE.partSolidSmallLikeGroundGlass], at: { table: 'subsolid', row: 'ps', column: 'lt6' } };
  }
  const at = (band: string): At => ({ table: 'subsolid', row: 'ps', column: 'ge6', band });
  if (componentMm < 6) return { headline: ADVICE.psSmallSolid, notes: [], at: at('c-lt6') };
  if (componentMm <= 8) return { headline: ADVICE.psMidSolid, notes: [NOTE.partSolidSuspicious], at: at('c-6-8') };
  return { headline: ADVICE.psLargeSolid, notes: [NOTE.partSolidLargeComponent], at: at('c-gt8') };
}

function subsolidMultipleAdvice(mm: number, groundGlass: boolean): Advice {
  // The table comment says "usually benign" of pure ground glass only (owner, 2026-12-01).
  if (mm < 6) return { headline: ADVICE.multiSmall, notes: groundGlass ? [NOTE.subsolidMultipleSmall] : [], at: { table: 'subsolid', row: 'multi', column: 'lt6' } };
  return { headline: ADVICE.multiLarge, notes: [], at: { table: 'subsolid', row: 'multi', column: 'ge6' } };
}

/** A choice only counts if it is one of the field's options (an address may carry anything). */
function chosen(field: ChoiceField, choices: Choices): string | undefined {
  const value = choices[field.key];
  return field.options.some((o) => o.value === value) ? value : undefined;
}

/**
 * A fractional entry under 3 is far likelier centimetres than a fractional millimetre
 * (the paper advises against fractional millimetres, p232), and read as millimetres it
 * would fall in the smallest column. Whole numbers can't be told apart, so they pass.
 */
function looksLikeCentimetres(raw: number): boolean {
  return raw > 0 && raw < 3 && !Number.isInteger(raw);
}

const inMillimetres = (what: string, raw: number): Outcome => ({
  status: 'invalid',
  message: `Enter the ${what} in millimetres (e.g. ${Math.round(raw * 10)}, not ${raw}).`,
});

function compute(values: Values, _changed?: string, choices: Choices = {}): Outcome {
  // A benign feature ends it, whatever else is set: no CT follow-up (gap
  // nodules-that-need-no-follow-up-benign-calcificat).
  const feature = chosen(benign, choices);
  if (feature !== undefined) {
    const label = benign.options.find((o) => o.value === feature)!.label;
    return {
      status: 'ok',
      subject: label,
      headline: 'No follow-up',
      textHeadline: true,
      notes: [BENIGN_NOTE[feature]!],
      details: [],
      exit: 'benign',
      report: `Fleischner 2017 (${label.toLowerCase()}): No follow-up.`,
    };
  }

  const picked: Choices = { type: chosen(type, choices), count: chosen(count, choices), risk: chosen(risk, choices) };
  const sizeMm = values.size === undefined ? undefined : countedMm(values.size);
  const needsSolid = applies(solid, picked) && sizeMm !== undefined && sizeMm >= 6;

  const missing = FIELDS.filter((f) => {
    if (f.kind === 'choice' && f.optional) return false;
    if (!applies(f, picked)) return false;
    if (f.kind === 'choice') return picked[f.key] === undefined;
    if (f === solid) return needsSolid && values.solid === undefined;
    return values[f.key] === undefined;
  });
  if (missing.length) {
    return { status: 'incomplete', message: `Still needed: ${missing.map((f) => f.label.toLowerCase()).join(', ')}.` };
  }

  const rawSize = values.size!;
  if (rawSize <= 0) return { status: 'invalid', message: 'Size must be greater than 0 mm.' };
  if (looksLikeCentimetres(rawSize)) return inMillimetres('size', rawSize);
  const rawSolid = applies(solid, picked) ? values.solid : undefined;
  if (rawSolid !== undefined && rawSolid <= 0) return { status: 'invalid', message: 'Solid part must be greater than 0 mm.' };
  if (rawSolid !== undefined && looksLikeCentimetres(rawSolid)) return inMillimetres('solid part', rawSolid);
  if (rawSolid !== undefined && rawSolid >= rawSize) {
    return { status: 'invalid', message: 'The solid part must be smaller than the whole nodule.' };
  }

  const mm = countedMm(rawSize);
  const componentMm = needsSolid && rawSolid !== undefined ? countedMm(rawSolid) : undefined;
  const single = picked.count === 'single';
  const high = picked.risk === 'high';

  let advice: Advice;
  if (picked.type === 'solid') advice = solidAdvice(single, high, mm);
  else if (!single) advice = subsolidMultipleAdvice(mm, picked.type === 'ground-glass');
  else if (picked.type === 'ground-glass') advice = groundGlassAdvice(mm);
  else advice = partSolidAdvice(mm, componentMm);

  const kind = picked.type === 'solid' ? 'solid' : picked.type === 'ground-glass' ? 'ground-glass' : 'part-solid';
  const described = single
    ? `single ${kind} nodule, ${mm} mm average diameter`
    : `multiple ${kind} nodules, largest ${mm} mm average diameter`;
  const withComponent = componentMm === undefined ? '' : ` with a ${componentMm} mm solid part`;
  const withRisk = picked.type === 'solid' ? `, ${picked.risk} risk` : '';
  const sentence = advice.headline.endsWith('.') ? advice.headline : `${advice.headline}.`;
  // The sizes counted (after rounding) sit in the subject, so a mistyped or rounded size shows.
  const nodules = single ? `Single ${kind} nodule, ${mm} mm` : `Multiple ${kind} nodules, largest ${mm} mm`;
  const component = componentMm === undefined ? '' : `, solid part ${componentMm} mm`;

  return {
    status: 'ok',
    subject: `${nodules}${component}${withRisk}`,
    headline: advice.headline,
    textHeadline: true,
    notes: advice.notes,
    details: [],
    report: `Fleischner 2017 (${described}${withComponent}${withRisk}): ${sentence}`,
    at: advice.at,
  };
}

// The paper's two tables as the page draws them; cell texts are the advice above, so the
// page and `compute` can't disagree (tested cell by cell).
const SOLID_COLUMNS = [
  { id: 'lt6', label: '< 6 mm', sub: '< 100 mm³', maxMm: 5 },
  { id: '6-8', label: '6–8 mm', sub: '100–250 mm³', minMm: 6, maxMm: 8 },
  { id: 'gt8', label: '> 8 mm', sub: '> 250 mm³', minMm: 9 },
] as const;

const solidRow = (id: string, label: string, choices: Record<string, string>, texts: [string, string, string]) => ({
  id,
  label,
  choices,
  cells: SOLID_COLUMNS.map((c, i) => ({ column: c.id, text: texts[i]! })),
});

// The line under each table (moved word for word from the page component, plan 1a-ii).
const NOTE_SIZES = 'Sizes: average of the long and short axes, rounded to the nearest whole mm. Tap a cell to read it.';

const CHART: Chart = {
  kind: 'tables',
  tabs: 'type',
  tables: [
    {
      id: 'solid',
      label: 'Solid',
      when: { type: ['solid'] },
      sizeKey: 'size',
      columns: SOLID_COLUMNS,
      rows: [
        solidRow('single-low', 'Single, low risk', { count: 'single', risk: 'low' }, [ADVICE.none, ADVICE.solidSingleLow68, ADVICE.solidSingleOver8]),
        solidRow('single-high', 'Single, high risk', { count: 'single', risk: 'high' }, [ADVICE.optional12, ADVICE.solidSingleHigh68, ADVICE.solidSingleOver8]),
        solidRow('multiple-low', 'Multiple, low risk', { count: 'multiple', risk: 'low' }, [ADVICE.none, ADVICE.solidMultipleLow, ADVICE.solidMultipleLow]),
        solidRow('multiple-high', 'Multiple, high risk', { count: 'multiple', risk: 'high' }, [ADVICE.optional12, ADVICE.solidMultipleHigh, ADVICE.solidMultipleHigh]),
      ],
      note: NOTE_SIZES,
    },
    {
      id: 'subsolid',
      label: 'Subsolid',
      when: { type: ['ground-glass', 'part-solid'] },
      sizeKey: 'size',
      bandKey: 'solid',
      columns: [
        { id: 'lt6', label: '< 6 mm', sub: '< 100 mm³', maxMm: 5 },
        { id: 'ge6', label: '≥ 6 mm', sub: '≥ 100 mm³', minMm: 6 },
      ],
      rows: [
        {
          id: 'ggn',
          label: 'Single ground glass',
          choices: { type: 'ground-glass', count: 'single' },
          cells: [
            { column: 'lt6', text: ADVICE.none },
            { column: 'ge6', text: ADVICE.ggnLarge },
          ],
        },
        {
          id: 'ps',
          label: 'Single part solid',
          choices: { type: 'part-solid', count: 'single' },
          cells: [
            { column: 'lt6', text: ADVICE.none },
            {
              column: 'ge6',
              text: ADVICE.psBySolidPart,
              bands: [
                { id: 'c-lt6', label: 'solid part < 6 mm', text: ADVICE.psSmallSolid, maxMm: 5 },
                { id: 'c-6-8', label: 'solid part 6–8 mm', text: ADVICE.psMidSolid, minMm: 6, maxMm: 8 },
                { id: 'c-gt8', label: 'solid part > 8 mm', text: ADVICE.psLargeSolid, minMm: 9 },
              ],
            },
          ],
        },
        {
          id: 'multi',
          label: 'Multiple',
          choices: { count: 'multiple' },
          cells: [
            { column: 'lt6', text: ADVICE.multiSmall },
            { column: 'ge6', text: ADVICE.multiLarge },
          ],
        },
      ],
      note: NOTE_SIZES,
    },
  ],
};

export const fleischner: Calculator = {
  id: 'fleischner',
  title: 'Fleischner Society 2017',
  implements: 'Fleischner Society 2017',
  citation: {
    full: 'MacMahon H et al. Guidelines for Management of Incidental Pulmonary Nodules Detected on CT Images: From the Fleischner Society 2017. Radiology 2017;284:228–243.',
    short: 'MacMahon et al., Radiology 2017',
  },
  groups: [{ fields: FIELDS }],
  chart: CHART,
  compute,
};
