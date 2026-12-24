const test = require("node:test");
const assert = require("node:assert/strict");
const inventory = require("../assets/js/erp-inventory.js");
function productState() {
  const result = inventory.addProduct(inventory.emptyState(), { id: "SKU-1", sku: "WIDGET-1", name: "Widget", unit: "pcs", openingQty: 10 });
  assert.equal(result.ok, true);
  return result.state;
}
test("creates an empty versioned inventory state", () => {
  assert.deepEqual(inventory.emptyState(), { schemaVersion: 1, products: [], movements: [] });
});
test("adds products with normalized unique SKUs and a non-negative opening balance", () => {
  const result = inventory.addProduct(inventory.emptyState(), { id: "SKU-1", sku: " widget-1 ", name: " Widget ", unit: "pcs", openingQty: "2.125" });
  assert.equal(result.ok, true); assert.equal(result.product.sku, "WIDGET-1"); assert.equal(result.product.name, "Widget");
  assert.equal(inventory.stockFor(result.state, "SKU-1"), 2.125);
  assert.equal(result.product.reorderPoint, 0);
  const millesimal = inventory.addProduct(inventory.emptyState(), { id: "SKU-2", sku: "WIDGET-2", name: "Millimetre item", unit: "kg", openingQty: "1.001" });
  assert.equal(millesimal.ok, true); assert.equal(millesimal.product.openingQty, 1.001);
});
test("rejects duplicate SKUs, unsupported units and invalid opening quantities", () => {
  const state = productState();
  assert.ok(inventory.addProduct(state, { id: "SKU-2", sku: "widget-1", name: "Other", unit: "pcs", openingQty: 1 }).errors.includes("sku-duplicate"));
  assert.ok(inventory.addProduct(state, { id: "SKU-2", sku: "WIDGET-2", name: "Other", unit: "ton", openingQty: 1 }).errors.includes("unit-invalid"));
  assert.ok(inventory.addProduct(state, { id: "SKU-2", sku: "WIDGET-2", name: "Other", unit: "kg", openingQty: -1 }).errors.includes("opening-quantity-invalid"));
  assert.ok(inventory.addProduct(state, { id: "SKU-2", sku: "WIDGET-2", name: "Other", unit: "kg", openingQty: 1, reorderPoint: -1 }).errors.includes("reorder-point-invalid"));
});
test("normalizes older version-1 products without a reorder point as monitoring disabled", () => {
  const legacy = { schemaVersion: 1, products: [{ id: "SKU-1", sku: "WIDGET-1", name: "Widget", unit: "pcs", openingQty: 4 }], movements: [] };
  const normalized = inventory.normalizeState(legacy);
  assert.equal(normalized.products[0].reorderPoint, 0);
  assert.equal(inventory.summarize(legacy)[0].belowReorder, false);
});
test("summarizes products at or below their configured reorder point", () => {
  const added = inventory.addProduct(inventory.emptyState(), { id: "SKU-1", sku: "WIDGET-1", name: "Widget", unit: "pcs", openingQty: 5, reorderPoint: "5" });
  assert.equal(added.ok, true);
  assert.equal(inventory.summarize(added.state)[0].belowReorder, true);
  const receipt = inventory.recordMovement(added.state, { id: "MOV-1", productId: "SKU-1", type: "receipt", quantity: 1, date: "2026-12-24", note: "" });
  assert.equal(inventory.summarize(receipt.state)[0].belowReorder, false);
});
test("receipts increase the derived stock balance without editing the product", () => {
  const state = productState(), result = inventory.recordMovement(state, { id: "MOV-1", productId: "SKU-1", type: "receipt", quantity: "3.5", date: "2026-12-24", note: "Delivery" });
  assert.equal(result.ok, true); assert.equal(inventory.stockFor(result.state, "SKU-1"), 13.5);
  assert.equal(state.movements.length, 0); assert.equal(result.state.movements.length, 1);
});
test("issues reduce stock and reject movements that would make stock negative", () => {
  const state = productState(), receipt = inventory.recordMovement(state, { id: "MOV-1", productId: "SKU-1", type: "receipt", quantity: 2, date: "2026-12-24", note: "" });
  const issue = inventory.recordMovement(receipt.state, { id: "MOV-2", productId: "SKU-1", type: "issue", quantity: 5, date: "2026-12-24", note: "Order" });
  assert.equal(issue.ok, true); assert.equal(inventory.stockFor(issue.state, "SKU-1"), 7);
  const rejected = inventory.recordMovement(issue.state, { id: "MOV-3", productId: "SKU-1", type: "issue", quantity: 8, date: "2026-12-24", note: "" });
  assert.equal(rejected.ok, false); assert.ok(rejected.errors.includes("insufficient-stock")); assert.equal(issue.state.movements.length, 2);
});
test("rejects invalid quantities, dates, products and movement IDs", () => {
  const state = productState();
  for (const value of [0, -1, "NaN", "1.0001", ""]) {
    const result = inventory.recordMovement(state, { id: "MOV-X", productId: "SKU-1", type: "receipt", quantity: value, date: "2026-12-24", note: "" });
    assert.equal(result.ok, false); assert.ok(result.errors.includes("quantity-invalid"));
  }
  assert.ok(inventory.recordMovement(state, { id: "MOV-X", productId: "MISSING", type: "receipt", quantity: 1, date: "2026-12-24", note: "" }).errors.includes("product-not-found"));
  assert.ok(inventory.recordMovement(state, { id: "MOV-X", productId: "SKU-1", type: "receipt", quantity: 1, date: "2026-02-31", note: "" }).errors.includes("date-invalid"));
});
test("normalization rejects orphaned, duplicate and negative-balance movement histories", () => {
  const state = productState();
  assert.equal(inventory.normalizeState({ ...state, movements: [{ id: "MOV-1", productId: "SKU-1", type: "issue", quantity: 11, date: "2026-12-24", note: "" }] }), null);
  assert.equal(inventory.normalizeState({ ...state, movements: [{ id: "MOV-1", productId: "MISSING", type: "receipt", quantity: 1, date: "2026-12-24", note: "" }] }), null);
  const movement = { id: "MOV-1", productId: "SKU-1", type: "receipt", quantity: 1, date: "2026-12-24", note: "" };
  assert.equal(inventory.normalizeState({ ...state, movements: [movement, { ...movement }] }), null);
});
test("summarizes balances from immutable movement entries", () => {
  const state = productState(), receipt = inventory.recordMovement(state, { id: "MOV-1", productId: "SKU-1", type: "receipt", quantity: 4, date: "2026-12-24", note: "" });
  const issue = inventory.recordMovement(receipt.state, { id: "MOV-2", productId: "SKU-1", type: "issue", quantity: 1.5, date: "2026-12-24", note: "" });
  assert.equal(inventory.summarize(issue.state)[0].onHand, 12.5); assert.equal(issue.state.movements.length, 2);
});
test("exports inventory balances and movement history as safe spreadsheet CSV", () => {
  const product = inventory.addProduct(inventory.emptyState(), { id: "SKU-1", sku: "WIDGET-1", name: '=HYPERLINK("https://example.test")', unit: "pcs", openingQty: "1.001" });
  assert.equal(product.ok, true);
  const movement = inventory.recordMovement(product.state, { id: "MOV-1", productId: "SKU-1", type: "receipt", quantity: 2, date: "2026-12-24", note: '+SUM(1,2), "checked"' });
  assert.equal(movement.ok, true);
  const inventoryCsv = inventory.inventoryCsv(movement.state);
  assert.ok(inventoryCsv.startsWith("\uFEFF"));
  assert.ok(inventoryCsv.includes('"\'=HYPERLINK(""https://example.test"")"'));
  assert.ok(inventoryCsv.includes('"3.001"'));
  assert.ok(inventoryCsv.includes('"reorder_point"'));
  assert.ok(inventoryCsv.includes('"not_monitored"'));
  assert.ok(inventoryCsv.endsWith("\r\n"));
  const movementCsv = inventory.movementCsv(movement.state);
  assert.ok(movementCsv.includes('"receipt"'));
  assert.ok(movementCsv.includes('"opening_quantity"'));
  assert.ok(movementCsv.includes('"balance_after_movement"'));
  assert.ok(movementCsv.includes('"1.001"'));
  assert.ok(movementCsv.includes('"3.001"'));
  assert.ok(movementCsv.includes('"\'+SUM(1,2), ""checked"""'));
  assert.equal(inventory.safeCsvCell(' =1+1'), '"\' =1+1"');
  assert.equal(inventory.inventoryCsv({ schemaVersion: 1, products: [{}], movements: [] }), null);
});
test("loads and saves only a validated versioned local snapshot", () => {
  const values = new Map(), storage = { getItem: key => values.has(key) ? values.get(key) : null, setItem: (key, value) => values.set(key, String(value)) };
  const state = productState(); assert.equal(inventory.save(state, storage).ok, true);
  const loaded = inventory.load(storage); assert.equal(loaded.ok, true); assert.equal(loaded.state.products[0].sku, "WIDGET-1");
});
test("refuses to overwrite malformed local state or hide storage failures", () => {
  assert.equal(inventory.load({ getItem: () => "{broken", setItem: () => {} }).ok, false);
  assert.equal(inventory.save(productState(), { getItem: () => null, setItem: () => { throw new Error("quota"); } }).ok, false);
});

test("exports a running balance after each movement in append order and isolates products", () => {
  const first = inventory.addProduct(inventory.emptyState(), { id: "SKU-1", sku: "WIDGET-1", name: "Widget", unit: "pcs", openingQty: 10 });
  const second = inventory.addProduct(first.state, { id: "SKU-2", sku: "WIDGET-2", name: "Gadget", unit: "pcs", openingQty: 4 });
  const receipt = inventory.recordMovement(second.state, { id: "MOV-1", productId: "SKU-1", type: "receipt", quantity: 2, date: "2026-12-24", note: "" });
  const issue = inventory.recordMovement(receipt.state, { id: "MOV-2", productId: "SKU-2", type: "issue", quantity: 1, date: "2026-12-24", note: "" });
  const nextIssue = inventory.recordMovement(issue.state, { id: "MOV-3", productId: "SKU-1", type: "issue", quantity: 3, date: "2026-12-23", note: "Backdated entry, appended last" });
  const rows = inventory.movementCsv(nextIssue.state).split("\\r\\n");
  assert.ok(rows[0].includes('"opening_quantity"'));
  assert.ok(rows[0].includes('"balance_after_movement"'));
  assert.ok(rows[1].includes('"10"') && rows[1].includes('"2"') && rows[1].includes('"12"'));
  assert.ok(rows[2].includes('"4"') && rows[2].includes('"1"') && rows[2].includes('"3"'));
  assert.ok(rows[3].includes('"10"') && rows[3].includes('"3"') && rows[3].includes('"9"'));
});
