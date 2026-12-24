const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const context = { window: { CLIENTFLOW_CRM_CONSENT: { createDefaults: () => ({ emailMarketing: "unknown", smsMarketing: "unknown", updatedAt: "" }) } } };
vm.runInNewContext(
  fs.readFileSync("assets/js/crm-workspace.js", "utf8"),
  context,
  { filename: "assets/js/crm-workspace.js" }
);
const filter = context.window.CLIENTFLOW_CRM_FILTER;
const records = [
  { id: "CF-1", name: "Northstar Trading", contact: "Maya Rahman", email: "maya@example.test", owner: "Sales Team", status: "Active" },
  { id: "CF-2", name: "Aster Digital Studio", contact: "Rafi Ahmed", email: "rafi@example.test", owner: "Unassigned", status: "Lead" },
  { id: "CF-3", name: "Blue Harbor Supplies", contact: "Imran Chowdhury", email: "imran@example.test", owner: "Sales Team", status: "Inactive" }
];

test("empty search and All status return every customer", () => {
  assert.equal(filter(records, "", "All").length, 3);
});

test("search is case-insensitive and trims whitespace", () => {
  assert.equal(filter(records, "  NORTHSTAR ", "All")[0].id, "CF-1");
});

test("search matches contact, email, record ID and owner", () => {
  assert.equal(filter(records, "maya", "All")[0].id, "CF-1");
  assert.equal(filter(records, "cf-2", "All")[0].id, "CF-2");
  assert.equal(filter(records, "unassigned", "All")[0].id, "CF-2");
});

test("status filter limits records without mutating source data", () => {
  const result = filter(records, "", "Lead");
  assert.equal(result.length, 1);
  assert.equal(result[0].id, "CF-2");
  assert.equal(records.length, 3);
});

test("combined search and status filters return only matching records", () => {
  assert.equal(filter(records, "sales", "Active").length, 1);
  assert.equal(filter(records, "northstar", "Lead").length, 0);
});

test("unmatched search returns an empty result", () => {
  assert.equal(filter(records, "no-such-customer", "All").length, 0);
});
