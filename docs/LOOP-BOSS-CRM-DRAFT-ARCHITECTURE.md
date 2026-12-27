# LOOP BOSS ↔ CRM Product — Draft Handoff and Readiness Blueprint

**Document ID:** TRTT-CRM-LOOP-BOSS-DRAFT-001  
**Canonical repository:** TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM  
**Repository ID:** 1491620746  
**Human Owner:** ABU TAHER  
**Product:** TRTT CLIENTFLOW / LOOP BOSS CRM  
**Status:** DRAFT DESIGN — RUNTIME NOT VERIFIED — NO MERGE

> HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.

## 1. Purpose

This document consolidates the CRM Product hub's boundary with LOOP BOSS, Spider Web, GUP and the other five operating hubs. It is an additive handoff contract. It does not replace existing CRM product documents, change application behavior, create a backend, or connect repositories at runtime.

The CRM repository remains the sole source of truth for CRM product code, customer domain behavior, data contracts, database schema, and product release.

## 2. Current source baseline

Observed from the public default branch during this Draft preparation:

| Area | Source evidence | Current truth status |
|---|---|---|
| Product shell | Static HTML/CSS/JavaScript command experience and CRM workspaces | SOURCE PRESENT |
| CRM | Customer preview, segments, sales pipeline, follow-ups, relationship history, import/export | SOURCE PRESENT; local-preview boundary applies |
| ERP | Inventory/SKU and stock movement preview | SOURCE PRESENT; not production accounting |
| Smart Invoice | Local invoice calculator and print-safety behavior | SOURCE PRESENT; not payment processing |
| Analytics | Analytics/reporting workspace source | SOURCE PRESENT; data is not verified production data |
| Database design | supabase/schema.sql | SOURCE PRESENT; execution/live project NOT VERIFIED |
| Tenant hardening | supabase/migrations/20261214_t3_tenant_isolation_hardening.sql | MIGRATION SOURCE PRESENT; applied state NOT VERIFIED |
| Supabase project | No supabase/config.toml found in current root tree | NOT VERIFIED |
| Authentication / server | README says authentication and server are not connected | NOT IMPLEMENTED / NOT VERIFIED |
| Customer data | Current UI and workflow records are described as browser-local preview data | NOT PRODUCTION DATA |
| Tests | 24 Node test files plus one Python resource-probe test in the current tests tree | SOURCE PRESENT; exact-head CI must run |
| CI | .github/workflows/test.yml uses Node 22 and node --test tests/*.test.cjs with contents:read | PR test workflow configured |
| Spider Web manifest check | Separate path-scoped workflow for the node manifest and its validator/fixtures | Does not run for docs-only changes outside those paths |

This is a repository-source inspection, not a live database check, penetration test, full security audit, production certification, or confirmation that any migration has been applied.

## 3. Six-hub responsibility boundary

| Hub | Canonical repository | CRM relationship |
|---|---|---|
| Factory / LOOP BOSS | TRTT-VOYAGE/TRTT-LOOP-BOSS-CORE | Sends one accepted, bounded task envelope and receives PR/check evidence |
| Governance | TRTT-VOYAGE/TheRules | Supplies policy and authorization references |
| CRM Product | TRTT-VOYAGE/TRTT-LOOP-BOSS-CRM | Owns CRM product source, data and release |
| Discovery / Spider Web | TRTT-VOYAGE/TRTT-LOOP-BOSS-DISCOVERY | Provides public repository identity and provenance references only |
| Publishing | TRTT-VOYAGE/TRTT-Voyage-Publishing-Website | Separate editorial product; no CRM customer-data access |
| Presentation | TRTT-VOYAGE/TRTTVOYAG-BLOG-THEME-DESIGH-TEST-AND-DAILY-UPDATE-CENTER | Separate Blogger theme/presentation product; no CRM customer-data access |

A repository link or Spider Web edge is navigation/portfolio evidence unless a separately reviewed contract and runtime evidence establish a technical interface.

## 4. LOOP BOSS → CRM task envelope

A CRM task may be accepted only when the handoff identifies:

- unique task ID and idempotency key;
- Owner authorization reference and session boundary;
- canonical repository and base branch / exact base SHA;
- one bounded objective and allowed paths;
- product domain affected and data classification;
- acceptance criteria and expected checks;
- dependency, licence, privacy and security notes;
- stop conditions and evidence-return requirements.

CRM returns the PR URL, exact head SHA, changed paths, tests actually run, check results, review state, blockers and final GitHub state. LOOP BOSS coordinates evidence; it does not own CRM data or product runtime.

## 5. Product domain map

| Domain | Existing / planned responsibility | Draft acceptance boundary |
|---|---|---|
| CRM customers and contacts | Customer lifecycle, identity, profiles and communication preferences | Tenant and consent rules must be explicit; use synthetic fixtures |
| Leads and qualification | Lead capture, qualification and conversion | State transitions and duplicate prevention tested |
| Sales pipeline | Opportunities, stages, expected value and close dates | Currency-safe calculations and stage invariants |
| Follow-ups and tasks | Due dates, ownership, priority and workflow transitions | Overdue state is derived; idempotent transitions |
| Relationship history | Call, email, meeting and note records | Browser-local history is not immutable/server audit evidence |
| Segments and exports | Saved segments, filters, CSV and JSON backup | Validate rules and export safety; never expose real customer data in tests |
| ERP inventory preview | Items, stock receipts/issues and derived on-hand quantities | Local preview only; not production stock accounting |
| Smart Invoice | Invoice fields, line calculations, currency and print view | Local draft calculator only; no payments or tax/legal certification |
| Analytics and reporting | Product usage and business summary views | Distinguish derived preview metrics from verified business KPIs |

## 6. Data, privacy and security boundary

- No customer, lead, account, opportunity, follow-up, interaction-note or invoice record is sent to CORE, Discovery, Publishing, Presentation, public comments, logs or public test fixtures.
- Use synthetic data for contract and tenant-isolation tests.
- Browser-supplied organization IDs are selectors, never proof of tenant authorization.
- Production authorization must be enforced server-side for every request and referenced object.
- Tenant-owned foreign keys must preserve organization boundaries.
- Financial values use integer minor units plus ISO currency; never use floating-point for money.
- Issued financial documents and posted ledger events require immutable/compensating-record semantics.
- Do not store passwords, access tokens, card security codes or provider secrets in business tables.
- Exports require explicit permission, bounded scope and an audit record.
- Any future CRM ↔ external hub data exchange requires a versioned data contract, purpose, minimum fields, authentication, authorization, retention, audit, failure handling and separate Owner approval.

## 7. API and persistence status

The existing T-4 API document proposes /api/v1 routes, request validation, idempotency, optimistic concurrency, pagination, event envelopes and security requirements. These are proposed contracts, not deployed endpoints.

The existing logical data architecture defines organizations, memberships, roles, customers, leads, opportunities, tasks, invoices, payments and staged ERP entities. The presence of schema.sql and a migration file does not prove that a live Supabase project exists or that migrations have been applied.

Do not:
- create production credentials or configure a live project in this Draft;
- connect a real customer database;
- introduce a shared database with CORE or another hub;
- dispatch real business events or external API calls;
- add payment processing, billing, or paid services;
- claim SaaS, authentication, tenant isolation or server persistence is production-ready.

## 8. Draft-only CRM work packages

| Work ID | Draft package | Required branch evidence |
|---|---|---|
| CRM-D01 | Baseline and test reproducibility | Node 22 test suite runs; exact head SHA and output recorded |
| CRM-D02 | Domain and state-machine catalogue | Customer, lead, opportunity, task, interaction and invoice invariants cross-checked against source |
| CRM-D03 | Data and tenant contract | Schema/migration static checks and synthetic two-tenant positive/negative tests |
| CRM-D04 | API contract readiness | Proposed OpenAPI and contract tests only after Owner chooses backend/auth model |
| CRM-D05 | Local storage and backup safety | Import/export validation, schema versioning, duplicate prevention and safe text rendering |
| CRM-D06 | CRM accessibility and responsive UX | Keyboard, focus, mobile and reduced-motion regression checks |
| CRM-D07 | ERP / Smart Invoice boundary | Explicit preview-only status, currency/quantity rules and no-payment boundary |
| CRM-D08 | Security and privacy evidence | Secret scan, dependency/source review and synthetic-data-only fixtures |
| CRM-D09 | Release readiness report | Checklist of unimplemented items; no deployment or production claim |

Each work package is a separate PR only when it becomes a coherent, independently useful change. Do not create filler PRs to satisfy a count.

## 9. Draft PR test contract

The current CRM Test Suite workflow is configured for pull_request and branch push events. It has contents:read permission and runs Node 22 with node --test tests/*.test.cjs. Therefore a Draft PR may execute the test workflow automatically.

For documentation-only work, the Node suite still runs because the workflow is not path-filtered. The Spider Web node-manifest workflow is path-filtered and should not run unless its listed manifest, validator, fixture or workflow paths change.

- Run only repository-configured safe tests and offline checks.
- Do not dispatch workflows manually.
- Do not use live services, production data, credentials or paid APIs.
- A skipped workflow or missing check is NOT TESTED / NOT VERIFIED, not PASS.
- Re-fetch the exact PR head before recording a test result.
- If the head changes, re-run affected checks.
- No merge, auto-merge, ready-for-review, release or deployment.

## 10. Owner-only lifecycle

All CRM work in this programme remains Draft / Open / Unmerged. The Owner decides the merge order. After a later Owner-authorized merge, required checks must run again against the resulting main branch before any runtime or production claim.

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES. NO CHEATING.**
