import type { Calculator, Choices, Outcome, Values } from './types.ts';

// Flow quantification from 2D phase-contrast or 4D flow net flows: Qp:Qs, indexing to BSA, the
// branch PA split, Fontan collateral flow and regurgitant fractions. The old calculator
// (cardiac-imaging-resources/calculators/flow/) was switched off after the batch 4 audit; this
// is it rebuilt to the owner's rulings (plan 1f). The topic page (/cardiac/flow-4d/) shows this
// quick view as its calculator. The owner reviews this text.
//
// - Qp:Qs is a number against ACC/AHA 2025's line (1.5 or more), ESC 2020's "over 1.5" beside
//   it: no colour bands and no "No shunt" or "R→L shunt" (B4-flow-4d-05, -06, B5-chd-overview-10).
// - Two ventricles: Qp from RPA + LPA, or the main PA, over the ascending aorta, named, and only
//   for the lesions SCMR 2024 Table 3 lists those vessels for: ASD or PAPVC (either), VSD
//   (branch PAs) (B4-flow-4d-03, -04). The split is shown without a flag (B4-flow-4d-08).
// - Fontan: Qp = pulmonary veins, Qs = SVC + IVC, SCMR 2024 Table 4; collateral flow by both of
//   its methods, as % of systemic flow and of pulmonary venous return, never averaged or banded;
//   veins under the branch PAs are flagged, not counted (B4-flow-4d-14 to -18). A branch
//   difference over 20% (beyond 60:40) is flagged, as Alsaied 2018 defines maldistribution in
//   Fontan patients (B4-flow-4d-19).
// - Regurgitation: semilunar RF = reverse / forward volume; an AV valve's volume = ventricular
//   stroke volume − forward flow out of that ventricle, its RF over the AV valve's inflow, which
//   with aortic (or pulmonary) regurgitation is the stroke volume minus that volume (ASE/SCMR
//   2017, p360). Volumes are per beat, flows per minute, and the heart rate joins them
//   (B4-flow-4d-12, -13).
// Thresholds are compared on the value itself (to 10 decimals, which drops floating-point noise
// such as 6.3 / 4.2 = 1.4999999999999998), and a shown value never reads across its line: 1.4975
// shows as 1.497, not 1.50.

type Circ = 'biv' | 'fontan';

/** Du Bois BSA in m² (SCMR 2024, Table 1): height in cm, weight in kg. */
export function bsaDuBois(heightCm: number, weightKg: number): number {
  return 0.007184 * heightCm ** 0.725 * weightKg ** 0.425;
}

const exact = (x: number) => Number(x.toFixed(10));

/**
 * `x` to `places` decimals, or more if fewer would put the shown number on the other side of
 * `line` than `x` itself (`orMore`: true for "line or more", false for "more than line").
 */
function shown(x: number, places: number, line: number, orMore: boolean): string {
  const past = (n: number) => (orMore ? exact(n) >= line : exact(n) > line);
  for (let p = places; p < places + 4; p++) {
    const s = x.toFixed(p);
    if (past(Number(s)) === past(x)) return s;
  }
  return x.toFixed(places + 4);
}

/** ACC/AHA 2025's significant-shunt line (Table 5: sustained Qp:Qs ≥ 1.5). */
export const QPQS_LINE = 1.5;
/** Alsaied 2018: maldistribution is a branch PA flow difference over 20%. */
export const SPLIT_LINE = 20;
/** 4D flow consensus 2023: flows that should match ideally differ by 5% or less. */
export const AGREE_LINE = 5;

/** Two ventricles: the Qp:Qs line, against ACC/AHA 2025, with ESC 2020 beside it. */
export const AT_OR_OVER = '1.5 or more: haemodynamically significant if sustained (ACC/AHA 2025; ESC 2020: over 1.5).';
export const UNDER = 'Under 1.5: significant only with chamber enlargement distal to the shunt (ACC/AHA 2025).';

export const HEART_RATE = 'Enter the heart rate: flows are per minute, regurgitant volumes per beat.';

// Input checks, not clinical thresholds: they catch a value in the wrong unit (mL/beat typed as
// L/min, height in metres) before it gives a confident, wrong ratio.
const MAX_FLOW = 30; // L/min
const MAX_REGURG = 300; // mL/beat
const MAX_SV = 500; // mL

const NAMES: Record<string, string> = {
  ao: 'Ascending aorta',
  mpa: 'Main PA',
  rpa: 'RPA',
  lpa: 'LPA',
  svc: 'SVC',
  ivc: 'IVC',
  rpv: 'Right pulmonary veins',
  lpv: 'Left pulmonary veins',
  ar: 'Aortic regurgitant volume',
  pr: 'Pulmonary regurgitant volume',
  lvsv: 'LV stroke volume',
  rvsv: 'RV stroke volume',
  sv: 'Ventricular stroke volume',
};

const FIELDS: Record<Circ, { flows: string[]; branches: string[]; regurg: string[]; sv: string[] }> = {
  biv: { flows: ['ao', 'mpa'], branches: ['rpa', 'lpa'], regurg: ['ar', 'pr'], sv: ['lvsv', 'rvsv'] },
  fontan: { flows: ['ao', 'svc', 'ivc', 'rpv', 'lpv'], branches: ['rpa', 'lpa'], regurg: ['ar'], sv: ['sv'] },
};

/** The first value out of range, as a message; undefined when all are usable. */
function problem(v: Values, circ: Circ): string | undefined {
  const { hr, ht, wt } = v;
  if (hr !== undefined && (hr < 20 || hr > 300)) return 'Heart rate must be between 20 and 300 bpm.';
  if (ht !== undefined) {
    if (ht <= 0) return 'Height must be more than 0 cm.';
    if (ht < 20) return 'Enter height in cm (170, not 1.70).';
    if (ht > 250) return 'Height must be 250 cm or less.';
  }
  if (wt !== undefined && wt <= 0) return 'Weight must be more than 0 kg.';
  if (wt !== undefined && wt > 300) return 'Weight must be 300 kg or less.';
  const f = FIELDS[circ];
  for (const key of f.flows) {
    const x = v[key];
    if (x === undefined) continue;
    if (x <= 0) return `${NAMES[key]} flow must be more than 0 L/min.`;
    if (x > MAX_FLOW) return `${NAMES[key]}: over ${MAX_FLOW} L/min is out of range (flows are net, in L/min).`;
  }
  for (const key of f.branches) {
    const x = v[key];
    if (x === undefined) continue;
    if (x < 0) return `${NAMES[key]} flow can't be negative.`;
    if (x > MAX_FLOW) return `${NAMES[key]}: over ${MAX_FLOW} L/min is out of range (flows are net, in L/min).`;
  }
  if (v.rpa === 0 && v.lpa === 0) return 'RPA + LPA must be more than 0 L/min.';
  for (const key of f.regurg) {
    const x = v[key];
    if (x === undefined) continue;
    if (x < 0) return `${NAMES[key]} can't be negative.`;
    if (x > MAX_REGURG) return `${NAMES[key]}: over ${MAX_REGURG} mL/beat is out of range (volumes are per beat).`;
  }
  for (const key of f.sv) {
    const x = v[key];
    if (x === undefined) continue;
    if (x <= 0) return `${NAMES[key]} must be more than 0 mL.`;
    if (x > MAX_SV) return `${NAMES[key]}: over ${MAX_SV} mL is out of range.`;
  }
  return undefined;
}

const l2 = (x: number) => x.toFixed(2);
const whole = (x: number) => x.toFixed(0);
/** Two volumes, shown to as few decimals (up to 2) as tell them apart, so a flagged shortfall
 *  never reads as two equal numbers (final review, plan 1f). */
function apart(a: number, b: number): [string, string] {
  for (let p = 0; p < 2; p++) if (a.toFixed(p) !== b.toFixed(p)) return [a.toFixed(p), b.toFixed(p)];
  return [a.toFixed(2), b.toFixed(2)];
}

/** RPA and LPA shares of branch flow, shown so a flagged split never reads as 60:40. */
function split(rpa: number, lpa: number, flag: boolean): { r: string; l: string; diff: number; over: boolean } {
  const sum = rpa + lpa;
  const r = (rpa / sum) * 100;
  const l = (lpa / sum) * 100;
  const diff = Math.abs(rpa - lpa) / sum * 100;
  const over = flag && exact(diff) > SPLIT_LINE;
  for (let p = 0; p < 4; p++) {
    const rs = r.toFixed(p);
    const ls = l.toFixed(p);
    if (!over || exact(Math.abs(Number(rs) - Number(ls))) > SPLIT_LINE) return { r: rs, l: ls, diff, over };
  }
  return { r: r.toFixed(4), l: l.toFixed(4), diff, over };
}

type Lines = { results: string[]; flags: string[]; hints: string[]; heads: { headline: string; label: string }[] };

/** Regurgitation lines for either circulation (B4-flow-4d-12, -13); returns what it still needs. */
function regurgitation(v: Values, circ: Circ, out: Lines): string[] {
  const { hr, ao, ar } = v;
  const needs: string[] = [];
  let needsRate = false;
  const perBeat = (lpm: number) => (lpm * 1000) / hr!;

  // A semilunar valve: reverse volume over forward volume, forward = net + reverse.
  const semilunar = (back: number | undefined, net: number | undefined, name: string, label: string, vessel: string) => {
    if (back === undefined) return;
    if (net !== undefined && hr !== undefined) {
      const rf = (back / (perBeat(net) + back)) * 100;
      out.results.push(`${name} ${whole(back)} mL/beat, RF ${whole(rf)}%`);
      out.heads.push({ headline: `${whole(rf)}%`, label: `${label} RF` });
      return;
    }
    out.results.push(`${name} ${whole(back)} mL/beat`);
    if (net === undefined) needs.push(`The ${label.toLowerCase()} RF needs the ${vessel} flow.`);
    if (hr === undefined) needsRate = true;
  };

  // An AV valve from the stroke volume of the ventricle it fills (ASE/SCMR 2017, Table 3, p315;
  // p360 with a regurgitant semilunar valve).
  const avValve = (sv: number | undefined, net: number | undefined, back: number | undefined, n: { valve: string; label: string; sv: string; artery: string; vessel: string }) => {
    if (sv === undefined) return;
    if (net === undefined) needs.push(`${n.valve} from the ${n.sv} needs the ${n.vessel} flow.`);
    if (hr === undefined) needsRate = true;
    if (net === undefined || hr === undefined) return;
    const forward = perBeat(net) + (back ?? 0);
    const volume = sv - forward;
    if (exact(volume) < 0) {
      const [svShown, forwardShown] = apart(sv, forward);
      out.flags.push(`${n.sv[0]!.toUpperCase()}${n.sv.slice(1)} ${svShown} mL is less than the ${n.artery} forward flow, ${forwardShown} mL/beat: they should balance, so check the measurements.`);
      return;
    }
    const rf = (volume / (sv - (back ?? 0))) * 100;
    out.results.push(`${n.valve} ${whole(volume)} mL/beat (${n.sv} − ${n.artery} forward flow), RF ${whole(rf)}%`);
    out.heads.push({ headline: `${whole(rf)}%`, label: `${n.label} RF` });
  };

  semilunar(ar, ao, 'Aortic regurgitation', 'Aortic', 'ascending aorta');
  if (circ === 'biv') {
    avValve(v.lvsv, ao, ar, { valve: 'Mitral regurgitation', label: 'Mitral', sv: 'LV stroke volume', artery: 'aortic', vessel: 'ascending aorta' });
    semilunar(v.pr, v.mpa, 'Pulmonary regurgitation', 'Pulmonary', 'main PA');
    avValve(v.rvsv, v.mpa, v.pr, { valve: 'Tricuspid regurgitation', label: 'Tricuspid', sv: 'RV stroke volume', artery: 'pulmonary', vessel: 'main PA' });
  } else {
    avValve(v.sv, ao, ar, { valve: 'AV valve regurgitation', label: 'AV valve', sv: 'ventricular stroke volume', artery: 'aortic', vessel: 'ascending aorta' });
  }
  return needsRate ? [HEART_RATE, ...needs] : needs;
}

function compute(v: Values, _changed?: string, choices: Choices = {}): Outcome {
  const circ = choices.circ;
  if (circ !== 'biv' && circ !== 'fontan') return { status: 'incomplete', message: 'Choose the circulation: two ventricles or Fontan.' };
  const bad = problem(v, circ);
  if (bad) return { status: 'invalid', message: bad };

  const { ht, wt, hr, ao, rpa, lpa } = v;
  const bsa = ht !== undefined && wt !== undefined ? bsaDuBois(ht, wt) : undefined;
  const indexed = (q: number) => (bsa === undefined ? '' : `, ${l2(q / bsa)} L/min/m²`);
  const out: Lines = { results: [], flags: [], hints: [], heads: [] };
  const branches = rpa !== undefined && lpa !== undefined ? rpa + lpa : undefined;
  const oneBranch = (rpa === undefined) !== (lpa === undefined);

  let ratio: { value: string; at: boolean } | undefined;
  let subject = circ === 'biv' ? 'Two ventricles' : 'Fontan';

  if (circ === 'biv') {
    const { mpa } = v;
    const qp = branches ?? mpa;
    const qpFrom = branches !== undefined ? 'RPA + LPA' : 'main PA';
    if (qp !== undefined) out.results.push(`Qp ${l2(qp)} L/min (${qpFrom})${indexed(qp)}`);
    if (ao !== undefined) out.results.push(`Qs ${l2(ao)} L/min (ascending aorta)${indexed(ao)}`);
    if (qp !== undefined && ao !== undefined) {
      const r = qp / ao;
      ratio = { value: shown(r, 2, QPQS_LINE, true), at: exact(r) >= QPQS_LINE };
      out.results.push(`Qp:Qs ${ratio.value}`);
      subject = branches !== undefined
        ? 'Two ventricles: Qp from RPA + LPA, Qs from the ascending aorta (ASD, PAPVC or VSD)'
        : 'Two ventricles: Qp from the main PA, Qs from the ascending aorta (ASD or PAPVC)';
    }
    // Both measures of Qp: each ratio, and whether they agree (B4-flow-4d-03; 4D flow consensus 2023, p9).
    if (mpa !== undefined && branches !== undefined) {
      out.results.push(ao !== undefined ? `Main PA ${l2(mpa)} L/min: Qp:Qs ${shown(mpa / ao, 2, QPQS_LINE, true)}` : `Main PA ${l2(mpa)} L/min`);
      const gap = (Math.abs(mpa - branches) / mpa) * 100;
      if (exact(gap) > AGREE_LINE) {
        out.flags.push(`Main PA and RPA + LPA differ by ${shown(gap, 0, AGREE_LINE, false)}% of the main PA flow; ideally 5% or less (4D flow consensus 2023).`);
      }
    }
    if (branches !== undefined) {
      const s = split(rpa!, lpa!, false);
      out.results.push(`RPA ${s.r}% · LPA ${s.l}%`);
      out.heads.push({ headline: `${s.r}% : ${s.l}%`, label: 'RPA : LPA' });
    }
  } else {
    const { svc, ivc, rpv, lpv } = v;
    const qs = svc !== undefined && ivc !== undefined ? svc + ivc : undefined;
    const pv = rpv !== undefined && lpv !== undefined ? rpv + lpv : undefined;
    if (pv !== undefined) out.results.push(`Qp ${l2(pv)} L/min (pulmonary veins)${indexed(pv)}`);
    if (qs !== undefined) out.results.push(`Qs ${l2(qs)} L/min (SVC + IVC)${indexed(qs)}`);
    if (pv !== undefined && qs !== undefined) {
      ratio = { value: (pv / qs).toFixed(2), at: false };
      out.results.push(`Qp:Qs ${ratio.value}`);
      subject = 'Fontan: Qp from the pulmonary veins, Qs from SVC + IVC';
    }
    if (ao !== undefined) out.results.push(`Ascending aorta ${l2(ao)} L/min${indexed(ao)}`);
    if ((svc === undefined) !== (ivc === undefined)) out.hints.push('Enter SVC and IVC for Qs.');
    if ((rpv === undefined) !== (lpv === undefined)) out.hints.push('Enter right and left pulmonary veins for Qp.');

    // Collateral flow, SCMR 2024 Table 4: absolute, and as % of systemic flow and of pulmonary
    // venous return (B4-flow-4d-15, -16). Never averaged (B4-flow-4d-17); a negative difference
    // is an inconsistency, not collateral flow (B4-flow-4d-18).
    const shares = (d: number) =>
      (qs !== undefined ? `, ${whole((d / qs) * 100)}% of systemic flow` : '') + (pv !== undefined ? `, ${whole((d / pv) * 100)}% of pulmonary venous return` : '');
    if (pv !== undefined && branches !== undefined) {
      const d = exact(pv - branches); // 1.8 + 1.5 − (2.2 + 1.1) is −4e-16, not a negative flow
      if (exact(d) < 0) {
        out.flags.push(`Pulmonary veins ${l2(pv)} L/min are less than RPA + LPA ${l2(branches)} L/min: check for pulmonary vein anomalies or measurement error. No collateral flow is worked out from them.`);
      } else {
        out.results.push(`Collateral flow, pulmonary veins − (RPA + LPA): ${l2(d)} L/min${shares(d)}`);
        out.heads.push({ headline: `${l2(d)} L/min`, label: 'Collateral flow' });
      }
    }
    if (ao !== undefined && qs !== undefined) {
      const d = exact(ao - qs);
      if (exact(d) < 0) {
        out.flags.push(`Ascending aorta ${l2(ao)} L/min is less than SVC + IVC ${l2(qs)} L/min: check the measurements. No collateral flow is worked out from them.`);
      } else {
        out.results.push(`Collateral flow, ascending aorta − (SVC + IVC): ${l2(d)} L/min${shares(d)}`);
        out.heads.push({ headline: `${l2(d)} L/min`, label: 'Collateral flow' });
      }
    }
    if (branches !== undefined) {
      const s = split(rpa!, lpa!, true);
      out.results.push(`RPA ${s.r}% · LPA ${s.l}%${s.over ? ' (difference over 20%)' : ''}`);
      if (s.over) {
        out.flags.push(`RPA and LPA differ by ${shown(s.diff, 0, SPLIT_LINE, false)}% of branch flow, over 20% (beyond 60:40): maldistribution in Fontan patients (Alsaied 2018).`);
      }
      out.heads.push({ headline: `${s.r}% : ${s.l}%`, label: 'RPA : LPA' });
    }
    if (pv !== undefined) out.results.push(`Right veins ${whole((rpv! / pv) * 100)}% · left veins ${whole((lpv! / pv) * 100)}%`);
  }
  if (oneBranch) out.hints.push('Enter both RPA and LPA for the branch flow.');

  const needs = regurgitation(v, circ, out);

  if (bsa !== undefined) out.results.push(`BSA ${l2(bsa)} m² (Du Bois)`);
  else if ((ht === undefined) !== (wt === undefined)) out.hints.push('Enter height and weight for the BSA (Du Bois).');

  // The headline: Qp:Qs, else the first other result worked out (in Fontan collateral flow and
  // the split come before regurgitation).
  const head = ratio
    ? { headline: ratio.value, label: 'Qp:Qs' }
    : circ === 'biv'
      ? [...out.heads.filter((h) => h.label !== 'RPA : LPA'), ...out.heads.filter((h) => h.label === 'RPA : LPA')][0]
      : out.heads[0];
  if (!head) {
    // Nothing worked out but an inconsistency found (a stroke volume under its forward flow).
    if (out.flags.length) return { status: 'invalid', message: out.flags[0]! };
    const message =
      needs[0] ??
      (circ === 'biv' ? 'Enter RPA and LPA (or the main PA) and the ascending aorta for Qp:Qs.' : 'Enter the pulmonary veins, SVC and IVC for Qp:Qs.');
    return { status: 'incomplete', message };
  }

  const report = [
    `Flow quantification, ${circ === 'biv' ? 'two ventricles' : 'Fontan'}`,
    'Method: ___ (2D phase contrast or 4D flow); VENC: ___',
    `Heart rate: ${hr === undefined ? '___' : whole(hr)} bpm`,
    bsa === undefined ? 'Height, weight, BSA (Du Bois): ___' : `Height ${ht} cm, weight ${wt} kg, BSA ${l2(bsa)} m² (Du Bois)`,
    ...out.results.filter((r) => !r.startsWith('BSA ')),
  ];
  return {
    status: 'ok',
    subject,
    headline: head.headline,
    label: head.label,
    ...(circ === 'biv' && ratio ? { note: ratio.at ? AT_OR_OVER : UNDER } : {}),
    // The Qp:Qs line is the headline, so the details leave it out.
    details: [...out.results.filter((r) => !r.startsWith('Qp:Qs ')), ...out.flags, ...needs, ...out.hints],
    report: report.join('\n'),
  };
}

const BIV = { circ: ['biv'] } as const;
const FONTAN = { circ: ['fontan'] } as const;
const BOTH = { circ: ['biv', 'fontan'] } as const;

export const flow4d: Calculator = {
  id: 'flow-4d',
  title: 'Flow quantification',
  implements: 'SCMR 2024 congenital reporting (Tables 3 and 4)',
  citation: {
    full:
      'Qp and Qs by lesion, Fontan collateral flow and BSA: Grosse-Wortmann L et al. SCMR guidelines for reporting CMR examinations in patients with congenital heart disease. J Cardiovasc Magn Reson 2024;26(2):101062. ' +
      'Qp:Qs line: Gurvitz M et al. 2025 ACC/AHA/HRS/ISACHD/SCAI guideline for the management of adults with congenital heart disease. J Am Coll Cardiol 2026;87(7):822–976. ' +
      'Regurgitation: Zoghbi WA et al. J Am Soc Echocardiogr 2017;30(4):303–371. ' +
      'Flow checks: Bissell MM et al. 4D flow CMR consensus statement: 2023 update. J Cardiovasc Magn Reson 2023;25:40. ' +
      'Branch difference in Fontan patients: Alsaied T et al. J Cardiovasc Magn Reson 2018;20:85.',
    short: 'SCMR 2024 · ACC/AHA 2025 · ASE/SCMR 2017',
  },
  groups: [
    {
      fields: [
        { kind: 'choice', key: 'circ', label: 'Circulation', options: [{ value: 'biv', label: 'Two ventricles' }, { value: 'fontan', label: 'Fontan' }] },
      ],
    },
    {
      label: 'Patient',
      fields: [
        { key: 'ht', label: 'Height', unit: 'cm', min: 20, max: 250, step: 0.1, placeholder: '170' },
        { key: 'wt', label: 'Weight', unit: 'kg', min: 0.5, max: 300, step: 0.01, placeholder: '70' },
        { key: 'hr', label: 'Heart rate', unit: 'bpm', min: 20, max: 300, step: 1, placeholder: '70' },
      ],
    },
    {
      label: 'Net flow',
      fields: [
        { key: 'ao', label: 'Ascending aorta', unit: 'L/min', min: 0.1, max: 30, step: 0.01, placeholder: '5.0', when: BOTH },
        { key: 'mpa', label: 'Main PA', unit: 'L/min', min: 0.1, max: 30, step: 0.01, placeholder: '5.0', when: BIV },
        { key: 'rpa', label: 'RPA', unit: 'L/min', min: 0, max: 30, step: 0.01, placeholder: '2.7', when: BOTH },
        { key: 'lpa', label: 'LPA', unit: 'L/min', min: 0, max: 30, step: 0.01, placeholder: '2.2', when: BOTH },
        { key: 'svc', label: 'SVC', unit: 'L/min', min: 0.1, max: 30, step: 0.01, placeholder: '1.5', when: FONTAN },
        { key: 'ivc', label: 'IVC', unit: 'L/min', min: 0.1, max: 30, step: 0.01, placeholder: '2.5', when: FONTAN },
        { key: 'rpv', label: 'Right pulmonary veins', unit: 'L/min', min: 0.1, max: 30, step: 0.01, placeholder: '2.7', when: FONTAN },
        { key: 'lpv', label: 'Left pulmonary veins', unit: 'L/min', min: 0.1, max: 30, step: 0.01, placeholder: '2.1', when: FONTAN },
      ],
    },
    {
      label: 'Regurgitation',
      fields: [
        { key: 'ar', label: 'Aortic regurgitant volume', unit: 'mL/beat', min: 0, max: 300, step: 1, placeholder: '20', when: BOTH },
        { key: 'pr', label: 'Pulmonary regurgitant volume', unit: 'mL/beat', min: 0, max: 300, step: 1, placeholder: '20', when: BIV },
        { key: 'lvsv', label: 'LV stroke volume', unit: 'mL', min: 1, max: 500, step: 1, placeholder: '90', when: BIV },
        { key: 'rvsv', label: 'RV stroke volume', unit: 'mL', min: 1, max: 500, step: 1, placeholder: '90', when: BIV },
        { key: 'sv', label: 'Ventricular stroke volume', unit: 'mL', min: 1, max: 500, step: 1, placeholder: '80', when: FONTAN },
      ],
    },
  ],
  compute,
};
