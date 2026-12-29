// Python bağlama qaydasını dilin öz inspect.Signature.bind nəticəsi ilə müqayisə et.
// Yalnız aşağıda yazılmış sabit nümunələr. İstifadəçinin faylı import edilmir.
import '../ev.mjs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { qur } from '../../lib/sebeke.mjs';
import { oxuHamisi } from '../../lib/layihe.mjs';
import { proqram } from '../../lib/yerli.mjs';
import { qiriqlar } from '../../lib/qiriq.mjs';

const py = proqram(process.env.TOR_PYTHON || (process.platform === 'win32' ? 'python' : 'python3'));
const p = spawnSync(py, ['-I','-S','-c', `
import inspect, itertools, json
def a(): pass
def b(x): pass
def c(x, y=2): pass
def d(x, /, y=2): pass
def e(x=1, /, **kw): pass
def f(x, *, y): pass
def g(*, x=1, y=2): pass
def h(*xs, y, **kw): pass
def i(x, /, *args, y=2, **kw): pass
def j(x, y=2, *args, z, **kw): pass
def k(x=1, *, y, z=3): pass
def l(*xs): pass
def m(**kw): pass
cases = []
for fn in (a,b,c,d,e,f,g,h,i,j,k,l,m):
    s = inspect.signature(fn)
    for n in range(4):
        for names in itertools.product([0,1], repeat=3):
            args, kw = [1]*n, {k: 1 for k,v in zip('xyz', names) if v}
            try:
                s.bind(*args, **kw)
                ok = True
            except TypeError:
                ok = False
            cases.append([str(s), ','.join(['1']*n+[k+'=1' for k in kw]), ok])
print(json.dumps(cases))`], {encoding:'utf8'});
assert.equal(p.status, 0, p.stderr);
const cases = JSON.parse(p.stdout);
assert.equal(cases.length, 416);
const files = {'a.py':'','b.py':'','old.py':'','new.py':''};
for (const [n,[signature,args]] of cases.entries()) {
  files['a.py'] += 'def api'+n+'(*args, **kwargs): pass\n';
  files['b.py'] += 'def api'+n+signature+': pass\n';
  const call = 'def use'+n+'(): return api'+n+'('+args+')\n';
  for (const f of ['old.py','new.py']) files[f] += call;
}
const extra = [
  ['order','(x,y)','(y,x)','x=1,y=2',0],
  ['rename','(x,y)','(x,new)','x=1,y=2',3],
  ['dupe','(x,y)','(y,x)','1,y=2',3],
  ['pos','(x,y)','(y,x)','1,2',2],
  ['moved','(x,y)','(x,*,y)','1,2',3],
  ['posonly','(x,y)','(x,/,y)','x=1,y=2',3],
  ['unknown','(x,y)','(x,z)','**opts',1],
  ['star','(x,y)','(x,z)','*args',1],
  ['classMethod','(cls,x,y)','(cls,x,z)','x=1,y=2',3,'@classmethod','T.'],
  ['bound','(obj,x,y)','(obj,y,x)','x=1,y=2',0,'','T().'],
  ['unbound','(self,x,y)','(self,x,z)','T(),x=1,y=2',3,'','T.'],
  ['static','(x,y)','(x,*,y)','1,2',3,'@staticmethod','T.'],
  ['stale','(x,y)','(x,z)','1,2,3',0],
  ['caller','(x,y)','(x,y)','1,y=2',3,'','','1,z=2'],
  ['same','(x,y)','(x,z)','x=1,y=2',0,'','','x=1,z=2'],
  ['soft','(x,y)','(x,z)','x=1,y=2',1,'@custom'],
  ['both','(x,y=1,z=2)','(x,z=2)','1,z=2), both(1,y=2',3],
];
for (let i = 0; i < 2; i++) {
  const f = i ? 'new.py' : 'old.py', target = i ? 'b.py' : 'a.py';
  let head='from api import *\n', body='class T:\n';
  for (const v of extra) {
    const [name,,,args,,decorator='',prefix='',after] = v;
    const indent = prefix ? '    ' : '';
    const fn = (decorator ? indent + decorator + '\n' : '') + indent + 'def ' + name + v[i+1] + ': pass\n';
    if (prefix) body += fn;
    else files[target] += fn;
    files[f] += 'def try_' + name + '(): return ' + prefix + name + '(' + (i && after ? after : args) + ')\n';
  }
  files[target] += body;
  files[f] = head + files[f];
}
const O = oxuHamisi(Object.entries(files).map(([yol,metn])=>({yol,metn})));
const graph = (a,b) => qur(new Map([['api.py',O.get(a)],['client.py',O.get(b)]]), {fayllar:['api.py','client.py']});
const K = graph('a.py','old.py'), Y = graph('b.py','new.py');
const Q = qiriqlar(K,Y,['api.py','client.py']);
const hits = new Map();
for (const q of Q.filter(x=>x.nov.startsWith('parametr')))
  for (const key of q.kim) {
    const call = key.split('#')[1].split(':')[0];
    hits.set(call, Math.max(q.agir,hits.get(call)??0));
  }
const called = new Set(Y.deqiq.filter(r=>r[1]==='c'||r[1]==='m').map(r=>r[0]));
let count = 0;
function check(name, expected, details) {
  assert(called.has('client.py#'+name), name+' üçün dəqiq əlaqə yoxdur');
  assert.equal(hits.get(name)??0,expected,JSON.stringify([name,details]));
  count++;
}
for (const [n,v] of cases.entries()) check('use'+n,v[2]?0:3,v);
for (const v of extra) check('try_'+v[0],v[4],v);
console.log(count + ' / ' + count + ' düz');
