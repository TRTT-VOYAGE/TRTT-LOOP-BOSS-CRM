(()=>{
  const $=s=>document.querySelector(s);
  const navRoot=$("#primary-nav"),sidebar=$("#sidebar"),scrim=$("#mobile-scrim"),search=$("#global-search"),toast=$("#toast");
  const workspaceButton=$("#workspace-switcher"),workspaceMenu=$("#workspace-menu");
  const workspaceRegistry=window.CLIENTFLOW_WORKSPACES;
  let toastTimer;
  function notify(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2400)}
  function navigate(id){
    document.documentElement.dataset.route=id;
    const route=window.CLIENTFLOW_ROUTES[id];
    if(!route){notify("This destination is not available yet.");return}
    syncWorkspace(id);
    document.querySelectorAll(".nav-link,.nav-child").forEach(el=>{el.classList.toggle("active",el.dataset.route===id);if(el.dataset.route===id)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current")});
    $("#page-crumb").textContent=route.label;
    const crmView=$("#crm-workspace-view"),invoiceView=$("#invoice-workspace-view"),erpView=$("#erp-workspace-view"),commandCenter=$("#command-center");
    if(id==="overview"&&window.ClientFlowDashboard)window.ClientFlowDashboard.render();
    const inCrm=id==="crm",inInvoice=id==="invoice",inErp=id==="erp";
    Array.from($("#page-content").children).forEach(child=>{
      if(child===crmView)child.hidden=!inCrm;
      else if(child===invoiceView)child.hidden=!inInvoice;
      else if(child===erpView)child.hidden=!inErp;
      else if(child===commandCenter)child.hidden=inCrm||inInvoice||inErp;
    });
    if(inCrm&&window.ClientFlowCRM)window.ClientFlowCRM.render();
    if(inInvoice&&window.ClientFlowInvoice)window.ClientFlowInvoice.render();
    if(inErp&&window.ClientFlowERP)window.ClientFlowERP.render();
    if(window.ClientFlowDashboard)window.ClientFlowDashboard.recordActivity(route.label,"Opened "+route.label+" from the command navigation.");
    if(id!=="overview"&&id!=="crm"&&id!=="invoice"&&id!=="erp")notify(route.label+" workspace is not implemented yet.");
    sidebar.classList.remove("open");scrim.classList.remove("show");scrim.setAttribute("aria-hidden","true");$("#mobile-menu").setAttribute("aria-expanded","false");
    $("#page-content").focus();
  }
  window.CLIENTFLOW_NAVIGATE=navigate;
  function syncWorkspace(route){
    if(!workspaceRegistry)return;
    const workspace=workspaceRegistry.forRoute(route)||workspaceRegistry.get("command");
    $("#workspace-current-label").textContent=workspace.label;
    $("#workspace-product-label").textContent=workspace.product;
    workspaceButton.dataset.workspace=workspace.id;
  }
  function renderWorkspaces(){
    if(!workspaceRegistry||!workspaceMenu)return;
    workspaceMenu.replaceChildren();
    workspaceRegistry.all().forEach(workspace=>{
      const button=document.createElement("button");
      button.type="button";button.className="workspace-option";button.setAttribute("role","menuitem");
      button.dataset.workspace=workspace.id;
      const copy=document.createElement("span");copy.className="workspace-option-copy";
      const title=document.createElement("strong");title.textContent=workspace.label;
      const description=document.createElement("small");description.textContent=workspace.description;
      copy.append(title,description);
      const status=document.createElement("span");status.className="workspace-status";status.textContent=workspace.status;
      button.append(copy,status);
      if(!workspaceRegistry.canOpen(workspace)){button.disabled=true;button.setAttribute("aria-disabled","true");button.title="This workspace is planned and is not available yet."}
      button.addEventListener("click",()=>{workspaceMenu.hidden=true;workspaceButton.setAttribute("aria-expanded","false");navigate(workspace.route)});
      workspaceMenu.append(button);
    });
    syncWorkspace(document.documentElement.dataset.route||"overview");
  }
  function closeWorkspaceMenu(){workspaceMenu.hidden=true;workspaceButton.setAttribute("aria-expanded","false")}
  workspaceButton.addEventListener("click",()=>{const open=workspaceMenu.hidden;workspaceMenu.hidden=!open;workspaceButton.setAttribute("aria-expanded",String(open));if(open)workspaceMenu.querySelector("button:not(:disabled)")?.focus()});
  workspaceMenu.addEventListener("keydown",event=>{if(event.key==="Escape"){closeWorkspaceMenu();workspaceButton.focus()}});
  document.addEventListener("click",event=>{if(!event.target.closest(".workspace-switch-wrap"))closeWorkspaceMenu()});
  function renderNav(){
    navRoot.innerHTML=window.CLIENTFLOW_NAV.map(item=>{
      if(item.type==="group")return '<div class="nav-group"><button type="button" class="nav-parent" aria-expanded="false" aria-controls="children-'+item.id+'"><span class="nav-icon">'+item.icon+'</span><span class="nav-label">'+item.label+'</span><span class="nav-chevron">⌄</span></button><div class="nav-children" id="children-'+item.id+'" hidden>'+item.children.map(child=>'<button type="button" class="nav-child" data-route="'+child.id+'" title="'+(child.hint||child.label)+'">'+child.label+'</button>').join("")+'</div></div>';
      return '<button type="button" class="nav-link '+(item.id==="overview"?"active":"")+'" data-route="'+item.id+'" '+(item.id==="overview"?'aria-current="page"':"")+'><span class="nav-icon">'+item.icon+'</span><span class="nav-label">'+item.label+'</span></button>';
    }).join("");
  }
  renderNav();renderWorkspaces();window.ClientFlowDashboard.render();
  navRoot.addEventListener("click",e=>{
    const parent=e.target.closest(".nav-parent");
    if(parent){const expanded=parent.getAttribute("aria-expanded")==="true";parent.setAttribute("aria-expanded",String(!expanded));$("#"+parent.getAttribute("aria-controls")).hidden=expanded;return}
    const link=e.target.closest("[data-route]");if(link)navigate(link.dataset.route);
  });
  document.addEventListener("click",e=>{const target=e.target.closest("[data-route]");if(target&&!navRoot.contains(target))navigate(target.dataset.route)});
  document.addEventListener("clientflow:command",e=>navigate(e.detail.route));
  document.addEventListener("keydown",e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();if(window.ClientFlowPalette)window.ClientFlowPalette.open()}
    if(e.key==="/"&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();search.focus()}
    if(e.key==="Escape"&&sidebar.classList.contains("open"))$("#mobile-menu").click()
  });
  function filterNavigation(){
    const q=search.value.trim();
    const filtered=window.CLIENTFLOW_FILTER_NAV(q,window.CLIENTFLOW_NAV);
    filtered.forEach(item=>{
      if(!window.CLIENTFLOW_NAV.some(nav=>nav.id===item.id&&nav.type==="group")){
        const link=navRoot.querySelector('.nav-link[data-route="'+item.id+'"]');
        if(link)link.hidden=!item.visible;
        return;
      }
      const groupChildren=navRoot.querySelector('.nav-children[id="children-'+item.id+'"]');
      const group=groupChildren&&groupChildren.parentElement;
      if(!group)return;
      const parent=group.querySelector(".nav-parent"),children=group.querySelector(".nav-children");
      group.hidden=!item.visible;
      group.querySelectorAll(".nav-child").forEach(link=>{link.hidden=!item.visibleChildren.includes(link.dataset.route)});
      if(item.expanded){parent.dataset.searchExpanded="true";parent.setAttribute("aria-expanded","true");children.hidden=false}
      else if(parent.dataset.searchExpanded==="true"){parent.dataset.searchExpanded="";parent.setAttribute("aria-expanded","false");children.hidden=true}
    });
    if(q&&!filtered.some(item=>item.visible))notify("No matching destination found.");
  }
  search.addEventListener("input",filterNavigation);
  search.addEventListener("keydown",e=>{if(e.key==="Escape"){search.value="";filterNavigation();search.blur()}});
  navRoot.addEventListener("click",e=>{const parent=e.target.closest(".nav-parent");if(parent&&search.value.trim())parent.dataset.searchExpanded=""});
  $("#mobile-menu").addEventListener("click",()=>{const open=sidebar.classList.toggle("open");scrim.classList.toggle("show",open);scrim.setAttribute("aria-hidden",String(!open));$("#mobile-menu").setAttribute("aria-expanded",String(open));if(open)navRoot.querySelector("button:not([hidden])")?.focus()});
  scrim.addEventListener("click",()=>{sidebar.classList.remove("open");scrim.classList.remove("show");scrim.setAttribute("aria-hidden","true");$("#mobile-menu").setAttribute("aria-expanded","false");$("#mobile-menu").focus()});
  $("#help-button").addEventListener("click",()=>notify("Help center is not configured yet."));
  $("#profile-button").addEventListener("click",()=>notify("Owner workspace · local session · authentication not connected."));
})();
