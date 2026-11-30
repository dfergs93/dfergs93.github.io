// The owner's rulings, read back from the review page, applied to a batch.

import type { Batch, Gap } from './schema.ts';

export type SavedRuling = { id: string; decision: 'keep' | 'change' | 'drop'; note: string; date: string; savedAt: string };

/**
 * Applies the owner's rulings; when a finding was ruled more than once (the page saves
 * on every change), the latest `savedAt` wins. Throws on a ruling for an unknown finding.
 */
export function applyRulings(b: Batch, rulings: SavedRuling[]): Batch {
  const ids = new Set(b.findings.map((f) => f.id));
  const unknown = [...new Set(rulings.map((r) => r.id).filter((id) => !ids.has(id)))];
  if (unknown.length) throw new Error(`rulings name unknown finding id(s): ${unknown.join(', ')}`);

  const latest = new Map<string, SavedRuling>();
  for (const r of rulings) {
    const seen = latest.get(r.id);
    if (!seen || r.savedAt > seen.savedAt) latest.set(r.id, r);
  }
  return {
    ...b,
    findings: b.findings.map((f) => {
      const r = latest.get(f.id);
      return r ? { ...f, ruling: { decision: r.decision, note: r.note, date: r.date } } : f;
    }),
  };
}

export const KEPT_NOTE = "Kept with the questions answered (owner's rule from batch 2).";

/**
 * From batch 2 the owner rules on the questions only (2026-11-25): once every finding
 * with a question has the owner's ruling, every finding still without one is kept with
 * its proposed fix. Throws, naming them, while any question is unanswered — including a
 * question added after the finding was kept by default, since that keep answered nothing.
 */
export function keepUnquestioned(b: Batch, date: string): Batch {
  const open = b.findings.filter((f) => f.question && (!f.ruling || f.ruling.note === KEPT_NOTE)).map((f) => f.id);
  if (open.length) throw new Error(`unanswered question(s): ${open.join(', ')}`);
  return { ...b, findings: b.findings.map((f) => (f.ruling ? f : { ...f, ruling: { decision: 'keep', note: KEPT_NOTE, date } })) };
}

export type SavedGapRuling = { id: string; priority: NonNullable<Gap['priority']>; note: string; date: string; savedAt: string };

/** Sets the owner's priority on each gap ruled; the latest `savedAt` wins. Throws on an unknown gap. */
export function applyGapRulings(gaps: Gap[], rulings: SavedGapRuling[]): Gap[] {
  const ids = new Set(gaps.map((g) => g.id));
  const unknown = [...new Set(rulings.map((r) => r.id).filter((id) => !ids.has(id)))];
  if (unknown.length) throw new Error(`rulings name unknown gap id(s): ${unknown.join(', ')}`);

  const latest = new Map<string, SavedGapRuling>();
  for (const r of rulings) {
    const seen = latest.get(r.id);
    if (!seen || r.savedAt > seen.savedAt) latest.set(r.id, r);
  }
  return gaps.map((g) => {
    const r = latest.get(g.id);
    return r ? { ...g, priority: r.priority } : g;
  });
}

/**
 * The gap list follows the owner's rule for findings: once every gap with a question has the
 * owner's priority, every other gap takes its proposed priority. Throws, naming them, while a
 * question is unanswered or a gap has neither a priority nor a proposal.
 */
export function keepProposed(gaps: Gap[]): Gap[] {
  const open = gaps.filter((g) => g.question && !g.priority).map((g) => g.id);
  if (open.length) throw new Error(`unanswered question(s): ${open.join(', ')}`);
  const bare = gaps.filter((g) => !g.priority && !g.proposed).map((g) => g.id);
  if (bare.length) throw new Error(`no proposed priority: ${bare.join(', ')}`);
  return gaps.map((g) => (g.priority ? g : { ...g, priority: g.proposed!.priority }));
}
