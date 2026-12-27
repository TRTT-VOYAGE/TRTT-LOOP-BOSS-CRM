const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const context = { window: {} };
vm.runInNewContext(fs.readFileSync("assets/js/crm-persistence.js", "utf8"), context, {
  filename: "assets/js/crm-persistence.js"
});
const persistence = context.window.CLIENTFLOW_CRM_PERSISTENCE;

function makeStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

function syntheticSnapshot() {
  return {
    schemaVersion: 4,
    customers: [{
      id: "CF-ROUNDTRIP-1",
      name: "Synthetic Example Ltd",
      contact: "Test Contact",
      email: "contact@example.test",
      phone: "+390000000000",
      type: "Company",
      status: "Lead",
      owner: "QA Fixture",
      updated: "2026-12-27",
      communicationPreferences: {
        emailMarketing: "unknown",
        smsMarketing: "unknown",
        updatedAt: ""
      }
    }],
    tasks: [],
    opportunities: [],
    segments: [],
    timeline: {
      "CF-ROUNDTRIP-1": [["Fixture created", "Synthetic test data only"]]
    },
    interactions: [{
      id: "CF-INT-ROUNDTRIP-1",
      customerId: "CF-ROUNDTRIP-1",
      type: "Email",
      summary: "Synthetic interaction retained across backup round-trip",
      occurredAt: "2026-12-27T10:00:00.000Z"
    }],
    audit: [{
      id: "CF-AUD-ROUNDTRIP-1",
      at: "2026-12-27T10:00:00.000Z",
      action: "create",
      entity: "customer",
      recordId: "CF-ROUNDTRIP-1"
    }]
  };
}

test("schema-v4 JSON backup round-trip preserves customer interaction history", () => {
  const source = syntheticSnapshot();
  const exportedText = persistence.exportJSON(source);
  assert.equal(typeof exportedText, "string", "valid synthetic workspace must export");

  const exported = JSON.parse(exportedText);
  assert.equal(exported.schemaVersion, 4);
  assert.deepEqual(exported.interactions, source.interactions);
  assert.ok(exported.exportedAt, "backup must carry an export timestamp");

  const restored = persistence.normalizeSnapshot(exported);
  assert.ok(restored, "exported backup must pass the same restore normalizer");
  assert.deepEqual(JSON.parse(JSON.stringify(restored.interactions)), source.interactions);

  const storage = makeStorage();
  const saved = persistence.save(restored, storage);
  assert.equal(saved.ok, true, "restored fixture must save to isolated browser-storage adapter");
  const reloaded = persistence.load(storage);
  assert.deepEqual(JSON.parse(JSON.stringify(reloaded.interactions)), source.interactions);
});

test("workspace download and import paths both include interactions", () => {
  const workspace = fs.readFileSync("assets/js/crm-workspace.js", "utf8");
  const downloadStart = workspace.indexOf("function downloadBackup()");
  const importStart = workspace.indexOf("async function importBackup", downloadStart);
  assert.ok(downloadStart >= 0 && importStart > downloadStart, "backup UI functions must remain identifiable");

  const downloadFunction = workspace.slice(downloadStart, importStart);
  assert.match(downloadFunction, /exportJSON\(\{[\s\S]*?\binteractions\s*,/);

  const importFunction = workspace.slice(importStart);
  assert.match(importFunction, /incoming\.interactions\.forEach/);
  assert.match(importFunction, /nextInteractions/);
  assert.match(importFunction, /addedInteractions/);
});
