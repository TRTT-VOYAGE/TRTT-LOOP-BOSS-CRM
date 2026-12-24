(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CLIENTFLOW_INVOICE_CALCULATOR=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const CURRENCIES=new Set(["BDT","EUR","USD"]);
  const MAX_LINES=50;
  const MAX_QUANTITY=1000000;
  const MAX_UNIT_PRICE=1000000000;
  const MAX_RATE=100;
  const roundCents=value=>Math.round((value+Number.EPSILON)*100);
  const finiteNumber=value=>{
    if(typeof value==="number")return Number.isFinite(value)?value:NaN;
    if(typeof value!=="string"||!value.trim())return NaN;
    return Number(value);
  };
  const clean=(value,max)=>{if(typeof value!=="string")return "";const text=value.trim();return text.length<=max?text:""};
  const validDate=value=>{if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(value+"T00:00:00Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value};
  function calculateInvoice(input){
    if(!input||typeof input!=="object"||Array.isArray(input))return {ok:false,errors:["invalid-invoice"]};
    const errors=[];
    const invoiceNumber=clean(input.invoiceNumber,40);
    const customerName=clean(input.customerName,120);
    const customerEmail=clean(input.customerEmail,180);
    const issueDate=clean(input.issueDate,10);
    const dueDate=clean(input.dueDate,10);
    const currency=CURRENCIES.has(input.currency)?input.currency:null;
    const taxRate=finiteNumber(input.taxRate);
    const discountRate=finiteNumber(input.discountRate);
    if(!invoiceNumber)errors.push("invoice-number-required");
    if(!customerName)errors.push("customer-name-required");
    if(customerEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail))errors.push("customer-email-invalid");
    if(!validDate(issueDate))errors.push("issue-date-invalid");
    if(!validDate(dueDate))errors.push("due-date-invalid");
    if(validDate(issueDate)&&validDate(dueDate)&&dueDate<issueDate)errors.push("due-date-before-issue-date");
    if(!currency)errors.push("currency-unsupported");
    if(!Number.isFinite(taxRate)||taxRate<0||taxRate>MAX_RATE)errors.push("tax-rate-out-of-range");
    if(!Number.isFinite(discountRate)||discountRate<0||discountRate>MAX_RATE)errors.push("discount-rate-out-of-range");
    if(!Array.isArray(input.items)||input.items.length<1||input.items.length>MAX_LINES)errors.push("items-count-out-of-range");
    if(errors.length)return {ok:false,errors};
    let subtotalCents=0;
    const items=[];
    input.items.forEach((item,index)=>{
      const description=clean(item?.description,120);
      const quantity=finiteNumber(item?.quantity);
      const unitPrice=finiteNumber(item?.unitPrice);
      if(!description)errors.push("item-"+index+"-description-required");
      if(!Number.isFinite(quantity)||quantity<=0||quantity>MAX_QUANTITY)errors.push("item-"+index+"-quantity-invalid");
      if(!Number.isFinite(unitPrice)||unitPrice<0||unitPrice>MAX_UNIT_PRICE)errors.push("item-"+index+"-unit-price-invalid");
      if(description&&Number.isFinite(quantity)&&quantity>0&&quantity<=MAX_QUANTITY&&Number.isFinite(unitPrice)&&unitPrice>=0&&unitPrice<=MAX_UNIT_PRICE){
        const lineCents=roundCents(quantity*unitPrice);
        if(!Number.isSafeInteger(lineCents)||lineCents<0){errors.push("item-"+index+"-total-out-of-range");return;}
        subtotalCents+=lineCents;
        if(!Number.isSafeInteger(subtotalCents)){errors.push("invoice-total-out-of-range");return;}
        items.push({description,quantity,unitPrice,lineTotal:lineCents/100});
      }
    });
    if(errors.length)return {ok:false,errors};
    const discountCents=Math.round(subtotalCents*discountRate/100);
    const taxableCents=subtotalCents-discountCents;
    const taxCents=Math.round(taxableCents*taxRate/100);
    const totalCents=taxableCents+taxCents;
    if(![discountCents,taxCents,totalCents].every(Number.isSafeInteger))return {ok:false,errors:["invoice-total-out-of-range"]};
    return {ok:true,invoice:{
      invoiceNumber,customerName,customerEmail,issueDate,dueDate,currency,
      taxRate,discountRate,items,
      subtotal:subtotalCents/100,discount:discountCents/100,
      taxableAmount:taxableCents/100,tax:taxCents/100,total:totalCents/100
    }};
  }
  return Object.freeze({calculateInvoice,currencies:Object.freeze([...CURRENCIES]),maxLines:MAX_LINES});
});
