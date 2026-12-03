# Validation of v1.0

Author-executed replay: Python 3.9.6, RDFLib 7.5.0, pySHACL 0.31.0 and PyOxigraph 0.5.13.

- Qualified public graph: 40,466 triples, 26/26 exact answer matches. Reduced ablation: 3,722 triples, 8/8 supported matches, 18 unsupported tasks. Public pySHACL: five expected outcomes (one conforming graph and four mutations).
- Restricted integrated graph: 214,649 triples, 26/26 public benchmark answer matches and 153/153 global native SPARQL integrity checks. All 12 deliberate mutations detected by PyOxigraph. Targeted pySHACL: 12 clean and 12 mutated focus-node tests (11 distinct constraints), all as expected. Not a second global SHACL validation.
- The corrected chronological constraint C142 requires the relevant interval boundaries and catalogue-period consistency. See [C142](../../validation/C142_corrected.rq).

The Turtle graphs in this repository have exactly the RDF triple sets of the author-validated N-Triples files. The Turtle checksums are recorded in [release metadata](../../release.json) and [SHA256SUMS](../../SHA256SUMS). The independently computed SQL reference answers and the SPARQL task definitions are unchanged from the validated inputs. Full restricted graph, detailed reports and restricted source materials are not redistributed. Query agreement and integrity do not establish independent historical accuracy, general invertibility or OWL 2 DL conformance.

[Aggregate machine-readable report](../../validation/standards-validation-summary.json).
