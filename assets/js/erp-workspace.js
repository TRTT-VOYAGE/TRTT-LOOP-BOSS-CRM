(() => {
  "use strict";
  const api = window.CLIENTFLOW_ERP_INVENTORY;
  const host = () => document.getElementById("erp-workspace-view");
  const el = (tag, className, value) => { const node = document.createElement(tag); if (className) node.className = className; if (value !== undefined) node.textContent = value; return node; };
  const today = () => { const date = new Date(); return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-"); };
  const makeId = prefix => prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,8);
  const number = value => new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 }).format(value);
  let loaded;
  try { loaded = api.load(window.localStorage); }
  catch { loaded = { ok: false, state: api.emptyState() }; }
  let state = loaded.state, storageReady = loaded.ok;
  let message = loaded.ok ? "" : "Saved local inventory could not be read. Editing is disabled to protect existing browser data.";
  function persist(next) {
    if (!storageReady) return false;
    const result = api.save(next, window.localStorage);
    if (!result.ok) { message = "Could not save this change to browser storage. The previous inventory remains active."; return false; }
    state = next; message = "Saved in this browser only."; return true;
  }
  function downloadCsv(filename, content) {
    if (typeof content !== "string") {
      message = "Inventory data could not be validated for CSV export.";
      const status = host()?.querySelector(".erp-status");
      if (status) status.textContent = message;
      return;
    }
    if (typeof Blob === "undefined" || !window.URL || typeof window.URL.createObjectURL !== "function") {
      message = "CSV download is not supported in this browser.";
      const status = host()?.querySelector(".erp-status");
      if (status) status.textContent = message;
      return;
    }
    const url = window.URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; anchor.hidden = true;
    document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    message = "CSV export downloaded by this browser only.";
    const status = host()?.querySelector(".erp-status");
    if (status) status.textContent = message;
  }
  function field(label, name, type, options) {
    const wrapper = el("label","erp-field"); wrapper.append(el("span","",label));
    let input;
    if (options) { input = el("select","erp-input"); options.forEach(([value,labelText]) => { const option=el("option","",labelText); option.value=value; input.append(option); }); }
    else { input=el("input","erp-input"); input.type=type||"text"; }
    input.name=name; wrapper.append(input); return wrapper;
  }
  function render() {
    const root=host(); if(!root||!api)return; root.replaceChildren();
    const shell=el("div","erp-workspace"), heading=el("header","erp-heading"), intro=el("div","");
    intro.append(el("p","eyebrow","TRTT CLIENTFLOW · OPERATIONS"),el("h1","","Enterprise ERP"),el("p","erp-subtitle","Start with a traceable inventory ledger. Stock balances are derived from recorded movements."));
    heading.append(intro,el("span","erp-preview-pill","LOCAL PREVIEW")); shell.append(heading);
    const notice=el("p","erp-local-note"); notice.append(el("strong","","Browser-local preview only. "),document.createTextNode("No shared database, server sync, accounting, purchasing, barcode, warehouse or tax integration is connected. Do not enter real customer or business records.")); shell.append(notice);
    const products=api.summarize(state), stocked=products.filter(item=>item.onHand>0).length, summary=el("section","erp-summary");
    [[String(products.length),"Products"],[String(state.movements.length),"Movements"],[String(products.filter(item=>item.belowReorder).length),"Below reorder point"]].forEach(([value,label])=>{const card=el("article","erp-stat");card.append(el("strong","",value),el("span","",label));summary.append(card);});
    shell.append(summary);
    const forms=el("div","erp-forms"), productPanel=el("section","erp-panel"); productPanel.append(el("h2","","Add a product"));
    const productForm=el("form","erp-form");
    const reorderField=field("Reorder point (0 = off)","reorderPoint","number");reorderField.querySelector("input").min="0";reorderField.querySelector("input").step="0.001";
    productForm.append(field("SKU","sku","text"),field("Product name","name","text"),field("Unit","unit","text",[["pcs","Pieces"],["kg","Kilograms"],["l","Litres"],["box","Boxes"],["m","Metres"]]),field("Opening quantity","openingQty","number"),reorderField);
    const productSubmit=el("button","erp-primary","Save product");productSubmit.type="submit";productForm.append(productSubmit);
    productForm.addEventListener("submit",event=>{event.preventDefault();const form=event.currentTarget;const result=api.addProduct(state,{id:makeId("SKU"),sku:form.elements.sku.value,name:form.elements.name.value,unit:form.elements.unit.value,openingQty:form.elements.openingQty.value,reorderPoint:form.elements.reorderPoint.value||0});if(!result.ok){message=result.errors.includes("sku-duplicate")?"That SKU already exists.":"Check the SKU, name, unit and opening quantity.";render();return;}persist(result.state);render();});
    productPanel.append(productForm);
    const movementPanel=el("section","erp-panel");movementPanel.append(el("h2","","Record a stock movement"));
    const movementForm=el("form","erp-form"), productField=field("Product","productId","text",products.map(item=>[item.id,item.sku+" — "+item.name]));
    const typeField=field("Movement","type","text",[["receipt","Stock receipt (+)"],["issue","Stock issue (−)"]]),dateField=field("Date","date","date"),quantityField=field("Quantity","quantity","number"),noteField=field("Note (optional)","note","text");
    noteField.querySelector("input").maxLength=200;movementForm.append(productField,typeField,dateField,quantityField,noteField);dateField.querySelector("input").value=today();
    const movementSubmit=el("button","erp-primary","Record movement");movementSubmit.type="submit";movementSubmit.disabled=!products.length;movementForm.append(movementSubmit);
    movementForm.addEventListener("submit",event=>{event.preventDefault();const form=event.currentTarget;const result=api.recordMovement(state,{id:makeId("MOV"),productId:form.elements.productId.value,type:form.elements.type.value,date:form.elements.date.value,quantity:form.elements.quantity.value,note:form.elements.note.value});if(!result.ok){message=result.errors.includes("insufficient-stock")?"Stock issue rejected: available quantity would become negative.":"Check the selected product, date, movement type and positive quantity.";render();return;}persist(result.state);render();});
    movementPanel.append(movementForm);forms.append(productPanel,movementPanel);shell.append(forms);
    const exportPanel=el("section","erp-panel");exportPanel.append(el("h2","","Export inventory data"));
    const exportActions=el("div","erp-export-actions");
    const inventoryExport=el("button","erp-primary","Download inventory CSV");inventoryExport.type="button";
    inventoryExport.addEventListener("click",()=>downloadCsv("clientflow-inventory.csv",api.inventoryCsv(state)));
    const movementExport=el("button","erp-primary","Download movement ledger CSV");movementExport.type="button";
    movementExport.addEventListener("click",()=>downloadCsv("clientflow-inventory-movements.csv",api.movementCsv(state)));
    exportActions.append(inventoryExport,movementExport);exportPanel.append(exportActions);shell.append(exportPanel);
    const inventoryPanel=el("section","erp-panel");inventoryPanel.append(el("h2","","Inventory balances"));
    const table=el("table","erp-table"),head=el("thead",""),headerRow=el("tr","");["SKU","Product","Unit","Opening","Reorder at","On hand","Status"].forEach(label=>headerRow.append(el("th","",label)));head.append(headerRow);
    const body=el("tbody","");products.forEach(item=>{const row=el("tr","");[item.sku,item.name,item.unit,number(item.openingQty),item.reorderPoint?number(item.reorderPoint):"—",number(item.onHand),item.reorderPoint>0?(item.belowReorder?"Reorder":"Healthy"):"Not monitored"].forEach(value=>row.append(el("td","",value)));body.append(row);});table.append(head,body);
    if(!products.length)inventoryPanel.append(el("p","erp-empty","No products yet. Add a product to establish its opening balance."));else inventoryPanel.append(table);shell.append(inventoryPanel);
    const ledgerPanel=el("section","erp-panel");ledgerPanel.append(el("h2","","Movement history"));
    const ledger=el("table","erp-table"),ledgerHead=el("thead",""),ledgerHeader=el("tr","");["Date","SKU","Movement","Quantity","Note"].forEach(label=>ledgerHeader.append(el("th","",label)));ledgerHead.append(ledgerHeader);
    const ledgerBody=el("tbody","");[...state.movements].reverse().forEach(item=>{const product=state.products.find(candidate=>candidate.id===item.productId),row=el("tr","");[item.date,product?product.sku:"—",item.type==="receipt"?"Receipt +":"Issue −",(item.type==="receipt"?"+":"−")+number(item.quantity),item.note||"—"].forEach(value=>row.append(el("td","",value)));ledgerBody.append(row);});ledger.append(ledgerHead,ledgerBody);
    if(!state.movements.length)ledgerPanel.append(el("p","erp-empty","No stock movements recorded."));else ledgerPanel.append(ledger);shell.append(ledgerPanel);
    const status=el("p","erp-status",message);status.setAttribute("role","status");status.setAttribute("aria-live","polite");shell.append(status);
    if(!storageReady){productForm.querySelectorAll("input,select,button").forEach(control=>{control.disabled=true;});movementForm.querySelectorAll("input,select,button").forEach(control=>{control.disabled=true;});}
    root.append(shell);
  }
  window.ClientFlowERP=Object.freeze({render});
})();
