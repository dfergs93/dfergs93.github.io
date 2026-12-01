// The committed audit record must follow the audit's rules, and the generated
// Markdown must match its JSON (edit the JSON, then run `npm run audit:render`).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCaseFile } from '../../../scripts/audit/old-calc.ts';
import { dueSections, layoutProblems, parseLayout } from '../../../scripts/audit/layout.ts';
import { AUDIT_DIR, layoutContext, renderedFiles } from '../../../scripts/audit/render.ts';
import { applyGapRulings, applyRulings, type SavedGapRuling, type SavedRuling } from '../../../scripts/audit/rulings.ts';
import { gapProblems, parseBatch, parseGaps, parseSources, reviewProblems } from '../../../scripts/audit/schema.ts';

describe('the committed audit record', () => {
  const files = renderedFiles(AUDIT_DIR);

  it('includes the gap list', () => {
    expect(files.map((f) => f.path)).toContain('gaps.md');
  });

  it.each(files.map((f) => [f.path, f]))('%s is up to date', (_path, file) => {
    let onDisk = '';
    try {
      onDisk = readFileSync(new URL(file.path, AUDIT_DIR), 'utf8');
    } catch {
      // missing file: reported by the assertion below
    }
    expect(onDisk, `${file.path} is stale or missing: run npm run audit:render`).toBe(file.content);
  });
});

describe('the layout (step 7)', () => {
  const path = new URL('layout.json', AUDIT_DIR);

  it.skipIf(!existsSync(path))('places every kept finding, every gap to write, every old page and every front-page id', () => {
    expect(layoutProblems(parseLayout(JSON.parse(readFileSync(path, 'utf8'))), layoutContext(AUDIT_DIR))).toEqual([]);
  });

  it.skipIf(!existsSync(path))("fleischner's round 1 sections: no Reporting; the reporting gap is under Measurement (owner, 2026-11-30)", () => {
    const due = dueSections(parseLayout(JSON.parse(readFileSync(path, 'utf8'))), layoutContext(AUDIT_DIR), 'fleischner', 1);
    expect(due.map((s) => s.id)).toEqual(['applies-to', 'calculator', 'categories', 'management', 'measurement', 'differs', 'background', 'sources']);
    expect(due.find((s) => s.id === 'measurement')!.gaps).toContain('reporting-incidental-nodules-always-give-a-recom');
  });
});

describe('the calculator case files', () => {
  const sourceIds = new Set(parseSources(JSON.parse(readFileSync(new URL('sources.json', AUDIT_DIR), 'utf8'))).map((s) => s.id));
  const caseFiles = readdirSync(AUDIT_DIR, { recursive: true, encoding: 'utf8' }).filter((p) => /^batch-\d+\/cases\/[a-z0-9_]+\.json$/.test(p));

  it.each(caseFiles.length ? caseFiles : ['(none yet)'])('%s is valid and cites known sources', (path) => {
    if (path === '(none yet)') return;
    const file = parseCaseFile(JSON.parse(readFileSync(new URL(path, AUDIT_DIR), 'utf8')));
    const unknown = file.cases.filter((c) => !sourceIds.has(c.expected.source.source)).map((c) => `${c.id}: ${c.expected.source.source}`);
    expect(unknown, 'case sources must be in sources.json').toEqual([]);
  });
});

// A batch is ruled once its rulings file exists (the owner has answered its questions); before
// that it is in progress and may still be waiting on its re-check.
describe('the ruled batches', () => {
  const sources = parseSources(JSON.parse(readFileSync(new URL('sources.json', AUDIT_DIR), 'utf8')));
  const all = readdirSync(AUDIT_DIR);
  const batches = all.filter((p) => /^batch-\d+\.json$/.test(p) && all.includes(p.replace(/\.json$/, '.rulings.json')));
  const read = (path: string) => JSON.parse(readFileSync(new URL(path, AUDIT_DIR), 'utf8'));

  it('exist', () => {
    expect(batches.length).toBeGreaterThan(0);
  });

  it.each(batches)('%s has nothing waiting on a re-check', (path) => {
    expect(reviewProblems(parseBatch(read(path), sources))).toEqual([]);
  });

  it.each(batches)("%s: every question carries the owner's own ruling from its rulings file", (path) => {
    const b = parseBatch(read(path), sources);
    const saved: SavedRuling[] = read(path.replace(/\.json$/, '.rulings.json'));
    const owners = new Map(applyRulings(b, saved).findings.map((f) => [f.id, f.ruling]));
    const ruled = new Set(saved.map((r) => r.id));
    const wrong = b.findings
      .filter((f) => f.question)
      .filter((f) => !ruled.has(f.id) || JSON.stringify(f.ruling) !== JSON.stringify(owners.get(f.id)))
      .map((f) => f.id);
    expect(wrong, 'run the rulings through applyRulings, then keepUnquestioned').toEqual([]);
  });
});

// The gap list is ruled once gaps.rulings.json exists (the owner has answered its questions).
describe('the gap list', () => {
  const read = (path: string) => JSON.parse(readFileSync(new URL(path, AUDIT_DIR), 'utf8'));
  const sources = parseSources(read('sources.json'));
  const gaps = parseGaps(read('gaps.json'));
  const ruled = readdirSync(AUDIT_DIR).includes('gaps.rulings.json');

  it('names every lead by a read source or a link, and has no gap to write without a lead', () => {
    expect(gapProblems(gaps, sources)).toEqual([]);
  });

  it.runIf(ruled)("once ruled, every gap has a priority and every question carries the owner's latest ruling", () => {
    const saved: SavedGapRuling[] = read('gaps.rulings.json');
    const owners = new Map(applyGapRulings(gaps, saved).map((g) => [g.id, g.priority]));
    const answered = new Set(saved.map((r) => r.id));
    expect(gaps.filter((g) => !g.priority).map((g) => g.id), 'run keepProposed').toEqual([]);
    expect(gaps.filter((g) => g.question && (!answered.has(g.id) || g.priority !== owners.get(g.id))).map((g) => g.id)).toEqual([]);
  });
});
