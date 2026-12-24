const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");

const workspace=fs.readFileSync("assets/js/invoice-workspace.js","utf8");
const styles=fs.readFileSync("assets/css/invoice-workspace.css","utf8");

test("print output is visibly marked as an unissued draft",()=>{
  assert.match(workspace,/DRAFT PREVIEW — NOT AN ISSUED TAX INVOICE/);
  assert.match(styles,/\.invoice-print-draft\{display:block!important/);
});

test("invoice drafts remain in-page and only save through the user-controlled print dialog",()=>{
  assert.match(workspace,/window\.print\(\)/);
  assert.match(workspace,/does not persist, upload, email or pay invoices/);
  assert.doesNotMatch(workspace,/localStorage|fetch\(|XMLHttpRequest/);
});
