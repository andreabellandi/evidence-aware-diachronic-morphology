# Standards-only ontology migration — public v30

## Requirement

No new domain class and no new RDF predicate. All asserted types and predicates in the new graph come from existing vocabularies. The project still needs individuals: instance IRIs, SKOS concepts/schemes, PROV roles, DQV metrics, and identifiers for SHACL constraints. Those are not new OWL classes or properties. Local values encode genuine distinctions in the experiment; they must not be interpreted as standard concepts by an application that has not read the codebook.

The earlier 39-property draft is superseded (its Git history remains available). This revision does not alter release v1.0, the original public query projection, archived reports or the existing companion website.

## Materialized public-graph conversion

The deterministic migration of the released public projection has been executed. It checks all original triples by recovering them from the new representation through the documented paths. The actual result is:

| Measure | Value |
|---|---:|
| sourceTriples | 10690 |
| mappedTriples | 40466 |
| recoveredTriples | 10690 |
| missing | 0 |
| extra | 0 |
| localProperties | 0 |
| localClasses | 0 |
| standardPredicates | 55 |
| standardClasses | 27 |
| recordCount | 1147 |
| baseEntries | 40 |
| morphRules | 2 |
| fracAttestations | 337 |
| sourceEtymologyHypotheses | 94 |
| explicitSourceScopedEtyLinks | 26 |

**Scope of the test:** exact source-triple set recovery in the converter's in-memory RDF representation (not a general RDF parser or an independent SPARQL/SHACL engine). The recovered graph contains the original class and property IRIs only as a backwards-compatibility artefact. The standards-only graph does not use them as classes or predicates. The 26 native migrated SPARQL queries and new SHACL constraints have not yet been validated. Do not equate lossless recovery with ontology conformance or historical accuracy. The full 50,124-triple restricted graph was not available. The 79 additional legacy terms found only in the archived shapes have a provisional mapping, not a tested migration.

## Files

- [Machine-readable mapping](mapping.json) — all 8 classes and 64 distinct predicates, including the already-standard dct:source.
- [Complete public term mapping](public-mapping.tsv)
- [Historical shape-term mapping](historical-shape-mapping.tsv)
- [Standards-only Turtle graph](generated/standards-v30.ttl)
- [Migration/recovery report](generated/recovery-report.json)
- [Converter](migrate.mjs) and [command-line entry point](run-migration.mjs)
- [Codebook](../docs/vocab/codes.ttl) — SKOS/PROV/DQV individuals only; not a new domain ontology.

To reproduce with Node.js 22+ (no npm dependencies):

```bash
node mapping/run-migration.mjs
node mapping/run-migration.mjs --compatibility
```

The converter accepts the precise flat RDFLib-generated Turtle syntax of release v1.0 and requires 10,690 source triples. It is not a general-purpose Turtle parser. The source dataset remains the immutable reference.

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

**OntoLex-Morph:** two rules are actually instantiated. The pinned draft declares morph:replacement as a datatype property with a class range; the converter uses it as the intended RDF relation to a RegexReplacement resource, without claiming OWL 2 DL conformance. The regexes only model the tested formal substitutions. No historical derivation is inferred. A morph:WordFormationRelation is appropriate only where the actual historical or morphological relation is evidenced, not just for strings matching a regular expression.

**FrAC:** the 337 exact recorded surface strings are represented as lexical attestations of forms, not certified period-specific witnesses or disambiguated senses. The raw offset is retained unchanged; oa:TextPositionSelector is deferred until the normalized code-point coordinates and end position are verified.

**lemonEty:** 94 explicit-origin reports support source-scoped Etymology resources. The converter builds 26 links only when the recorded entry scope, related expression, and language permit a source-scoped pair. It does not construct an etymon when none is reported, turn comparison-only records into etymologies, or identify senses across dictionaries. Source-specific lexical entries are not a definitive lexical resource.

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

## Next validation gate

Parse the materialized Turtle with an independent RDF library; audit semantic commitments against the pinned dependencies; rewrite and execute the 26 queries directly over the standards-only graph; formulate and test the new SHACL constraints (including controlled mutations). Only after this gate and a corresponding restricted-graph migration should the paper, public companion and research release be switched.
