const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const context={window:{},document:{}};
vm.runInNewContext(fs.readFileSync("assets/js/crm-followups.js","utf8"),context,{filename:"assets/js/crm-followups.js"});
const {CLIENTFLOW_FOLLOWUP_FILTER:filter,CLIENTFLOW_FOLLOWUP_IS_OVERDUE:isOverdue,CLIENTFLOW_FOLLOWUP_TRANSITION:transition}=context.window;
const tasks=[{id:"1",status:"Open",dueDate:"2026-12-10"},{id:"2",status:"In Progress",dueDate:"2026-12-12"},{id:"3",status:"Done",dueDate:"2026-12-01"},{id:"4",status:"Cancelled",dueDate:"2026-12-01"}];
test("overdue is derived from due date and excludes terminal tasks",()=>{assert.equal(isOverdue(tasks[0],"2026-12-12"),true);assert.equal(isOverdue(tasks[2],"2026-12-12"),false);assert.equal(isOverdue(tasks[3],"2026-12-12"),false);});
test("Open view includes only non-terminal tasks",()=>assert.deepEqual(filter(tasks,"Open","2026-12-12").map(t=>t.id),["1","2"]));
test("Overdue view includes late open and in-progress tasks",()=>assert.deepEqual(filter(tasks,"Overdue","2026-12-12").map(t=>t.id),["1"]));
test("Completed and Cancelled views remain distinct",()=>{assert.deepEqual(filter(tasks,"Completed","2026-12-12").map(t=>t.id),["3"]);assert.deepEqual(filter(tasks,"Cancelled","2026-12-12").map(t=>t.id),["4"]);});
test("All view returns every task",()=>assert.equal(filter(tasks,"All","2026-12-12").length,4));
test("valid task transitions follow the workflow contract",()=>{assert.equal(transition(tasks[0],"In Progress").status,"In Progress");assert.equal(transition(tasks[1],"Done").status,"Done");assert.equal(transition(tasks[0],"Cancelled").status,"Cancelled");});
test("terminal or invalid transitions are rejected without mutating input",()=>{assert.equal(transition(tasks[2],"Open"),null);assert.equal(transition(tasks[0],"Done"),null);assert.equal(tasks[0].status,"Open");});

test("validates canonical calendar dates including leap years",()=>{
 const valid=context.window.CLIENTFLOW_FOLLOWUP_IS_VALID_DATE;
 for(const date of ["2024-02-29","2026-12-27","2000-02-29"])assert.equal(valid(date),true,date);
 for(const date of ["2025-02-29","2026-02-30","2026-2-03","2026-13-01","27-12-2026",""])assert.equal(valid(date),false,date);
});
test("overdue comparison rejects malformed due dates and invalid reference dates",()=>{
 assert.equal(isOverdue({status:"Open",dueDate:"2026-2-09"},"2026-12-27"),false);
 assert.equal(isOverdue({status:"Open",dueDate:"2026-02-30"},"2026-12-27"),false);
 assert.equal(isOverdue({status:"Open",dueDate:"2026-12-01"},"today"),false);
 assert.equal(isOverdue({status:"Open",dueDate:"2026-12-26"},"2026-12-27"),true);
});
