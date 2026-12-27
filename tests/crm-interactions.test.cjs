const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const context={window:{},document:{addEventListener(){}}};
vm.runInNewContext(fs.readFileSync("assets/js/crm-interactions.js","utf8"),context,{filename:"assets/js/crm-interactions.js"});
const api=context.window.CLIENTFLOW_CRM_INTERACTIONS;
const make=(overrides={})=>api.createEvent({customerId:"CF-1001",type:"Call",summary:" Discussed renewal ",...overrides},"2026-12-12T18:00:00.000Z","event-1");
test("creates a normalized event with trimmed summary and ISO timestamp",()=>{const event=make();assert.equal(event.customerId,"CF-1001");assert.equal(event.type,"Call");assert.equal(event.summary,"Discussed renewal");assert.equal(event.occurredAt,"2026-12-12T18:00:00.000Z");});
test("accepts only the four supported interaction types",()=>{for(const type of api.TYPES)assert.equal(make({type}).type,type);assert.equal(make({type:"WhatsApp"}),null);});
test("rejects missing customer, empty note and overlong note",()=>{assert.equal(make({customerId:" "}),null);assert.equal(make({summary:"  "}),null);assert.equal(make({summary:"x".repeat(1201)}),null);});
test("rejects invalid timestamps and missing identifiers",()=>{assert.equal(api.createEvent({customerId:"CF-1",type:"Note",summary:"x"},"not-a-date","id"),null);assert.equal(api.createEvent({customerId:"CF-1",type:"Note",summary:"x"},"2026-12-12T18:00:00Z",""),null);});
test("filters events to the requested customer",()=>{const events=[make(),api.createEvent({customerId:"CF-1002",type:"Email",summary:"Sent proposal"},"2026-12-12T19:00:00Z","event-2")];assert.deepEqual(api.forCustomer(events,"CF-1001").map(event=>event.id),["event-1"]);});
test("returns a newest-first customer timeline without mutating input",()=>{const older=api.createEvent({customerId:"CF-1001",type:"Note",summary:"Older"},"2026-12-11T10:00:00Z","older"),newer=api.createEvent({customerId:"CF-1001",type:"Meeting",summary:"Newer"},"2026-12-12T10:00:00Z","newer"),events=[older,newer];assert.deepEqual(api.forCustomer(events,"CF-1001").map(event=>event.id),["newer","older"]);assert.deepEqual(events.map(event=>event.id),["older","newer"]);});
test("adds events immutably and preserves existing entries",()=>{const first=make(),next=api.addEvent([first],{customerId:"CF-1002",type:"Email",summary:"Proposal sent"},"2026-12-12T19:00:00Z","event-2");assert.equal(next.length,2);assert.equal(next[0].id,"event-2");assert.equal(first.customerId,"CF-1001");});
test("rejects duplicate event identifiers",()=>{const first=make();assert.equal(api.addEvent([first],{customerId:"CF-1002",type:"Note",summary:"Duplicate"},"2026-12-12T19:00:00Z","event-1"),null);});

test("customer timeline excludes malformed imported rows and normalizes valid timestamps",()=>{
 const events=[
  {id:"valid-offset",customerId:"CF-1001",type:"Email",summary:"  Sent quote  ",occurredAt:"2026-12-12T20:00:00+02:00"},
  {id:"invalid-date",customerId:"CF-1001",type:"Call",summary:"Bad date",occurredAt:"not-a-date"},
  {id:"invalid-type",customerId:"CF-1001",type:"SMS",summary:"Unsupported",occurredAt:"2026-12-12T18:00:00Z"},
  {id:"other-customer",customerId:"CF-1002",type:"Note",summary:"Other",occurredAt:"2026-12-12T18:00:00Z"},
  null
 ];
 const rows=api.forCustomer(events,"CF-1001");
 assert.deepEqual(rows.map(event=>event.id),["valid-offset"]);
 assert.equal(rows[0].summary,"Sent quote");
 assert.equal(rows[0].occurredAt,"2026-12-12T18:00:00.000Z");
 assert.equal(events[0].occurredAt,"2026-12-12T20:00:00+02:00","input rows remain unchanged");
});
test("customer timeline rejects malformed event shapes without throwing",()=>{
 assert.deepEqual(api.forCustomer([undefined,{},[],{customerId:"CF-1001",id:"x",type:"Note",summary:"ok",occurredAt:"bad"}],"CF-1001"),[]);
});
