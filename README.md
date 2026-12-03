# Evidence-aware diachronic morphology

Research materials for *From Morphological Generation to Historical Evidence: A Linguistic Linked Data Framework for Diachronic Morphology* (Andrea Bellandi, Institute for Computational Linguistics “A. Zampolli”, National Research Council, Pisa, Italy).

**Version 1.0** uses OntoLex-Morph, OntoLex-Lemon, FrAC, lemonEty, PROV-O, Web Annotation, DQV, SKOS, OWL-Time and related existing RDF vocabularies. No new domain classes or predicates are introduced. The experiment keeps formal generation, source-reported genealogy and documentary evidence distinct, using 40 Italian lexical families in MIDIA. AI-assisted documentary assessment is subject to author approval of recorded decisions, not claimed independent human source verification.

## Explore the data

[Interactive research companion](https://andreabellandi.github.io/evidence-aware-diachronic-morphology/) — browse the lexical resources and their evidence, execute 26 editable SPARQL queries, compare the qualified and reduced projections, inspect the exclusion policy, and download the data.

## Results

| Indicator | Result |
| --- | ---: |
| Lexical families / candidate nominalizations / observed candidates | 40 / 78 / 57 |
| Rule-matching observed types with reported external origin | 29/53 |
| Corroborated exclusions from 3,294 selected period-V concordances | 39 |
| Public qualified graph / reduced ablation | 40,466 / 3,722 triples |
| Exact SPARQL matches, qualified | 26/26 |
| Reduced tasks supported and matched / unsupported | 8 / 18 |
| Public pySHACL outcomes as expected | 5/5 |
| Restricted integrated graph: global native integrity checks | 153/153 |
| Restricted integrated graph: paired targeted mutation cases | 12/12 |

The restricted integrated graph (214,649 triples) is not distributed. Its 153 global checks use PyOxigraph; the 12 clean/mutated focus-node pairs use pySHACL on 11 distinct constraints. This is not a double global SHACL validation or a historical gold standard.

## Reproduce

[![Public validation](https://github.com/andreabellandi/evidence-aware-diachronic-morphology/actions/workflows/validate-public.yml/badge.svg)](https://github.com/andreabellandi/evidence-aware-diachronic-morphology/actions/workflows/validate-public.yml)


```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/reproduce.py
python scripts/validate_public.py
```

The first script verifies the input checksums, recomputes SQL reference answers from the evidence tables, executes the native queries on both graphs and reproduces the empirical sensitivity checks. The second runs the five public SHACL tests. Generated reports are written under `results/generated/`. See [reproduction](docs/REPRODUCTION.md).

## Materials

| Directory | Contents |
| --- | --- |
| [data](data/) | Derived evidence tables, including the final 125 source reports and 204 review decisions |
| [graphs](graphs/) | Qualified public graph and deliberately reduced ablation |
| [queries](queries/) | 26 native SPARQL tasks and independent SQL definitions |
| [shapes](shapes/) | Public SHACL shapes |
| [scripts](scripts/) | Public reproduction and validation |
| [results](results/) | Reference answers |
| [validation](validation/) | Aggregate validation results and corrected C142 |
| [mapping](mapping/) | Application-profile documentation, pinned vocabularies and numbered manuscript RDF examples |
| [docs](docs/) | Interactive companion, codebook and supporting documentation |

The mapping and website graph/query copies have the same bytes as the canonical public files; they are not alternative versions. [Release metadata and checksums](release.json).

## Citation, access and licensing

**Dataset v1.0:** Bellandi, A. (2026). *Evidence-aware Diachronic Morphology: Research Materials*. Zenodo. [DOI 10.5281/zenodo.24777698](https://doi.org/10.5281/zenodo.24777698). The DOI was reserved for this package before publication; consult its landing page for publication status. See [CITATION.cff](CITATION.cff) and [archival instructions](docs/RELEASE.md). The [public validation and Chromium regression run](https://github.com/andreabellandi/evidence-aware-diachronic-morphology/actions/runs/47080037527) passed on the scientific inputs, which are unchanged by this citation update.

Original code, queries and shapes are MIT licensed; original contributions to data, results and documentation are CC BY-NC 4.0, subject to third-party source rights. See [license](LICENSE.md) and [data provenance](docs/DATA.md). The complete graph, original corpus texts, restricted source contexts and internal review notes are not redistributed.
