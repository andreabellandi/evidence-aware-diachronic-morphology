# Versioned archival deposit

Public package: **v1.0**. Scientific snapshot: **v30**. The DOI has not yet been assigned.

1. Before archiving, confirm creator metadata (including any additional research-material contributors) in `CITATION.cff`, and the scope of reuse permissions in `LICENSE.md`.
2. Connect the public repository to Zenodo at https://zenodo.org/account/settings/github/ and enable it before publishing a release.
3. Create a GitHub release with tag `v1.0`, title `v1.0 - Research materials (scientific snapshot v30)`, and the release-ready commit as the target.
4. Check the Zenodo record and its version DOI. The record should identify the data and code as a mixed research package: original code/queries/shapes are MIT, original project contributions to data/results/documentation are CC BY-NC 4.0, and third-party rights remain unaffected. Do not select a blanket permissive license for all files. If the imported license metadata is incomplete, correct it and retain the component-specific scope in the description.
5. Add the actual version DOI to the paper's Data Availability Statement. Cite that version, not just the evolving repository.

Release description: public query-replay package for the revised v30 research dataset. It preserves 125 source reports, 204 accepted AI-assisted review decisions, 26 executable research questions, the 10,690-triple query projection and archived reports for the seven full-graph SHACL tests. The 50,124-triple complete graph and source texts are restricted; full-graph SHACL replay requires authorized access. The public projection reproduces the 26 reference answers but is not the graph validated by SHACL.

Official integration guidance: https://help.zenodo.org/docs/github/enable-repository/ and https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content
