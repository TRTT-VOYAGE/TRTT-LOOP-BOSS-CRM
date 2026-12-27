# CRM — Bridge Staircase

**Blueprint:** BRIDGE STAIRCASE v1.0  
**Hub:** CRM  
**Role:** CRM and customer workflow coordination  
**Hub Bridge PR:** [#78](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM/pull/78)  
**Direct Parent:** [CORE #772](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/772) — lineage/navigation only  
**Permanent Mother:** [CORE #682](https://github.com/TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE/pull/682) — OPEN / DRAFT / UNMERGED  
**Implementation mode:** documentation-only; no runtime or deployment claim  
**Current Health State:** PASS

## Purpose

Turn this Hub's existing Bridge into a traceable staircase for meaningful Child PR work and an evidence-backed return path to CORE. This file defines process and acceptance criteria; it does not itself create a technical integration or mark this Hub ONBOARDED.

## Six staircase levels

1. **ENTRY** — verify repository identity, visibility, default branch, current Bridge PR and permitted feature branch; identify the task and Hub owner lane.
2. **LINEAGE** — every Child records this Hub Bridge and its exact direct Parent; every Child links to Mother #682. Verify outward and return navigation links. Links are traceability only, not Git ancestry or runtime dependencies.
3. **BOUNDED WORK** — one distinct task, explicit changed paths, acceptance criteria, risk and rollback/recovery plan. No duplicate, empty or count-only PRs.
4. **VALIDATION** — inspect the complete diff; run applicable offline tests and repository-required checks; record exact commit SHA and workflow run IDs. NOT RUN / SKIPPED is never PASS.
5. **RECOVERY** — record failure and cause, make only an in-scope correction, then rerun review and tests against the new exact head. Preserve failed-attempt evidence.
6. **RETURN** — Child → Hub → CORE → Mother #682. Record PR, Parent, branch, head SHA, test evidence, health state, blocker and next action; update CORE LOOP-STATE.md through a feature branch, never by writing directly to main.

## Child PR contract

- Parent chain for this Hub's existing Bridge: CORE #772 → this Hub Bridge PR #78 → any future Child PRs created beneath this Bridge.
- The Bridge PR itself must retain its original direct Parent and Mother links; this documentation update does not rewrite its lineage.
- Every descendant identifies its exact direct Parent and links to Mother #682.
- Child PRs remain OPEN / READY FOR REVIEW; only Mother #682 remains OPEN / DRAFT / UNMERGED.
- Owner alone merges. No assistant merge, self-approval, bypass, deployment or publication.
- A blocked Child does not stop independent eligible work in another Hub.

## Health State definitions

| State | Meaning | Evidence required |
|---|---|---|
| READY | First-Step Gate passed; no active task yet | identity, permissions, local instructions, scope and risk review |
| ACTIVE | bounded implementation or validation underway | task, branch, current head and next action |
| BLOCKED | mandatory permission, privacy, provenance, licence or dependency gate prevents safe work | exact blocker and resolution owner |
| RECOVERY | a failed check is being corrected | failure evidence, corrective commit and retest plan |
| PASS | all applicable staircase acceptance checks passed | exact-head read-back, bidirectional lineage and applicable tests/checks |

## Acceptance criteria

- [ ] Hub identity and Bridge PR are verified.
- [ ] Direct Parent and Mother lineage are explicit and read back.
- [ ] Child entry, review, test, recovery and return rules are documented.
- [ ] Health State is backed by evidence, not a label alone.
- [ ] Applicable checks pass on the exact current head.
- [ ] CORE and Mother accounting are updated with exact references.

## Hub-specific boundary

Documentation-only. Do not place customer records, personal data, credentials, private vault material or production workflow data in public PRs or evidence.

## Evidence record

- Current head: `ae09d8a7f63a6d0a06941b037f58b653d3030a8b`.
- Exact-head workflow run `52167661325` (ClientFlow CRM Test Suite): SUCCESS.
- Staircase file was read back from this branch; structure and lineage links are present. No customer data or runtime integration was accessed.
- Runtime/API/deployment integration: NOT CLAIMED.
- ONBOARDED status: NOT CLAIMED.
