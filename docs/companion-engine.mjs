export const NS={pilot:"https://example.org/ontolex-morph-pilot#",e:"https://example.org/ontolex-morph-pilot/v25/",a:"https://example.org/ontolex-morph-pilot/v26/",v:"https://example.org/ontolex-morph-pilot/v27/",n:"https://example.org/ontolex-morph-pilot/v29/",h:"https://example.org/ontolex-morph-pilot/v30/",rdf:"http://www.w3.org/1999/02/22-rdf-syntax-ns#",dct:"http://purl.org/dc/terms/",xsd:"http://www.w3.org/2001/XMLSchema#"};
const u=(prefix,local)=>NS[prefix]+local;
export async function sha256(bytes){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(n=>n.toString(16).padStart(2,"0")).join("");}
export function normalize(rows){return rows.map(r=>JSON.stringify(r.map(x=>x==null?"":String(x)))).sort();}
export function sameRows(a,b){return JSON.stringify(normalize(a))===JSON.stringify(normalize(b));}
export function executeQuery(store,query){
  const text=store.query(query,{results_format:"application/sparql-results+json"});
  if(typeof text==="boolean")return {columns:["boolean"],rows:[[String(text)]],terms:[],type:"ask"};
  const j=JSON.parse(typeof text==="string"?text:new TextDecoder().decode(text));
  if(typeof j.boolean==="boolean")return {columns:["boolean"],rows:[[String(j.boolean)]],terms:[],type:"ask"};
  if(!j.head||!Array.isArray(j.head.vars)||!Array.isArray(j.results?.bindings))throw Error("Use a SPARQL SELECT or ASK query.");
  const columns=j.head.vars,terms=j.results.bindings.map(row=>columns.map(c=>row[c]||null));
  return {columns,terms,rows:terms.map(row=>row.map(x=>x?.value??"")),type:"select"};
}
export function compareTask(task,ref,q,c){return {id:task.id,group:task.group,question:task.question,qualified:sameRows(q.rows,ref.expected)?"MATCH":"MISMATCH",coarse:task.coarse_supported?(sameRows(c.rows,ref.expected)?"MATCH":"MISMATCH"):"NOT_SUPPORTED",reference_rows:ref.expected.length,qualified_rows:q.rows.length,coarse_rows:c.rows.length};}
export async function loadGraph(ox,bytes,metadata){
  const hash=await sha256(bytes);if(hash!==metadata.public_projection_sha256)throw Error("Graph SHA-256 mismatch: "+hash);
  const graph=new ox.Store();graph.load(new Uint8Array(bytes),{format:"text/turtle"});
  const count=Number(executeQuery(graph,"SELECT (COUNT(*) AS ?n) WHERE {?s ?p ?o}").rows[0][0]);
  if(count!==metadata.public_projection_triples)throw Error("Unexpected graph size: "+count);return {graph,hash,count};
}
export async function buildCoarse(ox,graph){
  // Faithful port of scripts/reproduce.py::coarse_projection at release v1.0.
  const wl=[[u("v","ObservedTargetAudit"),["targetLemma","baseLemma","formalRuleMatch","matchesRule","exportRows","hasReport","candidate"].map(p=>u("v",p))],[u("v","SourceReport"),[u("v","sourceName"),u("dct","source")]],[u("e","Candidate"),["lemma","family","formallyGenerated"].map(p=>u("e",p))],[u("e","SurfaceMatch"),["candidate","document","surface"].map(p=>u("e",p))],[u("e","Document"),["textId","period"].map(p=>u("e",p))]];
  const out=new ox.Store(),type=ox.namedNode(u("rdf","type")),remap=new Map();
  for(const [cls,props] of wl)for(const tq of graph.match(null,type,ox.namedNode(cls),null)){
    const s=tq.subject;if(cls===u("e","SurfaceMatch")&&!remap.has(s.value))remap.set(s.value,ox.namedNode("urn:coarse:surface:"+await sha256(new TextEncoder().encode(s.value))));
    const dest=remap.get(s.value)||s;out.add(ox.quad(dest,type,tq.object,tq.graph));
    for(const p of props)for(const q of graph.match(s,ox.namedNode(p),null,null))out.add(ox.quad(dest,q.predicate,q.object,q.graph));
  }return out;
}
export function candidates(graph){
  const q="PREFIX e: <"+NS.e+"> PREFIX v: <"+NS.v+"> SELECT ?candidate ?family ?lemma ?generated ?audit ?base ?profile ?rule ?rows WHERE { ?candidate a e:Candidate ; e:family ?family ; e:lemma ?lemma . OPTIONAL {?candidate e:formallyGenerated ?generated} OPTIONAL {?audit a v:ObservedTargetAudit ; v:candidate ?candidate . OPTIONAL {?audit v:baseLemma ?base} OPTIONAL {?audit v:originReportProfile ?profile} OPTIONAL {?audit v:matchesRule ?rule} OPTIONAL {?audit v:exportRows ?rows} } }";
  const values=executeQuery(graph,q).rows.map(r=>({iri:r[0],family:r[1],lemma:r[2],generated:["true","1"].includes(r[3]),audit:r[4],base:r[5],profile:r[6],rule:r[7],rows:r[8],observed:!!r[4]}));
  const bases=new Map(values.filter(c=>c.base).map(c=>[c.family,c.base]));
  return [...new Map(values.map(c=>[c.iri,{...c,base:c.base||bases.get(c.family)||c.family.split("-").pop()}])).values()].sort((a,b)=>a.base.localeCompare(b.base)||a.lemma.localeCompare(b.lemma));
}
function term(t){return {type:t.termType==="NamedNode"?"uri":t.termType==="BlankNode"?"bnode":t.termType==="Literal"?"literal":t.termType,value:t.value,language:t.language||"",datatype:t.datatype?.value||""};}
// Index the resources that the public projection can actually describe.
// A referenced family/rule has meaningful incoming relations, even if its own
// ontology description is absent. Class names and arbitrary vocabulary IRIs
// must not become dead local links. Only source-attribution URLs are external links.
export function navigationIndex(g){
  const records=new Set(),references=new Set(),sources=new Set();
  for(const q of g.match()){
    if(q.subject.termType==="NamedNode")records.add(q.subject.value);
    else if(q.subject.termType==="BlankNode")records.add("_:"+q.subject.value);
    if(q.object.termType!=="NamedNode")continue;
    const value=q.object.value;
    if(q.predicate.value===NS.dct+"source"&&/^https?:\/\//i.test(value)&&!value.startsWith("https://example.org/"))sources.add(value);
    if(value.startsWith(NS.pilot)&&/^(base-F\d+|R_[A-Z0-9_]+)$/.test(value.slice(NS.pilot.length)))references.add(value);
  }
  for(const iri of records)references.delete(iri);
  return {records:[...records],references:[...references],sources:[...sources]};
}
export function neighbourhood(ox,g,iri){
  const node=iri.startsWith("_:")?ox.blankNode(iri.slice(2)):ox.namedNode(iri);
  return {iri,edges:[...g.match(node,null,null,null).map(q=>({dir:"out",predicate:q.predicate.value,term:term(q.object)})),...g.match(null,null,node,null).map(q=>({dir:"in",predicate:q.predicate.value,term:term(q.subject)}))].sort((a,b)=>a.dir.localeCompare(b.dir)||a.predicate.localeCompare(b.predicate)||a.term.value.localeCompare(b.term.value))};
}
function objects(ox,g,s,p){if(!s)return [];return g.match(ox.namedNode(s),ox.namedNode(p),null,null).map(q=>q.object.value);}
function first(ox,g,s,p){return objects(ox,g,s,p)[0]??"";}
function subjects(ox,g,p,o){return [...new Set(g.match(null,ox.namedNode(p),ox.namedNode(o),null).map(q=>q.subject.value))];}
export function evidence(ox,g,iri){
  const get=(s,p)=>first(ox,g,s,p),typed=(s,cls)=>g.match(ox.namedNode(s),ox.namedNode(u("rdf","type")),ox.namedNode(cls),null).length>0;
  const audits=subjects(ox,g,u("v","candidate"),iri);
  const reports=[...new Set(audits.flatMap(a=>objects(ox,g,a,u("v","hasReport"))))].map(r=>({iri:r,source:get(r,u("v","sourceName")),url:get(r,u("dct","source")),role:get(r,u("v","role")),scope:get(r,u("v","scope")),origin:get(r,u("v","originClass")),related:get(r,u("v","relatedLexeme")),language:get(r,u("v","language")),dating:get(r,u("v","reportedDating")),verification:get(r,u("v","verification"))}));
  const positions=subjects(ox,g,u("e","candidate"),iri).filter(s=>typed(s,u("e","SurfaceMatch"))).map(s=>{const doc=get(s,u("e","document"));return {iri:s,doc,docId:get(doc,u("e","textId")),period:get(doc,u("e","period")),surface:get(s,u("e","surface")),offset:get(s,u("e","offset")),status:get(s,u("e","temporalStatus")),excluded:get(s,u("e","excludedPeriodV")),version:get(s,u("e","version"))};});
  const aligns=subjects(ox,g,u("a","candidate"),iri).filter(s=>typed(s,u("a","ConcordanceAlignment"))).map(s=>({iri:s,file:get(s,u("a","file")),row:get(s,u("a","row")),status:get(s,u("a","status")),strong:get(s,u("a","strongBilateral")),verdict:get(s,u("a","verdict")),positions:objects(ox,g,s,u("a","possibleSurfaceMatch"))}));
  return {reports,positions,aligns,audits};
}
export const LAB_ALIGNMENT=NS.a+"kwic/data_zione.csv/23781",LAB_POSITIONS=[NS.e+"occurrence/GIU5_COSTITUZ00/54649",NS.e+"occurrence/GIU5_COSTITUZ00/59532"];
export const LAB_QUERY="PREFIX a: <"+NS.a+">\nPREFIX e: <"+NS.e+">\nSELECT ?this WHERE {\n  VALUES ?this { <"+LAB_ALIGNMENT+"> }\n  ?this a:verdict \"ALL_TOP_CANDIDATES_EXCLUDED\" ;\n        a:strongBilateral ?strong .\n  FILTER (!?strong || EXISTS {\n    ?this a:possibleSurfaceMatch ?p .\n    FILTER NOT EXISTS { ?p e:excludedPeriodV true }\n  })\n}";
export function evaluateLab(ox,graph,mutation){
  if(!["baseline","remove","weak"].includes(mutation))throw Error("Unknown mutation");
  const clone=new ox.Store(graph.match()),a=LAB_ALIGNMENT;
  if(mutation==="remove")clone.update("DELETE DATA { <"+LAB_POSITIONS[1]+"> <"+u("e","excludedPeriodV")+"> true }");
  if(mutation==="weak")clone.update("DELETE DATA { <"+a+"> <"+u("a","strongBilateral")+"> true }; INSERT DATA { <"+a+"> <"+u("a","strongBilateral")+"> false }");
  const related=objects(ox,clone,a,u("a","possibleSurfaceMatch")),verdict=first(ox,clone,a,u("a","verdict")),strong=first(ox,clone,a,u("a","strongBilateral"));
  if(related.length!==2||verdict!=="ALL_TOP_CANDIDATES_EXCLUDED")throw Error("Demonstration record not found in experimental dataset (v30)");
  const result=executeQuery(clone,LAB_QUERY);return {query:LAB_QUERY,mutation,verdict,strong,positions:related.map(p=>({iri:p,offset:first(ox,clone,p,u("e","offset")),explicit:objects(ox,clone,p,u("e","excludedPeriodV")).some(x=>["true","1"].includes(x))})),violations:result.rows.length,focus:result.rows.map(x=>x[0])};
}