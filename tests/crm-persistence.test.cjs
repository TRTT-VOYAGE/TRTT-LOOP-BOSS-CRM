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
    setItem(key, value) { values.set(key, String(value)); },
    values
  };
}

function snapshot() {
  return {
    schemaVersion: 1,
    customers: [{
      id: "CF-1", name: "Example Company", contact: "Maya", email: "maya@example.test",
      phone: "+39 333 123 4567", type: "Company", status: "Lead", owner: "Unassigned",
      updated: "Today", communicationPreferences: {
        emailMarketing: "unknown", smsMarketing: "unknown", updatedAt: ""
      }
    }],
    tasks: [{
      id: "CF-T-1", customerId: "CF-1", title: "Call customer", owner: "Sales",
      dueAt: "2026-12-13T10:00:00.000Z", status: "Open"
    }],
    timeline: { "CF-1": [["Lead created", "Imported local record"]] },
    audit: [{
      id: "CF-A-1", at: "2026-12-12T10:00:00.000Z",
      action: "create", entity: "customer", recordId: "CF-1"
    }]
  };
}

test("normalizes a valid ClientFlow workspace snapshot", () => {
  const result = persistence.normalizeSnapshot(snapshot());
  assert.equal(result.customers.length, 1);
  assert.equal(result.tasks[0].customerId, "CF-1");
  assert.equal(result.timeline["CF-1"][0][0], "Lead created");
});

test("rejects unsupported schema versions and invalid customer records", () => {
  assert.equal(persistence.normalizeSnapshot({ ...snapshot(), schemaVersion: 4 }), null);
  const invalid = snapshot();
  invalid.customers[0].status = "Admin";
  assert.equal(persistence.normalizeSnapshot(invalid), null);
});

test("rejects duplicate IDs and tasks linked to unknown customers", () => {
  const duplicate = snapshot();
  duplicate.customers.push({ ...duplicate.customers[0] });
  assert.equal(persistence.normalizeSnapshot(duplicate), null);
  const orphan = snapshot();
  orphan.tasks[0].customerId = "CF-MISSING";
  assert.equal(persistence.normalizeSnapshot(orphan), null);
});

test("saves and reloads a validated snapshot from browser storage", () => {
  const storage = makeStorage();
  assert.equal(persistence.save(snapshot(), storage).ok, true);
  const loaded = persistence.load(storage);
  assert.equal(loaded.customers[0].name, "Example Company");
  assert.equal(loaded.audit.length, 1);
});

test("returns a safe failure when browser storage is unavailable", () => {
  const storage = { getItem() { return null; }, setItem() { throw new Error("quota"); } };
  assert.equal(persistence.save(snapshot(), storage).reason, "storage-unavailable");
});

test("exports a portable JSON backup with the schema version", () => {
  const exported = JSON.parse(persistence.exportJSON(snapshot()));
  assert.equal(exported.schemaVersion, 4);
  assert.equal(exported.customers[0].id, "CF-1");
  assert.ok(exported.exportedAt);
});


test("migrates schema v1 backups with an empty opportunity collection", () => {
  const legacy = persistence.normalizeSnapshot(snapshot());
  assert.equal(legacy.schemaVersion, 4);
  assert.deepEqual(Array.from(legacy.opportunities), []);
});

test("accepts valid customer-linked opportunities in schema v2", () => {
  const current = snapshot();
  current.schemaVersion = 2;
  current.opportunities = [{id:"CF-O-1",customerId:"CF-1",title:"Annual service agreement",owner:"Sales",stage:"Proposal",currency:"EUR",amount:1250,expectedCloseAt:"2027-01-15T12:00:00.000Z"}];
  const normalized = persistence.normalizeSnapshot(current);
  assert.equal(normalized.schemaVersion, 4);
  assert.deepEqual(Array.from(normalized.segments), []);
  assert.equal(normalized.opportunities[0].stage, "Proposal");
  assert.equal(normalized.opportunities[0].amount, 1250);
});

test("accepts decimal-string opportunity amounts and rejects empty or non-numeric values", () => {
  const valid = snapshot(); valid.schemaVersion = 2;
  valid.opportunities = [{id:"CF-O-DECIMAL",customerId:"CF-1",title:"Decimal import",stage:"Proposal",currency:"EUR",amount:"1250.50"}];
  assert.equal(persistence.normalizeSnapshot(valid).opportunities[0].amount, 1250.5);

  for (const amount of [null, "", "   ", true, "0x10", "1e3"]) {
    const invalid = snapshot(); invalid.schemaVersion = 2;
    invalid.opportunities = [{id:"CF-O-INVALID",customerId:"CF-1",title:"Invalid import",stage:"Proposal",currency:"EUR",amount}];
    assert.equal(persistence.normalizeSnapshot(invalid), null, `expected invalid amount ${String(amount)} to be rejected`);
  }
});

test("rejects orphaned, duplicate and invalid opportunities", () => {
  const orphan = snapshot(); orphan.schemaVersion = 2;
  orphan.opportunities = [{id:"CF-O-1",customerId:"CF-MISSING",title:"Deal",stage:"Discovery",currency:"BDT",amount:10}];
  assert.equal(persistence.normalizeSnapshot(orphan), null);
  const invalid = snapshot(); invalid.schemaVersion = 2;
  invalid.opportunities = [{id:"CF-O-1",customerId:"CF-1",title:"Deal",stage:"Unknown",currency:"BDT",amount:10}];
  assert.equal(persistence.normalizeSnapshot(invalid), null);
  const duplicate = snapshot(); duplicate.schemaVersion = 2;
  const item = {id:"CF-O-1",customerId:"CF-1",title:"Deal",stage:"Discovery",currency:"BDT",amount:10};
  duplicate.opportunities = [item,{...item}];
  assert.equal(persistence.normalizeSnapshot(duplicate), null);
});


test("migrates schema v2 backups with opportunities and no custom segments", () => {
  const prior = snapshot();
  prior.schemaVersion = 2;
  prior.opportunities = [{id:"CF-O-1",customerId:"CF-1",title:"Renewal",owner:"Sales",stage:"Discovery",currency:"EUR",amount:800,expectedCloseAt:"2027-02-01T12:00:00.000Z"}];
  const migrated = persistence.normalizeSnapshot(prior);
  assert.equal(migrated.schemaVersion, 4);
  assert.equal(migrated.opportunities.length, 1);
  assert.deepEqual(Array.from(migrated.segments), []);
});

test("accepts valid saved custom segments in schema v3", () => {
  const current = snapshot();
  current.schemaVersion = 3;
  current.opportunities = [];
  current.segments = [{id:"CF-S-1",name:"Sales-owned leads",match:"all",rules:[
    {field:"status",operator:"equals",value:"Lead"},
    {field:"owner",operator:"contains",value:"Sales"}
  ]}];
  const normalized = persistence.normalizeSnapshot(current);
  assert.equal(normalized.segments[0].name, "Sales-owned leads");
  assert.equal(normalized.segments[0].rules.length, 2);
});

test("rejects malformed, oversized and duplicate custom segment definitions", () => {
  const base = snapshot();
  base.schemaVersion = 3; base.opportunities = [];
  base.segments = [{id:"CF-S-1",name:"Bad status",match:"all",rules:[{field:"status",operator:"contains",value:"Lead"}]}];
  assert.equal(persistence.normalizeSnapshot(base), null);
  const tooMany = snapshot(); tooMany.schemaVersion = 3; tooMany.opportunities = [];
  tooMany.segments = [{id:"CF-S-1",name:"Too many",match:"all",rules:Array.from({length:6},()=>({field:"owner",operator:"equals",value:"Sales"}))}];
  assert.equal(persistence.normalizeSnapshot(tooMany), null);
  const duplicate = snapshot(); duplicate.schemaVersion = 3; duplicate.opportunities = [];
  const definition = {id:"CF-S-1",name:"Duplicate",match:"any",rules:[{field:"owner",operator:"equals",value:"Sales"}]};
  duplicate.segments = [definition,{...definition}];
  assert.equal(persistence.normalizeSnapshot(duplicate), null);
});


test("rejects duplicate custom segment names regardless of ID", () => {
  const current = snapshot(); current.schemaVersion = 3; current.opportunities = [];
  const first = {id:"CF-S-1",name:"VIP customers",match:"all",rules:[{field:"status",operator:"equals",value:"Active"}]};
  const second = {...first,id:"CF-S-2",name:"vip customers"};
  current.segments = [first,second];
  assert.equal(persistence.normalizeSnapshot(current), null);
});


test("rejects non-array optional backup collections", () => {
  const invalidOpportunities = snapshot(); invalidOpportunities.opportunities = "not-an-array";
  assert.equal(persistence.normalizeSnapshot(invalidOpportunities), null);
  const invalidSegments = snapshot(); invalidSegments.segments = {};
  assert.equal(persistence.normalizeSnapshot(invalidSegments), null);
});


test("migrates schema v3 backups without losing saved customer segments", () => {
 const prior=snapshot();prior.schemaVersion=3;prior.opportunities=[];prior.segments=[];
 const migrated=persistence.normalizeSnapshot(prior);assert.equal(migrated.schemaVersion,4);assert.deepEqual(Array.from(migrated.interactions),[]);
});
test("accepts valid customer-linked relationship interactions", () => {
 const current=snapshot();current.schemaVersion=4;current.opportunities=[];current.segments=[];current.interactions=[{id:"CF-INT-1",customerId:"CF-1",type:"Call",summary:"Discussed renewal",occurredAt:"2026-12-13T10:00:00.000Z"}];
 assert.equal(persistence.normalizeSnapshot(current).interactions[0].summary,"Discussed renewal");
});
test("rejects orphaned, duplicate and unsupported interaction events", () => {
 const base=snapshot();base.schemaVersion=4;base.opportunities=[];base.segments=[];const event={id:"CF-INT-1",customerId:"CF-1",type:"Email",summary:"Sent proposal",occurredAt:"2026-12-13T10:00:00.000Z"};
 base.interactions=[{...event,customerId:"CF-MISSING"}];assert.equal(persistence.normalizeSnapshot(base),null);base.interactions=[event,{...event}];assert.equal(persistence.normalizeSnapshot(base),null);base.interactions=[{...event,type:"SMS"}];assert.equal(persistence.normalizeSnapshot(base),null);
});


test("workspace backup export includes customer interaction history", () => {
  const source = fs.readFileSync("assets/js/crm-workspace.js", "utf8");
  const start = source.indexOf("function downloadBackup()");
  const end = source.indexOf("async function importBackup", start);
  assert.ok(start >= 0 && end > start, "backup export function must remain identifiable");
  const exportFunction = source.slice(start, end);
  assert.match(exportFunction, /exportJSON\(\{[\s\S]*?\binteractions\s*,/);
});
