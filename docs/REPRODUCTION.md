# Reproduction

Run the commands in the root README from a fresh clone. Pinned dependencies: RDFLib 7.5.0, PyOxigraph 0.5.13, pySHACL 0.31.0. The two public graphs are materialized and checked using SHA-256, triple counts and a scan for local class/predicate IRIs. The 26 native SPARQL queries are compared as unordered multisets of lexical values with SQL independently evaluated on the public evidence tables and with the frozen reference answers. Individual .rq files and queries/tasks.json agree exactly. Eight reduced tasks are supported; 18 are unsupported, not false historical answers. Reproduction also checks the origin profiles, partial-access and bilateral context sensitivity, review counts and period-V upper bounds.

The public SHACL script runs the baseline and four deliberate mutations. Its expected outcomes are recorded in [validation](../mapping/native/VALIDATION.md). Both scripts write reports under results/generated/. No restricted source or integral graph is needed for public replay.

The restricted 214,649-triple integrated graph is assessed through 153 global native SPARQL checks and paired targeted pySHACL cases, not a second global pySHACL run. Only aggregate results are distributed. Authorized users may request access to the exact restricted validation package, subject to source terms. The public dataset is not a substitute for that input.

For browser-engine replay, see [companion instructions](COMPANION.md).
