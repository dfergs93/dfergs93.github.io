# Stage 3, plan 1h: congenital overview, CMR and shunt closure

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 1h's five congenital pages at `/cardiac/<id>/` (cardiac and congenital areas share it): Congenital heart disease CMR (SCMR: Fratz 2013 protocols, Grosse-Wortmann 2024 reporting; replaces the old congenital/4D flow protocol page), Shunt closure and pulmonary hypertension (new; ACC/AHA 2025 ACHD), Atrial septal defect, Ventricular septal defect and Atrioventricular septal defect (ACC/AHA 2025 ACHD; replace the old congenital lesion pages).

**Architecture:** As plan 1g (`docs/superpowers/plans/2026-12-02-topic-pages-1g.md`): drafting workers (congenital CMR; shunt closure + ASD; VSD + AVSD), integration, fresh readings of every statement, a second reading of every fixed line, final review, merge under the owner's delegation, then the old cardiac site's redirects for the four replaced pages.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 1g's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-1h` from `main` (d41cc55). Trace `docs/audit/stage-3/1h.json`, batch `1h`. Prefixes: `cg-` congenital CMR, `sc-` shunt closure, `as-` ASD, `vs-` VSD, `av-` AVSD.
- Batch 5's rulings bind (`docs/audit/batch-5.rulings.json`, README batch 5): ACC/AHA 2025 leads where ACC/AHA and ESC both publish (ESC 2020 differs, written under it, e.g. Qp:Qs ≥ 1.5 vs > 1.5); the LLM-generated errors the audit found are fixed to the guidelines; batch 4's rulings on congenital CMR and 4D flow bind as in 1f.
- Links the layout gives (`linksTo`): to `shunt-closure#management`, `cmr-congenital-4d-flow#technique`, `flow-4d#categories` as `<Link to=… section=…>`; `chd-overview` is still the old page (round 2), so `<Link to="chd-overview">` goes to its current address; `anomalous-pulmonary-veins` has no page or registry id yet (round 2), so there is no link to it: a page states what its own due items need.
- The VSD page carries ACC/AHA 2025's "moderate-size restrictive VSD: Qp:Qs ≥ 1.5 but < 2" (PDF p40), noted in plan 1f.
- New registry id: `shunt-closure` (area congenital; Worker deploy gated).

## Review Focus

1. Shunt-closure criteria (Qp:Qs, RV enlargement, PVR and PA pressure thresholds, the pulmonary hypertension limits on closure) exactly as ACC/AHA 2025 gives them, with classes, edges and hedges; ESC 2020's differences attributed.
2. ASD, VSD, AVSD types and their imaging criteria as the sources state them, with no leftover LLM-generated errors the batch 5 audit found.
3. Congenital CMR protocol and reporting lines as SCMR (Fratz 2013, Grosse-Wortmann 2024) give them; local practice labelled.
4. Links resolve: to the rebuilt pages' sections; to `chd-overview` at its current address; none to `anomalous-pulmonary-veins`.
5. No horizontal scroll on the five pages at 320, 768 and 1280 px; the four old congenital addresses redirect.

### Task 1: Drafts (three workers)
### Task 2: Integration
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, old cardiac site redirects, docs and memory
