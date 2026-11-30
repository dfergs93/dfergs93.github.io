# Content audit: batch 5 — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 5 (the congenital section of the old cardiac site: the overview with its segmental analysis template, the ten lesion pages, and the cardiac home page) audited, independently re-checked, and in front of the owner as questions only. This is the last page batch of stage 2.

**Architecture:** Batch 4's record and tooling unchanged (`scripts/audit/`, `docs/audit/`). One auditor per page group drafts findings against the primary documents; a fresh reviewer re-checks each group blind as soon as its draft is in; I settle disagreements against the source; the owner answers the questions; every other finding is kept with its proposed fix. No calculators in this batch: the segmental analysis template is report text (JavaScript data), audited as text.

**Tech Stack:** as batch 4. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-25-content-audit-design.md` (batch 5 is "Congenital (overview and segmental analysis, the 10 lesion pages), cardiac home page"; "The congenital pages' origin" says how the textbook is used). Batch 4's plan (`docs/superpowers/plans/2026-11-29-content-audit-batch-4.md`) is the pattern; `docs/audit/README.md` holds the rules as they stand after batch 4.

## Global Constraints

- The repo is public. Audit files say "lead guideline", never whose department follows it; no owner or institution names, no email addresses; never quote a PDF's "Downloaded … by" stamp.
- Clinical changes happen only on the owner's ruling. The owner rules on the questions; every other finding is kept with its proposed fix once the questions are answered, and the owner is told how many.
- What verifies: guideline documents and society statements; original research papers for their own numbers; a named textbook edition for teaching only; reviews for teaching, thresholds traced to the paper cited. A document the journal labels a review but that calls itself expert recommendations or a consensus counts as an expert statement. Websites, summaries and memory never verify.
- The textbook is *Diagnosis and Management of Adult Congenital Heart Disease*, 3rd edition (Gatzoulis, Webb, Daubeney; Elsevier 2018), the owner's chapter PDFs at `~/Desktop/Radiology/CVI Fellowship Resources/Diagnosis-and-Management-of-Adult-Congenital-Heart-Disease/`. Copyright, all rights reserved: text copies go only in git-ignored `audit-sources/`; nothing from it is quoted in the record beyond a short phrase; it verifies teaching, never a threshold.
- Every number on a page is compared with the source, location recorded. An unreadable source stops the verdict (`source-not-readable`) and the owner is asked for a copy as soon as it is known, with the tab opened for them. Copies from shadow libraries are never used.
- Independent re-check on `fable`, blind, of every finding `needsRecheck` selects; only settled findings reach the owner.
- Leads (owner's ruling, 2026-11-29): ACC/AHA leads where ACC/AHA and ESC both publish, ESC under "Other guidelines differ". So for adult congenital heart disease the 2025 ACC/AHA/HRS/ISACHD/SCAI guideline leads and ESC 2020 differs; SCMR's congenital documents (Fratz 2013 protocols, Grosse-Wortmann 2024 reporting) and the multimodality imaging guidelines lead CMR technique and reporting. CAR leads wherever it has published guidance (check its 2024 cardiovascular referral guideline for congenital items).
- The old cardiac site (`~/Code/cardiac_imaging_resources`, live at `/cardiac-imaging-resources/`): fix-now edits pulled fresh, built with `mkdocs build --strict`, each push only with the owner's OK. Source PDFs stay in git-ignored `audit-sources/`. Don't get around paywalls or bot checks.
- Branch `audit-batch-5`; `main` deploys on every push; merge only on the owner's sign-off.

## Review Focus

1. Numbers the pages present as thresholds (RV volume and EF cut-offs for pulmonary valve replacement in TOF, coarctation gradients and diameters, Qp:Qs, aortic dimensions, Fontan values, Ebstein indices). Expected: each a `guideline-threshold` piece checked against ACC/AHA 2025 (lead) and ESC 2020, never verified by the textbook (Task 3 brief rule).
2. Pages generated from the textbook (the generator script, commit 13dec0a) and pages that predate it (TOF and Ebstein were its few-shot examples). Expected: each page's provenance is one finding naming which it is; teaching checked against the matching chapter; and any passage that closely paraphrases a chapter flagged as a `cardiac-site` finding, since the old site is public (Task 3).
3. The segmental analysis template's report text (normal and per-lesion defaults, bracketed prompts). Expected: checked as text against Grosse-Wortmann 2024 (reporting) and the morphology chapter, including defaults that would put a wrong normal finding into a report if left unedited (Task 3).
4. Imaging technique on the lesion pages (planes, VENC, sequences, 4D flow) consistent with batch 4's rulings and the congenital protocol page's findings. Expected: a lesion-page claim that repeats a batch 4 finding is a `duplicate` of it, not a new finding (Task 3).
5. Intervention indications stated on the pages (closure, repair, reintervention). Expected: checked against the lead's recommendations with class noted; `management` weighed (Task 3).

---

### Task 1: Workspace and tools for batch 5

**Files:** workspace `.superpowers/sdd/2026-11-30-content-audit-batch-5/` (git-ignored): batch 4's `auditor-brief.md`, `recheck-brief.md`, `check-draft.ts`, `make_recheck_input.py`, `assemble.py` and `leads.md`, retargeted to batch 5 (`batch: 5`, `docs/audit/batch-5/…`, ids `B5-<page>-NN`, pages `chd-overview`, `asd`, `vsd`, `avsd`, `tof`, `tga`, `cctga`, `dorv`, `fontan`, `coarctation`, `ebstein`, `cardiac-home`).

- [ ] **Step 1:** Copy and retarget; `node <workspace>/check-draft.ts` on an empty draft fails with a schema message.
- [ ] **Step 2:** Delete the batch 4 workspace (its rulings were reported when batch 4 closed; it was kept only as these templates).

### Task 2: Sources and leads

**Files:** Modify `docs/audit/sources.json`; local only `audit-sources/`.

- [ ] **Step 1: Textbook.** Extract the chapters the pages draw on (3, 8, 9, 12, 29, 30, 31, 40, 43, 47, 51, 53, 54; others as the pages need) with `pdftotext -layout` into `audit-sources/gatzoulis-achd-2018-chNN.txt`; one `sources.json` entry for the book (owner-supplied, restate-and-link, teaching only).
- [ ] **Step 2: Documents.** ACC/AHA 2025 ACHD (read) and ESC 2020 ACHD (read); Fratz 2013 and Grosse-Wortmann 2024 (read); the ASE/SCMR multimodality imaging guidelines for repaired TOF and for TGA, and SCCT's congenital CT guidance; Alsaied 2018 and the 4D flow consensus (read); CAR's cardiovascular referral guideline (congenital items); any society statement for Fontan, coarctation or Ebstein imaging. Open copies first; for a paywalled one, open it in the owner's browser and ask at once. Write `leads.md` per lesion.
- [ ] **Step 3:** Record each in `sources.json`; `npx vitest run -c vitest.unit.config.ts test/unit/audit` → PASS; commit `docs(audit): batch 5 sources`.

### Task 3: Page audits and the blind re-check

**Files:** drafts and re-check outputs in the workspace; `docs/audit/batch-5.json` (rendered `batch-5.md`, `review/batch-5.json`); `docs/audit/gaps.json`.

- [ ] **Step 1: Pin** `startedOn` and `oldRepoCommits.cardiac` (pulled fresh, read at that commit).
- [ ] **Step 2: Dispatch four auditors in parallel** (Agent): (a) the overview with the segmental analysis template, and the cardiac home page; (b) ASD, VSD, AVSD; (c) TOF, TGA, ccTGA, DORV; (d) Fontan, coarctation, Ebstein. Brief rules: Review Focus 1–5. Each validates its draft with `check-draft.ts` → `OK`.
- [ ] **Step 3: Blind re-check:** as each draft is in, a `fable` re-checker for that group gets the pieces needing re-check (what the page says), the page and the sources, not the verdicts.
- [ ] **Step 4: Site-wide** myself: lines shared across batch 5's pages, and the close-paraphrase question, as `cardiac-site` findings (continuing earlier ids).
- [ ] **Step 5: Settle** every disagreement by re-reading the source; record `recheck` and `resolution`; ledger each ruling. Assemble `batch-5.json`, `npm run audit:render`, `npx vitest run -c vitest.unit.config.ts test/unit/audit` → PASS. Commit `docs(audit): batch 5 findings, independently re-checked`.

### Task 4: The owner's questions (owner-gated)

- [ ] **Step 1: Ask the owner** in chat: the questions only, grouped, most important first, each with the finding's one-line context and my recommendation; counts (findings, management fixes) and the record's path; any source still unreadable. **Stop: the owner answers.**

### Task 5: Rulings, fix now, sign-off (owner-gated)

- [ ] **Step 1:** The answers as rulings (`docs/audit/batch-5.rulings.json`, "(In chat.)", paraphrased where needed), `applyRulings`, then `keepUnquestioned`; README batch 5 section; render; tests; commit.
- [ ] **Step 2: Fix now** for every kept or changed management finding: old cardiac pages (dated notice naming the errors and the current guidance, "Out of date" pointers, `mkdocs build --strict`). Each push only with the owner's OK; verify live (pages show the change, `npm run check:links`, ORCA hashes).
- [ ] **Step 3:** Final whole-branch review (fresh `fable` reviewer, the old-site diff included); fix Critical/Important; merge `audit-batch-5` to `main` on the owner's OK; CI and Deploy green; branch deleted; workspace kept as templates only if a later audit needs them.
