#!/usr/bin/env python3
"""Check all public release inputs and companion copies without a query engine."""
from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
import json
import re
from rdflib import Graph, RDF

ROOT = Path(__file__).resolve().parents[1]
def read(p): return (ROOT / p).read_text(encoding="utf-8")
def digest(p): return sha256((ROOT / p).read_bytes()).hexdigest()
def load(p): return json.loads(read(p))

def main():
    meta = load("release.json")
    for line in read("SHA256SUMS").splitlines():
        h, p = line.split(None, 1)
        assert digest(p.strip()) == h, p
    tasks = load("queries/tasks.json")
    refs = load("results/reference_answers.json")
    assert [t["id"] for t in tasks] == [f"Q{i:02d}" for i in range(1,27)]
    assert sum(t["coarse_supported"] for t in tasks) == 8
    for t in tasks:
        assert read(f'queries/{t["id"]}.rq') == t["sparql"]
    assert set(refs) == {t["id"] for t in tasks}
    assert load("docs/companion-data/results/reference_answers.json") == {k: {"expected": v} for k,v in refs.items()}
    copies = ["graphs/qualified.ttl","graphs/reduced.ttl","queries/tasks.json",
              "shapes/public-shapes.ttl","validation/standards-validation-summary.json","release.json"]
    copies += [f'queries/{t["id"]}.rq' for t in tasks]
    for p in copies:
        assert digest(p) == digest("docs/companion-data/" + p), p
    for p,key in [("graphs/qualified.ttl","public_projection"),("graphs/reduced.ttl","reduced_projection")]:
        assert digest(p) == meta[key+"_sha256"]
        g = Graph().parse(ROOT/p,format="turtle")
        assert len(g) == meta[key+"_triples"]
        local=("https://example.org/ontolex-morph-pilot","https://andreabellandi.github.io/evidence-aware-diachronic-morphology/id/")
        assert not any(str(predicate).startswith(local) for _,predicate,_ in g)
        assert not any(str(o).startswith(local) for _,_,o in g.triples((None,RDF.type,None)))
        print(p, len(g), "triples, no local domain predicates/classes")
    q = Graph().parse(ROOT/"graphs/qualified.ttl",format="turtle")
    e = Graph().parse(ROOT/"mapping/native/paper-examples/numbered-triples.nt",format="nt")
    assert all(t in q for t in e), "Paper example absent from graph"
    class Page(HTMLParser):
        def __init__(self): super().__init__(); self.ids=set(); self.links=[]
        def handle_starttag(self,tag,attrs):
            a=dict(attrs)
            if "id" in a:
                assert a["id"] not in self.ids, a["id"]
                self.ids.add(a["id"])
            for key in ("src","href"):
                value=a.get(key,"")
                if value.startswith("./"): self.links.append(value.split("#",1)[0].split("?",1)[0])
    page=Page(); page.feed(read("docs/index.html"))
    assert all((ROOT/"docs"/p).is_file() for p in page.links)
    assert set(re.findall(r'\$\("([^"]+)"\)',read("docs/companion-app.mjs"))) <= page.ids
    print("PASS: checksums, 26 tasks, 32 companion copies, RDF examples and local links")
if __name__=="__main__": main()
