#!/usr/bin/env python3
"""Standard SHACL validation of the frozen v30 snapshot; no claims of philological truth."""
from pathlib import Path
import hashlib
import json
import platform
import sys
import time
import zipfile
import shutil
from rdflib import Graph, Namespace, Literal, RDF, URIRef
from rdflib.namespace import SH
import rdflib

ROOT = Path(__file__).resolve().parent
P = ROOT / 'v30_integrated.ttl'
S = ROOT / 'v29_all_shapes.ttl'
HITL = ROOT / 'v30_review_shapes.ttl'
OUT = ROOT / 'validation_reports_v30'
ZIP = ROOT / 'validation_reports_v30.zip'
V = Namespace('https://example.org/ontolex-morph-pilot/v27/')
N = Namespace('https://example.org/ontolex-morph-pilot/v29/')
H = Namespace('https://example.org/ontolex-morph-pilot/v30/')
EXPECTED_GRAPH = 'e1f70cc9176c764f3c0d0af516a0a00d8baf9d5dad1bc73951df5e420cf1846e'
EXPECTED_LEGACY_SHAPES = '52ca2d4b7ea6e34da09cffd293f95655a1e76c50d83e20b9297392a60a2308ba'

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def main():
    require(sha(P) == EXPECTED_GRAPH, 'Graph checksum mismatch: use the frozen v30 graph.')
    require(sha(S) == EXPECTED_LEGACY_SHAPES, 'Inherited shape checksum mismatch.')
    base = Graph().parse(P, format='turtle')
    shapes = Graph().parse(S, format='turtle')
    shapes.parse(HITL, format='turtle')
    scoped = sorted(set(base.subjects(V.role, Literal('SENSE_CALQUE'))) |
                    set(base.subjects(V.role, Literal('SENSE_INFLUENCE'))))
    assessments = sorted(set(base.subjects(RDF.type, N.DocumentaryAssessment)))
    reviews = sorted(set(base.subjects(RDF.type, H.ReviewDecision)))
    require(len(base) == 50124, 'Unexpected graph size.')
    require(len(scoped) == 3 and len(assessments) == 1 and len(reviews) == 204,
            'Unexpected number of target records.')
    review = H['review/L015']
    require(review in reviews, 'Expected review record missing.')
    ass = assessments[0]
    cases = [('integrated_v30', None, True, None)]
    for i, subject in enumerate(scoped, 1):
        cases.append(('sense_origin_promotion_' + str(i),
                      lambda g, s=subject: g.add((s, V.originClass, Literal('EXTERNAL'))), False, subject))
    cases.extend([
        ('bichat_wrong_period', lambda g: g.set((ass, N.period, Literal('V'))), False, ass),
        ('review_missing_method', lambda g: g.remove((review, H.reviewMethod, None)), False, review),
        ('review_unattested_promoted', lambda g: g.set((review, H.humanSourceVerification, Literal('ATTESTED'))), False, review),
    ])
    print('Input checks OK: %s triples, %s review decisions, %s cases.' % (len(base), len(reviews), len(cases)), flush=True)
    if '--preflight' in sys.argv:
        print('Preflight only: standard SHACL NOT executed.', flush=True)
        return 0
    try:
        import pyshacl
    except ImportError:
        print('Missing pySHACL. Install requirements.txt in the virtual environment.', file=sys.stderr)
        return 2
    OUT.mkdir(exist_ok=True)
    # Use a clean report directory to avoid mixing old and new results.
    for f in OUT.iterdir():
        if f.is_file():
            f.unlink()
    results = []
    print('pySHACL %s; RDFLib %s; Python %s' % (pyshacl.__version__, rdflib.__version__, platform.python_version()), flush=True)
    for i, (name, mutation, expected, focus) in enumerate(cases, 1):
        print('[%d/%d] %s' % (i, len(cases), name), flush=True)
        g = Graph(); g += base
        if mutation:
            mutation(g)
        start = time.monotonic()
        result = dict(case=name, expected_conforms=expected, expected_focus=str(focus) if focus else None,
                      graph_triples=len(g))
        try:
            conforms, report, message = pyshacl.validate(g, shacl_graph=shapes, advanced=True,
                                                         inference='none', abort_on_first=False)
            if not isinstance(report, Graph):
                raise RuntimeError(str(message))
            count = len(set(report.subjects(RDF.type, SH.ValidationResult)))
            found = None if focus is None else focus in set(report.objects(None, SH.focusNode))
            met = bool(conforms) == expected and (found is None or found)
            result.update(conforms=bool(conforms), expected_met=met, validation_results=count,
                          focus_detected=found)
            report.serialize(OUT / (name + '_report.ttl'), format='turtle')
            (OUT / (name + '_report.txt')).write_text(str(message), encoding='utf-8')
        except Exception as exc:
            result.update(expected_met=False, error=repr(exc))
            (OUT / (name + '_error.txt')).write_text(repr(exc), encoding='utf-8')
        result['elapsed_seconds'] = round(time.monotonic() - start, 3)
        results.append(result)
        print(json.dumps(result, ensure_ascii=False), flush=True)
    summary = dict(python=platform.python_version(), pyshacl=pyshacl.__version__, rdflib=rdflib.__version__,
                   graph_sha256=sha(P), inherited_shapes_sha256=sha(S), review_shapes_sha256=sha(HITL),
                   graph_triples=len(base), review_decisions=len(reviews),
                   parameters=dict(advanced=True, inference='none', abort_on_first=False),
                   expected_outcomes_met=sum(bool(r['expected_met']) for r in results),
                   total_cases=len(cases), cases=results,
                   scope='SHACL consistency of frozen v30 against inherited v29 and new snapshot-specific review shapes; not independent philological validation.')
    (OUT / 'summary.json').write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding='utf-8')
    # Include exact shapes for verification of the report hashes.
    shutil.copyfile(S, OUT / S.name)
    shutil.copyfile(HITL, OUT / HITL.name)
    with zipfile.ZipFile(ZIP, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        for f in sorted(OUT.iterdir()):
            if f.is_file():
                z.write(f, arcname=OUT.name + '/' + f.name)
    print('Expected outcomes: %d/%d' % (summary['expected_outcomes_met'], len(cases)), flush=True)
    print('Return this file: %s' % ZIP, flush=True)
    return 0 if all(r['expected_met'] for r in results) else 1

if __name__ == '__main__':
    sys.exit(main())
