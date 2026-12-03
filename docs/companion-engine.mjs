export const NS={"id":"https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/mapped-v30/","code":"https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/code/","pilot":"https://example.org/ontolex-morph-pilot#","e":"https://example.org/ontolex-morph-pilot/v25/","a":"https://example.org/ontolex-morph-pilot/v26/","v":"https://example.org/ontolex-morph-pilot/v27/","n":"https://example.org/ontolex-morph-pilot/v29/","h":"https://example.org/ontolex-morph-pilot/v30/","rdf":"http://www.w3.org/1999/02/22-rdf-syntax-ns#","rdfs":"http://www.w3.org/2000/01/rdf-schema#","owl":"http://www.w3.org/2002/07/owl#","xsd":"http://www.w3.org/2001/XMLSchema#","dct":"http://purl.org/dc/terms/","dc":"http://purl.org/dc/elements/1.1/","prov":"http://www.w3.org/ns/prov#","oa":"http://www.w3.org/ns/oa#","skos":"http://www.w3.org/2004/02/skos/core#","spdx":"http://spdx.org/rdf/terms#","time":"http://www.w3.org/2006/time#","ontolex":"http://www.w3.org/ns/lemon/ontolex#","morph":"http://www.w3.org/ns/lemon/morph#","frac":"http://www.w3.org/ns/lemon/frac#","ety":"http://lari-datasets.ilc.cnr.it/lemonEty#","vartrans":"http://www.w3.org/ns/lemon/vartrans#","dqv":"http://www.w3.org/ns/dqv#"};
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
export async function loadReduced(ox,bytes,metadata){
  return (await loadGraph(ox,bytes,{public_projection_sha256:metadata.reduced_projection_sha256,public_projection_triples:metadata.reduced_projection_triples})).graph;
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
// Navigate standard RDF paths; legacy IRIs are retained as instance identifiers only.
export function nativeNavigation(ox,g){
  const N=NS, u=(p,k)=>N[p]+k;
  const all=(s,p)=>s?g.match(ox.namedNode(s),ox.namedNode(p),null,null).map(q=>q.object.value):[];
  const one=(s,p)=>all(s,p)[0]??"";
  const subjects=(p,o)=>o?[...new Set(g.match(null,ox.namedNode(p),ox.namedNode(o),null).map(q=>q.subject.value))]:[];
  const record=k=>subjects(u('dct','type'),u('code','record/'+k));
  const typed=(s,k)=>all(s,u('dct','type')).includes(u('code','record/'+k));
  const part=(s,group,k)=>all(s,u('dct','hasPart')).find(x=>all(x,u('dct','type')).includes(u('code',group+'/'+k)))||"";
  const field=(s,k)=>one(part(s,'field',k),u('rdf','value'));
  const members=(s,k)=>all(part(s,'record',k),u('prov','hadMember'));
  const ann=s=>subjects(u('oa','hasTarget'),s).filter(a=>all(a,u('rdf','type')).includes(u('oa','Annotation')));
  const body=(s,k)=>ann(s).filter(a=>all(a,u('dct','type')).includes(u('code','assessment/'+k))).flatMap(a=>all(a,u('oa','hasBody')))[0]||"";
  const flag=(s,k)=>one(body(s,k),u('rdf','value'));
  const code=(s,k)=>ann(s).flatMap(a=>all(a,u('oa','hasBody'))).filter(b=>all(b,u('skos','inScheme')).includes(u('code','scheme/'+k))).map(b=>one(b,u('skos','notation')))[0]||"";
  const usage=(s,k)=>all(one(s,u('prov','wasGeneratedBy')),u('prov','qualifiedUsage')).filter(a=>all(a,u('prov','hadRole')).includes(u('code','role/'+k))).map(a=>one(a,u('prov','entity')))[0]||"";
  const metricNode=(s,k)=>all(s,u('dqv','hasQualityMeasurement')).find(x=>all(x,u('dqv','isMeasurementOf')).includes(u('code','metric/'+k)))||"";
  const metric=(s,k)=>one(metricNode(s,k),u('dqv','value'));
  const associated=(s,k)=>subjects(u('dct','subject'),s).filter(x=>typed(x,k));
  const candidates=()=>record('Candidate').map(iri=>{
    const family=usage(iri,'ExperimentalFamilyBase'), audit=associated(iri,'ObservedTargetAudit')[0]||"";
    return {iri,family,lemma:one(iri,u('rdf','value')),generated:['true','1'].includes(flag(iri,'FormallyGenerated')),audit,base:one(one(family,u('ontolex','canonicalForm')),u('ontolex','writtenRep')),profile:code(audit,'OriginReportProfile'),rule:usage(audit,'MatchedDerivationRule'),rows:field(audit,'ExportRowCount'),observed:!!audit};
  }).sort((a,b)=>a.base.localeCompare(b.base)||a.lemma.localeCompare(b.lemma));
  const evidence=iri=>{
    const audits=associated(iri,'ObservedTargetAudit');
    const reports=[...new Set(audits.flatMap(a=>members(a,'SourceReportCollection')))].map(r=>{const url=one(r,u('dct','source')),expr=part(r,'record','ReportedExpression');return {iri:r,url,source:one(one(url,u('dct','isPartOf')),u('dct','title')),role:code(r,'ReportRole'),scope:field(r,'ReportedScope'),origin:code(r,'ReportedOrigin'),related:one(expr,u('rdf','value')),language:one(expr,u('dc','language')),dating:field(r,'ReportedDating'),verification:code(r,'VerificationStatus')};});
    const positions=associated(iri,'PhysicalSurfaceMatch').map(s=>{const doc=one(s,u('oa','hasSource'));return {iri:s,doc,docId:one(doc,u('dct','identifier')),period:code(doc,'CataloguePeriod'),surface:one(s,u('rdf','value')),offset:field(s,'RawSourceOffset'),status:code(s,'TemporalStatus'),excluded:flag(s,'PeriodVExclusion'),version:code(s,'DocumentVersionStatus')};});
    const aligns=associated(iri,'ConcordanceAlignment').map(s=>{const row=all(s,u('prov','wasDerivedFrom')).find(x=>typed(x,'ConcordanceExportRow'))||"";return {iri:s,file:one(one(row,u('dct','isPartOf')),u('dct','identifier')),row:one(row,u('dct','identifier')),status:code(s,'AlignmentStatus'),strong:metric(s,'StrongBilateralContext'),verdict:code(s,'AdmissibilityVerdict'),positions:members(s,'RetainedPositions')};});
    return {reports,positions,aligns,audits};
  };
  return {candidates,evidence,body,flag,code,metric,metricNode,members,field};
}
export const LAB_ALIGNMENT=NS.a+"kwic/data_zione.csv/23781",LAB_POSITIONS=[NS.e+"occurrence/GIU5_COSTITUZ00/54649",NS.e+"occurrence/GIU5_COSTITUZ00/59532"];
export const LAB_QUERY="PREFIX dct: <http://purl.org/dc/terms/>\nPREFIX oa: <http://www.w3.org/ns/oa#>\nPREFIX skos: <http://www.w3.org/2004/02/skos/core#>\nPREFIX prov: <http://www.w3.org/ns/prov#>\nPREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>\nPREFIX dqv: <http://www.w3.org/ns/dqv#>\nSELECT DISTINCT ?this WHERE {\n VALUES ?this { <https://example.org/ontolex-morph-pilot/v26/kwic/data_zione.csv/23781> }\n ?verdict a oa:Annotation ; oa:hasTarget ?this ; oa:hasBody <https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/code/value/AdmissibilityVerdict/ALL_TOP_CANDIDATES_EXCLUDED> .\n FILTER (NOT EXISTS {\n   ?this dqv:hasQualityMeasurement ?m .\n   ?m dqv:isMeasurementOf <https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/code/metric/StrongBilateralContext> ; dqv:value true .\n } || EXISTS {\n   ?this dct:hasPart ?collection .\n   ?collection dct:type <https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/code/record/RetainedPositions> ; prov:hadMember ?p .\n   FILTER NOT EXISTS {\n     ?a a oa:Annotation ; oa:hasTarget ?p ; dct:type <https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/code/assessment/PeriodVExclusion> ; oa:hasBody ?b .\n     ?b rdf:value true .\n   }\n })\n}";
export function evaluateLab(ox,graph,mutation){
  if(!['baseline','remove','weak'].includes(mutation))throw Error('Unknown mutation');
  const clone=new ox.Store(graph.match()),a=LAB_ALIGNMENT,n=nativeNavigation(ox,clone);
  if(mutation==='remove'){const body=n.body(LAB_POSITIONS[1],'PeriodVExclusion');if(!body)throw Error('Exclusion body missing');clone.update("DELETE DATA { <"+body+"> <"+NS.rdf+"value> true }");}
  if(mutation==='weak'){const m=n.metricNode(a,'StrongBilateralContext');if(!m)throw Error('Metric missing');clone.update("DELETE DATA { <"+m+"> <"+NS.dqv+"value> true }; INSERT DATA { <"+m+"> <"+NS.dqv+"value> false }");}
  const related=n.members(a,'RetainedPositions'),verdict=n.code(a,'AdmissibilityVerdict'),strong=n.metric(a,'StrongBilateralContext');
  if(related.length!==2||verdict!=='ALL_TOP_CANDIDATES_EXCLUDED')throw Error('Demonstration alignment missing');
  const result=executeQuery(clone,LAB_QUERY);return {query:LAB_QUERY,mutation,verdict,strong,positions:related.map(p=>({iri:p,offset:n.field(p,'RawSourceOffset'),explicit:['true','1'].includes(n.flag(p,'PeriodVExclusion'))})),violations:result.rows.length,focus:result.rows.map(x=>x[0])};
}
