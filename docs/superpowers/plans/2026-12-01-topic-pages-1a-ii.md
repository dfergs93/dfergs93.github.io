# Stage 3, plan 1a-ii: lung cancer screening, LI-RADS, adrenal, Bosniak, renal mass

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The five remaining pages of batch 1a, on the template 1a-i built, each with its guideline's table or flowchart as the calculator where the layout gives it one. They go live with the registry switch and the old pages' redirects.

**Architecture:** As 1a-i. The calculator contract gains a **flow** chart (questions, branches, ends) and tables whose columns stand for choices. Each page's module is written once and shared by the page, the front page's quick view and later the assistant. Every clinical statement is traced in `docs/audit/stage-3/1a-ii.json`.

**Tech Stack:** Astro 7.4.13 + MDX, TypeScript, zod 4, Vitest 5, Playwright 1.65. Old site: MkDocs Material with `mkdocs-redirects`.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md` (approved 2026-11-30, updated 2026-12-01).

## Global Constraints

- Everything in the 1a-i plan's Global Constraints still holds (ORCA pages, foreign paths, public repo, tokens, one accent, hover delay, no horizontal scroll at 320 px, writing rules, reuse terms, pinned dependencies).
- Branch `topic-pages-1a-ii` from `main` (a6f2d33), main checkout.
- **Owner's go for merging (2026-12-01):** "If there are no issues other than simple checks you can keep proceeding merging between parts." A batch with no open question for the owner merges when its tests, fresh-reader check and final review are clean. Each page's `checked` is then the merge date, and the report says the owner delegated the sign-off. Any open clinical question, any finding a fresh reader disputes that I can't settle from the source, and any planned item that would be dropped stop the batch: those go to the owner first.
- Still owner-gated: the Worker deploy (this batch adds the registry id `renal-mass`; until then its opens aren't counted, nothing else breaks).
- Trace ref ids carry a page prefix so they never collide across batches: `ls-` lung screening, `li-` LI-RADS, `ad-` adrenal, `bo-` Bosniak, `rm-` renal mass (`fl-` is Fleischner's).
- A planned finding or gap can be marked dropped only with an owner ruling already on record (`docs/audit/*.rulings.json`, `gaps.rulings.json`, or the README). Otherwise it is written, or it becomes a question for the owner.

## Decisions this plan makes

- **Flow charts** (`kind: 'flow'`): nodes ask one field each (a choice, or a number with ranges). Each branch leads to another node or to an end, and an end holds the advice text the module gives there. The page lights the path walked so far and the end reached. Tapping a choice branch sets that choice. Tapping a number branch stands in for the number until one is typed, without a report line, as a tapped Fleischner column does. Number ranges are explicit (`gt`, `gte`, `lt`, `lte`), because guideline thresholds differ in whether the edge is included (≤ 10 HU, ≥ 60%).
- **Tables generalised:** a column may stand for choices (`choices`), a size range, both, or nothing (an outcome column whose cell texts are criteria). `sizeKey` becomes optional. The line under a table comes from the chart (`note`), not the component, so Fleischner's "Sizes: average of …" line moves into its module.
- An `ok` outcome's `at` names a table cell (as now) or a flow end (`{ flow, end }`). Parity tests check every cell and every end is reachable and says what `compute` says there.
- **Quick views:** each new module is registered, so its row gets the calc mark and a quick view, as Fleischner has. Its link goes to the page's `#calculator`.
- **Renal mass** is a new registry id (`renal-mass`, area `gu-pelvis`, layout title "Incidental renal mass"). Lung-RADS is retitled "Lung cancer screening" as the layout gives it.
- **Drafting by page, in parallel:** each page's module, MDX, unit tests, e2e spec and trace fragment are drafted by one worker per page (renal mass with Bosniak). They do not touch shared files; they list what the shared files need. I integrate.

## Review Focus

1. **A flow with a number branch tapped, then a different number typed:** the typed number wins and the path moves. Test: Task 2, `a typed value overrides a tapped number branch`.
2. **A pasted address with junk** on each new page (`?size=abc`, an unknown choice): the module's message shows, nothing wrong is lit, nothing throws. Test: each page's e2e, `junk in the address`.
3. **Fleischner unchanged** by the contract generalisation: its unit, parity and e2e tests pass untouched, apart from the table note moving into the module. Test: Task 2 runs the whole suite.
4. **Edges of thresholds** (10 HU, 4 cm, LI-RADS 10 and 20 mm, Bosniak 2/3/4 mm): the page lights the same branch the module chooses. Test: each module's parity test covers every edge value.
5. **A page from a gap whose source isn't on disk:** the worker fetches only open sources (no paywalls, no shadow libraries) and otherwise lists it as a question. Test: conformance (every statement has a ref whose source is in `sources.json`).

---

### Task 1: The contract: flow charts, choice columns, ends

**Files:** Modify `shared/calculators/types.ts`. Test: `npm run typecheck`, `npm run test:unit`.
- [ ] Add `FlowRange`, `FlowBranch`, `FlowNode`, `FlowEnd`, `ChartFlow`; `Chart` becomes `ChartTables | ChartFlow`; `ChartColumn.choices?`; `ChartTable.sizeKey?`, `ChartTable.note?`; `Outcome.at` gains `{ flow, end }`.
- [ ] Typecheck and unit suite pass with Fleischner unchanged. Commit `feat(calculators): flow charts and choice columns in the contract`.

### Task 2: The chart calculator draws flows and generalised tables (worker: infra)

**Files:** `shared/calculators/chart.ts` (`flowPath`, generalised `chartTarget`), `src/components/topic/ChartCalculator.astro`, `src/scripts/topic-calc.ts`, `src/styles/topic.css`, `shared/calculators/fleischner.ts` (table note only), `test/unit/calculators/chart.test.ts`.
- [ ] RED: unit tests for `flowPath` (walks choices and ranges, stops at the first unanswered node, reaches an end; `gt/gte/lt/lte` edges) and for `chartTarget` with choice columns.
- [ ] GREEN, then the component and page script: a flow is drawn as its questions in order, each with its branches as buttons, the walked path and the end lit with the accent rule (`--hit` + 2 px outline), unreached nodes dimmed; no box-shadows; phone layout one column; cells and branches are buttons; the result is announced.
- [ ] Whole suite + Fleischner e2e green. Commit.

### Tasks 3–6: The pages (workers: one per page)

Each worker writes, for its page:
- `shared/calculators/<id>.ts` and `test/unit/calculators/<id>.test.ts` (hand-worked examples, every threshold edge, every invalid case, chart parity, and parity with the old page's calculator where the audit ruled it correct);
- `src/content/topics/<id>.mdx` (renal mass has no calculator);
- `e2e/topic-<id>.spec.ts`;
- `.superpowers/sdd/2026-12-01-topic-pages-1a-ii/trace/<id>.json` (refs, statements, dropped);
- `.superpowers/sdd/2026-12-01-topic-pages-1a-ii/notes/<id>.md`: sources.json additions (short names, `file`), the registry row (title, version, summary), every shortened line beside its old wording, every local-practice line, and every question for the owner.

Task 3 lung cancer screening (BC protocol leads; PanCan gap on its calculator); Task 4 LI-RADS; Task 5 adrenal (flow); Task 6 Bosniak and renal mass.

### Task 7: Integration

- [ ] Register the modules; registry rows (titles, versions, summaries, urls, `calculator: true`, the new `renal-mass` row); `sources.json` short names and files; the trace fragments joined into `docs/audit/stage-3/1a-ii.json`; `npm run audit:render`.
- [ ] Conformance, unit, typecheck, build, check:dist (pending is expected until the merge), e2e. Fix what the workers' blind e2e specs got wrong.

### Task 8: Fresh-reader check

- [ ] One fresh reader per page checks every statement that comes from a gap or shortens older wording against the source's place, and fills `recheck`. A disagreement is fixed from the source, or goes to the owner.

### Task 9: Final review, merge, redirects

- [ ] Fresh whole-branch review on the most capable model; one fix pass (each fix RED→GREEN).
- [ ] With no open question: `checked` = merge date on each page, merge to `main`, push, CI + Deploy green, live check on desktop and 360 px with the Worker stubbed, ORCA hashes, check:links.
- [ ] The old site: redirects for the six replaced pages (`content-plan.md`'s map), links to them on other old pages pointed at the new pages, build, merge, push, live check.
- [ ] Docs: CLAUDE.md (flow charts in "Adding a quick calculator"), memory.
