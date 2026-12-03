# Stage 3, plan 1f: cardiac MRI

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 1f's five cardiac MRI pages at `/cardiac/<id>/`: Cardiac MRI technique and normal values (SCMR, Kawel-Boehm 2025 reference values), Stress perfusion CMR (SCMR 2020 protocol; prescribing information for agent safety), Cardiac masses (SCMR 2020 protocols and 2022 reporting guideline), Flow quantification (4D flow consensus 2023; SCMR 2024 congenital reporting; its calculator rebuilt to the batch 4 rulings), Extracellular volume (SCMR/EACVI 2017 mapping consensus; bands local practice; the live ECV module).

**Architecture:** As plan 1e (`docs/superpowers/plans/2026-12-02-topic-pages-1e.md`): drafting workers (technique and normal values; stress perfusion + masses; flow quantification with its module; ECV), integration, two fresh readings, final review, merge under the owner's delegation, then redirects in the old cardiac site (`~/Code/cardiac_imaging_resources`, mkdocs-redirects since 1e).

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 1e's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-1f` from `main` (acdee58). Trace `docs/audit/stage-3/1f.json`, batch `1f`. Prefixes: `ms-` technique and normal values, `sp-` stress perfusion, `cm-` masses, `fq-` flow quantification, `ev-` ECV.
- The owner's batch 4 rulings bind (`docs/audit/batch-4.rulings.json`, README batch 4), and batch 5's where they reach these pages (Qp:Qs ≥ 1.5 leads, ESC's > 1.5 differs). Local practice the owner kept stays, labelled: ECV bands; base, mid and apex pre- and post-contrast maps; point-of-care hematocrit; flow planes "1–2 cm from the valve" beside the anatomical landmarks.
- The flow calculator was switched off after the batch 4 audit. It comes back only as the rulings shape it (no Qp:Qs colour bands or shunt words, the ratio shown against the guideline threshold; no split flag for biventricular hearts; the Fontan branch difference flagged above 20%; no averaged collateral flow or its bands; collateral flow as % of systemic flow and of pulmonary venous return). The registry row turns `calculator: true` only with its module, unit tests and parity with the rulings.
- The ECV quick view on the front page keeps its signed-off behaviour unless a due finding changes its wording; any change is traced and re-read.
- No new registry ids are planned (all five rows exist), so the Worker needs no redeploy for this batch.

## Review Focus

1. **Flow calculator arithmetic:** Qp:Qs, shunt fraction, regurgitant fraction and the Fontan branch split at their edges (Qp:Qs 1.5, branch difference 20%), invalid inputs (zero, negative, missing), and nothing coloured or worded beyond the rulings.
2. **Normal values:** every number in the reference tables matches Kawel-Boehm 2025 (sex, age band, method, units), edges included.
3. **ECV:** the page and the front-page quick view give the same number and band for the same inputs; the band follows the value as shown (0.1%).
4. **Stress agents:** contraindications and doses exactly as the prescribing information and SCMR 2020 state them, hedges kept.
5. **No horizontal scroll** on the five pages at 320, 768 and 1280 px; old cardiac addresses redirect.

### Task 1: Drafts (four workers)
### Task 2: Integration
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, old cardiac site redirects, docs and memory
