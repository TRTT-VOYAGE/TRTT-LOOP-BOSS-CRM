const test=require("node:test");
const assert=require("node:assert/strict");
const invoice=require("../assets/js/invoice-calculator.js");

const validInput=()=>({
  invoiceNumber:"CF-2026-001",
  customerName:"Northstar Trading",
  customerEmail:"accounts@example.test",
  issueDate:"2026-12-24",
  dueDate:"2027-01-07",
  currency:"EUR",
  taxRate:"22",
  discountRate:"10",
  items:[
    {description:"Consulting service",quantity:"2",unitPrice:"19.99"},
    {description:"Support",quantity:"1.5",unitPrice:"10"}
  ]
});

test("calculates line totals, discount, tax and total in integer cents",()=>{
  const result=invoice.calculateInvoice(validInput());
  assert.equal(result.ok,true);
  assert.equal(result.invoice.subtotal,54.98);
  assert.equal(result.invoice.discount,5.50);
  assert.equal(result.invoice.taxableAmount,49.48);
  assert.equal(result.invoice.tax,10.89);
  assert.equal(result.invoice.total,60.37);
  assert.equal(result.invoice.items[0].lineTotal,39.98);
});

test("supports zero tax and discount without changing the subtotal",()=>{
  const input=validInput();input.taxRate="0";input.discountRate="0";
  const result=invoice.calculateInvoice(input);
  assert.equal(result.ok,true);
  assert.equal(result.invoice.total,54.98);
  assert.equal(result.invoice.tax,0);
  assert.equal(result.invoice.discount,0);
});

test("rejects missing identity, unsupported currency and malformed email",()=>{
  const input=validInput();input.invoiceNumber="";input.customerName="";input.currency="GBP";input.customerEmail="not-an-email";
  const result=invoice.calculateInvoice(input);
  assert.equal(result.ok,false);
  for(const code of ["invoice-number-required","customer-name-required","currency-unsupported","customer-email-invalid"])assert.ok(result.errors.includes(code));
});

test("rejects impossible calendar dates and due dates before issue dates",()=>{
  const impossible=validInput();impossible.issueDate="2026-02-31";
  assert.ok(invoice.calculateInvoice(impossible).errors.includes("issue-date-invalid"));
  const reversed=validInput();reversed.issueDate="2027-01-08";reversed.dueDate="2027-01-07";
  assert.ok(invoice.calculateInvoice(reversed).errors.includes("due-date-before-issue-date"));
});

test("rejects out-of-range tax, discount, quantity and unit price",()=>{
  const rates=validInput();rates.taxRate="101";rates.discountRate="-1";
  const rateResult=invoice.calculateInvoice(rates);
  assert.ok(rateResult.errors.includes("tax-rate-out-of-range"));
  assert.ok(rateResult.errors.includes("discount-rate-out-of-range"));

  const quantity=validInput();quantity.items[0].quantity="0";
  assert.ok(invoice.calculateInvoice(quantity).errors.includes("item-0-quantity-invalid"));

  const unitPrice=validInput();unitPrice.items[1].unitPrice="1000000001";
  assert.ok(invoice.calculateInvoice(unitPrice).errors.includes("item-1-unit-price-invalid"));
});

test("requires one to fifty described line items",()=>{
  const empty=validInput();empty.items=[];
  assert.ok(invoice.calculateInvoice(empty).errors.includes("items-count-out-of-range"));
  const tooMany=validInput();tooMany.items=Array.from({length:51},()=>({description:"Item",quantity:1,unitPrice:1}));
  assert.ok(invoice.calculateInvoice(tooMany).errors.includes("items-count-out-of-range"));
  const blank=validInput();blank.items[0].description="   ";
  assert.ok(invoice.calculateInvoice(blank).errors.includes("item-0-description-required"));
});

test("rejects unsafe totals and non-object input",()=>{
  assert.equal(invoice.calculateInvoice(null).ok,false);
  const input=validInput();input.items=[{description:"Large",quantity:1000000,unitPrice:1000000000}];
  assert.ok(invoice.calculateInvoice(input).errors.includes("item-0-total-out-of-range"));
});

test("does not mutate the caller's invoice draft",()=>{
  const input=validInput();const before=JSON.stringify(input);
  invoice.calculateInvoice(input);
  assert.equal(JSON.stringify(input),before);
});
