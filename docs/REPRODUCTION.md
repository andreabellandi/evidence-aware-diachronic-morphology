# Reproduction

## Public replay

Run the commands in the root README from a fresh clone. The only required external Python package is RDFLib 7.5.0. The script uses Python's built-in SQLite engine to derive reference answers from the evidence tables independently of the SPARQL execution. It compares both with the archived reference answers. Query definitions in `queries/tasks.json` contain both forms of the queries; individual `.rq` files are provided for inspection. `Q09_initial.rq` preserves the initial, incomplete query, which was corrected without changing the original reference.

Expected outcomes are recorded in `results/public_replay_summary.json` and `results/public_replay_tasks.csv`: 26 qualified matches, eight supported matches on the reduced representation and 18 unsupported tasks. Unsupported tasks do not constitute incorrect historical predictions. The partial-access restriction omits 13 reports (12 partly accessed records and one derived report); the contextual-threshold analysis varies the cutoff while retaining candidate rankings. The replay verifies the stored qualified evidence, rather than re-reading the original texts or re-adjudicating the sources.

## Full-graph SHACL validation

The complete restricted v30 graph has 50,124 triples; the public query projection has 10,690. The seven standard SHACL tests were executed by the author with pySHACL 0.31.0, RDFLib 7.5.0 and Python 3.9.6. `validation/validation_reports_v30.zip` preserves the returned reports; `validation/v30_verified_summary.json` records verification of the graph and shape hashes and the expected focus nodes. The unaltered graph conformed and all six deliberate mutations were detected. The thirteen earlier tests refer to earlier frozen graphs and are summarized separately.

For authorized access to the complete byte-exact `v30_integrated.ttl`, contact the repository maintainer; availability depends on the underlying source terms. Place that graph and both exact shape files from `shapes/` alongside `reproduction/validate_v30.py` in a separate working copy. Then run:

```bash
python -m pip install -r reproduction/requirements-shacl.txt
python reproduction/validate_v30.py --preflight
python reproduction/validate_v30.py
```

Do not substitute the public projection for the restricted graph: its hash and scope differ. This is a reproducible procedure conditional on access to the original graph, not a claim that the complete validation can be rerun using the public files alone. SHACL consistency is not historical accuracy.

## Historical records

Files prefixed `archived_` describe the state at their original experimental stage. In particular, older `NOT_RUN` SHACL fields and pending review statuses predate the final author-executed v30 tests and decision approval. Use `release.json` and `validation/v30_verified_summary.json` for the final state. The original historical files are retained unchanged to make the revision history auditable.
