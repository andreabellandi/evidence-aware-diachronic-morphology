#!/usr/bin/env python3
"""Replay the five author-tested public SHACL outcomes; no restricted inputs."""
from pathlib import Path
import hashlib, json, platform, sys
from rdflib import Graph, RDF, Namespace
from rdflib.namespace import SH
import rdflib, pyshacl
P=Path(__file__).resolve().parents[1]
OUT=P/'results/generated/public-shacl'; OUT.mkdir(parents=True,exist_ok=True)
D=Namespace('http://purl.org/dc/terms/')
V=Namespace('http://www.w3.org/ns/prov#')
O=Namespace('http://www.w3.org/ns/oa#')
C=Namespace('https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/code/')
M=Namespace('http://www.w3.org/ns/lemon/morph#')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    meta=json.loads((P/'release.json').read_text())
    gp=P/'graphs/qualified.ttl'; sp=P/'shapes/public-shapes.ttl'
    assert sha(gp)==meta['public_projection_sha256'] and sha(sp)==meta['public_shapes_sha256']
    g=Graph().parse(gp); shapes=Graph().parse(sp)
    assert len(g)==40466
    reviews=list(g.subjects(D.type,C['record/ReviewDecision'])); rules=sorted(g.subjects(RDF.type,M.DerivationRule))
    assert len(reviews)==204 and len(rules)==2
    review=Namespace('https://example.org/ontolex-morph-pilot/v30/')['review/L015']; assert review in reviews
    activity=g.value(review,V.wasGeneratedBy)
    annotation=next(a for a in g.subjects(O.hasTarget,review) if (a,O.hasBody,C['value/HumanSourceVerification/NOT_ATTESTED']) in g)
    replacement=g.value(rules[0],M.replacement)
    cases=[('baseline',True,None,lambda h:None),
           ('missing_review_method',False,review,lambda h:h.remove((activity,D.description,None))),
           ('false_human_verification',False,review,lambda h:h.set((annotation,O.hasBody,C['value/HumanSourceVerification/ATTESTED']))),
           ('missing_rule_replacement',False,rules[0],lambda h:h.remove((rules[0],M.replacement,None))),
           ('missing_source_regex',False,replacement,lambda h:h.remove((replacement,M.sourceRegex,None)))]
    rows=[]
    for name,expected,focus,mutate in cases:
        h=Graph(); h+=g; mutate(h)
        conforms,r,report=pyshacl.validate(h,shacl_graph=shapes,advanced=True,inference='none',abort_on_first=False)
        found=focus is None or focus in set(r.objects(None,SH.focusNode))
        row=dict(case=name,expected_conforms=expected,conforms=bool(conforms),focus_detected=found,expected_met=bool(conforms)==expected and found,violations=len(set(r.subjects(RDF.type,SH.ValidationResult))))
        rows.append(row); print(row,flush=True)
        r.serialize(OUT/(name+'.ttl'),format='turtle'); (OUT/(name+'.txt')).write_text(str(report))
    result=dict(scope='Public graph only',versions=dict(python=platform.python_version(),rdflib=rdflib.__version__,pyshacl=pyshacl.__version__),cases=rows,passed=all(r['expected_met'] for r in rows))
    (OUT/'summary.json').write_text(json.dumps(result,indent=2)+'\n')
    return 0 if result['passed'] else 1
if __name__=='__main__':sys.exit(main())
