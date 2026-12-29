// Dil hallarının sınağı: hər sətir — kod, gözlənilən istinadlar ('+' olmalıdır, '-' olmamalıdır).  node hallar.mjs
import { oxuPy, pySintaksis } from '../../lib/oxu-py.mjs';
const S = [];
const hal = (ad, metn, ...sert) => S.push([ad, metn, sert]);
const r = (hisse, nov, ad, el) => o => o.r.some(x => o.h[x[0]].ad === hisse && x[1] === nov && x[2] === ad && (el === undefined || JSON.stringify(x[4]) === JSON.stringify(el)));
const yox = (hisse, nov, ad) => o => !r(hisse, nov, ad)(o);
const h = (ad, x) => o => o.h.some(z => z.ad === ad && Object.entries(x).every(([k, v]) => JSON.stringify(z[k]) === JSON.stringify(v)));
const im = (...z) => o => o.i.some(x => JSON.stringify(x.slice(0, 3)) === JSON.stringify(z));
const ix = (...z) => o => o.x.some(x => x[0] === z[0] && (z.length === 1 || JSON.stringify(x.slice(1)) === JSON.stringify(z.slice(1))));
const kor = t => o => o.kor.some(x => x[1].includes(t));
const korsuz = o => o.kor.length === 0;

hal('mənşə', `from db import Store, load, orders, cfg
class Yerli: pass
def f(p):
    a = Store(1); a.save(2)
    b = load(); b.run()
    c = p.query(); c.first()
    for o in orders: o.pay()
    for i, q in enumerate(cfg.items): q.go(i)
    for k, v in cfg.map.items(): v.vur()
    with Store() as s: s.yaz()
    [z.at() for z in orders if z.ok]
    if (w := load()): w.dur()
    p.x.y.z(1, *[2])
    p()
    orders[0].tek()
`, r('f', 'm', 'save', ['new Store', 1]), r('f', 'm', 'run', ['load()', 0]), r('f', 'm', 'first', ['.query()', 0]), r('f', 'm', 'pay', ['orders[]', 0]), r('f', 'm', 'go', ['.items[]', 1]), r('f', 'm', 'vur', ['.map[]', 0]),
  r('f', 'm', 'yaz', ['new Store', 0]), r('f', 'm', 'at', ['orders[]', 0]), r('f', 'u', 'ok', 'orders[]'), r('f', 'm', 'dur', ['load()', 0]), r('f', 'm', 'z', ['.y', -1]), r('f', 'm', 'query', ['p', 0]), r('f', 'm', 'tek', ['orders[]', 0]),
  ...['a', 'b', 'c', 'o', 'i', 'q', 'k', 'v', 's', 'z', 'w', 'p'].map(x => yox('f', 'o', x)), yox('f', 'c', 'p'), yox('f', 'c', 'enumerate'), h('Yerli', { nov: 'sinif', a: 2, b: 2 }));
hal('self və sinif', `class A(Base, mod.Orta, metaclass=Meta):
    """Sənəd."""
    renk = 'qirmizi'
    say: int = 0
    alias = renk
    qisa = lambda self, x: self.renk
    def __init__(self, a, *b, c=1, **d):
        super().__init__(a)
        self.a = a
        self.qoy(1)
    @classmethod
    def yarat(cls, m): 
        x = cls(m); x.qoy(2); return x
    @staticmethod
    def st(m): return m.v
    @property
    def en(self): return self._en
    @en.setter
    def en(self, v): self._en = v
    def ic(this):
        this.qoy(3)
        def alt(z): return z.k + this.a
        return alt
`, r('A', 'e', 'Base'), r('A', 'e', 'Orta'), r('A', 'e', 'Meta'), h('A', { qeyd: 'Sənəd.' }), yox('A', 's', 'Sənəd.'), r('A', 'y', 'renk', 'self'), r('A', 'y', 'say', 'self'), r('A', 'u', 'renk', 'self'), h('qisa', { nov: 'metod', p: ['x'] }), r('qisa', 'u', 'renk', 'self'),
  h('__init__', { nov: 'metod', p: ['a', '...b', 'c=', '...d'], ata: 1 }), r('__init__', 'm', '__init__', ['super', 1]), r('__init__', 'y', 'a', 'self'), r('__init__', 'm', 'qoy', ['self', 1]), r('yarat', 'm', 'qoy', ['self', 1]), h('st', { p: ['m'] }), r('st', 'u', 'v', 'm'),
  r('en', 'u', '_en', 'self'), r('en', 'y', '_en', 'self'), r('en', 'u', 'en', 'self'), r('ic', 'm', 'qoy', ['self', 1]), h('alt', { nov: 'fn', p: ['z'] }), r('alt', 'u', 'a', 'self'), r('ic', 'o', 'alt'), yox('en', 'e', 'setter'), yox('en', 'e', 'property'));
hal('dekorator və ünvan', `from web import app, cache
@app.get('/x/<int:id>')
@cache
def goster(id): return {'ad': 1, **d, "yas": 2}
@app.route("/y", methods=['POST'])
async def yaz():
    c = {}
    c['bir'] = 1
    return c
p = argparse.ArgumentParser()
p.add_parser('emr').set_defaults(func=yaz)
app.on('saved', lambda e: goster(e.id))
signal.connect('ok', yaz)
url = '/api/%s/z' % ad
u2 = f"/api/{goster(1)}/k"
u3 = '/b/{}/{n}'.format(1, n=2)
`, r('goster', 'e', 'get'), r('goster', 's', '/x/<int:id>'), r('goster', 'e', 'cache'), h('goster', { nov: 'fn', a: 2, b: 4, q: ['ad', '*', 'yas'] }), r('yaz', 's', '/y'), r('yaz', 'e', 'route'), h('yaz', { q: ['bir', '*'] }), r('yaz', 'y', 'bir'), r('dekorator.py', 's', 'emr'),
  h('on saved', { nov: 'cagri', a: 12, b: 12 }), r('on saved', 'c', 'goster', 1), r('on saved', 'u', 'id', 'e'), r('dekorator.py', 's', 'ok'), r('dekorator.py', 'o', 'yaz'), r('url', 's', '/api/*/z'), r('u2', 's', '/api/*/k'), r('u2', 'c', 'goster', 1), r('u3', 's', '/b/*/*'), h('p', { nov: 'deyer', mense: 'new ArgumentParser' }));
hal('sahələr', `from dataclasses import dataclass, field
@dataclass
class P:
    qiymet: int
    say: int = field(default=1)
class R(Enum):
    AL = 'al'
class T(TypedDict): k1: str
N = namedtuple('N', 'en boy')
M = NamedTuple('M', [('dad', int)])
def f(d, o):
    d['k1'] = d['k2'] + d.get('k3', 0) + d.pop('k4')
    d['k5'] += 1
    del d['k6']
    x = P(qiymet=3)
    d.get('/yol')
    return dict(a=x, b=1)
`, r('P', 'y', 'qiymet', 'self'), r('P', 'y', 'say', 'self'), r('P', 'e', 'dataclass'), r('R', 'y', 'AL', 'self'), r('T', 'y', 'k1', 'self'), r('N', 'y', 'en'), r('N', 'y', 'boy'), r('M', 'y', 'dad'), r('f', 'y', 'k1', 'd'), r('f', 'u', 'k2', 'd'), r('f', 'u', 'k3', 'd'), r('f', 'u', 'k4', 'd'), r('f', 'u', 'k5'), r('f', 'y', 'k5'), r('f', 'y', 'k6'), r('f', 'y', 'qiymet', 'P'), r('f', 's', '/yol'), yox('f', 's', 'k3'), h('f', { q: ['a', 'b', '*'] }));
hal('kor yerlər', `import importlib
def f(o, ad):
    getattr(o, ad)(); setattr(o, ad, 1); importlib.import_module(ad); __import__(ad)
    globals()[ad](); H[ad](1); eval(ad); getattr(o, 'sabit'); setattr(o, 'yazi', 1); importlib.import_module('pkg.mod'); globals()['Aa']
`, ...['getattr', 'setattr', 'idxal', 'globals', 'çağırış', 'eval'].map(kor), r('f', 'u', 'sabit', 'o'), r('f', 'y', 'yazi', 'o'), im('', 'pkg.mod', '*'), r('f', 'o', 'Aa'), yox('f', 's', 'sabit'));
hal('idxal və ixrac', `from . import x
from .a import b as c
from ..q.w import *
import os.path, json as j
try: import simplejson
except ImportError: simplejson = None
__all__ = ['f', 'gelen'] + mod.__all__
__all__ += ['D']
def f():
    from .gec import z
    return z(c, x.k)
D = 1
if D: E = 2
else: E = 3
A, B = f(), D
for dov in A: pass
`, im('x', '.', 'x'), im('c', '.a', 'b'), im('*', '..q.w', '*'), im('os', 'os', '*'), im('', 'os.path', '*'), im('j', 'json', '*'), im('z', '.gec', 'z'), ix('f'), ix('D'), ix('E'), ix('dov', 0, null, null), ix('c', -1, '.a', 'b'), ix('gelen', -1, '..q.w', 'gelen'), ix('simplejson', -1, 'simplejson', '*'), r('__all__', 'o', 'f'), r('__all__', 'o', 'D'),
  r('f', 'c', 'z', 2), r('f', 'o', 'c'), r('f', 'u', 'k', 'x'), r('A', 'c', 'f', 0), yox('A', 'o', 'D'), r('B', 'o', 'D'), h('E', { a: 13 }), h('A', { mense: 'f()' }), o => o.h.filter(z => z.ad === 'E').length === 1);
hal('match, tip, async', `import asyncio
from m import Cart, Order, cevir
type Say[T] = list[T] | Cart
async def f[K: Order](c: Cart, s: 'Order', o: "Cart | None" = None, *, z: list['Order']) -> 'Cart':
    async with c.ac() as r, cevir(c) as t: await r.oxu(); t.n
    async for m in c.axin(): m.g
    match c:
        case {'nov': 'al', **qalan}: qalan.u
        case Order(qiymet=q) if q: q.v
        case [bir, *cox] | bir: cox.w
        case Cart.SABIT: pass
    try: x: Order = await c.tap()
    except* (KeyError, m.Xeta) as e: e.args
    x.bitir(); s.say
    y = await cevir(1); y.son
    global SAY
    SAY = 1
    SAY += 2
`, r('f', 'o', 'Cart'), r('f', 'o', 'Order'), r('Say', 'o', 'Cart'), yox('Say', 'o', 'T'), yox('f', 'o', 'K'), h('f', { p: ['c', 's', 'o=', 'z'] }), r('f', 'm', 'ac', ['new Cart', 0]), r('f', 'm', 'oxu', ['.ac()', 0]), r('f', 'u', 'n', 'cevir()'), r('f', 'u', 'g', '.axin()[]'), r('f', 'u', 'nov'), r('f', 's', 'al'), r('f', 'u', 'qiymet', 'new Order'),
  r('f', 'm', 'bitir', ['new Order', 0]), r('f', 'u', 'say', 'new Order'), r('f', 'u', 'son', 'cevir()'), r('f', 'y', 'SAY', ''), r('f', 'o', 'SAY'), ...['qalan', 'q', 'bir', 'cox', 'e', 'x'].map(x => yox('f', 'o', x)), yox('f', 's', 'Order'), r('f', 'u', 'SABIT', 'Cart'), korsuz);
hal('3.14: t-sətir və mötərizəsiz except', `def f(a):
    try: return t"/z/{a.b}/{a!r:>{a.en}}"
    except KeyError, OSError: return f"{a['k']}"
`, r('f', 's', '/z/*/*'), r('f', 'u', 'b', 'a'), r('f', 'u', 'en', 'a'), r('f', 'u', 'k', 'a'), korsuz);
hal('Python 2', `import urllib2
def f(a):
    print "salam", a.b
    print >>a, "yaz"
    try: raise ValueError, "pis"
    except IOError, e: print e.code
    if a <> 0777: exec "kod" in ns
    return urllib2.urlopen(a)
`, r('f', 'u', 'b', 'a'), r('f', 's', 'salam'), r('f', 's', 'pis'), yox('f', 'o', 'e'), r('f', 'm', 'urlopen', ['urllib2', 1]), h('f', { a: 2, b: 8 }));
hal('sinif sahəsindəki ad metoddan görünmür', `limit = 1
class A:
    limit = 2
    ik = property(lambda s: s.limit)
    def f(self): return limit
    g = dec(f)
    qeyd(f)
`, r('f', 'o', 'limit'), r('A', 'u', 'f', 'self'), r('A', 'c', 'dec', 1));
hal('sql yığılır', `def f(c, w):
    c.execute("select ad from mal where " + w + " order by qiymet")
    c.execute(f"insert into {w} (a, b) values (1)")
    c.execute("UPDATE mal SET say = ? "
              "WHERE kod = ?")
`, r('f', 'u', 'mal', 'sql'), r('f', 'u', 'qiymet', 'sql'), r('f', 'y', 'mal', 'sql'), r('f', 'y', 'say', 'sql'), r('f', 'u', 'kod', 'sql'));
hal('şərh və qeyd', `#!/usr/bin/env python
# -*- coding: utf-8 -*-
# Baş şərh.

# vergini hesablayır
# iki sətir
def f(): pass
S = 5  # say həddi
`, h('serh.py', { qeyd: 'Baş şərh.' }), h('f', { qeyd: 'vergini hesablayır iki sətir' }), h('S', { qeyd: 'say həddi' }));

// Dil sınağını yalnız köhnə interpreter həmin qrammatikanı oxuya bilməyəndə ayırırıq.
// Eyni və ya yeni Python-da sintaksis xətası uğursuz sınaq sayılır.
for (const [ad, minor] of [['match, tip, async', 12], ['3.14: t-sətir və mötərizəsiz except', 14]]) {
  const i = S.findIndex(z => z[0] === ad);
  const versiya = pySintaksis(S[i][1]);
  if (versiya !== null && versiya < minor) {
    console.log(`BURAXILDI: ${S[i][2].length} yoxlama · Python 3.${versiya} bu sintaksisi oxumur · ${ad} (3.${minor}+)`);
    S.splice(i, 1);
  }
}
const cix = oxuPy(S.map(([ad, metn]) => ({ yol: { 'dekorator və ünvan': 'dekorator.py', 'şərh və qeyd': 'serh.py' }[ad] ?? 'a.py', metn }))); let pis = 0, say = 0;
S.forEach(([ad, , sert], i) => sert.forEach((f, k) => { say++; let ok = false; try { ok = f(cix[i]); } catch { /* yanlış */ } if (!ok) { pis++; console.log('PİS', ad, '№' + k, String(f).slice(0, 80)); } }));
// heş: şərh, docstring və boş sətir dəyişəndə eyni; girinti və ya söz dəyişəndə başqa; iç hissə atasını dəyişmir
const hh = (a, b, k = 1) => { const [x, y] = oxuPy([{ yol: 'a.py', metn: a }, { yol: 'a.py', metn: b }]); return x.h[k].hes === y.h[k].hes; };
const T = [[hh('def f(a):\n  "x"\n  return a # z\n', 'def f(a):\n  "yy"\n\n  # k\n  return a\n'), true], [hh('def f(a):\n  if a:\n    b()\n    c()\n', 'def f(a):\n  if a:\n    b()\n  c()\n'), false], [hh('def f(a):\n  return a\n', 'def f(a):\n  return a+1\n'), false], [hh('def f(a):\n  def g(): return 1\n  return g\n', 'def f(a):\n  def g(): return 2\n  return g\n'), true], [hh('ə="ə"; X=1\nY=2\n', 'ə="ə"; X=2\nY=2\n', 2), false], [hh('ə="ə"; X=1\nY=2\n', 'ə="ə"; X=2\nY=2\n', 1), true]];
T.forEach(([a, b], i) => { say++; if (a !== b) { pis++; console.log('PİS heş №' + i); } });
{ say += 3; if (oxuPy([{ yol: 'a.py', metn: 'x=1' }], { python: 'yoxdur-bele' })[0] !== null) { pis++; console.log('PİS python yoxdur'); } if (oxuPy([]).length) pis++; const z = oxuPy([{ yol: 'a.py', metn: '' }, { yol: 'b.py', metn: null }, { yol: 'c.py', metn: 'x="\ud800"\0' }]); if (!z[0] || z[1] !== null || !z[2]) { pis++; console.log('PİS boş / null / qırıq işarə', z); } }
console.log(`${say - pis} / ${say} düz`); process.exitCode = pis ? 1 : 0;
