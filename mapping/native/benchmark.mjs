// Native SPARQL benchmark and deterministic conjunctive-pattern regression.
export function makeBenchmark(mapping){
 const ns=mapping.namespaces, I=x=>"<"+x+">", X=x=>x.startsWith("?")||x.startsWith("<")||x.startsWith('"')?x:I(ns[x.split(":")[0]]+x.slice(x.indexOf(":")+1)), L=x=>typeof x==="boolean"?JSON.stringify(String(x))+"^^"+X("xsd:boolean"):typeof x==="number"?JSON.stringify(String(x))+"^^"+X("xsd:integer"):JSON.stringify(x), C=(kind,key)=>X("code:"+kind+"/"+key);
 const codes=Object.fromEntries(mapping.classes.map(c=>[c.old,c.kind])), props=Object.fromEntries(mapping.properties.map(p=>[p.old,p]));
 let counter=0;
 const V=()=>"?_p"+(++counter), T=(s,p,o)=>[s,X(p),o], type=(s,k)=>T(s,"dct:type",C("record",k)), A=(s,k)=>type(s,codes[k]), chain=(s,ps,o)=>ps.map((p,i)=>{const end=i===ps.length-1?o:V();const t=T(s,p,end);s=end;return t});
 const part=(s,kind,key)=>{const n=V();return {n,t:[T(s,"dct:hasPart",n),T(n,"dct:type",C(kind,key))]};};
 const ann=(s)=>{const a=V();return {a,t:[T(a,"oa:hasTarget",s),T(a,"rdf:type",X("oa:Annotation"))]};};
 const use=(s,role,o)=>{const act=V(),u=V();return [T(s,"prov:wasGeneratedBy",act),T(act,"prov:qualifiedUsage",u),T(u,"prov:hadRole",C("role",role)),T(u,"prov:entity",o)];};
 const rows=s=>{const row=V();return {row,t:[T(s,"prov:wasDerivedFrom",row),type(row,"ConcordanceExportRow")]};};
 const file=s=>{const {row,t}=rows(s),f=V();return {row,f,t:[...t,T(row,"dct:isPartOf",f)]};};
 function P(s,p,o){
  const q=props[p];if(!q)throw Error("Unknown field "+p);const k=q.key;
  switch(q.mode){
   case "direct":return [T(s,k,o)];
   case "part":{const {n,t}=part(s,"field",k);return [...t,T(n,"rdf:value",o)];}
   case "flag":{const {a,t}=ann(s),b=V();return [...t,T(a,"dct:type",C("assessment",k)),T(a,"oa:hasBody",b),T(b,"rdf:value",o)];}
   case "code":case "bodyCode":{const {a,t}=q.mode==="code"?ann(s):{a:s,t:[]},b=V();return [...t,T(a,"oa:hasBody",b),T(b,"skos:inScheme",C("scheme",k)),T(b,"skos:notation",o)];}
   case "metric":{const a=V();return [T(s,"dqv:hasQualityMeasurement",a),T(a,"dqv:isMeasurementOf",C("metric",k)),T(a,"dqv:value",o)];}
   case "usage":return use(s,k,o);
   case "fileHash":return chain(s,["spdx:checksum","spdx:checksumValue"],o);
   case "digest":{const {n,t}=part(s,"field",k);return [...t,T(n,"spdx:checksumValue",o)];}
   case "article":{const a=V();return [T(s,"dct:isPartOf",a),type(a,"Article"),T(a,"dct:identifier",o)];}
   case "file":{const {f,t}=file(s);return [...t,T(f,"dct:identifier",o)];}
   case "row":{const {row,t}=rows(s);return [...t,T(row,"dct:identifier",o)];}
   case "exportHash":{const {f,t}=file(s);return [...t,...chain(f,["spdx:checksum","spdx:checksumValue"],o)];}
   case "rowDigest":{const {row,t}=rows(s),p=part(row,"field",k);return [...t,...p.t,T(p.n,"spdx:checksumValue",o)];}
   case "collection":case "reports":{const {n,t}=part(s,"record",k);return [...t,T(n,"prov:hadMember",o)];}
   case "base":{const c=V(),b=V();return [T(s,"dct:subject",c),...use(c,"ExperimentalFamilyBase",b),...chain(b,["ontolex:canonicalForm","ontolex:writtenRep"],o)];}
   case "target":{const c=V();return [T(s,"dct:subject",c),type(c,"Candidate"),T(c,"rdf:value",o)];}
   case "sourceName":return chain(s,["dct:source","dct:isPartOf","dct:title"],o);
   case "expression":{const {n,t}=part(s,"record","ReportedExpression");return [...t,T(n,k,o)];}
   case "period":return chain(s,["dct:temporal","dct:identifier"],o);
   case "bound":return chain(s,["dct:temporal",k,"time:inXSDgYear"],o);
   case "method":return chain(s,["prov:wasGeneratedBy","dct:description"],o);
   case "derivedReview":return [T(s,"prov:wasDerivedFrom",o),type(o,"ReviewDecision")];
   default:throw Error(q.mode);
  }
 }
 const B=(s,...pairs)=>pairs.flatMap(([p,o])=>P(s,p,o)), audit=(...pairs)=>[A("?a","v:ObservedTargetAudit"),...B("?a",...pairs)], report=(...pairs)=>B("?r",...pairs), position=(...pairs)=>[A("?s","e:SurfaceMatch"),...B("?s",...pairs)], align=(...pairs)=>[A("?a","a:ConcordanceAlignment"),...B("?a",...pairs)], doc=(...pairs)=>B("?d",...pairs), lemma=(s,p,o)=>{const c=V();return [...P(s,p,c),...P(c,"e:lemma",o)]}, byPeriod=()=>[...position(["e:document","?d"]),...doc(["e:period",L("V")])];
 const q=(id,select,patterns,options={})=>({id,select,patterns,...options});
 const count=(id,patterns,variable="?a",distinct=false,group=null)=>q(id,group?[group,"?n"]:["?n"],patterns,{agg:{fn:"COUNT",variable,distinct},group});
 const tasks=[
  count("Q01",audit(),"?a",true),
  count("Q02",audit(["v:formalRuleMatch",L(true)]),"?a",true),
  q("Q03",["?lemma"],audit(["v:formalRuleMatch",L(false)],["v:targetLemma","?lemma"])),
  q("Q04",["?lemma","?rule"],audit(["v:targetLemma","?lemma"],["v:matchesRule","?rule"]),{filters:[["in","?lemma",[L("ordinamento"),L("ordinazione")]]]}),
  q("Q05",["?n"],audit(["v:exportRows","?rows"]),{agg:{fn:"SUM",variable:"?rows"}}),
  q("Q06",["?source","?url"],[...audit(["v:targetLemma",L("ordinamento")],["v:hasReport","?r"]),...report(["v:sourceName","?source"],["dct:source","?url"])],{distinct:true}),
  q("Q07",["?lemma","?source","?origin","?url"],[...audit(["v:targetLemma","?lemma"],["v:originReportProfile",L("ALTERNATIVE_ORIGIN_CLASSES")],["v:hasReport","?r"]),...report(["v:sourceName","?source"],["v:originClass","?origin"],["dct:source","?url"])]),
  q("Q08",["?lemma"],[...audit(["v:formalRuleMatch",L(true)],["v:targetLemma","?lemma"],["v:hasReport","?r"]),...report(["v:originClass",L("EXTERNAL")])],{distinct:true}),
  q("Q09",["?lemma"],audit(["v:targetLemma","?lemma"]),{distinct:true,notExists:[...B("?a",["v:hasReport","?r"]),...report(["v:originClass","?origin"])]}),
  ...[["Q10","trattamento"],["Q11","organizzazione"]].map(([id,l])=>q(id,["?source","?related","?language","?scope","?url"],[...audit(["v:targetLemma",L(l)],["v:hasReport","?r"]),...report(["v:role",L("COMPARANDUM_ONLY")],["v:sourceName","?source"],["v:relatedLexeme","?related"],["v:language","?language"],["v:scope","?scope"],["dct:source","?url"])])),
  q("Q12",["?source","?role","?scope","?related","?url"],[...audit(["v:targetLemma",L("produzione")],["v:hasReport","?r"]),...report(["v:sourceName","?source"],["v:role","?role"],["v:scope","?scope"],["dct:source","?url"])],{optional:report(["v:relatedLexeme","?related"])}),
  count("Q13",byPeriod(),"?s"),
  count("Q14",[...byPeriod(),...P("?s","e:excludedPeriodV",L(false))],"?s"),
  count("Q15",[...byPeriod(),...B("?s",["e:excludedPeriodV",L(true)],["e:temporalStatus","?status"])],"?s",false,"?status"),
  q("Q16",["?doc","?offset","?period","?status"],[...position(["e:offset","?offset"],["e:temporalStatus","?status"],["e:document","?d"]),...lemma("?s","e:candidate",L("navigazione")),...doc(["e:textId","?doc"],["e:period","?period"])]),
  q("Q17",["?lemma","?article","?offset"],[...position(["e:temporalStatus",L("REFERENCE_1947_WORDING")],["e:article","?article"],["e:offset","?offset"]),...lemma("?s","e:candidate","?lemma")]),
  {...count("Q18",[...byPeriod(),...doc(["e:textId","?doc"])],"?s"),filters:[["ne","?doc",L("GIU5_COSTITUZ00")]]},
  count("Q19",align(["a:status","?status"]),"?a",false,"?status"),
  count("Q20",align(["a:verdict",L("ALL_TOP_CANDIDATES_EXCLUDED")],["a:strongBilateral",L(true)],["a:status","?status"]),"?a",false,"?status"),
  q("Q21",["?file","?row","?lemma","?verdict"],[...align(["a:archivedExclusion",L(true)],["a:file","?file"],["a:row","?row"],["a:verdict","?verdict"]),...lemma("?a","a:candidate","?lemma")],{filters:[["ne","?verdict",L("ALL_TOP_CANDIDATES_EXCLUDED")]]}),
  {...count("Q22",align(["a:verdict","?verdict"]),"?a",false,"?verdict"),filters:[["in","?verdict",[L("ABSTAIN_WEAK_OR_UNLINKED"),L("MIXED_TOP_CANDIDATES")]]]},
  q("Q23",["?offset","?status","?verdict"],[...align(["a:file",L("data_zione.csv")],["a:row",L(23781)],["a:status","?status"],["a:verdict","?verdict"],["a:possibleSurfaceMatch","?s"]),...P("?s","e:offset","?offset")]),
  q("Q24",["?lemma","?file","?row","?exportHash","?fieldsHash","?doc","?memberHash","?offset","?contextHash"],[...align(["a:file",L("data_zione.csv")],["a:row",L(2275)],["a:file","?file"],["a:row","?row"],["a:exportSha256","?exportHash"],["a:fieldsSha256","?fieldsHash"],["a:uniqueBilateralMatch","?s"]),...lemma("?a","a:candidate","?lemma"),...B("?s",["e:offset","?offset"],["e:contextHash","?contextHash"],["e:document","?d"]),...doc(["e:textId","?doc"],["e:memberHash","?memberHash"])]),
  q("Q25",["?lemma","?role","?scope","?related","?lang","?url"],[...audit(["v:targetLemma","?lemma"],["v:hasReport","?r"]),...report(["v:role","?role"],["v:scope","?scope"],["v:relatedLexeme","?related"],["v:language","?lang"],["dct:source","?url"])],{filters:[["in","?role",[L("SENSE_CALQUE"),L("SENSE_INFLUENCE")]]]}),
  q("Q26",["?file","?row","?lemma","?offset","?period","?layer","?verdict","?url"],[A("?x","n:DocumentaryAssessment"),...B("?x",["n:alignment","?a"],["n:surfaceMatch","?s"],["n:period","?period"],["n:documentaryLayer","?layer"],["n:verdict","?verdict"],["dct:source","?url"]),...B("?a",["a:file","?file"],["a:row","?row"]),...lemma("?s","e:candidate","?lemma"),...P("?s","e:offset","?offset")])
 ];
 // Keep exactly the information retained by the original experimental ablation.
 const allow={"v:ObservedTargetAudit":["v:targetLemma","v:baseLemma","v:formalRuleMatch","v:matchesRule","v:exportRows","v:hasReport","v:candidate"],"v:SourceReport":["v:sourceName","dct:source"],"e:Candidate":["e:lemma","e:family","e:formallyGenerated"],"e:SurfaceMatch":["e:candidate","e:document","e:surface"],"e:Document":["e:textId","e:period"]};
 const ablation=Object.entries(allow).flatMap(([cls,ps])=>[[A("?record",cls)],...ps.map(p=>[A("?record",cls),...P("?record",p,"?value")])]);
 const printTerm=t=>{if(!t.startsWith("<"))return t;const u=t.slice(1,-1);if(u===ns.rdf+"type")return "a";if(u.startsWith(ns.code))return t;for(const [p,n] of Object.entries(ns).sort((a,b)=>b[1].length-a[1].length))if(!["pilot","e","a","v","n","h","id"].includes(p)&&u.startsWith(n)&&/^[A-Za-z0-9_][A-Za-z0-9_\/-]*$/.test(u.slice(n.length)))return p+":"+u.slice(n.length).replaceAll("/","\\/");return t;};
 const block=ps=>ps.map(t=>t.map(printTerm).join(" ")+" .").join("\n  ");
 const prefix=Object.entries(ns).filter(([p])=>!["pilot","e","a","v","n","h","id"].includes(p)).map(([p,n])=>"PREFIX "+p+": <"+n+">").join("\n");
 const sparql=t=>prefix+"\nSELECT "+(t.distinct?"DISTINCT ":"")+t.select.map(v=>v==="?n"&&t.agg?"("+t.agg.fn+"("+(t.agg.distinct?"DISTINCT ":"")+t.agg.variable+") AS ?n)":v).join(" ")+" WHERE {\n  "+block(t.patterns)+(t.optional?"\n  OPTIONAL {\n  "+block(t.optional)+"\n  }":"")+(t.notExists?"\n  FILTER NOT EXISTS {\n  "+block(t.notExists)+"\n  }":"")+(t.filters||[]).map(([op,v,value])=>"\n  FILTER ("+v+(op==="ne"?" != "+value:" IN ("+value.join(", ")+")")+")").join("")+"\n}"+(t.group?"\nGROUP BY "+t.group:"")+"\n";
 return {tasks,ablation,sparql,prefix,block,ns,C,A,P,T,L,X};
}
export function runRegression(graph,benchmark,refs,original){
 const isVar=t=>t.startsWith("?"), lexical=t=>!t?"":t.startsWith("<")?t.slice(1,-1):JSON.parse(t.match(/^"(?:\\.|[^"\\])*"/)[0]);
 function match(g,patterns,initial=[{}],trace=false){
   let rows=initial;
   for(const [s,p,o] of patterns){
     const result=[];
     for(const b of rows){
       const sb=isVar(s)?b[s]:s,ob=isVar(o)?b[o]:o;
       const ss=sb?[sb]:ob?g.subjects(p,ob):[...g.out.keys()];
       for(const subj of ss)for(const obj of ob?(g.has(subj,p,ob)?[ob]:[]):g.get(subj,p)){
         if(s===o&&subj!==obj)continue;
         const next={...b};if(isVar(s))next[s]=subj;if(isVar(o))next[o]=obj;
         if(trace)next._trace=[...(b._trace||[]),[subj,p,obj]];result.push(next);
       }
     }
     rows=result;if(!rows.length)break;
   }
   return rows;
 }
 function execute(g,t){
   let rows=match(g,t.patterns);
   if(t.optional)rows=rows.flatMap(b=>{const a=match(g,t.optional,[b]);return a.length?a:[b]});
   if(t.notExists)rows=rows.filter(b=>!match(g,t.notExists,[b]).length);
   for(const [op,v,value] of t.filters||[])rows=rows.filter(b=>op==="in"?value.includes(b[v]):b[v]!==value);
   if(t.agg){
     const groups=new Map();if(!t.group)groups.set("",[]);
     for(const b of rows){const key=t.group?b[t.group]:"";if(!groups.has(key))groups.set(key,[]);groups.get(key).push(b[t.agg.variable]);}
     return [...groups].map(([k,a])=>{const values=t.agg.distinct?[...new Set(a)]:a;const n=t.agg.fn==="COUNT"?values.filter(Boolean).length:values.reduce((n,x)=>n+Number(lexical(x)),0);return t.group?[lexical(k),String(n)]:[String(n)];});
   }
   let out=rows.map(b=>t.select.map(v=>lexical(b[v])));if(t.distinct)out=[...new Map(out.map(a=>[JSON.stringify(a),a])).values()];return out;
 }
 const G=graph.constructor, reduced=new G();
 for(const ps of benchmark.ablation)for(const b of match(graph,ps,[{}],true))for(const t of b._trace)reduced.add(...t);
 const norm=rows=>JSON.stringify(rows.map(a=>JSON.stringify(a)).sort()), details=[];
 for(const t of benchmark.tasks){
   const full=execute(graph,t),coarse=execute(reduced,t),ex=refs[t.id].expected,supported=original.find(x=>x.id===t.id).coarse_supported;
   details.push({id:t.id,qualified:norm(full)===norm(ex)?"MATCH":"MISMATCH",coarse:supported?(norm(coarse)===norm(ex)?"MATCH":"MISMATCH"):"NOT_SUPPORTED",reference_rows:ex.length,qualified_rows:full.length,coarse_rows:coarse.length,full,coarse_raw:coarse});
 }
 return {details,reduced,execute,match};
}
