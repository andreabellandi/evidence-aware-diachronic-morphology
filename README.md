# Evidence-aware diachronic morphology

Research materials accompanying *From Morphological Generation to Historical Evidence: A Linguistic Linked Data Framework for Diachronic Morphology*.

The framework uses OntoLex-Morph and related vocabularies to keep formal word generation, source-reported genealogy and documentary evidence distinct. The experiments examine 40 Italian lexical families in the MIDIA corpus, with AI-assisted documentary assessment and human-in-the-loop approval of review decisions.

## Interactive research companion

The [browser-based research companion](https://andreabellandi.github.io/evidence-aware-diachronic-morphology/) provides an RDF resource explorer, an editable SPARQL workbench, live replay of the 26 competency questions, and a guided constraint experiment. The main-branch companion uses the validated standards-based public candidate and archived reference values; it does not expose the restricted integrated graph or re-run its full validation. [Website documentation and activation instructions](docs/COMPANION.md).

## Reproduce the results

Clone this repository and run (Python 3.9 or later):

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/reproduce.py
```

The script recomputes SQL reference answers and runs all 26 SPARQL queries on the public RDF projection. It also checks the origin profiles, chronological exclusions and sensitivity analyses. Results are written to `results/`. See [reproduction details](docs/REPRODUCTION.md).

## Main results

| Indicator | Result |
| --- | ---: |
| Attested rule-matching types with a reported external origin | 29/53 |
| Corroborated exclusions from the selected period-V concordances | 39 |
| Query answers matching the reference | 26/26 |
| SHACL outcomes as expected on the complete v30 snapshot | 7/7 |

## Contents

| Directory | Contents |
| --- | --- |
| `data/` | Derived documentary evidence tables and review decisions |
| `graphs/` | Text-minimized RDF query projection |
| `queries/` | SPARQL queries and SQL reference definitions |
| `shapes/` | SHACL constraints for the complete research graph |
| `scripts/` | Public reproduction script |
| `results/` | Archived and reproduced experimental results |
| `validation/` | Original SHACL reports and checksum verification |
| `reproduction/` | Validator for the restricted, complete v30 snapshot |

The public projection reproduces the query results; it is **not** the complete validated graph. The original source texts, concordance contexts and internal review notes are not redistributed. The source interpretations are not an independent philological gold standard. See [data provenance and rights](docs/DATA.md).

## Citation and licensing

Zenodo: [DOI 10.5281/zenodo.24746901](https://doi.org/10.5281/zenodo.24746901). The exact experimental package is [GitHub release v1.0](https://github.com/andreabellandi/evidence-aware-diachronic-morphology/releases/tag/v1.0).

Use [CITATION.cff](CITATION.cff) to cite the research materials. Original code, queries and constraints: MIT; original contributions to derived data and documentation: CC BY-NC 4.0, subject to source rights. See [license scope](LICENSE.md).

Scientific snapshot: **v30**. Public package: **v1.0**. See [release metadata](release.json) for graph fingerprints and [archive details](docs/RELEASE.md) for the versioned deposit.

## Standards-based migration (validated candidate)

The native candidate has passed independent SPARQL replay (26/26 qualified, eight supported reduced tasks) and five public SHACL tests. The restricted integrated candidate has passed 153 global SPARQL integrity checks and 12 paired targeted pySHACL mutation tests. See [validation scope and results](mapping/native/VALIDATION.md) and [aggregate report](validation/standards-validation-summary.json). The main-branch browser companion now uses the native public candidate; its network-enabled WebAssembly runtime smoke test is pending. The archival v1.0 tag has not yet been switched. No new dataset release is assigned.
