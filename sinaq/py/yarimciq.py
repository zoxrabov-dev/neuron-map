# Yarımçıq kod: fayl kəsilir və ya ortasında bir yer pozulur; heç vaxt atmamalı, bütöv faylın həmin hissəsindəki tərif və istinadlar qalmalıdır.
# python -X utf8 -B yarimciq.py <qovluq> [say] [--goster]
import collections, os, random, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib'))
import oxu_py
kok, say = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 30
r = random.Random(7)
F = []
for d, ds, fs in os.walk(kok):
    ds[:] = sorted(x for x in ds if x not in ('test', 'tests', 'idle_test', '__pycache__', 'site-packages'))
    F += [os.path.join(d, f) for f in sorted(fs) if f.endswith('.py') and 3000 < os.path.getsize(os.path.join(d, f)) < 90000]
F = [F[int(i * len(F) / say)] for i in range(say)]


def kesik(s):                                   # fayl istənilən işarədə bitir
    k = r.randrange(len(s) // 4, len(s)); return s[:k], s[:k].count('\n'), None
def moter(s):                                   # bir bağlayan mötərizə itib
    z = [i for i, c in enumerate(s) if c in ')]}']; k = r.choice(z); return s[:k] + s[k + 1:], None, s[:k].count('\n') + 1
def dirnaq(s):                                  # bir dırnaq itib
    z = [i for i, c in enumerate(s) if c in '"\'']; k = r.choice(z); return s[:k] + s[k + 1:], None, s[:k].count('\n') + 1
def sert(s):                                    # yazılmaqda olan sətir
    L = s.split('\n'); k = r.randrange(5, len(L)); g = len(L[k]) - len(L[k].lstrip()); L.insert(k, ' ' * g + r.choice(['if x.', 'def yeni(a, b', 'x = foo(', 'for i in', 'return {"a": ', 'try:', 'else', 'class', '@', 'y = "abc'])); return '\n'.join(L), None, k + 1
def girinti(s):                                 # bir sətrin girintisi pozulub
    L = s.split('\n'); z = [i for i, x in enumerate(L) if x[:4] == '    ']; k = r.choice(z); L[k] = '  ' + L[k] if r.random() < .5 else L[k][2:]; return '\n'.join(L), None, k + 1


def bax(o, son=None):
    T = collections.Counter(h['ad'] for h in o['h'][1:] if son is None or h['b'] <= son)
    I = {(o['h'][h]['ad'], n, a) for h, n, a, l, e in o['r'] if e != 'sql' and (son is None or l <= son and o['h'][h]['b'] <= son)}
    return T, I
for ad, f in (('kəsilmiş fayl', kesik), ('itən mötərizə', moter), ('itən dırnaq', dirnaq), ('yazılan sətir', sert), ('pozulmuş girinti', girinti)):
    n = pis = t0 = ti = i0 = ii = 0; uzun = 0; zeif = []
    for y in F:
        s = open(y, encoding='utf-8', errors='replace').read()
        b, son, yer = f(s)
        a = time.perf_counter()
        try:
            o = oxu_py.oxu('a.py', b)
            assert o and o['h'][0]['b'] == b.count('\n') + 1 and all(1 <= h['a'] <= h['b'] <= b.count('\n') + 1 for h in o['h'])
        except Exception as e:
            pis += 1; print('ATDI', os.path.basename(y), type(e).__name__, e); continue
        v = time.perf_counter() - a; uzun = max(uzun, v); n += 1
        T, I = bax(oxu_py.oxu('a.py', s), son); T2, I2 = bax(o)
        x, z = sum(T.values()), sum((T - T2).values()); t0 += x; ti += z; i0 += len(I); ii += len(I - I2)
        zeif.append((round(len(I - I2) / max(len(I), 1), 2), os.path.basename(y), yer or son, z, o['kor'][0] if o['kor'] else ''))
    print(f'{ad:17} {n} fayl, atan {pis}; tərif {t0}, itən {ti} ({100 * ti / t0:.1f} %); istinad {i0}, itən {ii} ({100 * ii / i0:.1f} %); ən uzun {uzun:.2f} s')
    if '--goster' in sys.argv:
        for q in sorted(zeif, reverse=True, key=lambda q: q[0])[:5]: print('   ', q)
