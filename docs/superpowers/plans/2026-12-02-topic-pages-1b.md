# Stage 3, plan 1b: prostate MRI, thyroid nodules, breast imaging, breast biopsy

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 1b's four pages on the stage 3 template: PI-RADS ("Prostate MRI") and TI-RADS ("Thyroid nodules") with their guideline's table as the calculator, BI-RADS ("Breast imaging") without one, and the new breast biopsy page (rad-path correlation and follow-up).

**Architecture:** As plan 1a-ii (`docs/superpowers/plans/2026-12-01-topic-pages-1a-ii.md`), whose process worked: one drafting worker per page, integration, two fresh readings of every new or shortened statement, a final whole-branch review, then merge under the owner's delegation. No new chart kinds are planned; a page that needs one says so and the integrator extends the contract with a test first.

**Tech Stack:** as 1a-ii.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 1a-ii's Global Constraints, including the owner's delegation (merge when tests, readings and review are clean and no question needs the owner; `checked` = merge date) and the gated Worker deploy (this batch adds the registry id `breast-biopsy`).
- Branch `topic-pages-1b` from `main` (29eec87).
- Trace ref prefixes: `pr-` PI-RADS, `ti-` TI-RADS, `br-` BI-RADS, `bb-` breast biopsy. Trace file `docs/audit/stage-3/1b.json`, batch `1b`.
- Lessons from 1a-ii's readings, now binding for writers: keep every hedge ("in general", "usually", "may", "consider"); never add a fact, a syndrome, an example or an instruction the source doesn't state; restate a scope or exclusion exactly as wide as the source; compare thresholds on the unrounded value unless the source sets a rounding rule; a choice a flowchart asks is drawn only as its branches; e2e text with apostrophes uses a regex (the build curls quotes); never get around a refused download (no browser User-Agent after a 403/404).

## Review Focus

1. **TI-RADS points:** every feature combination sums to the right points and level, at every level edge (0, 2, 3, 4–6, ≥ 7), and the size thresholds for FNA and follow-up per level at their edges. Test: the module's parity and edge tests.
2. **PI-RADS zones:** the dominant sequence per zone (DWI for peripheral, T2 for transition) and the upgrade rules (DCE in the peripheral zone, DWI in the transition zone) at every score. Test: the module's table parity test.
3. **BI-RADS v2025 pieces the owner ruled not checked** (MRI parts) stay labelled as such. Test: conformance + the page text.
4. **A link to a page not yet rebuilt** (TI-RADS → thyroid nodules in children, round 3): the build resolves it or the page states it without a broken link. Test: conformance's registry-id check.
5. **No horizontal scroll** at 320, 768 and 1280 px on the four pages. Test: `e2e/topic-pages.spec.ts` gains them.

---

### Task 1: Drafts (workers: PI-RADS; TI-RADS; BI-RADS + breast biopsy)
Each to `.superpowers/sdd/2026-12-02-topic-pages-1b/brief-page.md`.

### Task 2: Integration
Contract changes the drafts ask for (test first), modules registered, registry rows (retitles, `breast-biopsy` new), `sources.json`, trace joined, pages and specs moved in, `topic-pages.spec.ts` widened, full suite.

### Task 3: Fresh readings (fable), fixes, second reading of changed lines

### Task 4: Final review (fable), one fix pass, merge, live check, old-site redirects, docs and memory
