# Interactive research companion

A separate static interface to immutable public research release v1.0 (scientific snapshot v30, tag commit 9fde44069795cf66ccd3831152b7de23ebe53d74). The data and release remain unchanged.

## Publish on GitHub Pages

Repository Settings → Pages → Deploy from a branch → main → /docs → Save.

Site URL: https://andreabellandi.github.io/evidence-aware-diachronic-morphology/

Pages must be enabled once by an administrator. No build step or external SPARQL endpoint is needed. Alternatively, serve the repository clone with:

    python3 -m http.server 8000 --directory docs

Open http://localhost:8000/. The file:// protocol does not support the fetch/module worker requirements.

## Reviewer workflow

- Overview: guided examples linked to the research questions.
- Explore RDF: lexical candidate/family search, source reports, surface matches, alignments, and resource-neighbour navigation over actual RDF edges. Inspect scrolls directly to the resource inspector and displays the full IRI and statement counts. Only resources described in the public projection, or family/rule identifiers with meaningful incoming references, are local navigation targets; predicates and class identifiers without records remain plain text. Recorded source URLs open externally. The query projection omits parts of the full lexical ontology layer; no invented links are displayed.
- SPARQL: editable SELECT/ASK workbench, all 26 released queries, qualified and reduced projections, archived SQL reference, live replay and CSV export.
- Integrity: evaluate the selected archived SPARQL constraint on a temporary copy with two controlled alterations. View/download the archived full-graph SHACL reports separately.
- Namespaces: full IRI, short prefix, role, example terms and Turtle alias for every displayed namespace. The project prefixes are not OntoLex standards. The keyword `a` is distinct from the alignment prefix `a:`.
- Data & citation: versioned deposit, downloads and independent reproduction instructions.

“Experimental dataset (v30)” denotes the fixed selected corpus exports and derived records used in the experiment. “Not observed” refers only to these data, not the historical nonexistence of a form. Tables preserve complete words, identifiers and column headings; horizontally scrollable tables accommodate wide data.

## Runtime and scope

Oxigraph 0.5.11 WebAssembly loads the Turtle data inside a module worker, verifies the graph SHA-256 and exact triple count, and reconstructs the reduced projection following the released Python script's whitelist and SHA-256 remapping. The comparison uses the same unordered multiset of lexical values as the archived reference. The website does not recompute the SQL tables; the independent Python reproduction script does so. Unsupported reduced tasks are not treated as incorrect historical answers.

The pinned engine is loaded from jsDelivr with unpkg fallback. To avoid CDN access, install oxigraph@0.5.11 and copy its web.js and corresponding WASM file(s), plus license, to docs/vendor/oxigraph/; the worker tries the local path first. A modern WebAssembly-capable browser and network access to the site and (unless vendored) the pinned CDN are needed. Archived answers remain available if the live engine fails to start.

The companion-data/ files reuse the original v1.0 Git blob IDs. The full graph, restricted source excerpts and internal review notes are not redistributed. The guided experiment evaluates one SPARQL-based violation condition, not a full SHACL engine.

## Runtime smoke test for maintainers

With Node.js 22+ and network access:

    npm install --no-save --ignore-scripts oxigraph@0.5.11
    node docs/companion-smoke-test.mjs

This checks the graph checksum and count, candidate inventory, navigazione evidence, all 26 qualified and eight supported reduced answers, and baseline/mutated outcomes of the selected constraint. To test the browser UI, serve docs/ and exercise query replay, exploration, integrity and CSV downloads. The test script is supplied for independent verification, not itself proof that a live browser run has passed.

Code: repository MIT license. Mirrored data: original release terms. Oxigraph: MIT or Apache-2.0; https://github.com/oxigraph/oxigraph/tree/v0.5.11/js.
