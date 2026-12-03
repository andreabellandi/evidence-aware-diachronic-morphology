import {sameRows,NS} from "./companion-engine.mjs";
const $=id=>document.getElementById(id);
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e;};
const put=(target,...children)=>target.replaceChildren(...children);
const btn=(text,action,cls)=>{const e=mk("button",text,cls);e.type="button";e.onclick=action;return e;};
const safeURL=x=>{try{const u=new URL(x);return ["https:","http:"].includes(u.protocol)?u.href:null;}catch{return null;}};
const link=(text,url)=>{const safe=safeURL(url);if(!safe)return mk("span",text,"plain-term");const a=mk("a",text+" ↗","external-source");a.href=safe;a.target="_blank";a.rel="noopener noreferrer";a.title="Open external source: "+safe;return a;};
const local=x=>{if(!x)return "—";const known=Object.entries(NS).sort((a,b)=>b[1].length-a[1].length).find(([p,v])=>x.startsWith(v));return known?known[0]+":"+x.slice(known[1].length):x;};
const val=x=>x==null||x===""?"—":String(x);
const tag=(t,k="")=>mk("span",t,"tag "+k);
const stat=(l,v)=>{const d=mk("div");d.append(mk("strong",val(v)),mk("span",l));return d;};
const status=(id,t,k="")=>{$(id).textContent=t;$(id).className="result "+k;};
const err=e=>String(e?.message||e);
function table(container,headers,rows,empty="No rows."){
  if(!rows.length){put(container,mk("p",empty,"muted"));return;}
  const t=mk("table"),head=mk("thead"),tr=mk("tr");for(const h of headers){const th=mk("th",h);th.scope="col";tr.append(th);}head.append(tr);t.append(head);
  const b=mk("tbody");for(const row of rows){const r=mk("tr");for(const v of row){const d=mk("td");if(v instanceof Node)d.append(v);else d.textContent=val(v);const content=d.textContent||"";if(content.length>120&&/\s/.test(content)&&!/^https?:\/\//.test(content))d.classList.add("prose-cell");r.append(d);}b.append(r);}t.append(b);container.tabIndex=0;container.setAttribute("role","region");container.setAttribute("aria-label","Results table; scroll horizontally to see all columns");put(container,t);
}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=mk("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function csv(headers,rows){return [headers,...rows].map(r=>r.map(x=>'"'+String(x??"").replaceAll('"','""')+'"').join(",")).join("\r\n")+"\r\n";}
async function json(path){const r=await fetch("./companion-data/"+path,{cache:"no-cache"});if(!r.ok)throw Error(path+": HTTP "+r.status);return r.json();}
const S={tasks:[],refs:{},metadata:null,index:[],ready:false,busy:false,selected:null,history:[],current:null,last:null,batch:[],worker:null,pending:new Map(),seq:0,generation:0,wantedLemma:null,wantedTask:null,records:new Set(),references:new Set(),sources:new Set(),inspectSequence:0};
function controls(){for(const id of ["run","replay","validate","inspect","copy"])$(id).disabled=!S.ready||S.busy;$("cancel").hidden=!S.busy;$("restart").hidden=S.ready||S.busy;}
function busy(v){S.busy=v;controls();}
function stop(reason){S.worker?.terminate();S.worker=null;for(const p of S.pending.values())p.reject(Error(reason));S.pending.clear();S.ready=false;S.busy=false;controls();}
function rpc(action,params={},progress=null,ms=45000){
  if(!S.worker)return Promise.reject(Error("Engine not available"));
  return new Promise((resolve,reject)=>{const id=++S.seq,timer=setTimeout(()=>{if(!S.pending.has(id))return;S.pending.delete(id);reject(Error("Operation timed out. Restart the engine."));stop("Engine timeout");$("runtime").textContent="Engine stopped after timeout; restart to continue.";},ms);S.pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);},progress});S.worker.postMessage({id,action,...params});});
}
async function start(){
  if(!S.metadata)return;stop("Engine restarted");const gen=++S.generation;$("runtime").textContent="Loading and verifying both standards-based RDF projections…";$("runtime").className="";$("restart").hidden=true;
  try{
    const w=new Worker("./companion-worker.mjs",{type:"module"});S.worker=w;
    w.onmessage=({data:m})=>{if(gen!==S.generation)return;const p=S.pending.get(m.id);if(!p)return;if(m.type==="progress"){p.progress?.(m.value);return;}S.pending.delete(m.id);if(m.type==="error")p.reject(Error(m.value));else p.resolve(m.value);};
    w.onerror=e=>{if(gen!==S.generation)return;stop(e.message||"Web worker failed");$("runtime").textContent="Local engine failed; archived reference remains available.";};
    const r=await rpc("init",{metadata:S.metadata},null,90000);if(gen!==S.generation)return;S.ready=true;S.index=r.index;S.records=new Set(r.navigation.records);S.references=new Set(r.navigation.references);S.sources=new Set(r.navigation.sources);
    $("runtime").textContent="Ready · SHA-256 verified · "+r.count.toLocaleString("en")+" RDF triples · "+r.coarseCount.toLocaleString("en")+" reduced triples";
    $("hash").textContent="Verified SHA-256: "+r.hash+" · Oxigraph 0.5.11 · "+r.count+" qualified triples; "+r.coarseCount+" reduced triples.";
    controls();renderCandidates();const target=S.wantedLemma||S.selected?.lemma||"navigazione";S.wantedLemma=null;const c=S.index.find(c=>c.lemma===target)||S.index[0];if(c)choose(c);
  }catch(e){if(gen!==S.generation)return;stop("Initialization failed");$("runtime").textContent="Live engine unavailable: "+err(e);$("hash").textContent="Runtime graph not verified. Archived reference results remain available.";}
}
function route(){const n=location.hash.slice(1).split("?")[0],page=["home","explore","sparql","integrity","namespaces","data"].includes(n)?n:"home";document.querySelectorAll(".page").forEach(s=>s.hidden=s.id!==page);document.querySelectorAll("nav a").forEach(a=>a.getAttribute("href")==="#"+page?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));window.scrollTo(0,0);}
window.addEventListener("hashchange",route);window.addEventListener("popstate",route);
function go(page){if(location.hash!=="#"+page){history.pushState(null,"","#"+page);route();}else if($(page).hidden)route();}
function openTask(id){S.wantedTask=id;go("sparql");if(S.tasks.length){$("task").value=id;selectTask();S.wantedTask=null;}}
function openLemma(l){S.wantedLemma=l;go("explore");$("search").value=l;renderCandidates();const c=S.index.find(c=>c.lemma===l);if(c&&S.ready){S.wantedLemma=null;choose(c);}}
document.querySelectorAll("[data-query]").forEach(b=>b.onclick=()=>openTask(b.dataset.query));document.querySelectorAll("[data-lemma]").forEach(b=>b.onclick=()=>openLemma(b.dataset.lemma));
function renderCandidates(){
  const key=$("search").value.trim().toLowerCase(),kind=$("kind").value;
  const cs=S.index.filter(c=>(!key||[c.base,c.lemma,c.family].some(v=>v.toLowerCase().includes(key)))&&(kind==="all"||(kind==="observed"&&c.observed)||(kind==="unobserved"&&!c.observed)));
  if(!S.ready){$("candidate-count").textContent="Waiting for live RDF engine.";return;}
  $("candidate-count").textContent=cs.length+" of "+S.index.length+" candidates · "+new Set(cs.map(x=>x.family)).size+" families";
  let family="",nodes=[];for(const c of cs){if(c.family!==family){family=c.family;nodes.push(mk("div",c.base+" · "+local(c.family),"family"));}const b=btn(c.lemma,()=>choose(c),"candidate");b.setAttribute("aria-pressed",String(S.selected?.iri===c.iri));b.append(tag(c.observed?"observed":"not observed",c.observed?"good":""));nodes.push(b);}if(!nodes.length)nodes=[mk("p","No candidates match.","muted")];put($("candidates"),...nodes);
}
$("search").oninput=renderCandidates;$("kind").onchange=renderCandidates;
function canInspect(iri){return S.records.has(iri)||S.references.has(iri);}
function plainTerm(iri,label){const x=mk("span",label||local(iri),"plain-term");x.title=iri;return x;}
function nodeLink(iri,label,forceButton=false){
  if(!canInspect(iri))return S.sources.has(iri)?link(label||local(iri),iri):plainTerm(iri,label);
  const x=btn(label||local(iri),()=>{go("explore");inspect(iri,false,true);},forceButton?"":"linklike");x.title="Inspect RDF resource: "+iri;return x;
}
function termView(t){if(!t)return "—";if(["uri","bnode"].includes(t.type)){const d=mk("div",null,"iri"),iri=t.type==="bnode"?"_:"+t.value:t.value;d.append(nodeLink(iri,local(iri)));return d;}const d=mk("div",t.value);if(t.language||t["xml:lang"]||t.datatype)d.append(mk("small"," "+(t.language||t["xml:lang"]?"@"+(t.language||t["xml:lang"]):local(t.datatype)),"muted"));return d;}
async function choose(c){
  S.selected=c;S.history=[];renderCandidates();const header=mk("div",null,"sectionhead"),h=mk("div");h.append(mk("p","LEXICAL CANDIDATE","eyebrow"),mk("h2",c.lemma),mk("p","Base: "+c.base+" · "+local(c.family),"muted"));header.append(h,tag(c.observed?"Observed in experimental dataset (v30)":"Not observed in experimental dataset (v30)",c.observed?"good":""));
  const summary=mk("div",null,"statline");summary.append(stat("Formal generation",c.generated?"Generated":"Not generated / control"),stat("Export rows",c.rows),stat("Reported origin profile",c.profile||"Not audited"),stat("Matching rule",local(c.rule)));
  const actions=mk("div",null,"actions");actions.append(nodeLink(c.iri,"Inspect candidate RDF",true));if(c.audit&&canInspect(c.audit))actions.append(nodeLink(c.audit,"Inspect target audit",true));const area=mk("div");area.append(mk("p","Loading source and documentary records…","muted"));put($("candidate-detail"),header,summary,actions,area);
  if(!S.ready)return;inspect(c.iri,true,false);
  try{const e=await rpc("evidence",{iri:c.iri});if(S.selected?.iri!==c.iri)return;
    const r=mk("div",null,"tablewrap"),p=mk("div",null,"tablewrap"),a=mk("div",null,"tablewrap");
    table(r,["Source","Role / scope","Origin class","Reported lexeme / dating","Verification","RDF"],e.reports.map(x=>[x.url&&S.sources.has(x.url)?link(x.source||x.url,x.url):x.source||x.url,[x.role,x.scope].filter(Boolean).join(" · "),x.origin,[x.related,x.language,x.dating].filter(Boolean).join(" · "),x.verification,nodeLink(x.iri,"Inspect")]),"No source report retained.");
    table(p,["Source member","Period","Surface","Offset","Temporal status","Version / excluded","RDF"],e.positions.map(x=>[x.doc?nodeLink(x.doc,x.docId||local(x.doc)):x.docId,x.period,x.surface,x.offset,x.status,[x.version,x.excluded?"excluded="+x.excluded:""].filter(Boolean).join(" · "),nodeLink(x.iri,"Inspect")]),"No physical surface position in the public projection.");
    table(a,["Export","Row","Alignment","Strong context","Verdict","Possible positions","RDF"],e.aligns.map(x=>[x.file,x.row,x.status,x.strong,x.verdict,x.positions.length,nodeLink(x.iri,"Inspect")]),"No alignment record in the public projection.");
    put(area,mk("h3","Source-reported genealogy ("+e.reports.length+")"),r,mk("h3","Physical surface matches ("+e.positions.length+")"),p,mk("h3","Concordance alignments ("+e.aligns.length+")"),a,mk("p","Missing evidence is not evidence of historical absence; an observed candidate is not an authenticated lexical sense.","muted small"));
  }catch(e){put(area,mk("p",err(e),"bad"));}
}
const prefixAliases={...NS,dcterms:NS.dct};
function expandIri(value){
  const s=String(value??"").trim().replace(/^<([^>]+)>$/,"$1"),m=s.match(/^([A-Za-z][A-Za-z0-9_-]*):(.*)$/);
  if(m&&Object.hasOwn(prefixAliases,m[1]))return prefixAliases[m[1]]+m[2];
  return s;
}
function revealInspector(){
  go("explore");
  const panel=$("rdf-inspector"),heading=$("inspector-heading");
  panel.scrollIntoView({block:"start",behavior:"auto"});
  heading.focus({preventScroll:true});
}
function inspectorStatus(message,loading=false){$("focus-label").textContent=message;$("focus-label").className="muted small iri"+(loading?" loading":"");}
async function inspect(value,reset=false,reveal=true){
  if(reveal)revealInspector();
  if(!S.ready){inspectorStatus("The RDF engine is not ready. Check the status at the top of the page.");return;}
  const iri=expandIri(value),sequence=++S.inspectSequence;
  if(!iri||!canInspect(iri)){
    inspectorStatus(iri?"No navigable resource with this IRI in the public graph. Vocabulary terms without records are not local links.":"Enter an RDF resource IRI or compact prefix such as e:…");
    $("focus-iri").textContent=iri;put($("graph"));put($("triples"),mk("p","No resource record to inspect.","muted"));return;
  }
  if(reset)S.history=[];else if(S.current&&S.current!==iri)S.history.push(S.current);
  S.current=iri;$("iri").value=iri;$("back").disabled=!S.history.length;
  $("focus-iri").textContent=iri;inspectorStatus("Loading "+local(iri)+"…",true);put($("graph"),mk("p","Loading RDF statements…","muted"));put($("triples"));
  try{
    const r=await rpc("node",{iri});if(sequence!==S.inspectSequence)return;
    const incoming=r.edges.filter(e=>e.dir==="in").length,outgoing=r.edges.length-incoming;
    inspectorStatus(local(iri)+" · "+outgoing+" outgoing / "+incoming+" incoming statements"+(!outgoing?" · Referenced resource: full definition not included in the public projection.":""));
    const side=(dir,title)=>{
      const box=mk("div",null,"side"),edges=r.edges.filter(e=>e.dir===dir&&["uri","bnode"].includes(e.term.type));
      box.append(mk("small",title,"eyebrow"));
      for(const e of edges.slice(0,12)){
        const d=mk("div",null,"edge"),n=e.term.type==="bnode"?"_:"+e.term.value:e.term.value;
        d.append(nodeLink(n,local(n),true),mk("small",local(e.predicate)));box.append(d);
      }
      if(edges.length>12)box.append(mk("small","+"+(edges.length-12)+" more in property table","muted"));
      if(!edges.length)box.append(mk("small","No resource edges","muted"));return box;
    };
    const focus=mk("div",null,"focus");focus.append(mk("small","FOCUS RESOURCE"),mk("div",local(iri)));
    put($("graph"),side("in","Incoming →"),focus,side("out","→ Outgoing"));
    // Predicates are RDF vocabulary terms, not resource-navigation controls.
    table($("triples"),["Direction","Predicate","RDF value"],r.edges.map(e=>[e.dir==="in"?"Incoming":"Outgoing",plainTerm(e.predicate),termView(e.term)]),"No triples involving this resource in the public projection.");
  }catch(e){if(sequence!==S.inspectSequence)return;inspectorStatus("Could not inspect "+local(iri)+": "+err(e));put($("graph"));put($("triples"),mk("p",err(e),"bad"));}
}
$("back").onclick=()=>{const p=S.history.pop();if(p){S.current=null;inspect(p,false,true);}};
$("inspect").onclick=()=>inspect($("iri").value,false,true);
$("iri").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();inspect(e.target.value,false,true);}};
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("iri").value);inspectorStatus("IRI copied.");}catch{$("iri").select();inspectorStatus("Clipboard unavailable; select and copy the IRI manually.");}};
const selectedTask=()=>S.tasks.find(t=>t.id===$("task").value);
function refColumns(t){const n=S.refs[t.id]?.expected?.[0]?.length??0,m=t.sparql.match(/\bSELECT\s+(?:DISTINCT\s+|REDUCED\s+)?([\s\S]*?)\s+WHERE\b/i);if(m){const p=m[1].replace(/\([^()]*\([^()]*\)[^()]*\s+AS\s+(\?\w+)\s*\)/gi," $1 ").replace(/\([^()]*\s+AS\s+(\?\w+)\s*\)/gi," $1 ");const c=[...p.matchAll(/\?(\w+)/g)].map(x=>x[1]);if(!n||c.length===n)return c;}return Array.from({length:n},(_,i)=>"column "+(i+1));}
function selectTask(){const t=selectedTask();if(!t)return;$("query").value=t.sparql;$("task-info").textContent=t.group+" · "+t.question.replace(/frozen sample/gi,"experimental dataset (v30)").replace(/frozen exports/gi,"selected experimental exports");$("query-state").textContent="Native benchmark query";$("basis").textContent=t.documentary_basis||"";$("sql").textContent=t.sql||"";table($("reference"),refColumns(t),S.refs[t.id].expected,"Archived reference: zero rows.");$("coarse-note").textContent=t.coarse_supported?"This question is supported by the deliberately reduced representation.":"This question is NOT_SUPPORTED by the reduced representation. A missing result there is not a false historical answer.";S.last=null;$("csv").disabled=true;put($("query-results"));status("query-status","Archived reference available. Run to compute a new answer.");}
$("task").onchange=selectTask;$("reset").onclick=selectTask;$("query").oninput=()=>{$("query-state").textContent=$("query").value.trim()===selectedTask()?.sparql.trim()?"Native benchmark query":"Custom / edited query";};$("download-query").onclick=()=>download((selectedTask()?.id||"custom")+".rq",$("query").value,"application/sparql-query");
$("dataset").onchange=()=>{S.last=null;$("csv").disabled=true;put($("query-results"));status("query-status","Dataset changed. Run to compute a new answer.");};
$("run").onclick=async()=>{if(!S.ready||S.busy)return;const t=selectedTask(),query=$("query").value,dataset=$("dataset").value,original=query.trim()===t?.sparql.trim();if(!query.trim()){status("query-status","Enter a SELECT or ASK query.","warn");return;}busy(true);status("query-status","Executing on "+dataset+" graph…");put($("query-results"));S.last=null;$("csv").disabled=true;
  try{const start=performance.now(),r=await rpc("query",{query,dataset},null,30000);S.last={...r,id:original?t.id:"custom",dataset};const verdict=original?(dataset==="coarse"&&!t.coarse_supported?"NOT_SUPPORTED":sameRows(r.rows,S.refs[t.id].expected)?"MATCH":"MISMATCH"):"CUSTOM QUERY";status("query-status",verdict+" · "+r.rows.length+" result rows · "+Math.round(performance.now()-start)+" ms"+(r.rows.length>500?" · showing first 500; CSV contains all rows.":""),verdict==="MATCH"?"good":verdict==="MISMATCH"?"bad":verdict==="NOT_SUPPORTED"?"warn":"");table($("query-results"),r.columns,r.type==="ask"?r.rows:r.terms.slice(0,500).map(row=>row.map(termView)),"Query returned zero rows.");$("csv").disabled=false;}catch(e){status("query-status",err(e),"bad");}finally{busy(false);}
};
$("csv").onclick=()=>{if(S.last)download(S.last.id+"-"+S.last.dataset+".csv",csv(S.last.columns,S.last.rows),"text/csv;charset=utf-8");};
function showReplay(rows){const b=x=>tag(x,x==="MATCH"?"good":x==="NOT_SUPPORTED"?"warn":"bad");table($("replay-results"),["Question","Group","Qualified","Reduced","Reference rows","Details"],rows.map(r=>[btn(r.id,()=>openTask(r.id),"linklike"),r.group,b(r.qualified),b(r.coarse),r.reference_rows,r.error||r.question.replace(/frozen sample/gi,"experimental dataset (v30)").replace(/frozen exports/gi,"selected experimental exports")]));}
$("replay").onclick=async()=>{if(!S.ready||S.busy)return;busy(true);S.batch=[];$("replay-csv").disabled=true;$("progress").hidden=false;$("progress").value=0;status("replay-status","Replaying the released tasks…");put($("replay-results"));try{S.batch=await rpc("replay",{tasks:S.tasks,references:S.refs},p=>{S.batch.push(p.item);$("progress").value=p.index;status("replay-status","Computed "+p.index+" / "+p.total+" competency questions.");showReplay(S.batch);},120000);showReplay(S.batch);const q=S.batch.filter(r=>r.qualified==="MATCH").length,c=S.batch.filter(r=>r.coarse==="MATCH").length,u=S.batch.filter(r=>r.coarse==="NOT_SUPPORTED").length;status("replay-status",q+"/"+S.batch.length+" qualified matches · "+c+" reduced matches · "+u+" unsupported reduced tasks.",q===26&&c===8&&u===18?"good":"warn");$("replay-csv").disabled=false;}catch(e){status("replay-status",err(e),"bad");}finally{busy(false);}};
$("replay-csv").onclick=()=>download("browser-replay.csv",csv(["id","group","qualified","coarse","reference_rows","qualified_rows","coarse_rows","error"],S.batch.map(r=>[r.id,r.group,r.qualified,r.coarse,r.reference_rows,r.qualified_rows,r.coarse_rows,r.error])),"text/csv;charset=utf-8");
$("validate").onclick=async()=>{if(!S.ready||S.busy)return;busy(true);status("lab-status","Evaluating selected constraint on a temporary copy…");put($("lab-evidence"));try{const r=await rpc("lab",{mutation:$("mutation").value});$("lab-code").textContent=r.query;status("lab-status",r.violations===0?"No violation of the selected SPARQL condition.":"Violation detected at the alignment focus node.",r.violations===0?"good":"bad");const t=mk("div",null,"tablewrap");table(t,["Retained offset","Explicit exclusion"],r.positions.map(p=>[p.offset,tag(p.explicit?"true":"missing",p.explicit?"good":"bad")]));put($("lab-evidence"),mk("p","Stored verdict: "+r.verdict+" · Strong bilateral context: "+r.strong),t,mk("p",r.focus.length?"Focus: "+r.focus.join(", "):"No violating focus node.","iri small"));}catch(e){status("lab-status",err(e),"bad");}finally{busy(false);}};
function showValidation(v){
  const p=v.public,i=v.integral;
  $("validation-summary").textContent=p.shacl_expected_met+"/"+p.shacl_cases+" public SHACL outcomes; "+i.global_native_passed+"/"+i.global_native_constraints+" integral global SPARQL checks; "+i.negative_native_passed+"/"+i.negative_cases+" native mutation detections; "+i.negative_pyshacl_passed+"/"+i.negative_cases+" targeted pySHACL mutation detections. No global double SHACL validation.";
  table($("validation-cases"),["Public test","Conforms","Violations","Expected outcome"],[
    ["Baseline",tag("true","good"),0,"PASS"],
    ["Missing review method",tag("false","warn"),1,"PASS"],
    ["Unsupported human verification",tag("false","warn"),2,"PASS"],
    ["Missing Morph replacement",tag("false","warn"),1,"PASS"],
    ["Missing source regex",tag("false","warn"),1,"PASS"]
  ]);
}
$("restart").onclick=start;$("cancel").onclick=()=>{status("query-status","Live operation cancelled.","warn");status("replay-status","Live operation cancelled.","warn");start();};
async function init(){route();controls();try{const [tasks,refs,metadata,v]=await Promise.all([json("queries/tasks.json"),json("results/reference_answers.json"),json("release.json"),json("validation/standards-validation-summary.json")]);S.tasks=tasks;S.refs=refs;S.metadata=metadata;if(tasks.length!==26||!tasks.every(t=>Array.isArray(refs[t.id]?.expected)))throw Error("Incomplete released benchmark metadata");for(const t of tasks){const o=mk("option",t.id+" — "+t.question.replace(/frozen sample/gi,"experimental dataset (v30)").replace(/frozen exports/gi,"selected experimental exports"));o.value=t.id;$("task").append(o);}$("task").value=S.wantedTask||"Q23";selectTask();showValidation(v);start();}catch(e){$("runtime").textContent="Release assets could not be loaded: "+err(e)+". Use the GitHub release links under Data & citation.";}}
init();