# Native standards-only v1.0 replacement material

This directory is a transient validation staging area, not another dataset release. The 26 queries use only standard predicates and class identifiers, and run directly against `../generated/standards-v30.ttl`; the reduced graph retains only the original ablation's information through the new standard patterns. `pattern-regression.json` records actual direct pattern evaluation (not an independent SPARQL engine). To run the independent RDFLib check from the repository root: `pip install -r requirements.txt` then `python mapping/native/verify.py`. The archived release is not switched until this check and the revised validation gate pass. No new release number is assigned.

## Independent validation completed

See [VALIDATION.md](VALIDATION.md) for the author-executed results, exact scope and limitations. The queries have been corrected to use absolute code IRIs. The v1.0 tag remains unchanged while public materials are consolidated.
