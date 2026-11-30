# Content audit: batch 4 — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 4 (cardiac MRI: the overview and sequences page, the protocols index and the four protocol pages; the ECV and 4D flow calculators, old pages and the front page's ECV quick calculator; the calculators index) audited, independently re-checked, and in front of the owner as questions only.

**Architecture:** Batch 3's record and tooling unchanged (`scripts/audit/`, `docs/audit/`); the runner's `type` and `module` modes (batch 3) run both calculators. One auditor per page group drafts findings against the primary documents; a fresh reviewer re-checks each group blind as soon as its draft is in (it sees the pieces, never the verdicts); I settle disagreements against the source; the owner answers the questions; every other finding is kept with its proposed fix.

**Tech Stack:** as batch 3. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-25-content-audit-design.md` (batch 4 is "Cardiac MRI (overview, protocols index and the four protocols), ECV, 4D flow, calculators index"). Batch 3's plan (`docs/superpowers/plans/2026-11-27-content-audit-batch-3.md`) is the pattern; `docs/audit/README.md` holds the rules as they stand after batch 3.

## Global Constraints

- The repo is public. Audit files say "lead guideline", never whose department follows it; no owner or institution names, no email addresses; never quote a PDF's "Downloaded … by" stamp.
- Clinical changes happen only on the owner's ruling. The owner rules on the questions; every other finding is kept with its proposed fix once the questions are answered, and the owner is told how many.
- What verifies: guideline documents and society statements; original research papers for their own numbers; a named textbook edition for teaching only; reviews for teaching, thresholds traced to the paper cited. A document the journal labels a review but that calls itself expert recommendations or a consensus counts as an expert statement (the owner's Hausleiter ruling, applied in batch 3's late pass); say which in the notes. Websites, summaries and memory never verify.
- Every number on a page is compared with the source, location recorded. An unreadable source stops the verdict (`source-not-readable`) and the owner is asked for a copy **as soon as it is known**, with the tab opened for them: the owner can now sign in through an institution. Copies from shadow libraries are never used.
- Calculators are run, not read (`npm run audit:calc`).
- Independent re-check on `fable`, blind, of every finding `needsRecheck` selects; only settled findings reach the owner.
- Lead: CAR wherever CAR has published guidance (check whether it has any for cardiac MRI); else the established system: SCMR (standardized protocols 2020, post-processing 2020, T1/T2/ECV mapping consensus 2017, 4D flow consensus and its update), the disease guidelines for diagnostic criteria. Which body leads a disease's criteria where ESC and ACC/AHA differ follows the owner's batch 3 rule (ACC/AHA leads, ESC under "Other guidelines differ") only if the owner confirms it applies beyond valves: an owner question.
- Known local practice (owner, stage 1): the ECV bands 30/32/40 % are local practice; the ECV formula is Messroghli JCMR 2017;19:75.
- The old cardiac site (`~/Code/cardiac_imaging_resources`, live at `/cardiac-imaging-resources/`): fix-now edits pulled fresh, built with `mkdocs build --strict`, each push only with the owner's OK. Source PDFs stay in git-ignored `audit-sources/`. Don't get around paywalls or bot checks.
- Branch `audit-batch-4`; `main` deploys on every push; merge only on the owner's sign-off.

## Review Focus

1. Absolute native T1, T2 or T2* cut-offs stated as if universal. Expected: checked against the SCMR mapping consensus (site- and scanner-specific reference ranges); a fixed number with no published source is `unsourced` with a local-practice question, or `wrong` (Task 4 brief rule).
2. Drug and contrast doses and timings in the protocols (adenosine, regadenoson, dobutamine, gadolinium dose, LGE delay). Expected: each is its own `guideline-threshold` piece with `management` weighed, checked against SCMR 2020 or the product monograph, never folded into a `protocol` piece (Task 4).
3. Both calculators run, and the front page's ECV module too: formula, rounding, the haematocrit and T1 limits, the local-practice bands labelled as such, and the 4D flow page's range inputs ("4.5-4.9"). Expected: case files with results for `ecv_old`, `ecv_module` and `flow_old` (Task 4).
4. Disease criteria (Lake Louise 2018, HCM wall thickness, LV non-compaction ratios, amyloid and sarcoid patterns, iron overload T2* bands) traced to the guideline or the paper that defines them, not a review that quotes them (Task 2, Task 4).
5. Pages with no references at all (seven of the nine). Expected: each page's sourcing is one finding (`cardiac-site` or the page's provenance piece), and its claims are still each checked, not waved through as teaching (Task 4).

---

### Task 1: Workspace and tools for batch 4

**Files:** workspace `.superpowers/sdd/2026-11-29-content-audit-batch-4/` (git-ignored): batch 3's `auditor-brief.md`, `recheck-brief.md`, `check-draft.ts`, `late2_apply.py` (as the apply script) and the late pass's rulings (the document-type rule, the "correct only when the fix tightens or adds" rule for settling splits), retargeted to batch 4 (`batch: 4`, `docs/audit/batch-4/…`, ids `B4-<page>-NN`).

- [ ] **Step 1:** Copy and retarget; `node <workspace>/check-draft.ts` on an empty draft fails with a schema message (proves it runs against batch 4 paths).
- [ ] **Step 2:** Delete the batch 3 workspace (its rulings were reported when batch 3 closed; it was kept only as these templates).

### Task 2: Sources and leads

**Files:** Modify `docs/audit/sources.json`; local only `audit-sources/`.

- [ ] **Step 1: Leads.** Check whether CAR has cardiac MRI guidance (and whether CAR/CSTR 2024 Part 2 covers any of these topics); record what each SCMR document covers. List the disease topics where ESC and ACC/AHA both publish criteria (cardiomyopathies, HCM, amyloidosis, myocarditis, chronic coronary disease for stress testing) for the lead question.
- [ ] **Step 2: Documents.** SCMR standardized protocols 2020 and post-processing 2020; the T1/T2/ECV mapping consensus 2017; the 4D flow consensus 2015 and its update; SCMR normal values (Kawel-Boehm 2020); Lake Louise 2018; ESC 2023 cardiomyopathy guideline; the 2024 AHA/ACC HCM guideline; the amyloidosis multimodality imaging consensus; the sarcoidosis statements; ESC 2024 chronic coronary syndromes and the 2021 chest pain guideline for stress perfusion; cardiac mass documents (teaching reviews unless a society statement exists). Open copies first (JCMR is open access); for any paywalled one, open it in the owner's browser and ask at once. `pdftotext -layout` copies.
- [ ] **Step 3:** Record each in `sources.json`; `npx vitest run -c vitest.unit.config.ts test/unit/audit` → PASS; commit `docs(audit): batch 4 sources`.

### Task 3: Page audits, calculator runs and the blind re-check

**Files:** `docs/audit/batch-4/cases/{ecv_old,ecv_module,flow_old}.json` and `.results.md`; drafts and re-check outputs in the workspace; `docs/audit/batch-4.json` (rendered `batch-4.md`, `review/batch-4.json`); `docs/audit/gaps.json`.

- [ ] **Step 1: Pin** `startedOn` and `oldRepoCommits.cardiac` (pulled fresh); pages `cardiac-mri-sequences` (with the protocols index), `cmr-cardiomyopathy`, `cmr-stress-perfusion`, `cmr-masses`, `cmr-congenital-4d-flow`, `flow-4d`, `ecv` (with the calculators index).
- [ ] **Step 2: Dispatch four auditors in parallel** (Agent): (a) the overview/sequences page and the protocols index; (b) cardiomyopathy; (c) stress perfusion and masses; (d) congenital/4D flow, the 4D flow calculator, ECV (old page and module) and the calculators index, with the three case files. Brief rules: Review Focus 1, 2 and 5. Each validates its draft with `check-draft.ts` → `OK`.
- [ ] **Step 3: Blind re-check:** as each draft is in, a `fable` re-checker for that group gets the pieces needing re-check (what the page says), the page and the sources, not the verdicts or case results' "expected" reasoning.
- [ ] **Step 4: Site-wide** myself: lines shared across batch 4's pages, as `cardiac-site` findings (continuing batch 3's ids).
- [ ] **Step 5: Settle** every disagreement by re-reading the source; record `recheck` and `resolution`; ledger each ruling. Merge into `batch-4.json`, `npm run audit:render`, `npx vitest run -c vitest.unit.config.ts test/unit/audit` → PASS (the records test requires `reviewProblems` empty). Commit `docs(audit): batch 4 findings, independently re-checked`.

### Task 4: The owner's questions (owner-gated)

- [ ] **Step 1: Ask the owner** in chat: the questions only, most important first, each with the finding's one-line context and my recommendation; counts (findings, management fixes) and the record's path; any source still unreadable. **Stop: the owner answers.**

### Task 5: Rulings, fix now, sign-off (owner-gated)

- [ ] **Step 1:** The answers as rulings (`docs/audit/batch-4.rulings.json`, "(In chat.)", paraphrased where needed), `applyRulings`, then `keepUnquestioned`; render; tests; commit.
- [ ] **Step 2: Fix now** for every kept or changed management finding: old cardiac pages (dated notice naming the errors and the current guidance, "Out of date" pointers, `mkdocs build --strict`), and new-site registry rows or the ECV module (`npm test && npm run e2e && npm run typecheck`, exit codes read directly). Each push only with the owner's OK; verify live (pages show the change, `npm run check:links`, ORCA hashes).
- [ ] **Step 3:** Final whole-branch review (fresh `fable` reviewer); fix Critical/Important; merge `audit-batch-4` to `main` on the owner's OK; CI and Deploy green; branch and workspace deleted after the rulings are reported.
