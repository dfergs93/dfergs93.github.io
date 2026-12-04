# Stage 3, plan 1i: congenital lesions

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Batch 1i's seven congenital lesion pages at `/cardiac/<id>/` (cardiac and congenital areas share it): Tetralogy of Fallot, Transposition of the great arteries, Congenitally corrected TGA, Double-outlet right ventricle, Fontan circulation, Coarctation of the aorta, Ebstein anomaly, each led by the ACC/AHA 2025 ACHD guideline and replacing the old congenital page.

**Architecture:** As plan 1h (`docs/superpowers/plans/2026-12-03-topic-pages-1h.md`): drafting workers (TOF + TGA; ccTGA; DORV; Fontan; coarctation + Ebstein), integration, fresh readings of every statement, a second reading of every fixed line, final review, merge under the owner's delegation, then the old cardiac site's redirects for the seven replaced pages.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 1h's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-1i` from `main` (f5f8c98). Trace `docs/audit/stage-3/1i.json`, batch `1i`. Prefixes: `tf-` TOF, `tg-` TGA, `cx-` ccTGA, `dv-` DORV, `fn-` Fontan, `co-` coarctation, `eb-` Ebstein.
- Batch 5's rulings bind (ACC/AHA 2025 leads; "ESC 2020 differs:" lines attributed; the LLM-generated errors the batch 5 audit found are written to the guidelines, never carried); batch 4's on congenital CMR and the flow calculator (the Fontan branch difference over 20%; collateral flow as % of systemic flow and of pulmonary venous return).
- Links the layout gives: `cmr-congenital-4d-flow#technique`, `cardiac-mri-sequences#measurement`, `flow-4d#calculator`, and between these pages (`tof#management`, `tga#categories`, `tga#management`, `fontan#management`). `chd-overview` is still the old page (round 2): Link sends it to its current address. `tpvr-ct` has no page or registry id yet (round 3): no link; the TOF page says what its own due items need.
- The Fontan page's calculator section points to the flow calculator (its Fontan mode) on `flow-4d`; the module is not changed in this plan.
- No new registry ids.

## Review Focus

1. Intervention criteria (pulmonary valve replacement after TOF repair, baffle and conduit lesions after TGA, systemic RV and tricuspid regurgitation in ccTGA, coarctation gradients and imaging intervals, Ebstein surgery) exactly as ACC/AHA 2025 gives them, with classes, edges and hedges; ESC 2020 differences attributed.
2. Normal or threshold values (RV volumes for PVR, coarctation gradients, Fontan flow distribution) with their units and edges.
3. No leftover LLM-generated errors the batch 5 audit found on the old pages.
4. Links resolve (rebuilt sections, `chd-overview` at its current address, none to `tpvr-ct`); the Fontan calculator section reaches the flow calculator.
5. No horizontal scroll on the seven pages at 320, 768 and 1280 px; the seven old addresses redirect.

### Task 1: Drafts (five workers)
### Task 2: Integration
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, old cardiac site redirects, docs and memory
