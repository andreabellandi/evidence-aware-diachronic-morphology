#!/usr/bin/env python3
"""Reproduce the 26 documentary tasks on the text-minimized public projection.
This does not validate the restricted graph with SHACL or adjudicate source truth.
"""
from pathlib import Path
from collections import Counter, defaultdict
import csv, json, sqlite3, hashlib, zipfile
from rdflib import Graph, RDF
import pyoxigraph as ox
P=Path(__file__).resolve().parents[1]
D=P/'data'; R=P/'results'; OUT=R/'generated'; OUT.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):
    with p.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def norm(rows):return sorted([['' if v is None else str(v) for v in row] for row in rows])
def table(db,name,path):
    rows=read(path); cols=list(rows[0]); db.execute('CREATE TABLE '+name+' ('+','.join('"'+c+'" TEXT' for c in cols)+')'); db.executemany('INSERT INTO '+name+' VALUES ('+','.join('?' for _ in cols)+')',[[r[c] for c in cols] for r in rows])
def oxrows(store, q):
    result=store.query(q)
    return sorted([['' if row[i] is None else row[i].value for i in range(len(result.variables))] for row in result])

def main():
    tasks=json.loads((P/'queries/tasks.json').read_text()); index=json.loads((P/'release.json').read_text())
    for line in (P/'SHA256SUMS').read_text().splitlines():
        digest, name=line.split(None,1); assert sha(P/name.strip())==digest, name
    gp=P/'graphs/qualified.ttl'; rp=P/'graphs/reduced.ttl'
    g=ox.Store(); g.load(path=str(gp),format=ox.RdfFormat.TURTLE)
    red=ox.Store(); red.load(path=str(rp),format=ox.RdfFormat.TURTLE)
    assert len(g)==index['public_projection_triples'] and len(red)==index['reduced_projection_triples']
    local=('https://example.org/ontolex-morph-pilot','https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/')
    for p in (gp,rp):
        graph=Graph().parse(p)
        assert not any(str(predicate).startswith(local) for _,predicate,_ in graph)
        assert not any(str(o).startswith(local) for _,_,o in graph.triples((None,RDF.type,None)))
    assert len(tasks)==26 and sum(t['coarse_supported'] for t in tasks)==8
    for t in tasks: assert (P/'queries'/f"{t['id']}.rq").read_text()==t['sparql']
    db=sqlite3.connect(':memory:')
    for n in ('audit','ledger','occ','align','bichat'):table(db,n,D/(n+'.csv'))
    expected={t['id']:norm(db.execute(t['sql']).fetchall()) for t in tasks}
    # Check against archived restricted-graph answers, not against an invented expected result.
    assert expected==json.loads((R/'reference_answers.json').read_text())
    results=[]; answers={}
    for t in tasks:
        id=t['id']; ex=expected[id]; full=oxrows(g,t['sparql']); coarse=oxrows(red,t['sparql']); status='MATCH' if full==ex else 'MISMATCH'; cs=('MATCH' if coarse==ex else 'MISMATCH') if t['coarse_supported'] else 'NOT_SUPPORTED'
        results.append(dict(id=id,group=t['group'],qualified=status,coarse=cs,reference_rows=len(ex)));answers[id]=dict(expected=ex,qualified=full,coarse_raw=coarse);print(id,status,cs,flush=True)
    assert all(r['qualified']=='MATCH' for r in results) and sum(r['coarse']=='MATCH' for r in results)==8 and sum(r['coarse']=='NOT_SUPPORTED' for r in results)==18
    with (OUT/'public_replay_tasks.csv').open('w',newline='',encoding='utf8') as f:w=csv.DictWriter(f,fieldnames=list(results[0]));w.writeheader();w.writerows(results)
    (OUT/'public_replay_answers.json').write_text(json.dumps(answers,indent=2,ensure_ascii=False)+'\n')
    ledger=read(D/'ledger.csv'); audit=read(D/'audit.csv'); decisions=read(D/'review_decisions.csv'); adds=read(D/'added_reports.csv'); correction_index=read(D/'correction_index.csv'); occ=read(D/'occ.csv'); align=read(D/'align.csv'); positions=read(D/'constitutional_positions.csv'); targets=read(D/'targets.csv')
    limited={r['record_key'] for r in decisions if r['access']=='PARTIAL_INDEXED_OR_PDF'}; limited_reviews={r['review_id'] for r in decisions if r['access']=='PARTIAL_INDEXED_OR_PDF'}; omit=limited|{r['report_id'] for r in correction_index if r['operation']=='ADD_REPORT' and r['review_id'] in limited_reviews}
    def profiles(ll):
        m=defaultdict(set)
        for r in ll:
            if r['origin_class']:m[(r['family_id'],r['lemma'])].add(r['origin_class'])
        return dict(Counter('/'.join(sorted(m[(r['family_id'],r['target_lemma'])])) or 'UNRESOLVED' for r in audit if r['formally_generated']=='YES'))
    prof=profiles(ledger); strict=profiles([r for r in ledger if r['report_id'] not in omit]); assert prof=={'EXTERNAL/ITALIAN':3,'EXTERNAL':26,'ITALIAN':22,'UNRESOLVED':2};assert strict=={'EXTERNAL/ITALIAN':3,'EXTERNAL':26,'ITALIAN':17,'UNRESOLVED':7};assert len(omit)==13
    cut={}
    for k in range(1,6):
        cut[str(k)]=sum(r['text_id']=='GIU5_COSTITUZ00' and r['archived_v11_excluded']=='True' and bool(json.loads(r['top_candidate_scores_json'])) and all(min(s[1:])>=k for s in json.loads(r['top_candidate_scores_json'])) and all(s.startswith('EXCLUDE_') for s in r['candidate_statuses'].split('|')) for r in align)
    assert list(cut.values())==[39,39,37,37,35]
    assert len(ledger)==125 and len(decisions)==204 and len(adds)==8
    assert Counter(r['accepted_status'] for r in decisions)=={'ACCEPTED_AI_CONFIRMATION':193,'ACCEPTED_AI_CORRECTION':11}
    assert all(r['independent_human_source_verification']=='NOT_ATTESTED' for r in decisions)
    assert len(positions)==47 and len(occ)==337 and len(align)==337 and len(targets)==78
    periodv=[r for r in occ if r['period']=='V']; assert len(periodv)==238 and sum(r['excluded_period_V']=='False' for r in periodv)==191
    checks=dict(public_projection_triples=len(g),queries_matched=26,coarse_supported_matches=8,coarse_unsupported=18,source_reports=len(ledger),accepted_decisions=len(decisions),accepted_corrections=11,profiles=prof,partial_access_omission_profiles=strict,partial_records_omitted=len(omit),context_cutoffs=cut,period_V_positions=len(periodv),period_V_position_upper_bound=191,period_V_export_rows=sum(int(r['period_5']) for r in targets),period_V_export_upper_bound=sum(int(r['v26_upper_bound']) for r in targets),historical_gold=False)
    assert checks['period_V_export_rows']==3294 and checks['period_V_export_upper_bound']==3255
    (OUT/'public_replay_summary.json').write_text(json.dumps(checks,indent=2)+'\n');print(json.dumps(checks,indent=2))
if __name__=='__main__':main()
