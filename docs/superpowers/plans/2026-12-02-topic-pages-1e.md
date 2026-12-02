# Stage 3, plan 1e: cardiac CT and valves

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 1e's seven cardiac pages at `/cardiac/<id>/`: Coronary CT angiography (CAR/CSTR 2024 part 1 with CAD-RADS 2.0), TAVR planning CT (SCCT 2019, CAR/CSTR 2024 part 2 numbers), TMVR planning CT (ESCR/NASCI 2026), TTVR planning CT (Hausleiter 2025), LAAO planning CT (Korsholm 2020; SCAI/HRS 2023 differs), Valve disease (ACC/AHA 2020 stages, ASE/EACVI grading, ESC/EACTS 2025 differs; the Bernoulli calculator), CT after transcatheter valve replacement (new, from findings placed there).

**Architecture:** As plan 1c (`docs/superpowers/plans/2026-12-02-topic-pages-1c.md`): drafting workers (CCTA + CT after valves; TAVR + TMVR; TTVR + LAAO; valve disease), integration, two fresh readings, final review, merge under the owner's delegation, then redirects in the old cardiac site (`~/Code/cardiac_imaging_resources`, MkDocs; it deploys with `mkdocs gh-deploy` from CI on push to main).

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md` ("The Bernoulli page goes to `/cardiac/valve-grading/#calculator`").

## Global Constraints

- Everything in 1c's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-1e` from `main` (4a728b9). Trace `docs/audit/stage-3/1e.json`, batch `1e`. Prefixes: `cc-` CCTA, `cv-` CT after valves, `ta-` TAVR, `tm-` TMVR, `tt-` TTVR, `la-` LAAO, `vg-` valve disease.
- The owner's batch 3 rulings bind (`docs/audit/batch-3.rulings.json`, README batch 3): local practice LVOT measured 3–5 mm below the annulus; no supplemental O2 for CCTA; breath-hold coaching kept; leads as the layout gives them; severe TR 3D VCA ≥ 0.75 cm² (valve-grading-40); "As you recommend" for the rest, so other local-practice numbers go.
- The Bernoulli quick view on the front page keeps its signed-off wording ("Peak gradient", the mean-gradient note); the valve page's calculator uses the same module (`shared/calculators/bernoulli.ts`), extended with a chart only if the worker can tie one honestly to it.
- New registry id: `ct-after-transcatheter-valves` (Worker deploy gated).

## Review Focus

1. Valve grading thresholds (velocities, gradients, areas, regurgitant volumes/fractions, EROA, VCA) exactly as ASE/EACVI and ACC/AHA give them, edges included.
2. Planning-CT measurements (annulus, LVOT, landing zones, neo-LVOT) with their phases and planes as the leads state them; local-practice numbers labelled.
3. The Bernoulli calculator on the page and the front-page quick view give the same answer.
4. Old cardiac addresses redirect to the new pages (the cardiac site's own redirect mechanism).

### Task 1: Drafts (four workers)
### Task 2: Integration
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, old cardiac site redirects, docs and memory
