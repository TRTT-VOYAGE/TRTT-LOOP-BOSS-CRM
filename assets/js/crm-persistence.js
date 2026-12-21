/* 
 * ClientFlow browser-local CRM persistence.
 * Adapted from the first-party TRTT CRM MVP pattern:
 * https://github.com/TRTT-VOYAGE/DR-DK-SAAS-NEW/blob/d15cde155fcdbd9fd4b47e07be3bcaf87526b166/saas_mvp/trtt_crm.html
 * Source blob: 7755e0c2ff815a241340a420c96d781f739b0d17
 * Source licence: MIT, Copyright (c) 2026 Abu Taher.
 * This module is independently adapted to the ClientFlow customer/task schema.
 */
(() => {
  "use strict";

  const KEY = "trtt.clientflow.crm.workspace.v1";
  const VERSION = 4;
  const MAX_CUSTOMERS = 5000;
  const MAX_TASKS = 10000;
  const MAX_OPPORTUNITIES = 10000;
  const MAX_SEGMENTS = 50;
  const MAX_AUDIT = 500;
  const MAX_INTERACTIONS = 20000;
  const INTERACTION_TYPES = new Set(["Call", "Email", "Meeting", "Note"]);
  const STATUSES = new Set(["Active", "Lead", "Inactive"]);
  const TASK_STATUSES = new Set(["Open", "In Progress", "Done", "Cancelled"]);
  const OPPORTUNITY_STAGES = new Set(["Qualification", "Discovery", "Proposal", "Negotiation", "Won", "Lost"]);
  const CURRENCIES = new Set(["BDT", "EUR", "USD"]);
  const SEGMENT_FIELDS = new Set(["status", "owner", "type", "email", "phone", "emailMarketing", "smsMarketing"]);
  const SEGMENT_OPERATORS = new Set(["equals", "contains"]);
  const PREFS = new Set(["unknown", "granted", "withdrawn"]);

  const isObject = value => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const clean = (value, limit, optional = false) => {
    if (value === undefined || value === null || value === "") return optional ? "" : null;
    if (typeof value !== "string") return null;
    const result = value.trim();
    return result.length <= limit && (optional || result.length > 0) ? result : null;
  };

  function normalizeCustomer(value) {
    if (!isObject(value)) return null;
    const id = clean(value.id, 64);
    const name = clean(value.name, 120);
    const contact = clean(value.contact, 120, true);
    const email = clean(value.email, 180, true);
    const phone = clean(value.phone, 48, true);
    const type = clean(value.type, 40, true) || "Company";
    const status = STATUSES.has(value.status) ? value.status : null;
    const owner = clean(value.owner, 80, true) || "Unassigned";
    const updated = clean(value.updated, 80, true) || "Imported";
    if (!id || !name || contact === null || email === null || phone === null || !status) return null;
    const sourcePrefs = isObject(value.communicationPreferences) ? value.communicationPreferences : {};
    const preferences = {
      emailMarketing: PREFS.has(sourcePrefs.emailMarketing) ? sourcePrefs.emailMarketing : "unknown",
      smsMarketing: PREFS.has(sourcePrefs.smsMarketing) ? sourcePrefs.smsMarketing : "unknown",
      updatedAt: clean(sourcePrefs.updatedAt, 64, true)
    };
    return { id, name, contact, email, phone, type, status, owner, updated, communicationPreferences: preferences };
  }

  function normalizeTask(value, customerIds) {
    if (!isObject(value)) return null;
    const id = clean(value.id, 80);
    const customerId = clean(value.customerId, 64, true);
    const title = clean(value.title, 160);
    const owner = clean(value.owner, 80, true) || "Unassigned";
    const dueAt = clean(value.dueAt, 80);
    const status = TASK_STATUSES.has(value.status) ? value.status : null;
    if (!id || !title || customerId === null || !dueAt || !Number.isFinite(Date.parse(dueAt)) || !status) return null;
    if (customerId && !customerIds.has(customerId)) return null;
    return { id, customerId, title, owner, dueAt, status };
  }

  function normalizeOpportunity(value, customerIds) {
    if (!isObject(value)) return null;
    const id = clean(value.id, 80), customerId = clean(value.customerId, 64);
    const title = clean(value.title, 140), owner = clean(value.owner, 80, true) || "Unassigned";
    const stage = OPPORTUNITY_STAGES.has(value.stage) ? value.stage : null;
    const currency = CURRENCIES.has(value.currency) ? value.currency : null;
    const rawAmount = value.amount;
    const amountText = typeof rawAmount === "string" ? rawAmount.trim() : "";
    const amount = typeof rawAmount === "number"
      ? rawAmount
      : /^(?:\\d+(?:\\.\\d*)?|\\.\\d+)$/.test(amountText) ? Number(amountText) : NaN;
    const expectedCloseAt = clean(value.expectedCloseAt, 64, true);
    if (!id || !customerId || !title || !stage || !currency || !Number.isFinite(amount) || amount < 0 || amount > 1000000000000) return null;
    if (!customerIds.has(customerId) || (expectedCloseAt && !Number.isFinite(Date.parse(expectedCloseAt)))) return null;
    return { id, customerId, title, owner, stage, currency, amount, expectedCloseAt };
  }

  function normalizeSegment(value) {
    if (!isObject(value)) return null;
    const id = clean(value.id, 80), name = clean(value.name, 48);
    const match = value.match === "any" ? "any" : value.match === "all" ? "all" : null;
    if (!id || !id.startsWith("CF-S-") || !name || !match || !Array.isArray(value.rules) || value.rules.length < 1 || value.rules.length > 5) return null;
    const rules = value.rules.map(rule => {
      if (!isObject(rule) || !SEGMENT_FIELDS.has(rule.field) || !SEGMENT_OPERATORS.has(rule.operator)) return null;
      if (["status", "emailMarketing", "smsMarketing"].includes(rule.field) && rule.operator !== "equals") return null;
      const fieldValue = clean(rule.value, 120);
      if (!fieldValue) return null;
      if (rule.field === "status" && !STATUSES.has(fieldValue)) return null;
      if (["emailMarketing", "smsMarketing"].includes(rule.field) && !PREFS.has(fieldValue)) return null;
      return { field: rule.field, operator: rule.operator, value: fieldValue };
    });
    if (rules.some(rule => !rule)) return null;
    return { id, name, match, rules };
  }

  function normalizeSnapshot(value) {
    if (!isObject(value) || ![1, 2, 3, VERSION].includes(value.schemaVersion)) return null;
    if (!Array.isArray(value.customers) || !Array.isArray(value.tasks) || !Array.isArray(value.audit)) return null;
    if (value.opportunities !== undefined && !Array.isArray(value.opportunities)) return null;
    if (value.segments !== undefined && !Array.isArray(value.segments)) return null;
    if (value.customers.length > MAX_CUSTOMERS || value.tasks.length > MAX_TASKS || value.audit.length > MAX_AUDIT) return null;
    if (value.schemaVersion >= 2 && !Array.isArray(value.opportunities)) return null;
    if (Array.isArray(value.opportunities) && value.opportunities.length > MAX_OPPORTUNITIES) return null;
    if (value.schemaVersion >= 3 && !Array.isArray(value.segments)) return null;
    if (value.schemaVersion === VERSION && !Array.isArray(value.interactions)) return null;
    if (value.interactions !== undefined && !Array.isArray(value.interactions)) return null;
    if (Array.isArray(value.interactions) && value.interactions.length > MAX_INTERACTIONS) return null;
    if (Array.isArray(value.segments) && value.segments.length > MAX_SEGMENTS) return null;

    const customers = value.customers.map(normalizeCustomer);
    if (customers.some(item => !item)) return null;
    const customerIds = new Set(customers.map(item => item.id));
    if (customerIds.size !== customers.length) return null;

    const tasks = value.tasks.map(item => normalizeTask(item, customerIds));
    if (tasks.some(item => !item)) return null;
    const taskIds = new Set(tasks.map(item => item.id));
    if (taskIds.size !== tasks.length) return null;

    const opportunities = (value.opportunities || []).map(item => normalizeOpportunity(item, customerIds));
    if (opportunities.some(item => !item)) return null;
    const opportunityIds = new Set(opportunities.map(item => item.id));
    if (opportunityIds.size !== opportunities.length) return null;

    const segments = (value.segments || []).map(normalizeSegment);
    if (segments.some(item => !item)) return null;
    const segmentIds = new Set(segments.map(item => item.id));
    const segmentNames = new Set(segments.map(item => item.name.toLowerCase()));
    if (segmentIds.size !== segments.length || segmentNames.size !== segments.length) return null;

    const timeline = Object.create(null);
    if (value.timeline !== undefined && !isObject(value.timeline)) return null;
    for (const customerId of Object.keys(value.timeline || {}).slice(0, MAX_CUSTOMERS)) {
      if (!customerIds.has(customerId) || !Array.isArray(value.timeline[customerId]) || value.timeline[customerId].length > 100) return null;
      const entries = value.timeline[customerId].map(entry => {
        if (!Array.isArray(entry) || entry.length < 2) return null;
        const title = clean(entry[0], 120);
        const detail = clean(entry[1], 1200, true);
        return title && detail !== null ? [title, detail] : null;
      });
      if (entries.some(entry => !entry)) return null;
      timeline[customerId] = entries;
    }

    const interactions = (value.interactions || []).map(item => {
      if (!isObject(item)) return null;
      const id = clean(item.id, 100), customerId = clean(item.customerId, 64);
      const type = INTERACTION_TYPES.has(item.type) ? item.type : null;
      const summary = clean(item.summary, 1200), occurredAt = clean(item.occurredAt, 64);
      if (!id || !customerId || !customerIds.has(customerId) || !type || !summary || !occurredAt || !Number.isFinite(Date.parse(occurredAt))) return null;
      return { id, customerId, type, summary, occurredAt: new Date(occurredAt).toISOString() };
    });
    if (interactions.some(item => !item)) return null;
    const interactionIds = new Set(interactions.map(item => item.id));
    if (interactionIds.size !== interactions.length) return null;

    const audit = value.audit.map(item => {
      if (!isObject(item)) return null;
      const id = clean(item.id, 100);
      const at = clean(item.at, 64);
      const action = clean(item.action, 60);
      const entity = clean(item.entity, 60);
      const recordId = clean(item.recordId, 100, true);
      if (!id || !at || !Number.isFinite(Date.parse(at)) || !action || !entity || recordId === null) return null;
      return { id, at, action, entity, recordId };
    });
    if (audit.some(item => !item)) return null;
    const auditIds = new Set(audit.map(item => item.id));
    if (auditIds.size !== audit.length) return null;

    return {
      schemaVersion: VERSION,
      savedAt: clean(value.savedAt, 64, true) || new Date().toISOString(),
      customers,
      tasks,
      opportunities,
      segments,
      timeline,
      interactions,
      audit
    };
  }

  function browserStorage() {
    try {
      return typeof window !== "undefined" ? window.localStorage : null;
    } catch {
      return null;
    }
  }

  function load(storage) {
    const target = storage || browserStorage();
    if (!target) return null;
    try {
      const raw = target.getItem(KEY);
      return raw ? normalizeSnapshot(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  function save(snapshot, storage) {
    const target = storage || browserStorage();
    const normalized = normalizeSnapshot(snapshot);
    if (!target || !normalized) return { ok: false, reason: target ? "invalid-snapshot" : "storage-unavailable" };
    normalized.savedAt = new Date().toISOString();
    try {
      target.setItem(KEY, JSON.stringify(normalized));
      return { ok: true, snapshot: normalized };
    } catch {
      return { ok: false, reason: "storage-unavailable" };
    }
  }

  function exportJSON(snapshot) {
    const normalized = normalizeSnapshot(snapshot);
    if (!normalized) return null;
    return JSON.stringify({ ...normalized, exportedAt: new Date().toISOString() }, null, 2);
  }

  window.CLIENTFLOW_CRM_PERSISTENCE = Object.freeze({
    KEY,
    VERSION,
    normalizeSnapshot,
    normalizeSegment,
    load,
    save,
    exportJSON
  });
})();
