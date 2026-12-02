import type { Calculator, ChartBand, ChartRow, ChartTables, ChoiceField, ChoiceOption, Choices, NumberField, Outcome, Values } from './types.ts';

// ACR TI-RADS 2017, the American College of Radiology's system for thyroid nodules on
// ultrasound (Tessler et al., J Am Coll Radiol 2017;14:587–595; the owner's copy is the
// in-press PDF, whose pages 1–9 are journal pp587–595). The reader picks one feature in each of
// the first four categories and every echogenic focus that applies; the points add up to a
// level, TR1 to TR5 (Fig 1, journal p589). The level and the maximum diameter then set FNA or
// follow-up ultrasound (Fig 1; Overview, p588), and the level sets the follow-up interval
// (Timing of Follow-Up Sonograms, p592). Definitions the chart leaves short come from ACR's
// lexicon atlas. The stage 2 audit's calculator findings (docs/audit/batch-2.md, B2-ti-rads-02
// to -07) are what this module fixes: echogenic foci add (-05), spongiform is 0 points whatever
// else is seen and anechoic is for cystic nodules only (-06), a missing or impossible size is
// refused (-07), at or above the FNA size the advice is FNA with no follow-up schedule, TR5 is
// followed every year for up to 5 years, and FNA of a 5–9 mm TR5 nodule may be appropriate
// (-04). A total of 1 point is not on the chart; it is counted as TR2 (owner's ruling on
// B2-ti-rads-02, 2026-11-26). The wording is clinical text the owner signs off.
//
// Sizes are centimetres, as on the chart, and compared as entered: the paper sets no rounding
// rule, so 1.49 cm is under 1.5.

const composition: ChoiceField = {
  kind: 'choice',
  key: 'comp',
  label: 'Composition',
  options: [
    { value: 'cystic', label: 'Cystic or almost completely cystic' },
    { value: 'spongiform', label: 'Spongiform' },
    { value: 'mixed', label: 'Mixed cystic and solid' },
    { value: 'solid', label: 'Solid or almost completely solid' },
  ],
  // Fig 1 notes (journal p589): mixed, "Assign points for predominant solid component";
  // "Assign 2 points if composition cannot be determined because of calcification".
  hint: 'Mixed: score the other categories on the solid part. Hidden by calcification: solid.',
};

const echogenicity: ChoiceField = {
  kind: 'choice',
  key: 'echo',
  label: 'Echogenicity',
  options: [
    { value: 'anechoic', label: 'Anechoic' },
    { value: 'iso', label: 'Hyperechoic or isoechoic' },
    { value: 'hypo', label: 'Hypoechoic' },
    { value: 'very', label: 'Very hypoechoic' },
  ],
  // Fig 1 notes: against the adjacent parenchyma; very hypoechoic, against the strap muscles;
  // anechoic, cystic or almost completely cystic nodules only; 1 point if it can't be determined.
  hint: 'Against the thyroid; very hypoechoic: darker than the strap muscles. Anechoic: cystic or almost completely cystic only. Can’t be determined: hyperechoic or isoechoic.',
};

const shape: ChoiceField = {
  kind: 'choice',
  key: 'shape',
  label: 'Shape',
  options: [
    { value: 'wider', label: 'Wider-than-tall' },
    { value: 'taller', label: 'Taller-than-wide' },
  ],
  // Fig 1 note (transverse image; height along the beam, width across it); atlas pp14–15
  // (taller-than-wide is a ratio > 1; ≤ 1 is wider-than-tall).
  hint: 'Transverse image: taller-than-wide when the height (along the beam) is greater than the width. Equal: wider-than-tall.',
};

const margin: ChoiceField = {
  kind: 'choice',
  key: 'margin',
  label: 'Margin',
  options: [
    { value: 'smooth', label: 'Smooth' },
    { value: 'ill', label: 'Ill-defined' },
    { value: 'lobulated', label: 'Lobulated or irregular' },
    { value: 'ete', label: 'Extrathyroidal extension' },
  ],
  // Atlas p3 (more than one type: the most suspicious); Fig 1 note (0 points if the margin
  // can't be determined) and atlas p4 (choose ill-defined).
  hint: 'More than one: the most suspicious. Can’t be determined: ill-defined.',
};

// "Choose All That Apply" (Fig 1); the points of every kind present add.
const FOCI_OPTIONS: readonly ChoiceOption[] = [
  { value: 'none', label: 'None or large comet-tail artifacts', alone: true },
  { value: 'macro', label: 'Macrocalcifications' },
  { value: 'rim', label: 'Peripheral (rim) calcifications' },
  { value: 'punctate', label: 'Punctate echogenic foci' },
];
const foci: ChoiceField = {
  kind: 'choice',
  key: 'foci',
  label: 'Echogenic foci',
  multiple: true,
  options: FOCI_OPTIONS,
  hint: 'All that apply: their points add.',
};

// The maximum dimension decides FNA or follow-up (Measurement and Documentation, p592); the
// halo is included.
const size: NumberField = {
  key: 'size',
  label: 'Maximum diameter',
  unit: 'cm',
  min: 0.1,
  max: 10,
  step: 0.1,
  placeholder: '1.5',
  hint: 'Largest of the three axes, halo included',
};

const CHOICES = [composition, echogenicity, shape, margin] as const;

/** Points per option (Fig 1, journal p589). */
const POINTS: Record<string, Record<string, number>> = {
  comp: { cystic: 0, spongiform: 0, mixed: 1, solid: 2 },
  echo: { anechoic: 0, iso: 1, hypo: 2, very: 3 },
  shape: { wider: 0, taller: 3 },
  margin: { smooth: 0, ill: 0, lobulated: 2, ete: 3 },
  foci: { none: 0, macro: 1, rim: 2, punctate: 3 },
};

/** How each option reads in the report line. */
const SAYS: Record<string, Record<string, string>> = {
  comp: { cystic: 'cystic or almost completely cystic', spongiform: 'spongiform', mixed: 'mixed cystic and solid', solid: 'solid or almost completely solid' },
  echo: { anechoic: 'anechoic', iso: 'hyperechoic or isoechoic', hypo: 'hypoechoic', very: 'very hypoechoic' },
  shape: { wider: 'wider-than-tall', taller: 'taller-than-wide' },
  margin: { smooth: 'smooth margin', ill: 'ill-defined margin', lobulated: 'lobulated or irregular margin', ete: 'extrathyroidal extension' },
  foci: { none: 'no echogenic foci other than large comet-tail artifacts', macro: 'macrocalcifications', rim: 'peripheral (rim) calcifications', punctate: 'punctate echogenic foci' },
};

type Level = 'TR1' | 'TR2' | 'TR3' | 'TR4' | 'TR5';

/** The chart's level names (Fig 1). */
const NAME: Record<Level, string> = {
  TR1: 'Benign',
  TR2: 'Not suspicious',
  TR3: 'Mildly suspicious',
  TR4: 'Moderately suspicious',
  TR5: 'Highly suspicious',
};

/** The level for a point total: 0 TR1, 2 TR2, 3 TR3, 4–6 TR4, ≥ 7 TR5 (Fig 1); 1 is counted as TR2 (owner). */
export function levelFor(points: number): Level {
  if (points <= 0) return 'TR1';
  if (points <= 2) return 'TR2';
  if (points === 3) return 'TR3';
  if (points <= 6) return 'TR4';
  return 'TR5';
}

// The advice, as the chart's cells and bands word it (Fig 1; intervals from Timing of
// Follow-Up Sonograms, p592: TR3 "may be performed at 1, 3, and 5 years", TR4 "should be done
// at 1, 2, 3, and 5 years", TR5 "every year for up to 5 years").
const ADVICE = {
  noFna: 'No FNA',
  fna: 'FNA recommended',
  followTr3: 'Ultrasound may be done at 1, 3 and 5 years',
  followTr4: 'Ultrasound at 1, 2, 3 and 5 years',
  followTr5: 'Ultrasound every year for up to 5 years',
  below: 'No FNA or follow-up',
  bySize: 'Set by the size',
} as const;

/** Sizes in cm for the three levels that have them (Fig 1): FNA at or above, follow-up at or above. */
const SIZES: Record<'TR3' | 'TR4' | 'TR5', { fna: number; follow: number; followText: string }> = {
  TR3: { fna: 2.5, follow: 1.5, followText: ADVICE.followTr3 },
  TR4: { fna: 1.5, follow: 1, followText: ADVICE.followTr4 },
  TR5: { fna: 1, follow: 0.5, followText: ADVICE.followTr5 },
};

const NOTE = {
  // Overview (p588): size limits for follow-up are set for TR3, TR4 and TR5; Timing (p592)
  // gives intervals for those three only.
  noFollowSizes: 'TI-RADS sets follow-up sizes and intervals for TR3 to TR5 only.',
  onePoint: '1 point isn’t on the chart: counted here as TR2. No FNA either way.',
  // Fig 1 note; Composition (p590); Echogenic Foci (p591); atlas p6.
  spongiformAlone: 'Spongiform: no points from the other categories.',
  spongiformDefinition: 'Spongiform needs mostly (over 50%) small cystic spaces, not a few scattered ones in an otherwise solid nodule.',
  spongiformReconsider: 'If the margin is irregular or the echogenic foci look suspicious, reconsider spongiform.',
  // Measurement and Documentation (p592): sampled nodules' follow-up is not addressed.
  afterFna: 'Follow-up after FNA isn’t addressed by TI-RADS; repeat biopsy is typically guided by the advice for the cytology result (Bethesda).',
  // Timing of Follow-Up Sonograms (p592).
  stop: 'Imaging can stop at 5 years if the size hasn’t changed. Significant growth while still under the FNA size at 5 years: continued follow-up is probably warranted.',
  rises: 'If the level rises on follow-up, the next scan is in 1 year, whatever the first level.',
  // Papillary Thyroid Microcarcinomas (p591) and the Fig 1 footnote.
  microFna: 'TR5 at 5–9 mm: FNA may be appropriate in some circumstances, by shared decision between the referring physician and the patient.',
  microReport: 'Report whether it can be measured reproducibly, and whether it abuts the trachea or lies next to the tracheoesophageal groove.',
} as const;

/** A choice only counts if it is one of the field's options (an address may carry anything). */
function chosen(field: ChoiceField, choices: Choices): string | undefined {
  const value = choices[field.key];
  return field.options.some((o) => o.value === value) ? value : undefined;
}

/**
 * The echogenic foci chosen, in the chart's order. The value is a comma list (ChoiceField's
 * `multiple`). Undefined when nothing (or nothing known) is chosen.
 */
function chosenFoci(choices: Choices): string[] | undefined {
  const raw = choices[foci.key];
  if (raw === undefined) return undefined;
  const picked = new Set(raw.split(',').map((v) => v.trim()));
  const known = foci.options.map((o) => o.value).filter((v) => picked.has(v));
  return known.length ? known : undefined;
}

type Scored =
  | { status: 'missing'; labels: string[] }
  | { status: 'invalid'; message: string }
  | { status: 'spongiform'; points: 0 }
  | { status: 'scored'; points: number; parts: { key: string; value: string; points: number }[] };

const ANECHOIC_SOLID =
  'Anechoic is only for cystic or almost completely cystic nodules. Score a mixed or solid nodule’s solid part (hyperechoic or isoechoic if it can’t be determined).';

/** The features chosen, checked and added up. */
function score(choices: Choices): Scored {
  const comp = chosen(composition, choices);
  // Spongiform: "Do not add further points for other categories" (Fig 1 note), whatever else is set.
  if (comp === 'spongiform') return { status: 'spongiform', points: 0 };
  const picked = { comp, echo: chosen(echogenicity, choices), shape: chosen(shape, choices), margin: chosen(margin, choices) };
  const focal = chosenFoci(choices);
  const missing = [...CHOICES.filter((f) => picked[f.key as keyof typeof picked] === undefined).map((f) => f.label), ...(focal ? [] : [foci.label])];
  if (missing.length) return { status: 'missing', labels: missing };
  // None (0 points) with another kind: the other kind counts (an address may carry both).
  const counted = focal!.length > 1 ? focal!.filter((v) => v !== 'none') : focal!;
  if (picked.echo === 'anechoic' && picked.comp !== 'cystic') return { status: 'invalid', message: ANECHOIC_SOLID };
  const parts = [
    ...CHOICES.map((f) => ({ key: f.key, value: picked[f.key as keyof typeof picked]!, points: POINTS[f.key]![picked[f.key as keyof typeof picked]!]! })),
    ...counted.map((v) => ({ key: 'foci', value: v, points: POINTS.foci![v]! })),
  ];
  return { status: 'scored', points: parts.reduce((sum, p) => sum + p.points, 0), parts };
}

/** The point total for the chosen features; undefined until they are complete and valid. */
export function tiRadsPoints(choices: Choices): number | undefined {
  const s = score(choices);
  return s.status === 'spongiform' || s.status === 'scored' ? s.points : undefined;
}

/** Largest plausible entry: a nodule over 10 cm is more likely a size typed in millimetres. */
const MAX_CM = 10;

/** A typed size that can't be a thyroid nodule's maximum diameter in cm; undefined if fine. */
function badSize(raw: number): string | undefined {
  if (raw <= 0) return 'Size must be greater than 0 cm.';
  if (raw > MAX_CM) return `Enter the size in centimetres (e.g. ${Math.round(raw * 10) / 100}, not ${raw}).`;
  return undefined;
}

type At = { table: string; row: string; column: string; band?: string };

const points = (n: number) => `${n} point${n === 1 ? '' : 's'}`;
const CITE = 'ACR TI-RADS 2017';

function compute(values: Values, _changed?: string, choices: Choices = {}): Outcome {
  // A size that can't be read decides nothing: refuse it before anything else.
  const raw = values.size;
  if (raw !== undefined) {
    const bad = badSize(raw);
    if (bad) return { status: 'invalid', message: bad };
  }

  const s = score(choices);
  if (s.status === 'missing') return { status: 'incomplete', message: `Still needed: ${s.labels.map((l) => l.toLowerCase()).join(', ')}.` };
  if (s.status === 'invalid') return { status: 'invalid', message: s.message };

  const total = s.points;
  const level = levelFor(total);
  const row = level.toLowerCase();
  const sized = raw === undefined ? '' : `${raw} cm; `;
  const said =
    s.status === 'spongiform' ? 'spongiform, no other points added' : s.parts.map((p) => `${SAYS[p.key]![p.value]} ${p.points}`).join(', ');
  const counted = total === 1 ? `${points(total)} (not on the chart; counted as TR2)` : points(total);
  const subject = (cm?: number) => `${level} ${NAME[level].toLowerCase()}, ${points(total)}${cm === undefined ? '' : `, ${cm} cm`}`;
  const out = (headline: string, at: At, notes: readonly string[], note?: string): Outcome => ({
    status: 'ok',
    subject: subject(raw),
    headline,
    textHeadline: true,
    ...(note ? { note } : {}),
    notes,
    details: [],
    report: `${CITE} (${sized}${said}): ${level}, ${counted}. ${headline}.`,
    at,
  });

  if (level === 'TR1' || level === 'TR2') {
    const at: At = { table: 'levels', row, column: 'advice' };
    if (s.status === 'spongiform') {
      return out(ADVICE.noFna, at, [NOTE.spongiformAlone, NOTE.spongiformDefinition, NOTE.spongiformReconsider, NOTE.noFollowSizes], NOTE.spongiformAlone);
    }
    if (total === 1) return out(ADVICE.noFna, at, [NOTE.onePoint, NOTE.noFollowSizes], NOTE.onePoint);
    return out(ADVICE.noFna, at, [NOTE.noFollowSizes]);
  }

  // TR3 to TR5: the size decides.
  if (raw === undefined) return { status: 'incomplete', message: `Still needed: ${size.label.toLowerCase()}.` };
  const cut = SIZES[level];
  const at = (band: string): At => ({ table: 'levels', row, column: 'advice', band });
  if (raw >= cut.fna) return out(ADVICE.fna, at('fna'), [NOTE.afterFna]);
  if (raw >= cut.follow) {
    if (level === 'TR5') return out(cut.followText, at('follow'), [NOTE.microFna, NOTE.microReport, NOTE.stop, NOTE.rises], NOTE.microFna);
    return out(cut.followText, at('follow'), [NOTE.stop, NOTE.rises]);
  }
  return out(ADVICE.below, at('below'), []);
}

/** The point total, for the chart's rows (ChartRow's `range`: a row picked by a worked-out number). */
function derive(_values: Values, choices: Choices): Values {
  const total = tiRadsPoints(choices);
  return total === undefined ? {} : { points: total };
}

// The chart's levels as the page draws them: rows picked by the point total, one column whose
// TR3 to TR5 cells split by size. Cell and band texts are the advice above, so the page and
// `compute` can't disagree (tested cell by cell).
const cm = (n: number) => `${n} cm`;

function sizedCell(level: 'TR3' | 'TR4' | 'TR5') {
  const { fna, follow, followText } = SIZES[level];
  // The chart's asterisk on TR5's follow-up size: see the microcarcinoma note (Fig 1 footnote).
  const star = level === 'TR5' ? '*' : '';
  const bands: ChartBand[] = [
    { id: 'fna', label: `≥ ${cm(fna)}`, text: ADVICE.fna, range: { gte: fna } },
    { id: 'follow', label: `${follow} to < ${cm(fna)}${star}`, text: followText, range: { gte: follow, lt: fna } },
    { id: 'below', label: `< ${cm(follow)}`, text: ADVICE.below, range: { lt: follow } },
  ];
  return { column: 'advice', text: ADVICE.bySize, bands };
}

const ROWS: ChartRow[] = [
  { id: 'tr1', label: 'TR1 Benign (0 points)', choices: {}, range: { key: 'points', lte: 0 }, cells: [{ column: 'advice', text: ADVICE.noFna }] },
  // 1 point is counted as TR2 (owner's ruling, B2-ti-rads-02); the label keeps the chart's "2 points".
  { id: 'tr2', label: 'TR2 Not suspicious (2 points)', choices: {}, range: { key: 'points', gte: 1, lte: 2 }, cells: [{ column: 'advice', text: ADVICE.noFna }] },
  { id: 'tr3', label: 'TR3 Mildly suspicious (3 points)', choices: {}, range: { key: 'points', gte: 3, lte: 3 }, cells: [sizedCell('TR3')] },
  { id: 'tr4', label: 'TR4 Moderately suspicious (4 to 6 points)', choices: {}, range: { key: 'points', gte: 4, lte: 6 }, cells: [sizedCell('TR4')] },
  { id: 'tr5', label: 'TR5 Highly suspicious (7 points or more)', choices: {}, range: { key: 'points', gte: 7 }, cells: [sizedCell('TR5')] },
];

const CHART: ChartTables = {
  kind: 'tables',
  tables: [
    {
      id: 'levels',
      label: 'Level',
      when: {},
      // The bands' ranges (ChartBand's `range`) are in cm, compared as entered.
      bandKey: 'size',
      columns: [{ id: 'advice', label: 'By maximum diameter' }],
      rows: ROWS,
      note: 'Size: maximum diameter, as entered (no rounding). 1 point isn’t on the chart: counted as TR2. *TR5 at 5–9 mm: FNA may be appropriate in some circumstances, by shared decision. Once the level is set, tap a size to read it.',
    },
  ],
};

export const tiRads: Calculator = {
  id: 'ti-rads',
  title: 'ACR TI-RADS 2017',
  implements: 'ACR TI-RADS 2017',
  citation: {
    full: 'Tessler FN et al. ACR Thyroid Imaging, Reporting and Data System (TI-RADS): White Paper of the ACR TI-RADS Committee. J Am Coll Radiol 2017;14:587–595.',
    short: 'Tessler et al., JACR 2017',
  },
  groups: [{ fields: [composition, echogenicity, shape, margin, foci, size] }],
  chart: CHART,
  derive,
  compute,
};
