import {loadGraph,loadReduced,nativeNavigation,navigationIndex,neighbourhood,executeQuery,compareTask,evaluateLab} from "./companion-engine.mjs";
let ox,qualified,coarse;
async function loadOxigraph(){
  const sources=[new URL("./vendor/oxigraph/web.js",import.meta.url).href,"https://cdn.jsdelivr.net/npm/oxigraph@0.5.11/web.js","https://unpkg.com/oxigraph@0.5.11/web.js"];
  let errors=[];for(const source of sources)try{const m=await import(source);await m.default();return {mod:m,source};}catch(e){errors.push(String(e.message||e));}
  throw Error("Oxigraph WASM could not be loaded. Check access to the pinned CDN or use the local vendor option. "+errors.join(" | "));
}
self.onmessage=async({data:m})=>{
  const emit=(type,value)=>self.postMessage({id:m.id,type,value});
  try{
    if(m.action==="init"){const mod=await loadOxigraph();ox=mod.mod;const response=await fetch("./companion-data/graphs/standards-v30.ttl",{cache:"no-cache"});if(!response.ok)throw Error("Turtle file: HTTP "+response.status);const r=await loadGraph(ox,await response.arrayBuffer(),m.metadata);qualified=r.graph;const reducedResponse=await fetch('./companion-data/graphs/reduced.ttl',{cache:'no-cache'});if(!reducedResponse.ok)throw Error('Reduced graph: HTTP '+reducedResponse.status);coarse=await loadReduced(ox,await reducedResponse.arrayBuffer(),m.metadata);emit("result",{hash:r.hash,count:r.count,coarseCount:Number(executeQuery(coarse,"SELECT (COUNT(*) AS ?n) WHERE {?s ?p ?o}").rows[0][0]),index:nativeNavigation(ox,qualified).candidates(),navigation:navigationIndex(qualified),engine:mod.source});return;}
    if(!qualified||!coarse)throw Error("RDF engine not ready");
    if(m.action==="query"){if(!["qualified","coarse"].includes(m.dataset))throw Error("Unknown dataset");emit("result",executeQuery(m.dataset==="coarse"?coarse:qualified,m.query));}
    else if(m.action==="node")emit("result",neighbourhood(ox,qualified,m.iri));
    else if(m.action==="evidence")emit("result",nativeNavigation(ox,qualified).evidence(m.iri));
    else if(m.action==="lab")emit("result",evaluateLab(ox,qualified,m.mutation));
    else if(m.action==="replay"){const rows=[];for(const task of m.tasks){let item;try{item=compareTask(task,m.references[task.id],executeQuery(qualified,task.sparql),executeQuery(coarse,task.sparql));}catch(e){item={id:task.id,group:task.group,question:task.question,qualified:"ERROR",coarse:task.coarse_supported?"ERROR":"NOT_SUPPORTED",reference_rows:m.references[task.id]?.expected?.length,error:String(e.message||e)};}rows.push(item);emit("progress",{item,index:rows.length,total:m.tasks.length});}emit("result",rows);}
    else throw Error("Unknown operation");
  }catch(e){emit("error",String(e.message||e));}
};