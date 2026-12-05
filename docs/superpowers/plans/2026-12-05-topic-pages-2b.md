# Stage 3, plan 2b: breast cancer screening, thoracic aorta

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The two pages of batch 2b whose leads can be read openly, at `/guidelines/<id>/`: Breast cancer screening (BC Cancer Screening Guidelines, May 2026) and Thoracic aorta (ACC/AHA 2022 aortic disease guideline). The thoracic page takes over the valve page's aortic root and ascending aorta thresholds, as the layout's note says. Lung cancer staging and incidental MSK findings are held for the owner's copies (F13, F14 in `docs/audit/owner-items.md`).

**Architecture:** As plan 2c (`docs/superpowers/plans/2026-12-05-topic-pages-2c.md`). The two drafting workers run while 2c is integrated: they write only workspace files. Integration happens on `topic-pages-2b`, cut from `main` after 2c merges.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 2c's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-2b` from `main` after 2c's merge. Trace `docs/audit/stage-3/2b.json`, batch `2b`. Prefixes: `bs-` breast screening, `ta-` thoracic aorta.
- Leads: BC Cancer Screening Guidelines (May 2026) for breast screening, with CAR's breast referral guideline on attributed "differs" lines (owner's batch 6 ruling); ACC/AHA 2022 for the thoracic aorta, with EACVI 2023, CAR CV08A and CAR/CSTR 2024 part 2 beside it, and ESC 2024 only if an open copy can be read.
- New sources: `bc-screening-guidelines-2026` (PDF from bccancer.bc.ca) and `acc-aha-aortic-2022` (the PMC author manuscript, PMC9876736, as JATS XML from NCBI E-utilities; no PDF pages, so refs cite the section and table).
- Two new registry ids: `breast-screening` (area breast) and `thoracic-aortic-aneurysm` (area vascular, the area's first page, so the Vascular heading appears). The Worker deploy stays gated (C1 grows).
- The valve page (`valve-grading`): its "Aortic root and ascending aorta: surgery" and "Normal aortic root, by echo" blocks (B3-valve-grading-26, -27) are replaced at integration by link lines to `thoracic-aortic-aneurysm#management` that carry the same items, as the layout's note and `valve-grading#measurement`'s `linksTo` give. The thoracic page states ACC/AHA 2022's own thresholds; where 2022 changes the valve page's ACC/AHA 2020 lines, the change is listed in the ledger and the report.
- The held BI-RADS page's density lines (R11 in owner-items) move to this breast screening page when BI-RADS goes live.

## Review Focus

1. Breast screening: ages, intervals, risk groups and when MRI or ultrasound is added, exactly as BC Cancer gives them, with its conditions; CAR's lines attributed and not merged into BC's.
2. Thoracic aorta: every diameter threshold with its edge (≥ or >), unit, population (bicuspid, heritable, at valve surgery) and class; growth-rate thresholds; surveillance intervals.
3. How to measure: plane, edges (inner or outer), gating, as ACC/AHA 2022 gives them; no derived numbers.
4. The valve page after its blocks are replaced: no clinical line lost without a home, its links resolve, its tests and trace still pass.
5. The Vascular area appears on the front page and section page with its one row; no horizontal scroll at 320, 768 and 1280 px; the old thoracic aorta placeholder redirects.

### Task 1: Drafts (two workers: breast screening; thoracic aorta)
### Task 2: Integration (after 2c's merge: branch, registry rows, sources, trace, pages, specs, the valve page's link lines)
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, old guidelines site redirect, owner items, docs and memory
