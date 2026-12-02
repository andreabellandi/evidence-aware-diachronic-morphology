# Standards-first ontological mapping — draft

## Scope

Public v30 projection: **8 record classes and 64 distinct predicates** (including dct:source); 10,690 triples in release v1.0. All 79 additional local terms mentioned only in archived SHACL shapes are inventoried separately with provisional mappings. The 30 shape IRIs are constraint identifiers, not domain classes. The 50,124-triple restricted graph is not available here. Do not equate complete coverage of the public projection with migration of the restricted graph.

## Design decisions

- OntoLex-Lemon: lexical entries and canonical forms only for actual bases and source-described lexical elements. Generated candidate strings remain PROV entities. A surface observation is not automatically an accepted lexical entry or sense.
- OntoLex-Morph: the two formal patterns are DerivationRule and RegexReplacement; sourceRegex and targetRegex are used as in the pinned community draft. Formal compatibility does not entail historical derivation. The draft's replacement property has an inconsistent datatype-property/class-range declaration; no claim of OWL 2 DL conformance is made.
- lemonEty: separate source-reported Etymology hypotheses for explicit origins, EtyLink only when both lexical relata are identified; direction etySource ancestral etymon -> etyTarget descendant, consistent with the original practice lexicon. Comparison-only, sense-calque, influence, lexical-record-only and no-explicit-etymology reports are not promoted to whole-entry origin claims. No invented Latin etymon or shared sense identities.
- OntoLex-FrAC: use LexicalAttestation, observedIn, locus, quotedText, rdf:value and Observable. The exact observed string can be an observable without forcing lexical disambiguation; physical anchoring uses OA SpecificResource. An export-row count is not a token frequency. OA TextPositionSelector is deferred until both normalized code-point endpoints are checked.
- lemonDia: designated model for temporal extent of independently evidenced p-senses (LexicalPSense, pSense, temporalExtent). The actual public projection contains no sense-time intervals; none are fabricated. Document catalogue period, version and admissibility use OWL-Time and separate documentary status. This is a real difference in semantics, not an exclusion of lemonDia from the architecture.
- PROV-O, Dublin Core and SPDX: represent source records, review activities, export files, row entities, evidence, and exact digests. SKOS concept schemes classify roles and outcomes without equating different dimensions.
- CRMinf and LexInt: use proposition/belief structures only if their content and evaluation are recorded; do not treat AI review acceptance as an epistemic belief or lexical editorial decision.

There are **no new OWL classes** in this draft. Record kinds are dct:type SKOS concepts; the only local vocabulary is a consolidated, provisional application profile with 39 explicitly defined operational properties. Some properties are indispensable to preserve the original distinctions (raw coordinates, best-rank alternatives, context threshold, period-specific exclusion, source scope, review status). This is not a set of owl:equivalentClass or owl:equivalentProperty axioms. A number of the mappings are paths with intermediate resources and contextual constraints rather than single-predicate replacements.

## Class mapping

| Legacy class | Standard types | Record discriminator | Rationale |
| --- | --- | --- | --- |
| `e:Candidate` | `prov:Entity` | `dct:type code:record/Candidate` | Formal candidate record; no lexical entry is inferred. |
| `e:Document` | `dct:Text`, `prov:Entity`, `spdx:File` | `dct:type code:record/CorpusMember` | Processed corpus member; distinct from work, edition and date of wording. |
| `e:SurfaceMatch` | `oa:SpecificResource`, `prov:Entity` | `dct:type code:record/PhysicalSurfaceMatch` | Physical stand-off anchor; separate FrAC observation of the exact string. |
| `a:ConcordanceAlignment` | `prov:Entity` | `dct:type code:record/ConcordanceAlignment` | Record of the alignment result, not the alignment activity or a unique identity. |
| `v:ObservedTargetAudit` | `prov:Entity` | `dct:type code:record/ObservedTargetAudit` | Audit result; the tested rule is not a historical word-formation relation. |
| `v:SourceReport` | `prov:Entity` | `dct:type code:record/SourceReport` | Record of a source statement; a lemonEty hypothesis is represented separately when warranted. |
| `n:DocumentaryAssessment` | `prov:Entity` | `dct:type code:record/DocumentaryLayerAssessment` | Assessment concerning the admissibility of a specific witness for a period. |
| `h:ReviewDecision` | `prov:Entity` | `dct:type code:record/ReviewDecision` | Review result record; distinct from the reviewing activity and any belief in truth. |

## Complete term inventory

- [Machine-readable mapping](mapping.json)
- [All public class and property mappings](public-mapping.tsv)
- [Additional terms in archived shapes](historical-shape-mapping.tsv) — provisional pending access to the exact restricted graph.
- [Consolidated application profile](../docs/vocab/eam.ttl)

## Dependency sources

- OntoLex: https://www.w3.org/2016/05/ontolex/
- Morph: https://github.com/ontolex/morph/blob/d435b00fc0502e3643eebc352ce37e69bcf1b9a2/morph.ttl
- FrAC: https://github.com/ontolex/frequency-attestation-corpus-information/blob/174e59e37d64f2f7a538a4273f4690a225a1397c/index.md
- lemonEty: https://github.com/anasfkhan81/lemonEty/blob/master/lemonEty.ttl (checked blob 6fd6b139c863f4a65f4359f36e969eb8ff823851); original examples https://github.com/anasfkhan81/lemonEty/blob/master/practiseEtyLex.ttl
- lemonDia: Khan, Diaz-Vera and Monachini (2016), https://ceur-ws.org/Vol-1595/paper4.pdf; check ontology serialization/version before instantiating sense histories.
- OA: https://www.w3.org/TR/annotation-model/
- PROV-O: https://www.w3.org/TR/prov-o/
- OWL-Time: https://www.w3.org/TR/owl-time/
- SKOS: https://www.w3.org/TR/skos-reference/
- SPDX 2.3: https://spdx.org/rdf/terms/
- CRMinf: https://cidoc-crm.org/extensions/crminf/html/CRMinf_v1.2.1.html
- LexInt: https://github.com/andreabellandi/LexInt/blob/main/ontology/lexint-profile.ttl

## Validation gate

The inventory is checked against the public graph serialization and archived shapes. A mapped public graph must additionally pass RDF parsing, preservation of every legacy record value, replay of the 26 competency questions, and a new scoped SHACL validation. Archived full-graph SHACL outcomes are not transferable to a changed graph. Keep the existing v1.0 release and site intact until these checks pass. The namespace and profile are a proposal pending author confirmation.
