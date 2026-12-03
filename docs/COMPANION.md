# Interactive research companion (v1.0)

The site loads only the 40,466-triple qualified graph and its 3,722-triple ablation. Both are verified by SHA-256 and count. The explorer navigates native OntoLex, PROV, OA, SKOS, DQV and Dublin Core paths. Local codes are individuals; retained instance identifiers do not introduce ontology terms.

The 26 editable native queries compare with the frozen SQL reference. The integrity laboratory tests a native exclusion condition in a temporary graph. It does not execute global SHACL.

Run the companion locally:

```bash
python3 -m http.server 8000 --directory docs
```

Open http://localhost:8000. Oxigraph 0.5.11 is loaded via the pinned WebAssembly distribution. For Node runtime testing:

```bash
npm install --no-save --ignore-scripts oxigraph@0.5.11
node docs/companion-smoke-test.mjs
```

For offline hosting, place the package's web.js and web_bg.wasm in docs/vendor/oxigraph/ (with its license). The worker tries local assets first, then pinned CDN URLs. The Node smoke test checks actual graph bytes, candidate navigation, the 26 queries and baseline/mutated laboratory cases. The GitHub Actions workflow runs the Node smoke test and a real headless Chromium test with locally installed, pinned WebAssembly assets. From a network-enabled checkout the browser test can also be executed with `npm install --no-save --ignore-scripts oxigraph@0.5.11 playwright@1.51.1`, `npx playwright install chromium`, then `node docs/companion-browser-test.mjs`. The test's local vendor copies are not part of the archived graph.

The restricted integrated graph and detailed reports are not published. See [validation](../mapping/native/VALIDATION.md) and [rights](DATA.md).
