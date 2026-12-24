# Enterprise ERP — Inventory Movement Ledger (Local Preview)

**Product:** TRTT ClientFlow  
**Owner idea:** Continue the independent CRM + ERP/EPM product direction with a usable ERP foundation.  
**Diamond King idea:** Derive on-hand inventory from an append-only receipt/issue ledger rather than allowing direct balance edits.

## Scope delivered

- Product records with unique normalized SKU, name, unit, opening quantity and an optional reorder threshold (zero disables monitoring).
- Stock receipt and issue movements with date, quantity and optional note.
- On-hand quantity derived from opening quantity plus receipts minus issues; products at or below a configured reorder threshold are flagged for replenishment.
- Validation rejects invalid quantities, duplicate IDs/SKUs, orphan movements and issues that would make stock negative.
- Browser-local, versioned storage with fail-closed handling for malformed saved state or unavailable storage.
- Browser-local CSV downloads for current stock balances and the receipt/issue movement ledger, including reorder threshold/status, each product's opening quantity and a per-movement running balance in append order, with spreadsheet-formula injection mitigation and quoted cell escaping. Backdated entries remain in recorded ledger order; exports do not silently sort or rewrite history.
- Responsive workspace integrated into the existing ClientFlow navigation.

## Explicit boundaries

This is a local front-end preview only. It is not a production inventory system, warehouse-management system, accounting ledger or audited stock register. It does not provide authentication, multi-user concurrency, server persistence, purchasing, sales-order allocation, batch/serial tracking, multiple warehouses, costing, tax treatment, barcode support, external APIs or synchronization. No real business/customer records should be entered.

The movement history is append-only through this UI, but browser-local storage is user-editable and is not tamper-proof audit evidence. A production ERP requires a server-authoritative transaction model, authorization, concurrency control, backup/restore, audit integrity and Owner-approved architecture.

## Validation

- Automated tests: node --test tests/*.test.cjs (executed by the repository's pull-request workflow).
- Manual browser/device testing: **NOT TESTED** in this change.
- Database, authentication, deployment and production integration: **NOT IMPLEMENTED / NOT TESTED**.

**HUMAN LEADS. AI ASSISTS. GITHUB PROVES.**
