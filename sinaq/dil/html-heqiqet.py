# Python html.parser ilə id, class, href/src siyahısı: müstəqil həqiqət. python -X utf8 html-heqiqet.py <qovluq> <çıxış> [say]
import sys, os, json
from html.parser import HTMLParser
class P(HTMLParser):
    def __init__(s): super().__init__(); s.id = set(); s.cl = set(); s.ur = set(); s.sc = 0
    def handle_starttag(s, t, a):
        for k, v in a:
            if not v: continue
            if k == 'id': s.id.add(v)
            elif k == 'class': s.cl.update(v.split())
            elif k in ('href', 'src') and 2 <= len(v.strip()) <= 120: s.ur.add(v.strip())
R = []; n = int(sys.argv[3]) if len(sys.argv) > 3 else 80
for d, _, F in os.walk(sys.argv[1]):
    for f in sorted(F):
        if f.endswith(('.html', '.htm')) and len(R) < n:
            y = os.path.join(d, f)
            if os.path.getsize(y) > 600000: continue
            p = P(); p.feed(open(y, encoding='utf-8', errors='replace').read()); R.append(dict(yol=y, id=sorted(p.id), cl=sorted(p.cl), ur=sorted(p.ur)))
json.dump(R, open(sys.argv[2], 'w', encoding='utf-8')); print(len(R), 'fayl')
