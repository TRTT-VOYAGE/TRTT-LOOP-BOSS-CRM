# T-25 — Smart Invoice Local Preview

## Objective

Turn the existing planned Smart Invoice destination into a bounded, usable browser-local invoice preview without introducing a server, payment processor, customer-data sync or production tax claim.

## Delivered

- Enable the Smart Invoice workspace as `PREVIEW` in the workspace registry.
- Add a dedicated route/view with invoice identity, customer details, issue/due dates, currency, tax and discount inputs.
- Add 1–50 editable line items with quantity, unit price and calculated line totals.
- Calculate subtotal, discount, taxable amount, tax and total using integer minor-unit rounding.
- Support BDT, EUR and USD display.
- Validate required fields, calendar dates, due-date order, optional email, numeric ranges and overflow.
- Add responsive screen layout and a print / Save as PDF path.
- Use DOM text nodes and `textContent`; no user-entered invoice content is injected as HTML.

## Data and safety boundary

- Draft values exist only in the current page session.
- No invoice is persisted in app storage, uploaded, emailed, published, paid or synced; the user may manually save a PDF locally from the print dialog.
- Printed output carries a prominent `DRAFT PREVIEW — NOT AN ISSUED TAX INVOICE` notice.
- No customer record is read from or written to CRM storage.
- Tax rates are user-entered arithmetic inputs, not tax advice or jurisdiction-specific compliance rules.
- The printed document is a draft preview; legal invoice numbering, VAT treatment, retention, accounting and statutory requirements need Owner/accountant verification before business issuance.

## Verification

- Pure calculation module: `assets/js/invoice-calculator.js`.
- Regression tests: `tests/invoice-calculator.test.cjs`.
- Existing workspace registry tests updated for PREVIEW availability.
- Root GitHub Actions runs the complete zero-dependency Node test suite on PRs.
- Browser/device rendering, print fidelity and real tax/legal compliance: **NOT TESTED**.
- Server persistence, authentication, payment integration and production deployment: **NOT IMPLEMENTED / NOT VERIFIED**.

## Acceptance

- Invalid input cannot produce a printable invoice.
- Rounding is deterministic to two decimal places.
- Impossible dates, reversed due dates, malformed email and unsafe numeric ranges are rejected.
- Invoice workspace remains isolated from CRM browser-local customer storage.
- Preview status is not described as production-ready billing.
