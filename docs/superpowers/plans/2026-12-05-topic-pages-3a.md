# Stage 3, plan 3a: transcatheter pulmonary valve planning CT

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The one round 3 page whose lead can be read openly: Transcatheter pulmonary valve planning CT (`tpvr-ct`, `/cardiac/tpvr-ct/`), from the SCCT/CHSS/SCAI 2023 white paper, linked from the TOF page's Management. Incidental pituitary findings (ACR 2018), rectal cancer MRI staging (SAR 2022) and thyroid nodules in children (ATA 2015) are held for the owner's copies (F19–F21 in `docs/audit/owner-items.md`).

**Architecture:** As plan 2c (`docs/superpowers/plans/2026-12-05-topic-pages-2c.md`). The drafting worker runs while 2b is reviewed; integration happens on `topic-pages-3a`, cut from `main` after 2b merges.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md`.

## Global Constraints

- Everything in 2c's Global Constraints and its brief's binding lessons.
- Branch `topic-pages-3a` from `main` after 2b's merge. Trace `docs/audit/stage-3/3a.json`, batch `3a`. Prefix `tp-`.
- Lead `scct-rvot-ct-2023` (on disk); ACC/AHA 2025 §4.3.5 recs 3–4 and CAR/CSTR 2024 part 2 beside it, attributed.
- One new registry id, `tpvr-ct` (area cardiac); the Worker deploy stays gated (C1 grows).
- The TOF page's Management gains the layout's link (`tof#management` → `tpvr-ct#measurement`); its spec's "no link to tpvr-ct" check is turned round.

## Review Focus

1. Every measurement with its plane, phase, edge and unit as the white paper gives it; no derived numbers.
2. Coronary compression: how it is assessed (and that it is assessed, ACC/AHA class 1), without adding a threshold the source doesn't give.
3. Acquisition (gating, phase, coverage, contrast) as the white paper words it, hedges kept.
4. Attributions: ACC/AHA and CAR/CSTR lines say what those documents say.
5. Links (TOF → this page, this page → TOF for indications); no horizontal scroll at 320, 768 and 1280 px.

### Task 1: Draft (one worker)
### Task 2: Integration
### Task 3: Fresh readings, fixes, second reading
### Task 4: Final review, fix pass, merge, live check, owner items, docs and memory
