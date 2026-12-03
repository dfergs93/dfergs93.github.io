# Stage 3, plan 1g: cardiomyopathies

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 1g's five cardiac pages at `/cardiac/<id>/`: Cardiomyopathy CMR protocol (SCMR 2020 protocols; replaces the old cardiomyopathy protocol page), and four new pages written from stage 2 gaps: Myocarditis (Lake Louise 2018), Hypertrophic cardiomyopathy (AHA/ACC 2024), Cardiac amyloidosis (2021 multisociety imaging consensus), Cardiac iron overload (SCMR, T2* at 1.5 T).

**Architecture:** As plan 1f (`docs/superpowers/plans/2026-12-02-topic-pages-1f.md`): drafting workers (cardiomyopathy protocol; myocarditis + HCM; amyloidosis + iron overload), integration, fresh readings of every statement, a second reading of every fixed line, final review, merge under the owner's delegation, then the old cardiac site's redirect for the cardiomyopathy protocol page.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 1f's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-1g` from `main` (c469326). Trace `docs/audit/stage-3/1g.json`, batch `1g`. Prefixes: `cp-` cardiomyopathy protocol, `my-` myocarditis, `hc-` HCM, `am-` amyloidosis, `io-` iron overload.
- The four disease pages' categories and technique sections link to the protocol page's sections, as the layout's `linksTo` gives them (`<Link to="cmr-cardiomyopathy" section="…">`); they hold only what is specific to the disease.
- The owner ruled one ECV table, on the ECV page (B4-cmr-cardiomyopathy-23): these pages link to it, never copy the bands.
- New registry ids: `myocarditis`, `hypertrophic-cardiomyopathy`, `cardiac-amyloidosis`, `cardiac-iron-overload` (area cardiac; Worker deploy gated, as for 1a-ii to 1e's ids).

## Review Focus

1. Lake Louise 2018 criteria (main and supportive, T1-based and T2-based) exactly as published, including the "at least one of each" rule and its hedges.
2. HCM thresholds (wall thickness ≥ 15 mm, ≥ 13 mm with family history; extensive LGE ≥ 15% of LV mass; apical aneurysm) and the AHA/ACC 2024 recommendation classes as published.
3. Amyloidosis: CMR cannot separate AL from ATTR; the next steps as the consensus gives them; ECV > 0.40 attributed, the local bands linked not copied.
4. Iron overload: T2* thresholds at 1.5 T only (the owner's ruling on B4-cardiac-mri-sequences-23), with the source's categories and edges.
5. No horizontal scroll on the five pages at 320, 768 and 1280 px; the old cardiomyopathy protocol address redirects.

### Task 1: Drafts (three workers)
### Task 2: Integration
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, old cardiac site redirect, docs and memory
