# Verified standards-based candidate (3 December 2026)

The author-executed independent replay on Python 3.9.6, RDFLib 7.5.0, pySHACL 0.31.0 and PyOxigraph 0.5.13 passed. This is the consolidation of the candidate for the existing v1.0, not a new version of the dataset and not yet a replacement of the v1.0 tag.

* Public qualified: 40,466 triples, 26/26 exact answer matches. Public reduced: 3,722 triples, 8/8 supported matches, 18 unsupported tasks. Public pySHACL: five expected outcomes (one conforming graph and four mutations).
* Restricted integral: 214,649 triples, 26/26 public benchmark answer matches, all 153 global SPARQL integrity checks passed; 12/12 native mutation detections. Targeted pySHACL: 12 clean and 12 mutated focus-node tests, covering 11 distinct constraints, all as expected. Not a second global SHACL validation.
* C142 was corrected to reject missing interval bounds and catalogue-period mismatches. See ../../validation/C142_corrected.rq.
* The archived source representation (50,124 integrated triples, 10,690 public triples) is a distinct, earlier modelling snapshot of the same experiment. Its seven SHACL tests are not attributed to the migrated graph.

The qualified/reduced Turtle files were compared as RDF triple sets to the exact N-Triples inputs validated by the author. Both sets were identical. Their Turtle SHA-256 values are respectively 94e9a11865204eae3ee5adf348033bd36242ec603b6027dcf86939c9958a682a and db25826e9b24e33951c1a8cbb0b4b49b74595c3f650d2eaaf817729d5fb855ca. The original validated N-Triples hashes are 061ab7c0221e7f7fa6ecb8dca86e28bc5d3333823823b531505ced1ac8b7c245 and 5f50c7c3f90452351f12c54d29e527ba073fa53aba482b675c3b566e9846dbea. Query corrections use absolute code IRIs; the graph is not changed by the corrections.

[Machine-readable aggregate report](../../validation/standards-validation-summary.json). Public shapes: [public-shapes.ttl](public-shapes.ttl). Full restricted inputs and validation reports are not redistributed. Integrity and benchmark agreement are not independent historical accuracy. The repository and site still distinguish the staged candidate from the frozen archival release.
