(()=>{
  "use strict";
  const calculator=window.CLIENTFLOW_INVOICE_CALCULATOR;
  const root=()=>document.getElementById("invoice-workspace-view");
  const element=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const localDate=offset=>{
    const date=new Date();
    date.setDate(date.getDate()+offset);
    const year=date.getFullYear(),month=String(date.getMonth()+1).padStart(2,"0"),day=String(date.getDate()).padStart(2,"0");
    return year+"-"+month+"-"+day;
  };
  const money=(value,currency)=>{
    try{return new Intl.NumberFormat(undefined,{style:"currency",currency,maximumFractionDigits:2}).format(value)}
    catch{return currency+" "+Number(value).toFixed(2)}
  };
  function field(label,name,value,type="text",options){
    const wrapper=element("label","invoice-field");
    wrapper.append(element("span","",label));
    let input;
    if(options){
      input=element("select","invoice-input");
      options.forEach(([optionValue,optionLabel])=>{
        const option=element("option","",optionLabel);option.value=optionValue;input.append(option);
      });
    }else{
      input=element("input","invoice-input");
      input.type=type;
    }
    input.name=name;input.value=value;
    if(type==="number"){input.min="0";input.step="0.01";input.inputMode="decimal"}
    if(name==="invoiceNumber")input.maxLength=40;
    if(name==="customerName")input.maxLength=120;
    if(name==="customerEmail"){input.type="email";input.maxLength=180}
    wrapper.append(input);return wrapper;
  }
  function lineRow(item,index){
    const row=element("div","invoice-line-row");
    const description=element("label","invoice-line-description");
    description.append(element("span","","Description"));
    const desc=element("input","invoice-input");desc.name="description";desc.maxLength=120;desc.required=true;desc.value=item.description||"";desc.placeholder="Service or product";
    description.append(desc);
    const quantity=field("Qty","quantity",item.quantity??1,"number");
    const price=field("Unit price","unitPrice",item.unitPrice??0,"number");
    const remove=element("button","invoice-remove","Remove");
    remove.type="button";remove.setAttribute("aria-label","Remove invoice line "+(index+1));
    remove.addEventListener("click",()=>{row.remove();update()});
    const total=element("output","invoice-line-total","—");total.setAttribute("aria-label","Line total");
    row.append(description,quantity,price,total,remove);
    row.querySelectorAll("input").forEach(input=>input.addEventListener("input",update));
    return row;
  }
  function errorMessage(errors){
    const messages={
      "invoice-number-required":"Add an invoice number.",
      "customer-name-required":"Add the customer name.",
      "customer-email-invalid":"Enter a valid customer email address or leave it blank.",
      "issue-date-invalid":"Choose a valid issue date.",
      "due-date-invalid":"Choose a valid due date.",
      "due-date-before-issue-date":"The due date cannot be before the issue date.",
      "currency-unsupported":"Choose BDT, EUR or USD.",
      "tax-rate-out-of-range":"Tax rate must be between 0 and 100%.",
      "discount-rate-out-of-range":"Discount must be between 0 and 100%.",
      "items-count-out-of-range":"Add between 1 and 50 invoice lines.",
      "invoice-total-out-of-range":"The invoice total exceeds the supported range."
    };
    return errors.map(code=>{
      const match=code.match(/^item-(\d+)-(.+)$/);
      if(match){
        const line=Number(match[1])+1;
        const detail=match[2]==="description-required"?"needs a description":match[2]==="quantity-invalid"?"has an invalid quantity":match[2]==="unit-price-invalid"?"has an invalid unit price":"has an unsupported line total";
        return "Line "+line+" "+detail+".";
      }
      return messages[code]||"Check the invoice details.";
    }).join(" ");
  }
  function update(){
    const host=root();if(!host||!host.querySelector("form"))return;
    const form=host.querySelector("form");
    const items=[...host.querySelectorAll(".invoice-line-row")].map(row=>({
      description:row.querySelector('[name="description"]').value,
      quantity:row.querySelector('[name="quantity"]').value,
      unitPrice:row.querySelector('[name="unitPrice"]').value
    }));
    const result=calculator.calculateInvoice({
      invoiceNumber:form.elements.invoiceNumber.value,
      customerName:form.elements.customerName.value,
      customerEmail:form.elements.customerEmail.value,
      issueDate:form.elements.issueDate.value,
      dueDate:form.elements.dueDate.value,
      currency:form.elements.currency.value,
      taxRate:form.elements.taxRate.value,
      discountRate:form.elements.discountRate.value,
      items
    });
    const output=host.querySelector(".invoice-summary");
    const error=host.querySelector(".invoice-validation");
    const print=host.querySelector('[data-action="print"]');
    host.querySelectorAll(".invoice-line-row").forEach((row,index)=>{const output=row.querySelector(".invoice-line-total");if(output)output.textContent=result.ok?money(result.invoice.items[index].lineTotal,result.invoice.currency):"—"});
    error.textContent=result.ok?"":errorMessage(result.errors);
    print.disabled=!result.ok;
    output.replaceChildren();
    if(!result.ok){
      output.append(element("p","invoice-summary-empty","Complete the invoice details to calculate the total."));
      return;
    }
    const invoice=result.invoice;
    [["Subtotal",invoice.subtotal],["Discount", -invoice.discount],["Taxable amount",invoice.taxableAmount],["Tax ("+invoice.taxRate+"%)",invoice.tax]].forEach(([label,value])=>{
      const row=element("div","invoice-total-row");row.append(element("span","",label),element("strong","",money(value,invoice.currency)));output.append(row);
    });
    const total=element("div","invoice-total-row invoice-grand-total");
    total.append(element("span","","Total due"),element("strong","",money(invoice.total,invoice.currency)));
    output.append(total);
  }
  function render(){
    const host=root();if(!host||!calculator)return;
    host.replaceChildren();
    const shell=element("div","invoice-workspace");
    const heading=element("header","invoice-heading");
    const copy=element("div","");
    copy.append(element("p","eyebrow","TRTT CLIENTFLOW · BILLING"),element("h1","","Smart Invoice"),element("p","invoice-subtitle","Create a clear invoice preview, calculate totals and print or save as PDF."));
    const pill=element("span","invoice-preview-pill","LOCAL PREVIEW");
    heading.append(copy,pill);
    const notice=element("div","invoice-local-note");
    notice.append(element("strong","","Browser-only draft. "),document.createTextNode("This app does not persist, upload, email or pay invoices. You may manually save a PDF from the print dialog. Refreshing this page clears the draft. Confirm tax and legal requirements before issuing invoices."));
    const form=element("form","invoice-form");
    form.noValidate=true;
    const meta=element("section","invoice-panel");
    meta.append(element("h2","","Invoice details"));
    const fields=element("div","invoice-fields");
    fields.append(
      field("Invoice number","invoiceNumber","CF-DRAFT-"+localDate(0).replaceAll("-","")),
      field("Customer name","customerName","","text"),
      field("Customer email (optional)","customerEmail","","email"),
      field("Issue date","issueDate",localDate(0),"date"),
      field("Due date","dueDate",localDate(14),"date"),
      field("Currency","currency","EUR","text",[["BDT","BDT — ৳"],["EUR","EUR — €"],["USD","USD — $"]]),
      field("Tax rate (%)","taxRate","0","number"),
      field("Discount (%)","discountRate","0","number")
    );
    meta.append(fields);
    const lines=element("section","invoice-panel");
    const lineHead=element("div","invoice-panel-heading");
    lineHead.append(element("h2","","Line items"));
    const add=element("button","invoice-secondary","＋ Add line");
    add.type="button";add.dataset.action="add-line";
    lineHead.append(add);
    const lineList=element("div","invoice-lines");
    lineList.append(lineRow({description:"Consulting service",quantity:1,unitPrice:100},0));
    lines.append(lineHead,lineList);
    const totals=element("section","invoice-panel invoice-totals-panel");
    totals.append(element("h2","","Summary"));
    const summary=element("div","invoice-summary");
    totals.append(summary);
    const validation=element("p","invoice-validation");validation.setAttribute("role","status");validation.setAttribute("aria-live","polite");
    const actions=element("div","invoice-actions");
    const print=element("button","invoice-primary","Print / Save PDF");print.type="button";print.dataset.action="print";print.disabled=true;
    actions.append(print);
    form.append(meta,lines,totals,validation,actions);
    const printDraft=element("div","invoice-print-draft","DRAFT PREVIEW — NOT AN ISSUED TAX INVOICE");
    shell.append(heading,notice,printDraft,form);
    host.append(shell);
    form.addEventListener("input",update);
    form.addEventListener("change",update);
    add.addEventListener("click",()=>{
      if(lineList.children.length>=calculator.maxLines){validation.textContent="A draft can contain up to 50 lines.";return}
      lineList.append(lineRow({description:"",quantity:1,unitPrice:0},lineList.children.length));update();
    });
    print.addEventListener("click",()=>{if(!print.disabled)window.print()});
    update();
  }
  window.ClientFlowInvoice={render,update};
})();
