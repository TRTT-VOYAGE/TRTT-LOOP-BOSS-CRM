(()=> {
  const pad=n=>String(n).padStart(2,"0");
  const localDate=(offset=0)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());};
  const seed=[
    {id:"FU-2001",customerId:"CF-1002",title:"Send introductory proposal",owner:"Sales Team",dueDate:localDate(-1),priority:"High",status:"Open"},
    {id:"FU-2002",customerId:"CF-1001",title:"Confirm next-quarter requirements",owner:"A. Taher",dueDate:localDate(0),priority:"Medium",status:"In Progress"},
    {id:"FU-2003",customerId:"CF-1005",title:"Schedule discovery call",owner:"A. Taher",dueDate:localDate(1),priority:"High",status:"Open"},
    {id:"FU-2004",customerId:"CF-1003",title:"Share account update",owner:"Sales Team",dueDate:localDate(2),priority:"Low",status:"Done"},
    {id:"FU-2005",customerId:"CF-1006",title:"Review renewal needs",owner:"Sales Team",dueDate:localDate(-2),priority:"Medium",status:"Cancelled"}
  ];
  let tasks=seed.map(task=>({...task})),filter="Open";
  const terminal=new Set(["Done","Cancelled"]);
  const allowed={"Open":["In Progress","Cancelled"],"In Progress":["Done","Cancelled"],"Done":[],"Cancelled":[]};
  const isValidDate=value=>{
    if(typeof value!=="string"||!/^\\d{4}-\\d{2}-\\d{2}$/.test(value))return false;
    const [year,month,day]=value.split("-").map(Number),date=new Date(Date.UTC(year,month-1,day));
    return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day;
  };
  window.CLIENTFLOW_FOLLOWUP_IS_VALID_DATE=isValidDate;
  window.CLIENTFLOW_FOLLOWUP_IS_OVERDUE=(task,today)=>Boolean(task&&!terminal.has(task.status)&&isValidDate(task.dueDate)&&isValidDate(today)&&task.dueDate<today);
  window.CLIENTFLOW_FOLLOWUP_FILTER=(items,view,today)=>items.filter(task=>{
    if(view==="Open")return !terminal.has(task.status);
    if(view==="Overdue")return window.CLIENTFLOW_FOLLOWUP_IS_OVERDUE(task,today);
    if(view==="Completed")return task.status==="Done";
    if(view==="Cancelled")return task.status==="Cancelled";
    return true;
  });
  window.CLIENTFLOW_FOLLOWUP_TRANSITION=(task,next)=>allowed[task.status]?.includes(next)?{...task,status:next}:null;
  const node=(tag,cls,value)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=value;return el;};
  const formatDate=value=>{const [y,m,d]=value.split("-").map(Number);return new Intl.DateTimeFormat(undefined,{day:"numeric",month:"short",year:"numeric"}).format(new Date(y,m-1,d,12));};
  function mount(root,customers){
    if(!root)return;
    root.innerHTML="<section class='followup-panel' aria-labelledby='followup-title'><div class='followup-heading'><div><p class='eyebrow'>RELATIONSHIP OPERATIONS</p><h2 id='followup-title'>Follow-up command queue</h2><p>Keep the next customer action visible, owned and accountable.</p></div><button class='crm-primary' id='followup-add' type='button'>＋ New follow-up</button></div><div class='followup-notice'><span>◇</span><span>Session-only preview. These tasks are fictional and are not reminders, notifications or persisted business records.</span></div><div class='followup-filters' role='group' aria-label='Filter follow-up tasks'><button type='button' data-followup-filter='Open' aria-pressed='true'>Open</button><button type='button' data-followup-filter='Overdue' aria-pressed='false'>Overdue</button><button type='button' data-followup-filter='Completed' aria-pressed='false'>Completed</button><button type='button' data-followup-filter='Cancelled' aria-pressed='false'>Cancelled</button><button type='button' data-followup-filter='All' aria-pressed='false'>All</button></div><div class='followup-summary' aria-live='polite'><span id='followup-count'>0 tasks</span><span id='followup-overdue-count'>0 overdue</span></div><div id='followup-list' class='followup-list'></div><dialog class='crm-dialog' id='followup-dialog'><form id='followup-form' class='crm-form'><h3>Create a follow-up</h3><p>Creates a temporary task in this browser session only.</p><label>Action title<input name='title' required maxlength='100' placeholder='e.g. Call customer about renewal'></label><label>Customer<select name='customerId' required></select></label><label>Owner<input name='owner' required maxlength='60' value='Unassigned'></label><label>Due date<input name='dueDate' type='date' required></label><label>Priority<select name='priority'><option>Medium</option><option>High</option><option>Low</option></select></label><div class='crm-form-actions'><button type='button' class='crm-secondary' id='followup-cancel'>Cancel</button><button type='submit' class='crm-primary'>Create task</button></div></form></dialog></section>";
    const list=root.querySelector("#followup-list"),dialog=root.querySelector("#followup-dialog"),form=root.querySelector("#followup-form");
    const today=()=>localDate(0),customerName=id=>customers.find(c=>c.id===id)?.name||"Unlinked customer";
    function render(){
      const now=today(),shown=window.CLIENTFLOW_FOLLOWUP_FILTER(tasks,filter,now);list.replaceChildren();
      shown.forEach(task=>{
        const card=node("article","followup-card "+(window.CLIENTFLOW_FOLLOWUP_IS_OVERDUE(task,now)?"is-overdue":""));
        const main=node("div","followup-main"),meta=node("div","followup-meta");
        main.append(node("strong","followup-task-title",task.title),node("span","followup-customer",customerName(task.customerId)),meta);
        meta.append(node("span","","Due "+formatDate(task.dueDate)),node("span","","Owner: "+task.owner),node("span","followup-priority "+task.priority.toLowerCase(),task.priority+" priority"));
        const state=node("span","followup-state "+task.status.toLowerCase().replace(/\s+/g,"-"),task.status),actions=node("div","followup-actions");
        if(task.status==="Open"){const b=node("button","crm-secondary","Start");b.type="button";b.dataset.followupId=task.id;b.dataset.nextStatus="In Progress";actions.append(b);}
        if(task.status==="In Progress"){const b=node("button","crm-primary","Complete");b.type="button";b.dataset.followupId=task.id;b.dataset.nextStatus="Done";actions.append(b);}
        if(!terminal.has(task.status)){const b=node("button","followup-cancel","Cancel");b.type="button";b.dataset.followupId=task.id;b.dataset.nextStatus="Cancelled";actions.append(b);}
        card.append(main,state,actions);list.append(card);
      });
      if(!shown.length)list.append(node("p","followup-empty","No tasks in this view."));
      root.querySelector("#followup-count").textContent=shown.length+" of "+tasks.length+" tasks";
      root.querySelector("#followup-overdue-count").textContent=tasks.filter(t=>window.CLIENTFLOW_FOLLOWUP_IS_OVERDUE(t,now)).length+" overdue";
      root.querySelectorAll("[data-followup-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.followupFilter===filter)));
    }
    root.querySelectorAll("[data-followup-filter]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.followupFilter;render();}));
    list.addEventListener("click",event=>{
      const b=event.target.closest("[data-followup-id]");if(!b)return;
      const i=tasks.findIndex(t=>t.id===b.dataset.followupId);if(i<0)return;
      const changed=window.CLIENTFLOW_FOLLOWUP_TRANSITION(tasks[i],b.dataset.nextStatus);if(!changed)return;
      tasks[i]=changed;render();
    });
    root.querySelector("#followup-add").addEventListener("click",()=>{
      const select=form.elements.customerId;select.replaceChildren();
      customers.forEach(c=>{const option=node("option","",c.name);option.value=c.id;select.append(option);});
      form.elements.dueDate.value=localDate(1);dialog.showModal();form.elements.title.focus();
    });
    root.querySelector("#followup-cancel").addEventListener("click",()=>dialog.close());
    form.addEventListener("submit",event=>{
      event.preventDefault();const values=new FormData(form),title=String(values.get("title")||"").trim(),owner=String(values.get("owner")||"").trim(),dueDate=String(values.get("dueDate")||"");
      if(!title||!owner||!isValidDate(dueDate)||!customers.some(c=>c.id===values.get("customerId")))return;
      tasks.unshift({id:"FU-"+(2001+tasks.length),customerId:String(values.get("customerId")),title,owner,dueDate,priority:String(values.get("priority")),status:"Open"});
      form.reset();dialog.close();filter="Open";render();
    });
    render();
  }
  window.ClientFlowFollowups={mount};
})();