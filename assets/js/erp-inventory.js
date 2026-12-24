(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CLIENTFLOW_ERP_INVENTORY = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  const STORAGE_KEY = "trtt.clientflow.erp.inventory.v1";
  const UNITS = Object.freeze(["pcs", "kg", "l", "box", "m"]);
  const MAX_QUANTITY = 1000000000;
  function emptyState() { return { schemaVersion: 1, products: [], movements: [] }; }
  function quantity(value, allowZero) {
    if (typeof value !== "number" && typeof value !== "string") return null;
    if (String(value).trim() === "") return null;
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < (allowZero ? 0 : Number.EPSILON) || parsed > MAX_QUANTITY) return null;
    if (Math.abs(parsed * 1000 - Math.round(parsed * 1000)) > 1e-8) return null;
    return Number(parsed.toFixed(3));
  }
  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function stockFor(state, productId) {
    const product = state.products.find(item => item.id === productId);
    if (!product) return null;
    let balance = product.openingQty;
    for (const movement of state.movements) if (movement.productId === productId) balance += movement.type === "receipt" ? movement.quantity : -movement.quantity;
    return Number(balance.toFixed(3));
  }
  function normalizeState(value) {
    if (!value || typeof value !== "object" || Array.isArray(value) || value.schemaVersion !== 1 || !Array.isArray(value.products) || !Array.isArray(value.movements)) return null;
    const productIds = new Set(), skus = new Set(), products = [];
    for (const item of value.products) {
      if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id || typeof item.sku !== "string" || !/^[A-Z0-9][A-Z0-9._-]{0,39}$/.test(item.sku) || typeof item.name !== "string" || !item.name.trim() || item.name.trim().length > 120 || !UNITS.includes(item.unit)) return null;
      const openingQty = quantity(item.openingQty, true), reorderPoint = quantity(item.reorderPoint ?? 0, true), sku = item.sku.trim().toUpperCase();
      if (openingQty === null || reorderPoint === null || productIds.has(item.id) || skus.has(sku)) return null;
      productIds.add(item.id); skus.add(sku);
      products.push({ id: item.id, sku, name: item.name.trim(), unit: item.unit, openingQty, reorderPoint });
    }
    const movementIds = new Set(), movements = [], balances = new Map(products.map(item => [item.id, item.openingQty]));
    for (const item of value.movements) {
      if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id || !productIds.has(item.productId) || !["receipt", "issue"].includes(item.type) || !validDate(item.date) || typeof item.note !== "string" || item.note.length > 200) return null;
      const amount = quantity(item.quantity, false);
      if (amount === null || movementIds.has(item.id)) return null;
      const next = balances.get(item.productId) + (item.type === "receipt" ? amount : -amount);
      if (next < -0.000001) return null;
      balances.set(item.productId, Number(next.toFixed(3)));
      movementIds.add(item.id);
      movements.push({ id: item.id, productId: item.productId, type: item.type, quantity: amount, date: item.date, note: item.note });
    }
    return { schemaVersion: 1, products, movements };
  }
  function addProduct(state, input) {
    const current = normalizeState(state);
    if (!current || !input || typeof input !== "object") return { ok: false, errors: ["state-invalid"] };
    const sku = String(input.sku || "").trim().toUpperCase(), name = String(input.name || "").trim(), unit = String(input.unit || ""), openingQty = quantity(input.openingQty, true), reorderPoint = quantity(input.reorderPoint ?? 0, true), errors = [];
    if (!/^[A-Z0-9][A-Z0-9._-]{0,39}$/.test(sku)) errors.push("sku-invalid");
    if (current.products.some(item => item.sku === sku)) errors.push("sku-duplicate");
    if (!name || name.length > 120) errors.push("name-invalid");
    if (!UNITS.includes(unit)) errors.push("unit-invalid");
    if (openingQty === null) errors.push("opening-quantity-invalid");
    if (reorderPoint === null) errors.push("reorder-point-invalid");
    if (errors.length) return { ok: false, errors };
    const product = { id: String(input.id || ""), sku, name, unit, openingQty, reorderPoint };
    if (!product.id || current.products.some(item => item.id === product.id)) return { ok: false, errors: ["product-id-invalid"] };
    return { ok: true, state: { ...current, products: [...current.products, product] }, product };
  }
  function recordMovement(state, input) {
    const current = normalizeState(state);
    if (!current || !input || typeof input !== "object") return { ok: false, errors: ["state-invalid"] };
    const errors = [], product = current.products.find(item => item.id === input.productId), type = String(input.type || ""), amount = quantity(input.quantity, false), date = String(input.date || ""), note = String(input.note || "").trim(), id = String(input.id || "");
    if (!product) errors.push("product-not-found");
    if (!["receipt", "issue"].includes(type)) errors.push("movement-type-invalid");
    if (amount === null) errors.push("quantity-invalid");
    if (!validDate(date)) errors.push("date-invalid");
    if (note.length > 200) errors.push("note-too-long");
    if (!id || current.movements.some(item => item.id === id)) errors.push("movement-id-invalid");
    if (product && type === "issue" && amount !== null && amount > stockFor(current, product.id)) errors.push("insufficient-stock");
    if (errors.length) return { ok: false, errors };
    const movement = { id, productId: product.id, type, quantity: amount, date, note };
    return { ok: true, state: { ...current, movements: [...current.movements, movement] }, movement };
  }
  function summarize(state) {
    const current = normalizeState(state);
    return current ? current.products.map(product => {
      const onHand = stockFor(current, product.id);
      return { ...product, onHand, belowReorder: product.reorderPoint > 0 && onHand <= product.reorderPoint };
    }) : [];
  }
  function safeCsvCell(value) {
    let text = String(value ?? "");
    if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function csvDocument(columns, rows) {
    const header = columns.map(safeCsvCell).join(",");
    const lines = rows.map(row => columns.map(key => safeCsvCell(row[key])).join(","));
    return "\uFEFF" + [header, ...lines].join("\r\n") + "\r\n";
  }
  function inventoryCsv(state) {
    const current = normalizeState(state);
    if (!current) return null;
    const rows = summarize(current).map(item => ({
      sku: item.sku, product_name: item.name, unit: item.unit,
      opening_quantity: item.openingQty, reorder_point: item.reorderPoint,
      on_hand_quantity: item.onHand, stock_status: item.reorderPoint > 0 ? (item.belowReorder ? "reorder" : "healthy") : "not_monitored"
    }));
    return csvDocument(["sku", "product_name", "unit", "opening_quantity", "reorder_point", "on_hand_quantity", "stock_status"], rows);
  }
  function movementCsv(state) {
    const current = normalizeState(state);
    if (!current) return null;
    const products = new Map(current.products.map(item => [item.id, item]));
    const balances = new Map(current.products.map(item => [item.id, item.openingQty]));
    const rows = current.movements.map(item => {
      const product = products.get(item.productId);
      const balance = balances.get(item.productId) + (item.type === "receipt" ? item.quantity : -item.quantity);
      const roundedBalance = Number(balance.toFixed(3));
      balances.set(item.productId, roundedBalance);
      return {
        date: item.date, movement_id: item.id, sku: product.sku,
        product_name: product.name, movement: item.type,
        opening_quantity: product.openingQty, quantity: item.quantity,
        balance_after_movement: roundedBalance, unit: product.unit, note: item.note
      };
    });
    return csvDocument(["date", "movement_id", "sku", "product_name", "movement", "opening_quantity", "quantity", "balance_after_movement", "unit", "note"], rows);
  }
  function load(storage) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null) return { ok: true, state: emptyState(), empty: true };
      const state = normalizeState(JSON.parse(raw));
      return state ? { ok: true, state, empty: false } : { ok: false, state: emptyState(), reason: "invalid-storage" };
    } catch { return { ok: false, state: emptyState(), reason: "storage-unavailable" }; }
  }
  function save(state, storage) {
    const normalized = normalizeState(state);
    if (!normalized) return { ok: false, reason: "invalid-state" };
    try { storage.setItem(STORAGE_KEY, JSON.stringify(normalized)); return { ok: true }; }
    catch { return { ok: false, reason: "storage-unavailable" }; }
  }
  return Object.freeze({ STORAGE_KEY, UNITS, emptyState, normalizeState, addProduct, recordMovement, stockFor, summarize, safeCsvCell, inventoryCsv, movementCsv, load, save });
});
