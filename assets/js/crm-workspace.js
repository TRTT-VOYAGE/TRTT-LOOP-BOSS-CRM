(()=> {
  const seed = [
    {id:"CF-1001",name:"Northstar Trading",contact:"Maya Rahman",email:"maya@example.test",phone:"+880 1700-000-101",type:"Company",status:"Active",owner:"Sales Team",updated:"Today"},
    {id:"CF-1002",name:"Aster Digital Studio",contact:"Rafi Ahmed",email:"rafi@example.test",phone:"+880 1700-000-102",type:"Company",status:"Lead",owner:"Unassigned",updated:"Today"},
    {id:"CF-1003",name:"Meadow & Co.",contact:"Nadia Karim",email:"nadia@example.test",phone:"+880 1700-000-103",type:"Company",status:"Active",owner:"A. Taher",updated:"Yesterday"},
    {id:"CF-1004",name:"Blue Harbor Supplies",contact:"Imran Chowdhury",email:"imran@example.test",phone:"+880 1700-000-104",type:"Company",status:"Inactive",owner:"Sales Team",updated:"2 days ago"},
    {id:"CF-1005",name:"Sundial Learning",contact:"Tania Sultana",email:"tania@example.test",phone:"+880 1700-000-105",type:"Organization",status:"Lead",owner:"A. Taher",updated:"3 days ago"},
    {id:"CF-1006",name:"Orchid Works",contact:"Samiul Haque",email:"samiul@example.test",phone:"+880 1700-000-106",type:"Company",status:"Active",owner:"Sales Team",updated:"4 days ago"}
  ];
  const defaultTimeline = {
    "CF-1001":[["Customer review","Relationship details reviewed by Sales Team."],["Follow-up planned","A sample check-in was added to the local preview."]],
    "CF-1002":[["New lead captured","A fictional enquiry entered the sample directory."],["Discovery planned","A sample discovery conversation is due."]],
    "CF-1003":[["Account check-in","A sample account review was recorded."]],
    "CF-1004":[["Relationship paused","Sample account marked inactive for preview purposes."]],
    "CF-1005":[["New enquiry","A fictional learning-services enquiry was added."]],
    "CF-1006":[["Service review","A sample service review was recorded."]]
  };
  const savedWorkspace = window.CLIENTFLOW_CRM_PERSISTENCE?.load();
  let sampleTimeline = savedWorkspace?.timeline || defaultTimeline;
  let customers = savedWorkspace?.customers || seed.map(item=>({...item,communicationPreferences:window.CLIENTFLOW_CRM_CONSENT.createDefaults()}));
  let tasks = savedWorkspace?.tasks || [];
  let opportunities = savedWorkspace?.opportunities || [];
  let customSegments = savedWorkspace?.segments || [];
  let interactions = savedWorkspace?.interactions || [];
  let audit = savedWorkspace?.audit || [];
  let hasSavedState = Boolean(savedWorkspace);
  let query = "", status = "All", taskFilter = "All", activeCustomerId = null, segment = "all";
  const ops = window.CLIENTFLOW_CRM_OPERATIONS;
  const localDay = (offset,hour=16) => {const d=new Date();d.setHours(hour,0,0,0);d.setDate(d.getDate()+offset);return d.toISOString();};
  function seedTasks(){
    if(tasks.length || hasSavedState)return;
    tasks = [
      {id:"CF-T-001",customerId:"CF-1001",title:"Confirm revised quotation",owner:"Sales Team",dueAt:localDay(-1),status:"Open"},
      {id:"CF-T-002",customerId:"CF-1002",title:"Schedule discovery call",owner:"A. Taher",dueAt:localDay(0,20),status:"Open"},
      {id:"CF-T-003",customerId:"CF-1003",title:"Send account review summary",owner:"A. Taher",dueAt:localDay(1),status:"In Progress"},
      {id:"CF-T-004",customerId:"CF-1005",title:"Share onboarding information",owner:"Sales Team",dueAt:localDay(2),status:"Open"},
      {id:"CF-T-005",customerId:"CF-1006",title:"Close service review notes",owner:"Sales Team",dueAt:localDay(-2),status:"Done"}
    ];
  }
  window.CLIENTFLOW_CRM_FILTER = function(records, searchTerm, statusFilter) {
    const q=String(searchTerm||"").trim().toLowerCase();
    const state=String(statusFilter||"All");
    return records.filter(c=>(state==="All"||c.status===state)&&[c.name,c.contact,c.email,c.id,c.owner,c.status,c.type].some(v=>String(v).toLowerCase().includes(q)));
  };
  const byId = id => document.getElementById(id);
  const el = (tag, cls, value) => {const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=value;return node;};
  const initials = name => name.split(/\s+/).slice(0,2).map(part=>part[0]||"").join("").toUpperCase();
  function visible(){return window.CLIENTFLOW_CRM_SEGMENTS.filter(window.CLIENTFLOW_CRM_FILTER(customers,query,status),segment,customSegments);}
  function renderRows(){
    const body=byId("crm-customer-rows"), rows=visible();body.replaceChildren();
    rows.forEach(c=>{
      const tr=document.createElement("tr"), nameCell=document.createElement("td"), person=el("div","crm-customer"), avatar=el("span","crm-avatar",initials(c.name)), copy=el("span","");
      copy.append(el("strong","",c.name),el("small","",c.id));person.append(avatar,copy);nameCell.append(person);
      const contact=el("td","",c.contact), email=el("td","",c.email), state=el("td",""), pill=el("span","crm-status "+c.status.toLowerCase(),c.status), owner=el("td","",c.owner), action=el("td",""), open=el("button","crm-open","View →");
      open.type="button";open.dataset.customerId=c.id;open.setAttribute("aria-label","View "+c.name);action.append(open);
      tr.append(nameCell,contact,email,state,owner,action);state.append(pill);body.append(tr);
    });
    byId("crm-empty").hidden=rows.length!==0;
    byId("crm-row-count").textContent=rows.length+" of "+customers.length+" records";
    byId("crm-total").textContent=String(customers.length);
    byId("crm-active").textContent=String(customers.filter(c=>c.status==="Active").length);
    byId("crm-leads").textContent=String(customers.filter(c=>c.status==="Lead").length);
    byId("crm-inactive").textContent=String(customers.filter(c=>c.status==="Inactive").length);
    const segmentCounts=window.CLIENTFLOW_CRM_SEGMENTS.summary(customers);
    byId("crm-segment-bar").querySelectorAll("[data-crm-segment]").forEach(button=>{
      const key=button.dataset.crmSegment;
      button.setAttribute("aria-pressed",String(key===segment));
      const count=button.querySelector("[data-segment-count]");
      if(count)count.textContent=String(segmentCounts[key]||0);
    });
    renderCustomSegments();
  }
  function renderCustomSegments(){
    const root=byId("crm-custom-segment-list");if(!root)return;root.replaceChildren();
    customSegments.forEach(definition=>{
      const wrapper=el("div","crm-custom-segment"),button=el("button","crm-segment custom",definition.name+" · "+window.CLIENTFLOW_CRM_SEGMENTS.filter(customers,definition.id,[definition]).length),remove=el("button","crm-segment-remove","×");
      button.type="button";button.dataset.customSegment=definition.id;button.setAttribute("aria-pressed",String(segment===definition.id));
      remove.type="button";remove.dataset.removeSegment=definition.id;remove.setAttribute("aria-label","Delete custom segment "+definition.name);remove.title="Delete segment";
      wrapper.append(button,remove);root.append(wrapper);
    });
    byId("crm-custom-segment-count").textContent=customSegments.length+" saved";
  }
  function addSegmentRule(defaults={}){
    const root=byId("crm-segment-rules");if(!root||root.children.length>=5)return;
    const row=el("div","crm-segment-rule"),field=el("select","crm-filter"),operator=el("select","crm-filter"),value=el("input","crm-search"),remove=el("button","crm-segment-rule-remove","Remove");
    field.setAttribute("aria-label","Customer field");field.name="field";
    [["status","Status"],["owner","Owner"],["type","Customer type"],["email","Email"],["phone","Phone"],["emailMarketing","Email preference"],["smsMarketing","SMS preference"]].forEach(([v,label])=>{const option=el("option","",label);option.value=v;field.append(option);});
    operator.setAttribute("aria-label","Rule operator");operator.name="operator";
    value.setAttribute("aria-label","Rule value");value.name="value";value.maxLength=120;value.required=true;value.placeholder="Value";
    remove.type="button";remove.addEventListener("click",()=>{if(root.children.length>1)row.remove();else value.value="";});
    const refresh=()=>{const allowed=["status","emailMarketing","smsMarketing"].includes(field.value)?["equals"]:["equals","contains"];operator.replaceChildren();allowed.forEach(v=>{const option=el("option","",v==="equals"?"is exactly":"contains");option.value=v;operator.append(option);});value.placeholder=field.value==="status"?"Active, Lead or Inactive":field.value.includes("Marketing")?"unknown, granted or withdrawn":"Enter a value";};
    field.addEventListener("change",refresh);row.append(field,operator,value,remove);root.append(row);field.value=defaults.field||"status";refresh();operator.value=defaults.operator||"equals";value.value=defaults.value||"";
  }
  function saveCustomSegment(event){
    event.preventDefault();const form=event.currentTarget,name=String(form.elements.name.value||"").trim(),match=form.elements.match.value;
    if(customSegments.length>=50){toast("You can save up to 50 custom segments in this browser.");return;}
    if(customSegments.some(item=>item.name.toLowerCase()===name.toLowerCase())){toast("A segment with that name already exists.");return;}
    const rules=[...byId("crm-segment-rules").querySelectorAll(".crm-segment-rule")].map(row=>({field:row.querySelector("[name=field]").value,operator:row.querySelector("[name=operator]").value,value:row.querySelector("[name=value]").value.trim()}));
    const definition=window.CLIENTFLOW_CRM_SEGMENTS.normalizeSegment({id:"CF-S-"+Date.now()+"-"+Math.random().toString(16).slice(2,7),name,match,rules});
    if(!definition){toast("Segment rejected. Check its name and 1–5 valid rules.");return;}
    const previous=customSegments,previousSelection=segment;customSegments=[...customSegments,definition];segment=definition.id;
    if(!persistWorkspace("create","customer-segment",definition.id)){customSegments=previous;segment=previousSelection;return;}
    form.reset();byId("crm-segment-rules").replaceChildren();addSegmentRule();renderRows();toast("Custom segment saved on this browser.");
  }

  function showTimeline(customerId){
    const root=byId("crm-detail-timeline");root.replaceChildren();
    (sampleTimeline[customerId]||[]).forEach((entry,index)=>{
      const item=el("li","crm-timeline-item"), marker=el("span","crm-timeline-marker"), copy=el("div","crm-timeline-copy");
      copy.append(el("strong","",entry[0]),el("p","",entry[1]),el("small","",index===0?"Sample interaction · recent":"Sample interaction · earlier"));
      item.append(marker,copy);root.append(item);
    });
  }
  function showDetail(id){
    const c=customers.find(item=>item.id===id);if(!c)return;
    activeCustomerId=id;
    c.communicationPreferences=window.CLIENTFLOW_CRM_CONSENT.normalize(c.communicationPreferences);
    byId("crm-consent-email").value=c.communicationPreferences.emailMarketing;
    byId("crm-consent-sms").value=c.communicationPreferences.smsMarketing;
    byId("crm-consent-updated").textContent=c.communicationPreferences.updatedAt?"Preview updated "+new Date(c.communicationPreferences.updatedAt).toLocaleString():"No preview preference changes recorded.";
    byId("crm-detail-title").textContent=c.name;
    byId("crm-detail-id").textContent=c.id+" · "+c.type;
    byId("crm-detail-contact").textContent=c.contact;
    byId("crm-detail-email").textContent=c.email;
    byId("crm-detail-phone").textContent=c.phone;
    byId("crm-detail-status").textContent=c.status;
    byId("crm-detail-owner").textContent=c.owner;
    byId("crm-detail-updated").textContent=c.updated;
    showTimeline(id);
    byId("crm-detail-dialog").showModal();
  }
  function toast(message){const node=byId("toast");if(!node)return;node.textContent=message;node.classList.add("show");}
  function persistWorkspace(action,entity,recordId){
    const persistence=window.CLIENTFLOW_CRM_PERSISTENCE;
    if(!persistence)return false;
    const previousAudit=audit;
    audit=[{id:"CF-AUD-"+Date.now()+"-"+Math.random().toString(16).slice(2),at:new Date().toISOString(),action,entity,recordId:String(recordId||"")},...audit].slice(0,500);
    const result=persistence.save({schemaVersion:persistence.VERSION,customers,tasks,opportunities,segments:customSegments,timeline:sampleTimeline,interactions,audit});
    if(!result.ok){audit=previousAudit;toast("This browser could not save the CRM data. Export a backup before leaving this page.");return false;}
    hasSavedState=true;
    return true;
  }
  function commitWorkspaceMutation(action,entity,recordId,apply,rollback){
    const mutations=window.CLIENTFLOW_CRM_MUTATIONS;
    if(!mutations||typeof mutations.commit!=="function"){
      try{rollback();}catch{}
      toast("Safe save handling is unavailable. No change was committed.");
      return false;
    }
    return mutations.commit(apply,()=>persistWorkspace(action,entity,recordId),rollback);
  }

  function downloadBackup(){
    const persistence=window.CLIENTFLOW_CRM_PERSISTENCE;
    const content=persistence&&persistence.exportJSON({schemaVersion:persistence.VERSION,customers,tasks,opportunities,segments:customSegments,timeline:sampleTimeline,interactions,audit});
    if(!content){toast("A valid CRM backup could not be created.");return;}
    const blob=new Blob([content],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="trtt-clientflow-backup-"+new Date().toISOString().slice(0,10)+".json";link.hidden=true;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast("ClientFlow JSON backup exported from this browser.");
  }
  async function importBackup(file){
    const persistence=window.CLIENTFLOW_CRM_PERSISTENCE;
    if(!persistence){toast("Backup restore is unavailable.");return;}
    let incoming;
    try{incoming=persistence.normalizeSnapshot(JSON.parse(await file.text()));}
    catch{toast("The selected file is not valid JSON.");return;}
    if(!incoming){toast("Backup rejected: schema or record validation failed.");return;}
    const nextCustomers=customers.slice(),nextTasks=tasks.slice(),nextOpportunities=opportunities.slice(),nextSegments=customSegments.slice(),nextInteractions=interactions.slice(),nextTimeline=Object.create(null),nextAudit=audit.slice();
    Object.entries(sampleTimeline).forEach(([id,entries])=>{nextTimeline[id]=entries.map(entry=>entry.slice());});
    const customerIds=new Set(nextCustomers.map(item=>item.id)),taskIds=new Set(nextTasks.map(item=>item.id)),opportunityIds=new Set(nextOpportunities.map(item=>item.id)),segmentIds=new Set(nextSegments.map(item=>item.id)),segmentNames=new Set(nextSegments.map(item=>item.name.toLowerCase()));
    let addedCustomers=0,addedTasks=0,addedOpportunities=0,addedSegments=0,addedInteractions=0;
    incoming.customers.forEach(item=>{if(!customerIds.has(item.id)){nextCustomers.push(item);customerIds.add(item.id);addedCustomers++;}});
    incoming.tasks.forEach(item=>{if(!taskIds.has(item.id)&&(!item.customerId||customerIds.has(item.customerId))){nextTasks.push(item);taskIds.add(item.id);addedTasks++;}});
    incoming.opportunities.forEach(item=>{if(!opportunityIds.has(item.id)&&customerIds.has(item.customerId)){nextOpportunities.push(item);opportunityIds.add(item.id);addedOpportunities++;}});
    incoming.segments.forEach(item=>{const name=item.name.toLowerCase();if(!segmentIds.has(item.id)&&!segmentNames.has(name)&&nextSegments.length<50){nextSegments.push(item);segmentIds.add(item.id);segmentNames.add(name);addedSegments++;}});
    const interactionIds=new Set(nextInteractions.map(item=>item.id));
    incoming.interactions.forEach(item=>{if(!interactionIds.has(item.id)&&customerIds.has(item.customerId)){nextInteractions.push(item);interactionIds.add(item.id);addedInteractions++;}});
    Object.entries(incoming.timeline).forEach(([customerId,entries])=>{
      if(!customerIds.has(customerId))return;
      const current=nextTimeline[customerId]||[],seen=new Set(current.map(entry=>JSON.stringify(entry)));
      nextTimeline[customerId]=[...current,...entries.filter(entry=>!seen.has(JSON.stringify(entry)))].slice(0,100);
    });
    const auditIds=new Set(nextAudit.map(item=>item.id));
    incoming.audit.forEach(item=>{if(!auditIds.has(item.id)){nextAudit.push(item);auditIds.add(item.id);}});
    const candidate=persistence.normalizeSnapshot({
      schemaVersion:persistence.VERSION,customers:nextCustomers,tasks:nextTasks,opportunities:nextOpportunities,segments:nextSegments,timeline:nextTimeline,interactions:nextInteractions,audit:nextAudit.slice(-500)
    });
    if(!candidate){toast("Backup merge exceeds workspace limits or contains invalid records. No changes were applied.");return;}
    const previous={customers,tasks,opportunities,customSegments,timeline:sampleTimeline,interactions,audit,hasSavedState};
    customers=candidate.customers;tasks=candidate.tasks;opportunities=candidate.opportunities;customSegments=candidate.segments;sampleTimeline=candidate.timeline;interactions=candidate.interactions;audit=candidate.audit;
    if(!persistWorkspace("import","workspace","merge")){
      customers=previous.customers;tasks=previous.tasks;opportunities=previous.opportunities;customSegments=previous.customSegments;sampleTimeline=previous.timeline;interactions=previous.interactions;audit=previous.audit;hasSavedState=previous.hasSavedState;
      toast("Backup could not be saved. Existing workspace data was preserved.");
      return;
    }
    renderRows();renderTasks();
    renderPipeline();
    toast("Backup merged: "+addedCustomers+" customers, "+addedTasks+" follow-ups, "+addedOpportunities+" opportunities and "+addedSegments+" custom segments, and "+addedInteractions+" interactions added. Existing IDs were preserved.");
  }
  function formatDue(value){const date=new Date(value);return Number.isNaN(date.getTime())?"Invalid due date":new Intl.DateTimeFormat(undefined,{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"}).format(date);}
  function renderTasks(){
    const root=byId("crm-task-list"),now=Date.now(),rows=ops.filter(tasks,taskFilter,now),counts=ops.summary(tasks,now);
    root.replaceChildren();
    byId("crm-task-count").textContent=counts.total+" tasks";
    byId("crm-task-overdue").textContent=String(counts.Overdue);
    byId("crm-task-open").textContent=String(counts.Open);
    byId("crm-task-progress").textContent=String(counts["In Progress"]);
    byId("crm-task-done").textContent=String(counts.Done);
    rows.forEach(task=>{
      const customer=customers.find(c=>c.id===task.customerId),state=ops.state(task,now),item=el("article","crm-task-row");
      const copy=el("div","crm-task-copy"),heading=el("div","crm-task-heading");
      heading.append(el("strong","",task.title),el("span","crm-task-state "+state.toLowerCase().replace(/\s+/g,"-"),state));
      copy.append(heading,el("p","",((customer&&customer.name)||"Unknown customer")+" · "+task.owner),el("small","", "Due "+formatDue(task.dueAt)));
      const actions=el("div","crm-task-actions");
      if(task.status==="Open"){const start=el("button","crm-task-action","Start");start.type="button";start.dataset.taskAction="start";start.dataset.taskId=task.id;actions.append(start);}
      if(ops.canComplete(task)){const done=el("button","crm-task-action primary","Complete");done.type="button";done.dataset.taskAction="done";done.dataset.taskId=task.id;actions.append(done);const cancel=el("button","crm-task-action","Cancel");cancel.type="button";cancel.dataset.taskAction="cancel";cancel.dataset.taskId=task.id;actions.append(cancel);}
      item.append(copy,actions);root.append(item);
    });
    byId("crm-task-empty").hidden=rows.length!==0;
  }

  const PIPELINE_STAGES=["Qualification","Discovery","Proposal","Negotiation","Won","Lost"];
  function renderPipeline(){
    const root=byId("crm-opportunity-list");if(!root)return;root.replaceChildren();
    const counts=Object.fromEntries(PIPELINE_STAGES.map(stage=>[stage,opportunities.filter(item=>item.stage===stage).length]));
    byId("crm-opportunity-count").textContent=opportunities.length+" opportunities";
    byId("crm-opportunity-active").textContent=String(opportunities.filter(item=>!["Won","Lost"].includes(item.stage)).length);
    byId("crm-opportunity-won").textContent=String(counts.Won);
    byId("crm-opportunity-lost").textContent=String(counts.Lost);
    if(!opportunities.length){root.append(el("p","crm-empty","No opportunities yet. Add a customer opportunity to begin the pipeline."));return;}
    opportunities.forEach(item=>{
      const customer=customers.find(value=>value.id===item.customerId),row=el("article","crm-opportunity-row");
      const copy=el("div","crm-opportunity-copy");copy.append(el("strong","",item.title),el("small","",(customer?customer.name:"Unknown customer")+" · "+item.owner));
      const amount=el("strong","crm-opportunity-amount",new Intl.NumberFormat(undefined,{style:"currency",currency:item.currency,maximumFractionDigits:0}).format(item.amount));
      const stage=document.createElement("select");stage.className="crm-filter crm-opportunity-stage";stage.setAttribute("aria-label","Stage for "+item.title);
      PIPELINE_STAGES.forEach(value=>{const option=el("option","",value);option.value=value;stage.append(option);});
      stage.value=item.stage;stage.dataset.opportunityId=item.id;
      const date=el("small","crm-opportunity-date",item.expectedCloseAt?"Expected close "+new Date(item.expectedCloseAt).toLocaleDateString():"No expected close date");
      row.append(copy,amount,stage,date);root.append(row);
    });
  }
  function createOpportunity(event){
    event.preventDefault();const form=event.currentTarget,values=new FormData(form);
    const customerId=String(values.get("customerId")||""),title=String(values.get("title")||"").trim(),owner=String(values.get("owner")||"").trim()||"Unassigned";
    const amount=Number(values.get("amount")),currency=String(values.get("currency")||"BDT"),stage=String(values.get("stage")||"Qualification"),date=String(values.get("expectedCloseAt")||"");
    if(!customers.some(item=>item.id===customerId)||!title||title.length>140||!Number.isFinite(amount)||amount<0||amount>1000000000000||!["BDT","EUR","USD"].includes(currency)||!PIPELINE_STAGES.includes(stage)){toast("Opportunity rejected: check customer, title, amount, currency and stage.");return;}
    const item={id:"CF-O-"+Date.now()+"-"+Math.random().toString(16).slice(2,8),customerId,title,owner,amount,currency,stage,expectedCloseAt:date?new Date(date+"T12:00:00").toISOString():""};
    opportunities.unshift(item);
    if(!persistWorkspace("create","opportunity",item.id)){opportunities=opportunities.filter(value=>value.id!==item.id);toast("Opportunity was not saved; existing CRM data was preserved.");return;}
    form.reset();renderPipeline();toast("Opportunity saved in this browser-local workspace.");
  }

  function getDashboardSnapshot(){
    seedTasks();
    return {
      customers: customers.map(({id,name,status,owner})=>({id,name,status,owner})),
      tasks: tasks.map(({id,customerId,title,owner,dueAt,status})=>({id,customerId,title,owner,dueAt,status}))
    };
  }
  function openAddCustomer(){
    const dialog=byId("crm-add-dialog");
    if(!dialog)return;
    dialog.showModal();
    const field=byId("crm-add-form")?.elements?.name;
    if(field)field.focus();
  }
  function openAddTask(){
    const dialog=byId("crm-task-dialog"),select=byId("crm-task-customer");
    if(!dialog||!select)return;
    select.replaceChildren();
    customers.forEach(customer=>{const option=el("option","",customer.name);option.value=customer.id;select.append(option);});
    const due=new Date();due.setDate(due.getDate()+1);
    byId("crm-task-form").elements.dueDate.value=[due.getFullYear(),String(due.getMonth()+1).padStart(2,"0"),String(due.getDate()).padStart(2,"0")].join("-");
    dialog.showModal();
    byId("crm-task-form").elements.title.focus();
  }
  function render(){
    const root=byId("crm-workspace-view");if(!root)return;
    seedTasks();
    if(!hasSavedState)persistWorkspace("initialize","workspace","local-preview");
    root.innerHTML=`
      <div class="crm-workspace">
        <div class="page-heading"><div><p class="eyebrow">CUSTOMER RELATIONSHIP MANAGEMENT</p><h1>ClientFlow <span>CRM.</span></h1><p class="subheading">A focused view of relationships, ownership and next actions.</p></div><span class="preview-pill"><i></i> LOCAL DEVICE STORAGE</span></div>
        <div class="crm-demo-note"><span>◇</span><div><strong>Browser-local workspace.</strong> Changes are saved on this device in browser storage; there is no login, cloud sync, multi-user access or server backup. Initial sample records are fictional. Do not enter sensitive customer information.</div></div>
        <div class="crm-toolbar"><div class="crm-toolbar-copy"><h2>Customer directory</h2><p>Find the relationship, understand its status, and see who owns the next step.</p></div><div class="crm-actions"><label class="sr-only" for="crm-search">Search customers</label><input id="crm-search" class="crm-search" type="search" placeholder="Search name, contact or ID…"><label class="sr-only" for="crm-status">Filter by status</label><select id="crm-status" class="crm-filter"><option>All</option><option>Active</option><option>Lead</option><option>Inactive</option></select><button id="crm-export" class="crm-secondary" type="button" aria-label="Export filtered customer records as CSV">↓ Export CSV</button><button id="crm-backup" class="crm-secondary" type="button">↓ Backup JSON</button><button id="crm-import-trigger" class="crm-secondary" type="button">↑ Import JSON</button><input id="crm-import-file" type="file" accept="application/json" hidden aria-label="Choose a ClientFlow JSON backup"><button id="crm-add" class="crm-primary" type="button">＋ Add customer</button></div></div>
        <div class="crm-segment-bar" id="crm-segment-bar" role="group" aria-label="Customer quick segments">
          <span class="crm-segment-label">QUICK SEGMENTS</span>
          <button type="button" class="crm-segment" data-crm-segment="all" aria-pressed="true">All customers <b data-segment-count>0</b></button>
          <button type="button" class="crm-segment" data-crm-segment="leads" aria-pressed="false">Leads <b data-segment-count>0</b></button>
          <button type="button" class="crm-segment" data-crm-segment="active" aria-pressed="false">Active accounts <b data-segment-count>0</b></button>
          <button type="button" class="crm-segment" data-crm-segment="unassigned" aria-pressed="false">Unassigned <b data-segment-count>0</b></button>
          <button type="button" class="crm-segment" data-crm-segment="preference-review" aria-pressed="false">Preference review <b data-segment-count>0</b></button>
        </div>
        <section class="crm-custom-segments" aria-labelledby="crm-custom-segment-title">
          <div class="crm-custom-segment-heading"><div><h3 id="crm-custom-segment-title">Build a customer segment</h3><p>Create a reusable audience using up to five rules. All/Any controls how the rules combine.</p></div><span id="crm-custom-segment-count" class="crm-local-note">0 saved</span></div>
          <form id="crm-custom-segment-form" class="crm-segment-builder">
            <label>Segment name<input name="name" maxlength="48" required placeholder="e.g. High-intent SME leads"></label>
            <label>Match<select name="match"><option value="all">All rules (AND)</option><option value="any">Any rule (OR)</option></select></label>
            <div id="crm-segment-rules" class="crm-segment-rules"></div>
            <div class="crm-segment-builder-actions"><button id="crm-segment-add-rule" class="crm-secondary" type="button">＋ Add rule</button><button class="crm-primary" type="submit">Save segment</button></div>
          </form>
          <div id="crm-custom-segment-list" class="crm-custom-segment-list" aria-live="polite"></div>
          <p class="crm-local-note">CUSTOM SEGMENTS ARE SAVED IN THIS BROWSER ONLY · NOT SHARED BETWEEN USERS OR DEVICES</p>
        </section>
        <div class="crm-summary"><div class="crm-stat"><span>Total records</span><strong id="crm-total">0</strong></div><div class="crm-stat"><span>Active customers</span><strong id="crm-active">0</strong></div><div class="crm-stat"><span>Qualified leads</span><strong id="crm-leads">0</strong></div><div class="crm-stat"><span>Inactive</span><strong id="crm-inactive">0</strong></div></div>
        <section class="crm-pipeline" aria-labelledby="crm-pipeline-title">
          <div class="crm-followup-head"><div><p class="eyebrow">REVENUE PIPELINE</p><h2 id="crm-pipeline-title">Sales opportunities</h2><p>Track customer-linked opportunities through a clear local pipeline.</p></div><span id="crm-opportunity-count" class="crm-local-note">0 opportunities</span></div>
          <div class="crm-pipeline-metrics"><div><span>Active</span><strong id="crm-opportunity-active">0</strong></div><div><span>Won</span><strong id="crm-opportunity-won">0</strong></div><div><span>Lost</span><strong id="crm-opportunity-lost">0</strong></div></div>
          <form id="crm-opportunity-form" class="crm-opportunity-form">
            <label>Customer<select name="customerId" id="crm-opportunity-customer" required></select></label>
            <label>Opportunity<input name="title" maxlength="140" required placeholder="e.g. Annual service agreement"></label>
            <label>Amount<input name="amount" type="number" min="0" max="1000000000000" step="0.01" value="0" required></label>
            <label>Currency<select name="currency"><option>BDT</option><option>EUR</option><option>USD</option></select></label>
            <label>Stage<select name="stage"><option>Qualification</option><option>Discovery</option><option>Proposal</option><option>Negotiation</option><option>Won</option><option>Lost</option></select></label>
            <label>Owner<input name="owner" maxlength="80" value="Unassigned"></label>
            <label>Expected close<input name="expectedCloseAt" type="date"></label>
            <button class="crm-primary" type="submit">＋ Add opportunity</button>
          </form>
          <div id="crm-opportunity-list" class="crm-opportunity-list" aria-live="polite"></div>
          <p class="crm-local-note">LOCAL DEVICE STORAGE · NOT A LIVE REVENUE FORECAST</p>
        </section>
        <section class="crm-followup">
          <div class="crm-followup-head"><div><p class="eyebrow">RELATIONSHIP OPERATIONS</p><h2>Follow-up desk</h2><p>Keep the next customer action visible and owned.</p></div><div class="crm-followup-tools"><span id="crm-task-count">0 tasks</span><button id="crm-add-task" class="crm-primary" type="button">＋ New follow-up</button></div></div>
          <div class="crm-task-metrics"><div><span>Overdue</span><strong id="crm-task-overdue">0</strong></div><div><span>Open</span><strong id="crm-task-open">0</strong></div><div><span>In progress</span><strong id="crm-task-progress">0</strong></div><div><span>Done</span><strong id="crm-task-done">0</strong></div></div>
          <div class="crm-task-toolbar"><label class="sr-only" for="crm-task-filter">Filter follow-up tasks</label><select id="crm-task-filter" class="crm-filter"><option>All</option><option>Overdue</option><option>Open</option><option>In Progress</option><option>Done</option><option>Cancelled</option></select><span class="crm-local-note">LOCAL PREVIEW · NOT A SERVER TASK QUEUE</span></div>
          <div id="crm-task-list" class="crm-task-list"></div><div id="crm-task-empty" class="crm-empty" hidden>No follow-up tasks match this filter.</div>
        </section>
        <div class="section-head"><div><h2>All relationships</h2><p id="crm-row-count">0 records</p></div><span class="section-meta">CRM · DIRECTORY</span></div>
        <div class="crm-table-wrap"><table class="crm-table"><thead><tr><th>Customer</th><th>Primary contact</th><th>Email</th><th>Status</th><th>Owner</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody id="crm-customer-rows"></tbody></table><div id="crm-empty" class="crm-empty" hidden>No customers match this search. Try another term or status.</div></div>
        <div id="crm-followups-root"></div>
      </div>
      <dialog class="crm-dialog" id="crm-add-dialog"><form id="crm-add-form" class="crm-form"><h3>Add a customer</h3><p>Saves to this browser only; nothing is sent to a server.</p><label>Customer or organization name<input name="name" required maxlength="80" autocomplete="organization"></label><label>Primary contact<input name="contact" required maxlength="80" autocomplete="name"></label><label>Email address<input name="email" type="email" required maxlength="120" autocomplete="email"></label><label>Phone (optional)<input name="phone" type="tel" maxlength="32" autocomplete="tel"></label><label>Relationship status<select name="status"><option>Lead</option><option>Active</option><option>Inactive</option></select></label><div class="crm-form-actions"><button type="button" class="crm-secondary" id="crm-cancel-add">Cancel</button><button type="submit" class="crm-primary">Add preview record</button></div></form></dialog>
      <dialog class="crm-dialog" id="crm-task-dialog"><form id="crm-task-form" class="crm-form"><h3>Create a follow-up</h3><p>Assign a next action to a customer. This task is saved in this browser only.</p><label>Customer<select name="customerId" required id="crm-task-customer"></select></label><label>Follow-up title<input name="title" required maxlength="100" placeholder="e.g. Confirm the proposal"></label><label>Owner<input name="owner" required maxlength="60" value="Unassigned"></label><label>Due date<input name="dueDate" type="date" required></label><div class="crm-form-actions"><button type="button" class="crm-secondary" id="crm-cancel-task">Cancel</button><button type="submit" class="crm-primary">Create preview task</button></div></form></dialog>
      <dialog class="crm-dialog" id="crm-detail-dialog"><button type="button" class="dialog-close" id="crm-close-detail" aria-label="Close customer details">×</button><p class="eyebrow">CUSTOMER PROFILE</p><h3 id="crm-detail-title">Customer</h3><p id="crm-detail-id"></p><div class="crm-detail-grid"><div class="crm-detail-item"><small>Primary contact</small><strong id="crm-detail-contact"></strong></div><div class="crm-detail-item"><small>Email</small><strong id="crm-detail-email"></strong></div><div class="crm-detail-item"><small>Phone</small><strong id="crm-detail-phone"></strong></div><div class="crm-detail-item"><small>Status</small><strong id="crm-detail-status"></strong></div><div class="crm-detail-item"><small>Record owner</small><strong id="crm-detail-owner"></strong></div><div class="crm-detail-item"><small>Last updated</small><strong id="crm-detail-updated"></strong></div></div><section class="crm-privacy-panel" aria-labelledby="crm-privacy-title"><p class="eyebrow">PRIVACY PREFERENCES</p><h4 id="crm-privacy-title">Communication preferences</h4><p class="crm-local-note">Session-only preview. “Granted” here is not legal consent evidence.</p><form id="crm-consent-form" class="crm-consent-form"><label>Email marketing<select id="crm-consent-email" name="emailMarketing"><option value="unknown">Not recorded</option><option value="granted">Granted · preview only</option><option value="withdrawn">Withdrawn · preview only</option></select></label><label>SMS marketing<select id="crm-consent-sms" name="smsMarketing"><option value="unknown">Not recorded</option><option value="granted">Granted · preview only</option><option value="withdrawn">Withdrawn · preview only</option></select></label><div id="crm-consent-updated" class="crm-local-note" role="status" aria-live="polite">No preview preference changes recorded.</div><div class="crm-form-actions"><button type="submit" class="crm-primary">Save preview preferences</button></div></form></section><section class="crm-profile-timeline"><p class="eyebrow">RELATIONSHIP HISTORY</p><h4>Interaction timeline</h4><p class="crm-local-note">Illustrative sample events · not an audit log</p><ol id="crm-detail-timeline" class="crm-timeline"></ol></section><button type="button" class="crm-secondary" id="crm-detail-done">Close profile</button></dialog>`;
    byId("crm-search").addEventListener("input",e=>{query=e.target.value.trim().toLowerCase();renderRows();});
    byId("crm-status").addEventListener("change",e=>{status=e.target.value;renderRows();});
    byId("crm-segment-bar").addEventListener("click",e=>{const button=e.target.closest("[data-crm-segment]");if(!button)return;segment=button.dataset.crmSegment;renderRows();});
    byId("crm-segment-add-rule").addEventListener("click",()=>{if(byId("crm-segment-rules").children.length>=5){toast("A segment can contain up to five rules.");return;}addSegmentRule();});
    byId("crm-custom-segment-form").addEventListener("submit",saveCustomSegment);
    byId("crm-custom-segment-list").addEventListener("click",event=>{
      const select=event.target.closest("[data-custom-segment]");if(select){segment=select.dataset.customSegment;renderRows();return;}
      const remove=event.target.closest("[data-remove-segment]");if(!remove)return;
      const previous=customSegments,previousSelection=segment;customSegments=customSegments.filter(item=>item.id!==remove.dataset.removeSegment);if(segment===remove.dataset.removeSegment)segment="all";
      if(!persistWorkspace("delete","customer-segment",remove.dataset.removeSegment)){customSegments=previous;segment=previousSelection;return;}renderRows();toast("Custom segment removed from this browser.");
    });
    addSegmentRule();
    byId("crm-add").addEventListener("click",openAddCustomer);
    byId("crm-export").addEventListener("click",()=>{
      const rows=visible();
      if(!rows.length){toast("No customer records match the current filters.");return;}
      if(!window.CLIENTFLOW_CRM_EXPORT){toast("CSV export is unavailable in this preview.");return;}
      const csv=window.CLIENTFLOW_CRM_EXPORT.toCSV(rows),blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),link=document.createElement("a");
      const date=new Date(),stamp=[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
      link.href=url;link.download="trtt-clientflow-customers-"+stamp+".csv";link.hidden=true;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      toast("Exported "+rows.length+" current preview record(s).");
    });
    byId("crm-backup").addEventListener("click",downloadBackup);
    byId("crm-import-trigger").addEventListener("click",()=>byId("crm-import-file").click());
    byId("crm-import-file").addEventListener("change",async event=>{
      const file=event.target.files&&event.target.files[0];
      if(!file)return;
      await importBackup(file);
      event.target.value="";
    });
    byId("crm-cancel-add").addEventListener("click",()=>byId("crm-add-dialog").close());
    byId("crm-add-form").addEventListener("submit",e=>{
      e.preventDefault();const form=e.currentTarget,values=new FormData(form);
      const name=String(values.get("name")||"").trim(),contact=String(values.get("contact")||"").trim(),email=String(values.get("email")||"").trim(),phone=String(values.get("phone")||"").trim();
      if(!name||!contact||!email){return;}
      if(!window.CLIENTFLOW_CRM_IDENTITY){toast("Customer validation is unavailable. No record was added.");return;}
      const duplicate=window.CLIENTFLOW_CRM_IDENTITY.findDuplicate(customers,{email,phone});
      if(duplicate){
        toast(duplicate.field==="email"?"A customer with this email already exists.":"A customer with this phone number already exists.");
        const field=byId("crm-add-form").elements[duplicate.field];
        if(field)field.focus();
        return;
      }
      let serial=1001,id;do{id="CF-"+String(serial++).padStart(4,"0");}while(customers.some(item=>item.id===id));
      const previousCustomers=customers,previousTimeline=sampleTimeline;
      const customer={id,name,contact,email,phone:phone||"Not provided",type:"Company",status:String(values.get("status")),owner:"Unassigned",updated:"Just now",communicationPreferences:window.CLIENTFLOW_CRM_CONSENT.createDefaults()};
      if(!commitWorkspaceMutation("create","customer",id,
        ()=>{customers=[customer,...customers];sampleTimeline={...sampleTimeline,[id]:[["Customer created","A customer record was added in this browser-local workspace."]]};},
        ()=>{customers=previousCustomers;sampleTimeline=previousTimeline;}
      ))return;
      form.reset();byId("crm-add-dialog").close();query="";status="All";segment="all";byId("crm-search").value="";byId("crm-status").value="All";renderRows();toast("Preview customer added in this session.");
    });
    byId("crm-consent-form").addEventListener("submit",e=>{
      e.preventDefault();
      const customer=customers.find(item=>item.id===activeCustomerId);if(!customer)return;
      const values=new FormData(e.currentTarget);
      const nextPreferences={
        emailMarketing:String(values.get("emailMarketing")||"unknown"),
        smsMarketing:String(values.get("smsMarketing")||"unknown")
      };
      const preview={...customer,communicationPreferences:{...customer.communicationPreferences}};
      const result=window.CLIENTFLOW_CRM_CONSENT.apply(preview,nextPreferences,new Date().toISOString());
      if(!result.changed){toast("No preference changes to save.");return;}
      const previousPreferences=customer.communicationPreferences,previousTimeline=sampleTimeline;
      const summary="Email marketing: "+result.preferences.emailMarketing+"; SMS marketing: "+result.preferences.smsMarketing+". Session-only preview; not consent evidence.";
      if(!commitWorkspaceMutation("update","communication-preferences",customer.id,
        ()=>{customer.communicationPreferences=result.preferences;sampleTimeline={...sampleTimeline,[customer.id]:[["Preview preferences updated",summary],...(sampleTimeline[customer.id]||[])].slice(0,20)};},
        ()=>{customer.communicationPreferences=previousPreferences;sampleTimeline=previousTimeline;}
      )){
        byId("crm-consent-email").value=previousPreferences.emailMarketing;
        byId("crm-consent-sms").value=previousPreferences.smsMarketing;
        showTimeline(customer.id);
        return;
      }
      byId("crm-consent-updated").textContent="Preview updated "+new Date(result.preferences.updatedAt).toLocaleString();
      showTimeline(customer.id);
      toast("Preferences saved in this browser.");
    });
    const opportunityCustomer=byId("crm-opportunity-customer");
    customers.forEach(customer=>{const option=el("option","",customer.name);option.value=customer.id;opportunityCustomer.append(option);});
    byId("crm-opportunity-form").addEventListener("submit",createOpportunity);
    byId("crm-opportunity-list").addEventListener("change",event=>{
      const select=event.target.closest("[data-opportunity-id]");if(!select)return;
      const item=opportunities.find(value=>value.id===select.dataset.opportunityId);if(!item)return;
      const previousStage=item.stage;item.stage=select.value;
      if(!persistWorkspace("update","opportunity",item.id)){item.stage=previousStage;select.value=previousStage;toast("Stage update was not saved.");return;}
      renderPipeline();
    });
    byId("crm-add-task").addEventListener("click",openAddTask);
    byId("crm-cancel-task").addEventListener("click",()=>byId("crm-task-dialog").close());
    byId("crm-task-form").addEventListener("submit",e=>{
      e.preventDefault();const values=new FormData(e.currentTarget),title=String(values.get("title")||"").trim(),owner=String(values.get("owner")||"").trim(),dueDate=String(values.get("dueDate")||"");
      if(!title||!owner||!dueDate||!customers.some(c=>c.id===values.get("customerId")))return;
      const taskId="CF-T-"+String(Date.now()),previousTasks=tasks;
      const task={id:taskId,customerId:String(values.get("customerId")),title,owner,dueAt:new Date(dueDate+"T23:59:59").toISOString(),status:"Open"};
      if(!commitWorkspaceMutation("create","follow-up",taskId,
        ()=>{tasks=[task,...tasks];},
        ()=>{tasks=previousTasks;}
      ))return;
      e.currentTarget.reset();byId("crm-task-dialog").close();renderTasks();toast("Follow-up saved in this browser.");
    });
    byId("crm-task-filter").addEventListener("change",e=>{taskFilter=e.target.value;renderTasks();});
    byId("crm-task-list").addEventListener("click",e=>{
      const button=e.target.closest("[data-task-action]");if(!button)return;
      const task=tasks.find(item=>item.id===button.dataset.taskId);if(!task||!ops.canComplete(task))return;
      let nextStatus="";
      if(button.dataset.taskAction==="start"&&task.status==="Open")nextStatus="In Progress";
      else if(button.dataset.taskAction==="done")nextStatus="Done";
      else if(button.dataset.taskAction==="cancel")nextStatus="Cancelled";
      if(!nextStatus)return;
      const previousStatus=task.status;
      if(!commitWorkspaceMutation("update","follow-up",task.id,
        ()=>{task.status=nextStatus;},
        ()=>{task.status=previousStatus;}
      )){
        renderTasks();
        return;
      }
      renderTasks();
    });
    byId("crm-customer-rows").addEventListener("click",e=>{const button=e.target.closest("[data-customer-id]");if(button)showDetail(button.dataset.customerId);});
    ["crm-close-detail","crm-detail-done"].forEach(id=>byId(id).addEventListener("click",()=>byId("crm-detail-dialog").close()));
    renderRows();
    if(window.ClientFlowFollowups)window.ClientFlowFollowups.mount(byId("crm-followups-root"),customers);
    renderRows();renderTasks();renderPipeline();
  }
  function recordInteraction(input){
    const customerId=String(input&&input.customerId||"");
    if(!customers.some(customer=>customer.id===customerId)||!window.CLIENTFLOW_CRM_INTERACTIONS)return false;
    const id="CF-INT-"+Date.now()+"-"+Math.random().toString(16).slice(2);
    const next=window.CLIENTFLOW_CRM_INTERACTIONS.addEvent(interactions,input,new Date().toISOString(),id);
    if(!next)return false;
    const previous=interactions;interactions=next;
    if(!persistWorkspace("create","interaction",id)){interactions=previous;return false;}
    return true;
  }
  function getInteractions(){return interactions.slice();}
  window.ClientFlowCRM={render,getDashboardSnapshot,openAddCustomer,openAddTask,recordInteraction,getInteractions};
})();