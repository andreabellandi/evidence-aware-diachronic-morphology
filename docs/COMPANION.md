# Interactive research companion (validated v1.0 replacement candidate)

The main-branch companion uses the standards-based public graph (40,466 triples) and the explicitly materialized reduced graph (3,722 triples). Both are verified by SHA-256 and count. The archived v1.0 tag and Zenodo record are not switched by this website update.

The explorer navigates native OntoLex, PROV, OA, SKOS, DQV and Dublin Core paths. Legacy instance IRIs remain stable; local code IRIs are individuals, not new predicates or classes. The 26 editable queries use native graph patterns and absolute code IRIs. Replay compares the lexical-value multisets with archived SQL answers. The reduced graph is an ablation; 18 tasks are unsupported. The integrity lab tests the native exclusion condition on a temporary graph. It does not execute global SHACL.

Serve with `python3 -m http.server 8000 --directory docs`; the worker loads pinned Oxigraph 0.5.11 WebAssembly via local vendor or CDN. For an independent runtime smoke test: `npm install --no-save --ignore-scripts oxigraph@0.5.11` and `node docs/companion-smoke-test.mjs`. Native navigation and the laboratory condition were checked locally against the migrated graph; the WebAssembly/browser runtime still requires a network-enabled smoke test.

The restricted 214,649-triple graph and detailed reports are not published. Only aggregate validation results are shown. Public and restricted validation scopes remain distinct. See [validation](../mapping/native/VALIDATION.md) and [rights](DATA.md).
