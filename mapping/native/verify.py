#!/usr/bin/env python3
"""Independent RDFLib verification of standards-only v1.0 candidate material.
Never reconstruct or query the legacy vocabulary."""
from pathlib import Path
import json,csv,sqlite3
from rdflib import Graph, RDF
P=Path(__file__).resolve().parents[2]
N=P/'mapping/native'
M=P/'mapping/generated'
def norm(rows):
    return sorted([['' if v is None else str(v) for v in row] for row in rows])
g=Graph().parse(M/'standards-v30.ttl')
r=Graph().parse(N/'reduced.ttl')
report=json.loads((N/'pattern-regression.json').read_text())
assert len(g)==report['sourceTriples']
assert len(r)==report['reducedTriples']
legacy='https://example.org/ontolex-morph-pilot'
local='https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/'
for graph in (g,r):
    assert not any(str(p).startswith((legacy,local)) for _,p,_ in graph)
    assert not any(str(o).startswith((legacy,local)) for _,_,o in graph.triples((None,RDF.type,None)))
db=sqlite3.connect(':memory:')
for name in ('audit','ledger','occ','align','bichat'):
    with (P/'data'/f'{name}.csv').open(encoding='utf-8-sig',newline='') as f:
        rows=list(csv.DictReader(f)); cols=list(rows[0])
    db.execute('CREATE TABLE '+name+' ('+','.join('"'+c+'" TEXT' for c in cols)+')')
    db.executemany('INSERT INTO '+name+' VALUES ('+','.join('?' for _ in cols)+')',[[row[c] for c in cols] for row in rows])
expected=json.loads((P/'results/archived_hitl_expected_answers.json').read_text())
tasks=json.loads((N/'queries/tasks.json').read_text())
results=[]
for t in tasks:
    q=t['sparql']; assert q==(N/'queries'/f"{t['id']}.rq").read_text()
    ex=norm(db.execute(t['sql']).fetchall());assert ex==expected[t['id']]
    full=norm(g.query(q)); coarse=norm(r.query(q))
    status='MATCH' if full==ex else 'MISMATCH'
    cs=('MATCH' if coarse==ex else 'MISMATCH') if t['coarse_supported'] else 'NOT_SUPPORTED'
    results.append(dict(id=t['id'],qualified=status,coarse=cs))
    print(t['id'],status,cs,flush=True)
assert len(results)==26
assert sum(x['qualified']=='MATCH' for x in results)==26
assert sum(x['coarse']=='MATCH' for x in results)==8
assert sum(x['coarse']=='NOT_SUPPORTED' for x in results)==18
print('PASS: independent RDFLib replay',len(g),len(r))
