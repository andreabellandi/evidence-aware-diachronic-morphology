#!/usr/bin/env python3
"""Reproduce the 26 documentary tasks on the text-minimized public projection.
This does not validate the restricted graph with SHACL or adjudicate source truth.
"""
from pathlib import Path
from collections import Counter, defaultdict
import csv, json, sqlite3, hashlib, zipfile
from rdflib import Graph, Namespace, RDF, URIRef
from rdflib.namespace import DCTERMS, SH
P=Path(__file__).resolve().parents[1]
D=P/'data'; R=P/'results'; R.mkdir(exist_ok=True)
V,E,A=(Namespace('https://example.org/ontolex-morph-pilot/'+x+'/') for x in ('v27','v25','v26'))
H=Namespace('https://example.org/ontolex-morph-pilot/v30/')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):
    with p.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def norm(rows):return sorted([['' if v is None else str(v) for v in row] for row in rows])
def table(db,name,path):
    rows=read(path); cols=list(rows[0]); db.execute('CREATE TABLE '+name+' ('+','.join('"'+c+'" TEXT' for c in cols)+')'); db.executemany('INSERT INTO '+name+' VALUES ('+','.join('?' for _ in cols)+')',[[r[c] for c in cols] for r in rows])
def coarse_projection(g):
    # Same deliberately reduced projection as the archived v28 evaluation.
    wl={V.ObservedTargetAudit:{V.targetLemma,V.baseLemma,V.formalRuleMatch,V.matchesRule,V.exportRows,V.hasReport,V.candidate},V.SourceReport:{V.sourceName,DCTERMS.source},E.Candidate:{E.lemma,E.family,E.formallyGenerated},E.SurfaceMatch:{E.candidate,E.document,E.surface},E.Document:{E.textId,E.period}}
    out=Graph(); remap={s:URIRef('urn:coarse:surface:'+hashlib.sha256(str(s).encode()).hexdigest()) for s in g.subjects(RDF.type,E.SurfaceMatch)}
    for cls,props in wl.items():
        for s in g.subjects(RDF.type,cls):
            out.add((remap.get(s,s),RDF.type,cls))
            for p in props:
                for o in g.objects(s,p):out.add((remap.get(s,s),p,remap.get(o,o)))
    return out

def main():
    tasks=json.loads((P/'queries/tasks.json').read_text()); index=json.loads((P/'release.json').read_text()); gp=P/'graphs/v30_query_projection.ttl'; assert sha(gp)==index['public_projection_sha256']; g=Graph().parse(gp); assert len(g)==index['public_projection_triples']; red=coarse_projection(g)
    db=sqlite3.connect(':memory:')
    for n in ('audit','ledger','occ','align','bichat'):table(db,n,D/(n+'.csv'))
    expected={t['id']:norm(db.execute(t['sql']).fetchall()) for t in tasks}
    # Check against archived restricted-graph answers, not against an invented expected result.
    assert expected==json.loads((R/'archived_hitl_expected_answers.json').read_text())
    results=[]; answers={}
    for t in tasks:
        id=t['id']; ex=expected[id]; full=norm(g.query(t['sparql'])); coarse=norm(red.query(t['sparql'])); status='MATCH' if full==ex else 'MISMATCH'; cs=('MATCH' if coarse==ex else 'MISMATCH') if t['coarse_supported'] else 'NOT_SUPPORTED'
        results.append(dict(id=id,group=t['group'],qualified=status,coarse=cs,reference_rows=len(ex)));answers[id]=dict(expected=ex,qualified=full,coarse_raw=coarse);print(id,status,cs,flush=True)
    assert all(r['qualified']=='MATCH' for r in results) and sum(r['coarse']=='MATCH' for r in results)==8
    with (R/'public_replay_tasks.csv').open('w',newline='',encoding='utf8') as f:w=csv.DictWriter(f,fieldnames=list(results[0]));w.writeheader();w.writerows(results)
    (R/'public_replay_answers.json').write_text(json.dumps(answers,indent=2,ensure_ascii=False)+'\n')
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
    (R/'public_replay_summary.json').write_text(json.dumps(checks,indent=2)+'\n');print(json.dumps(checks,indent=2))
if __name__=='__main__':main()
