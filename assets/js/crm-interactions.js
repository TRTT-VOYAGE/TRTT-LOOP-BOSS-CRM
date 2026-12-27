(()=> {
 const TYPES=Object.freeze(["Call","Email","Meeting","Note"]);
 function createEvent(input,occurredAt,id){
  if(!input||typeof input!=="object")return null;
  const customerId=String(input.customerId||"").trim(),type=String(input.type||""),summary=String(input.summary||"").trim(),eventId=String(id||"").trim(),timestamp=new Date(occurredAt);
  if(!customerId||customerId.length>64||!TYPES.includes(type))return null;
  if(!summary||summary.length>1200||!eventId||eventId.length>100||!Number.isFinite(timestamp.getTime()))return null;
  return {id:eventId,customerId,type,summary,occurredAt:timestamp.toISOString()};
 }
 function forCustomer(events,customerId){
  return (Array.isArray(events)?events:[])
   .map(event=>event&&createEvent(event,event.occurredAt,event.id))
   .filter(event=>event&&event.customerId===customerId)
   .sort((a,b)=>Date.parse(b.occurredAt)-Date.parse(a.occurredAt));
 }
 function addEvent(events,input,occurredAt,id){
  const current=Array.isArray(events)?events:[],event=createEvent(input,occurredAt,id);
  if(!event||current.some(item=>item&&item.id===event.id))return null;
  return [event,...current];
 }
 window.CLIENTFLOW_CRM_INTERACTIONS={TYPES,createEvent,forCustomer,addEvent};

 function activeCustomerId(){
  const node=document.getElementById("crm-detail-id"),match=node&&node.textContent.match(/^([A-Z0-9-]+)/);
  return match?match[1]:"";
 }
 function renderEvents(){
  const root=document.getElementById("crm-session-interaction-list");if(!root)return;
  root.replaceChildren();
  const api=window.ClientFlowCRM,rows=forCustomer(api&&api.getInteractions?api.getInteractions():[],activeCustomerId());
  if(!rows.length){const empty=document.createElement("li");empty.className="crm-interaction-empty";empty.textContent="No saved interactions for this customer yet.";root.append(empty);return;}
  rows.forEach(event=>{
   const item=document.createElement("li"),heading=document.createElement("div"),type=document.createElement("strong"),date=document.createElement("time"),summary=document.createElement("p");
   item.className="crm-interaction-item";heading.className="crm-interaction-heading";type.textContent=event.type;date.dateTime=event.occurredAt;
   date.textContent=new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short"}).format(new Date(event.occurredAt));
   summary.textContent=event.summary;heading.append(type,date);item.append(heading,summary);root.append(item);
  });
 }
 function installProfileLog(){
  const dialog=document.getElementById("crm-detail-dialog"),timeline=document.querySelector("#crm-detail-dialog .crm-profile-timeline");
  if(!dialog||!timeline||dialog.querySelector("#crm-session-interaction-log"))return;
  const section=document.createElement("section");section.id="crm-session-interaction-log";section.className="crm-interaction-log";section.setAttribute("aria-labelledby","crm-session-interaction-title");
  section.innerHTML='<p class="eyebrow">RELATIONSHIP HISTORY</p><h4 id="crm-session-interaction-title">Log a customer interaction</h4><p class="crm-local-note">Interactions are saved in this browser and included in JSON backups. They are not synced to a server. Do not enter passwords, payment details or sensitive personal information.</p><form id="crm-session-interaction-form" class="crm-interaction-form"><label>Interaction type<select name="type" required><option value="Call">Call</option><option value="Email">Email</option><option value="Meeting">Meeting</option><option value="Note">Note</option></select></label><label>What happened?<textarea name="summary" required maxlength="1200" rows="3" placeholder="Add a concise relationship note…"></textarea></label><div class="crm-form-actions"><button type="submit" class="crm-primary">＋ Save interaction</button></div><p id="crm-session-interaction-status" class="crm-local-note" role="status" aria-live="polite"></p></form><ol id="crm-session-interaction-list" class="crm-interaction-list"></ol>';
  timeline.insertAdjacentElement("afterend",section);
  section.querySelector("form").addEventListener("submit",event=>{
   event.preventDefault();const form=event.currentTarget,values=new FormData(form),customerId=activeCustomerId();
   const input={customerId,type:String(values.get("type")||""),summary:String(values.get("summary")||"")},status=section.querySelector("#crm-session-interaction-status"),api=window.ClientFlowCRM;
   if(!api||!api.recordInteraction||!api.recordInteraction(input)){status.textContent="Interaction could not be saved. Check the customer and browser storage, then try again.";return;}
   form.elements.summary.value="";status.textContent="Interaction saved in this browser. Export a JSON backup to keep a separate copy.";renderEvents();
  });
  renderEvents();
 }
 const originalRender=window.ClientFlowCRM&&window.ClientFlowCRM.render;
 if(typeof originalRender==="function")window.ClientFlowCRM.render=function(){const result=originalRender.apply(this,arguments);installProfileLog();return result;};
 document.addEventListener("click",event=>{if(event.target.closest&&event.target.closest("#crm-customer-rows [data-customer-id]"))renderEvents();});
})();
