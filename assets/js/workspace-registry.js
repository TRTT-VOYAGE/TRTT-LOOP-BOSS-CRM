(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CLIENTFLOW_WORKSPACES=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const workspaces=Object.freeze([
    Object.freeze({id:"command",label:"Diamond HQ",product:"TRTT CLIENTFLOW",route:"overview",status:"READY",description:"Command overview and priorities"}),
    Object.freeze({id:"crm",label:"ClientFlow CRM",product:"CUSTOMER RELATIONSHIPS",route:"crm",status:"PREVIEW",description:"Customer directory and relationship operations"}),
    Object.freeze({id:"erp",label:"Enterprise ERP",product:"OPERATIONS",route:"erp",status:"PREVIEW",description:"Local inventory movement ledger preview"}),
    Object.freeze({id:"invoice",label:"Smart Invoice",product:"BILLING",route:"invoice",status:"PREVIEW",description:"Local invoice calculations and printable drafts"})
  ]);
  const byId=id=>workspaces.find(item=>item.id===id)||null;
  const byRoute=route=>workspaces.find(item=>item.route===route)||null;
  function selectable(item){return !!item&&item.status!=="PLANNED";}
  return Object.freeze({all:()=>workspaces.slice(),get:byId,forRoute:byRoute,canOpen:selectable});
});
