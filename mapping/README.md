# Evidence-aware RDF application profile

All RDF predicates and asserted ontology classes in the public graphs are reused from existing vocabularies. Local IRIs identify records, SKOS concepts/schemes, PROV roles, DQV metrics and SHACL constraints; these are not new domain classes or properties.

The canonical public datasets are [qualified graph](../graphs/qualified.ttl) and [reduced ablation](../graphs/reduced.ttl). This directory retains identical graph, query and shape copies for manuscript references. Both projections belong to the same experiment and release v1.0. The ablation is an information-loss control, not a second dataset version.

## Standards-first patterns

| Concept | Existing vocabulary pattern |
|---|---|
| Lexical bases | OntoLex-Lemon entry and canonical form |
| Tested morphological rules | morph:DerivationRule, morph:RegexReplacement, morph:sourceRegex, morph:targetRegex |
| Applied/matched rule | PROV qualified usage of the actual Morph rule, distinct roles; no historical relation inferred |
| Generated output | prov:Entity with rdf:value and generation provenance |
| Reported etymology | lemonEty:Etymology and EtyLink, source-bound entries only when the source explicitly identifies the relata |
| Surface witnesses | frac:LexicalAttestation linked to the recorded form, frac:observedIn and frac:locus to OA SpecificResource |
| Concordance alternatives | prov:Collection/prov:hadMember, with a separate collection for a unique bilateral selection |
| Catalogue periods and assessments | OA classification and assessing annotations, OWL-Time periods, SKOS codes |
| Strong context | dqv:QualityMeasurement, dqv:isMeasurementOf, dqv:value |
| Raw offset, bracket coordinates, export count, scope | Explicit typed metadata components with dct:hasPart, dct:type, rdf:value. These are not new RDF predicates. |
| File and context checksums | SPDX Checksum with SHA-256 algorithm and xsd:hexBinary value; non-file digests are typed components, not fictitious files |
| Source and review metadata | Dublin Core and PROV-O; separate SKOS states, no claim of human verification |

**OntoLex-Morph:** two rules are actually instantiated. The pinned draft declares morph:replacement as a datatype property with a class range; the profile uses it as the intended RDF relation to a RegexReplacement resource, without claiming OWL 2 DL conformance. The regexes only model the tested formal substitutions. No historical derivation is inferred. A morph:WordFormationRelation is appropriate only where the actual historical or morphological relation is evidenced, not just for strings matching a regular expression.

**FrAC:** the 337 exact recorded surface strings are represented as lexical attestations of forms, not certified period-specific witnesses or disambiguated senses. The raw offset is retained unchanged; oa:TextPositionSelector is deferred until the normalized code-point coordinates and end position are verified.

**lemonEty:** 94 explicit-origin reports support source-scoped Etymology resources. The profile builds 26 links only when the recorded entry scope, related expression, and language permit a source-scoped pair. It does not construct an etymon when none is reported, turn comparison-only records into etymologies, or identify senses across dictionaries. Source-specific lexical entries are not a definitive lexical resource.

**lemonDia:** the model for temporal extents of senses. No independently justified temporal extent of a sense is present in the public projection, so none is manufactured. The documentary period belongs to the source assessment (OWL-Time), not to a lexical sense. Where genuine sense histories are established, use lemonDia's p-sense representation.

**CRMinf/LexInt:** may be reused for explicit propositions and belief assessments when the data provide their content. Acceptance of an AI-assisted review proposal is not an epistemic belief and not a lexicographic publication decision.

## Dependencies

- OntoLex-Lemon: https://www.w3.org/2016/05/ontolex/
- OntoLex-Morph pinned draft: https://github.com/ontolex/morph/blob/d435b00fc0502e3643eebc352ce37e69bcf1b9a2/morph.ttl
- FrAC pinned draft: https://github.com/ontolex/frequency-attestation-corpus-information/blob/174e59e37d64f2f7a538a4273f4690a225a1397c/index.md
- lemonEty original ontology and examples: https://github.com/anasfkhan81/lemonEty (ontology blob 6fd6b139c863f4a65f4359f36e969eb8ff823851)
- lemonDia: Khan, Diaz-Vera and Monachini (2016), https://ceur-ws.org/Vol-1595/paper4.pdf
- OA: https://www.w3.org/TR/annotation-model/ and https://www.w3.org/TR/annotation-vocab/
- PROV-O: https://www.w3.org/TR/prov-o/
- DQV: https://www.w3.org/TR/vocab-dqv/
- OWL-Time: https://www.w3.org/TR/owl-time/
- SKOS: https://www.w3.org/TR/skos-reference/
- Dublin Core: https://www.dublincore.org/specifications/dublin-core/dcmi-terms/
- SPDX 2.3: https://spdx.org/rdf/terms/
- CRMinf: https://cidoc-crm.org/extensions/crminf/html/CRMinf_v1.2.1.html


## Reproduction and examples

- [Public reproduction](../docs/REPRODUCTION.md)
- [Validation results and scope](native/VALIDATION.md)
- [Numbered RDF statements, full IRIs and aliases](native/paper-examples/)
- [Controlled codebook](../docs/vocab/codes.ttl)

The public graphs and benchmark do not expose restricted texts or the full integrated validation graph.
