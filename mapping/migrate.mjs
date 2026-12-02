// Deterministic converter for the RDFLib-generated flat v1.0 Turtle projection.
// Not a general Turtle parser: rejects unsupported syntax and checks 10,690 source triples.
export function migrate(source,mapping) {
 const ns={...mapping.namespaces}, I=x=>"<"+x+">", L=(v,dt)=>JSON.stringify(String(v))+(dt?"^^"+I(dt):""), X=(x)=>{if(x.startsWith("<")||x.startsWith('"'))return x;const k=x.indexOf(":");if(k<0||!ns[x.slice(0,k)])throw Error("Unknown prefix "+x);return I(ns[x.slice(0,k)]+x.slice(k+1));};
 const val=x=>x.startsWith('"')?JSON.parse(x.match(/^"(?:\\.|[^"\\])*"/)[0]):x.slice(1,-1);
 const id=(kind,name)=>I(ns.id+kind+"/"+encodeURIComponent(name)), C=(kind,name)=>I(ns.code+kind+"/"+encodeURIComponent(name)), child=(s,n)=>I(val(s)+"/mapped/"+n);
 const type=X("rdf:type"), dctType=X("dct:type");
 const aliases={};for(const m of source.matchAll(/^@prefix\s+(\w+):\s+<([^>]+)>\s*\.\s*$/gm))aliases[m[1]]=m[2];
 const compact=t=>{if(t==="a")return type;if(t.startsWith("<"))return t;if(t.startsWith('"')){const m=t.match(/^("(?:\\.|[^"\\])*")(?:(?:\^\^)(\S+))?$/);if(!m)throw Error("Unsupported literal "+t);return m[1]+(m[2]?"^^"+compact(m[2]):"");}if(t==="true"||t==="false")return L(t,ns.xsd+"boolean");if(/^-?\d+$/.test(t))return L(t,ns.xsd+"integer");const k=t.indexOf(":");if(k<0||!aliases[t.slice(0,k)])throw Error("Unsupported token "+t);return I(aliases[t.slice(0,k)]+t.slice(k+1));};
 const sourceBody=source.replace(/^@prefix[^\n]*\n/gm,"");
 const tokens=sourceBody.match(/<[^>]*>|"(?:\\.|[^"\\])*"(?:\^\^(?:<[^>]+>|[A-Za-z][\w-]*:[\w-]+))?|[;,\.]|[^\s;,\.]+/g)||[];
 class Graph{
  constructor(){this.triples=new Set();this.out=new Map();this.rev=new Map();}
  add(s,p,o){const k=s+" "+p+" "+o+" .";if(this.triples.has(k))return;this.triples.add(k);if(!this.out.has(s))this.out.set(s,new Map());const po=this.out.get(s);if(!po.has(p))po.set(p,new Set());po.get(p).add(o);const key=p+" "+o;if(!this.rev.has(key))this.rev.set(key,new Set());this.rev.get(key).add(s);}
  get(s,p){return [...(this.out.get(s)?.get(p)||[])];}
  subjects(p,o){return [...(this.rev.get(p+" "+o)||[])];}
  has(s,p,o){return this.out.get(s)?.get(p)?.has(o)||false;}
  one(s,p){const a=this.get(s,p);if(a.length!==1)throw Error("Expected one "+p+" at "+s+", got "+a.length);return a[0];}
 }
 const src=new Graph(),out=new Graph();
 let pos=0;while(pos<tokens.length){const s=compact(tokens[pos++]);let p=compact(tokens[pos++]);for(;;){src.add(s,p,compact(tokens[pos++]));const sep=tokens[pos++];if(sep===",")continue;if(sep===";"){p=compact(tokens[pos++]);continue;}if(sep===".")break;throw Error("Unexpected Turtle separator "+sep);}}
 if(src.triples.size!==mapping.publicTripleCount)throw Error("Unexpected source triple count "+src.triples.size);
 const add=(s,p,o)=>out.add(s,X(p),X(o)), get=(s,p)=>out.get(s,X(p)), has=(s,p,o)=>out.has(s,X(p),X(o)), old=(s,p)=>src.get(s,X(p)), oneOld=(s,p)=>src.one(s,X(p));
 const note=(s,p,o)=>add(s,p,L(o)), typ=(s,c)=>add(s,"rdf:type",c);
 const concept=(kind,name,description)=>{const c=C(kind,name);typ(c,"skos:Concept");note(c,"skos:prefLabel",name.replace(/([a-z])([A-Z])/g,"$1 $2"));if(description)note(c,"skos:definition",description);return c;};
 const kind=(s,name,description)=>add(s,"dct:type",concept("record",name,description));
 const field=(s,k)=>{const n=child(s,"field/"+k);typ(n,"prov:Entity");add(n,"dct:type",concept("field",k));add(s,"dct:hasPart",n);return n;};
 const activity=s=>{const a=child(s,"activity");typ(a,"prov:Activity");add(s,"prov:wasGeneratedBy",a);return a;};
 const use=(s,role,target)=>{const a=activity(s),r=concept("role",role);typ(r,"prov:Role");const u=child(s,"usage/"+role+"/"+encodeURIComponent(val(target)));typ(u,"prov:Usage");add(a,"prov:used",target);add(a,"prov:qualifiedUsage",u);add(u,"prov:entity",target);add(u,"prov:hadRole",r);return u;};
 const code=(scheme,value)=>{const sch=C("scheme",scheme),c=C("value/"+scheme,val(value));typ(sch,"skos:ConceptScheme");note(sch,"dct:title",scheme.replace(/([a-z])([A-Z])/g,"$1 $2"));typ(c,"skos:Concept");add(c,"skos:inScheme",sch);add(c,"skos:notation",value);note(c,"skos:prefLabel",val(value).replaceAll("_"," ").toLowerCase());return c;};
 const annotation=(s,k,mode)=>{const a=child(s,"annotation/"+k);typ(a,"oa:Annotation");add(a,"oa:hasTarget",s);add(a,"oa:motivatedBy",mode);return a;};
 const period=value=>{const p=id("period",val(value));typ(p,"time:Interval");typ(p,"dct:PeriodOfTime");add(p,"dct:identifier",value);return p;};
 const digest=(node,value)=>{typ(node,"spdx:Checksum");add(node,"spdx:algorithm","spdx:checksumAlgorithm_sha256");if(!/^[a-f0-9]{64}$/.test(val(value)))throw Error("Bad SHA-256");add(node,"spdx:checksumValue",L(val(value),ns.xsd+"hexBinary"));};
 const fileHash=(s,o)=>{const n=child(s,"checksum");add(s,"spdx:checksum",n);digest(n,o);};
 const collection=(s,k)=>{const n=child(s,"collection/"+k);typ(n,"prov:Collection");kind(n,k);add(s,"dct:hasPart",n);return n;};
 const rowFile=s=>{const f=oneOld(s,"a:file"),r=oneOld(s,"a:row"),file=id("export",val(f)),row=id("export-row",val(f)+"/"+val(r));typ(file,"spdx:File");typ(file,"prov:Entity");kind(file,"ConcordanceExport");add(file,"dct:identifier",f);typ(row,"prov:Entity");kind(row,"ConcordanceExportRow");add(row,"dct:identifier",r);add(row,"dct:isPartOf",file);add(s,"prov:wasDerivedFrom",row);return {row,file};};
 const expression=s=>{const e=child(s,"reported-expression");typ(e,"prov:Entity");kind(e,"ReportedExpression");add(s,"dct:hasPart",e);return e;};
 const entries=new Map(mapping.classes.map(c=>[X(c.old),c]));const properties=new Map(mapping.properties.map(p=>[X(p.old),p]));const records=new Map();
 for(const s of src.out.keys()){const ts=src.get(s,type);if(ts.length!==1||!entries.has(ts[0]))throw Error("Unmapped record type "+s);const c=entries.get(ts[0]);records.set(s,c);for(const t of c.types)typ(s,t);kind(s,c.kind,c.note);}
 // Candidate families are selected experimental bases, not asserted etymological ancestry.
 const families=new Map();
 for(const s of src.subjects(type,X("v:ObservedTargetAudit"))){const c=oneOld(s,"v:candidate"),f=oneOld(c,"e:family"),b=oneOld(s,"v:baseLemma"),t=oneOld(s,"v:targetLemma");if(t!==oneOld(c,"e:lemma"))throw Error("Target inconsistency");if(families.has(f)&&families.get(f)!==b)throw Error("Family inconsistency");families.set(f,b);}
 for(const [f,b] of families){typ(f,"ontolex:LexicalEntry");typ(f,"prov:Entity");const form=child(f,"canonical-form");typ(form,"ontolex:Form");add(f,"ontolex:canonicalForm",form);add(form,"ontolex:writtenRep",L(val(b))+"@it");}
 // The two Morph rules use the exact regex properties in the pinned community draft.
 const rules=[["R_MENTO","amento"],["R_ZIONE","azione"]];
 for(const [r,replacement] of rules){const rule=I(ns.pilot+r),formula=child(rule,"replacement");typ(rule,"morph:DerivationRule");typ(rule,"prov:Entity");typ(formula,"morph:RegexReplacement");add(rule,"morph:replacement",formula);note(formula,"morph:sourceRegex","are$");note(formula,"morph:targetRegex",replacement);}
 const is=(s,c)=>records.get(s)?.old===c;
 for(const [s,c] of records)for(const [p,objects] of src.out.get(s)){if(p===type)continue;const spec=properties.get(p);if(!spec)throw Error("Unmapped predicate "+p);const k=spec.key;
 for(const o of objects)switch(spec.mode){
 case "direct":add(s,k,o);break;
 case "part":add(field(s,k),"rdf:value",o);break;
 case "flag":{const a=annotation(s,k,"oa:assessing"),b=child(a,"value");add(a,"dct:type",concept("assessment",k,spec.note));typ(b,"prov:Entity");add(a,"oa:hasBody",b);add(b,"rdf:value",o);if(k==="PeriodVExclusion")add(a,"dct:temporal",period(L("V")));break;}
 case "code":{const a=annotation(s,k,"oa:classifying");add(a,"oa:hasBody",code(k,o));break;}
 case "bodyCode":add(s,"oa:motivatedBy","oa:assessing");add(s,"oa:hasBody",code(k,o));break;
 case "metric":{const m=child(s,"measurement/"+k),metric=C("metric",k),dimension=C("dimension","AlignmentContext");typ(metric,"dqv:Metric");typ(dimension,"dqv:Dimension");note(dimension,"skos:prefLabel","Bilateral concordance context");note(metric,"skos:definition",spec.note);add(metric,"dqv:inDimension",dimension);add(metric,"dqv:expectedDataType","xsd:boolean");typ(m,"dqv:QualityMeasurement");add(s,"dqv:hasQualityMeasurement",m);add(m,"dqv:computedOn",s);add(m,"dqv:isMeasurementOf",metric);add(m,"dqv:value",o);break;}
 case "usage":use(s,k,o);break;
 case "fileHash":fileHash(s,o);break;
 case "digest":digest(field(s,k),o);break;
 case "article":{const doc=oneOld(s,"e:document"),a=child(doc,"article/"+encodeURIComponent(val(o)));typ(a,"oa:SpecificResource");kind(a,"Article");add(a,"oa:hasSource",doc);add(a,"dct:identifier",o);add(s,"dct:isPartOf",a);break;}
 case "file":case "row":rowFile(s);break;
 case "exportHash":fileHash(rowFile(s).file,o);break;
 case "rowDigest":digest(field(rowFile(s).row,k),o);break;
 case "collection":case "reports":add(collection(s,k),"prov:hadMember",o);if(spec.mode==="reports")add(s,"prov:wasDerivedFrom",o);break;
 case "base":case "target":break; // recovered from candidate and base entry; consistency checked above.
 case "sourceName":{const source=oneOld(s,"dct:source"),dictionary=id("dictionary",val(o));typ(dictionary,"dct:BibliographicResource");note(dictionary,"dct:title",val(o));add(source,"dct:isPartOf",dictionary);break;}
 case "expression":add(expression(s),k,o);break;
 case "period":add(s,"dct:temporal",period(o));break;
 case "bound":{const p=period(oneOld(s,"n:period")),b=child(p,k.endsWith("Beginning")?"beginning-year":"ending-year");typ(b,"time:Instant");add(p,k,b);add(b,"time:inXSDgYear",L(val(o),ns.xsd+"gYear"));break;}
 case "method":note(activity(s),"dct:description",val(o));break;
 case "derivedReview":add(s,"prov:wasDerivedFrom",o);break;
 default:throw Error("Unknown mode "+spec.mode);
 }}
 // Formal generation provenance for every generated string, including unobserved ones.
 for(const s of src.subjects(type,X("e:Candidate"))){
   const f=oneOld(s,"e:family"),b=families.get(f),target=val(oneOld(s,"e:lemma")),gen=val(oneOld(s,"e:formallyGenerated"));
   if(!b)throw Error("Missing verbal base");
   if(gen==="true"){const matches=rules.filter(([r,suffix])=>val(b).replace(/are$/,suffix)===target);if(matches.length!==1)throw Error("Unexpected generated candidate "+s);use(s,"AppliedDerivationRule",I(ns.pilot+matches[0][0]));}
 }
 // FrAC observations of the recorded string; not authenticated period witnesses or disambiguated senses.
 for(const s of src.subjects(type,X("e:SurfaceMatch"))){
   const c=oneOld(s,"e:candidate"),surface=oneOld(s,"e:surface"),doc=oneOld(s,"e:document"),att=child(s,"attestation"),form=child(c,"observed-form/"+encodeURIComponent(val(surface)));
   typ(form,"ontolex:Form");add(form,"ontolex:writtenRep",L(val(surface))+"@it");typ(att,"frac:LexicalAttestation");add(form,"frac:attestation",att);add(att,"frac:observedIn",doc);add(att,"frac:locus",s);add(att,"frac:quotedText",surface);add(att,"rdf:value",surface);
 }
 // Source-scoped etymology, not a global asserted genealogy. Preserve the report even if the source names no etymon.
 const reports=src.subjects(type,X("v:SourceReport"));let etyHypotheses=0,etyLinks=0;
 for(const r of reports){
   const role=val(oneOld(r,"v:role")),scope=val(oneOld(r,"v:scope"));
   if(!["ITALIAN_DERIVATION","EXTERNAL_ETYM"].includes(role))continue;
   const hyp=child(r,"etymology");typ(hyp,"ety:Etymology");typ(hyp,"prov:Entity");add(hyp,"prov:wasDerivedFrom",r);add(hyp,"dct:source",oneOld(r,"dct:source"));etyHypotheses++;
   const audits=src.subjects(X("v:hasReport"),r);if(audits.length===1){const candidate=oneOld(audits[0],"v:candidate");add(hyp,"dct:subject",candidate);
     const related=old(r,"v:relatedLexeme"),language=old(r,"v:language");
     // Only instantiate full-entry links where both endpoints are explicitly identifiable,
     // and the source language is recorded and can be represented without inventing a sense.
     if(scope==="entry"&&related.length===1&&language.length===1){
       const tag={Latin:"la",Italian:"it","Late Latin":"la-x-late","Medieval Latin":"la-x-medieval",French:"fr",English:"en"}[val(language[0])];
       if(tag){const entry=child(r,"source-described-entry"),ef=child(entry,"form"),etymon=child(r,"reported-etymon"),sf=child(etymon,"form"),link=child(hyp,"link");typ(entry,"ontolex:LexicalEntry");typ(ef,"ontolex:Form");add(entry,"ontolex:canonicalForm",ef);add(ef,"ontolex:writtenRep",L(val(oneOld(candidate,"e:lemma")))+"@it");add(entry,"dct:source",oneOld(r,"dct:source"));typ(etymon,"ety:Etymon");typ(sf,"ontolex:Form");add(etymon,"ontolex:canonicalForm",sf);add(sf,"ontolex:writtenRep",L(val(related[0]))+"@"+tag);add(etymon,"prov:wasDerivedFrom",r);typ(link,"ety:EtyLink");add(link,"ety:etySource",etymon);add(link,"ety:etyTarget",entry);add(link,"prov:wasDerivedFrom",r);add(hyp,"ety:hasEtyLink",link);add(hyp,"ety:etymon",etymon);add(entry,"ety:etymology",hyp);etyLinks++;}
     }
   }
 }
 // Definitions of field/role/assessment concepts are instance data, never predicate/class declarations.
 for(const spec of mapping.properties){const k=spec.key;if(spec.mode==="part"||spec.mode==="digest"||spec.mode==="rowDigest")concept("field",k,spec.note);if(spec.mode==="flag")concept("assessment",k,spec.note);if(spec.mode==="usage"){const r=concept("role",k,spec.note);typ(r,"prov:Role");}if(spec.mode==="collection"||spec.mode==="reports")concept("record",k,spec.note);}
 const r=concept("role","AppliedDerivationRule","Rule used to generate the candidate string; not a historical formation relation.");typ(r,"prov:Role");
 // Independently read the materialized graph through the documented standard patterns.
 const dedup=a=>[...new Set(a)];
 const parts=(s,kind,name)=>get(s,"dct:hasPart").filter(x=>has(x,"dct:type",C(kind,name)));
 const flat=(nodes,p)=>dedup(nodes.flatMap(x=>get(x,p)));
 const byUsage=(s,k)=>flat(flat(get(s,"prov:wasGeneratedBy"),"prov:qualifiedUsage").filter(u=>has(u,"prov:hadRole",C("role",k))),"prov:entity");
 const anns=(s)=>out.subjects(X("oa:hasTarget"),s).filter(a=>has(a,"rdf:type","oa:Annotation"));
 const codeValues=(nodes,k)=>flat(nodes.filter(n=>has(n,"skos:inScheme",C("scheme",k))),"skos:notation");
 const raw=a=>a.map(x=>L(val(x)));
 const integer=a=>a.map(x=>L(val(x),ns.xsd+"integer"));
 const rows=s=>get(s,"prov:wasDerivedFrom").filter(x=>has(x,"dct:type",C("record","ConcordanceExportRow")));
 const files=s=>flat(rows(s),"dct:isPartOf");
 const recover=(s,spec)=>{const k=spec.key;switch(spec.mode){
 case "direct":return get(s,k);
 case "part":return flat(parts(s,"field",k),"rdf:value");
 case "flag":return flat(flat(anns(s).filter(a=>has(a,"dct:type",C("assessment",k))),"oa:hasBody"),"rdf:value");
 case "code":return codeValues(flat(anns(s),"oa:hasBody"),k);
 case "bodyCode":return codeValues(get(s,"oa:hasBody"),k);
 case "metric":return flat(get(s,"dqv:hasQualityMeasurement").filter(m=>has(m,"dqv:isMeasurementOf",C("metric",k))),"dqv:value");
 case "usage":return byUsage(s,k);
 case "fileHash":return raw(flat(get(s,"spdx:checksum"),"spdx:checksumValue"));
 case "digest":return raw(flat(parts(s,"field",k),"spdx:checksumValue"));
 case "article":return flat(get(s,"dct:isPartOf").filter(a=>has(a,"dct:type",C("record","Article"))),"dct:identifier");
 case "file":return flat(files(s),"dct:identifier");
 case "row":return flat(rows(s),"dct:identifier");
 case "exportHash":return raw(flat(flat(files(s),"spdx:checksum"),"spdx:checksumValue"));
 case "rowDigest":return raw(flat(rows(s).flatMap(r=>parts(r,"field",k)),"spdx:checksumValue"));
 case "collection":case "reports":return flat(parts(s,"record",k),"prov:hadMember");
 case "base":return raw(flat(flat(get(s,"dct:subject").flatMap(c=>byUsage(c,"ExperimentalFamilyBase")),"ontolex:canonicalForm"),"ontolex:writtenRep").map(x=>x.replace(/@it$/,"")));
 case "target":return flat(get(s,"dct:subject"),"rdf:value");
 case "sourceName":return flat(flat(get(s,"dct:source"),"dct:isPartOf"),"dct:title");
 case "expression":return flat(parts(s,"record","ReportedExpression"),k);
 case "period":return flat(get(s,"dct:temporal"),"dct:identifier");
 case "bound":return integer(flat(flat(get(s,"dct:temporal"),k),"time:inXSDgYear"));
 case "method":return flat(get(s,"prov:wasGeneratedBy"),"dct:description");
 case "derivedReview":return get(s,"prov:wasDerivedFrom").filter(x=>has(x,"dct:type",C("record","ReviewDecision")));
 default:throw Error("Unknown recovery "+spec.mode);
 }};
 // Identify which fields belong to each legacy class, including optional absent values.
 const byClass=new Map();for(const [s,c] of records){if(!byClass.has(c.old))byClass.set(c.old,new Set());for(const p of src.out.get(s).keys())if(p!==type)byClass.get(c.old).add(p);}
 const roundtrip=new Graph();for(const [s,c] of records){if(!has(s,"dct:type",C("record",c.kind)))throw Error("Missing record discriminator");roundtrip.add(s,type,X(c.old));for(const p of byClass.get(c.old)){for(const o of recover(s,properties.get(p)))roundtrip.add(s,p,o);}}
 const missing=[...src.triples].filter(t=>!roundtrip.triples.has(t)),extra=[...roundtrip.triples].filter(t=>!src.triples.has(t));
 if(missing.length||extra.length)throw Error("Round-trip mismatch: "+JSON.stringify({missing:missing.slice(0,8),extra:extra.slice(0,8),missingCount:missing.length,extraCount:extra.length}));
 const local=[ns.pilot,ns.e,ns.a,ns.v,ns.n,ns.h,ns.id,ns.code],predicates=new Set(),types=new Set();
 for(const [s,ps] of out.out)for(const [p,os] of ps){predicates.add(p);if(local.some(n=>val(p).startsWith(n)))throw Error("Local predicate "+p);if(p===type)for(const o of os){types.add(o);if(local.some(n=>val(o).startsWith(n)))throw Error("Local class "+o);}}
 // Serialize as N-Triples to avoid any escaping or prefix ambiguity.
 return {graph:out,source:src,stats:{sourceTriples:src.triples.size,mappedTriples:out.triples.size,recoveredTriples:roundtrip.triples.size,missing:missing.length,extra:extra.length,localProperties:0,localClasses:0,standardPredicates:predicates.size,standardClasses:types.size,recordCount:records.size,baseEntries:families.size,morphRules:rules.length,fracAttestations:src.subjects(type,X("e:SurfaceMatch")).length,sourceEtymologyHypotheses:etyHypotheses,explicitSourceScopedEtyLinks:etyLinks},ntriples:[...out.triples].sort().join("\n")+"\n",compatibility:[...roundtrip.triples].sort().join("\n")+"\n"};
}
// Compact Turtle serialization; prefix aliases are mere abbreviations, not new vocabulary.
// Full absolute IRIs are used when the local part is not a safe escaped PN_LOCAL.
export function serializeTurtle(graph,mapping){
 const nss=Object.entries(mapping.namespaces).sort((a,b)=>b[1].length-a[1].length);
 const shorten=term=>{
   if(term.startsWith('"')){const m=term.match(/^("(?:\\.|[^"\\])*")\^\^(<[^>]+>)$/);return m?m[1]+"^^"+shorten(m[2]):term;}
   if(term==="<http://www.w3.org/1999/02/22-rdf-syntax-ns#type>")return "a";
   if(!term.startsWith("<"))return term;const u=term.slice(1,-1);
   for(const [p,n] of nss)if(u.startsWith(n)){
     const local=u.slice(n.length);
     if(/^[A-Za-z0-9_][A-Za-z0-9_.%\/:-]*$/.test(local)&&!local.endsWith("."))return p+":"+local.replace(/\//g,"\\/");
   }
   return term;
 };
 const prefix=nss.map(([p,n])=>"@prefix "+p+": <"+n+"> .").join("\n")+"\n\n";
 const blocks=[...graph.out].sort(([a],[b])=>a.localeCompare(b)).map(([s,ps])=>shorten(s)+" "+[...ps].sort(([a],[b])=>a.localeCompare(b)).map(([p,os])=>shorten(p)+" "+[...os].sort().map(shorten).join(", ")).join(" ;\n    ")+" .\n");
 return prefix+blocks.join("\n");
}
