# oxu_py.py-ni ast ilə müstəqil sayılan adlarla tutuşdurur.  python -X utf8 tutusdur.py <qovluq> [say] [--goster]
# <qovluq> yerinə «-» yazılsa, kompüterdəki Python-un öz kitabxanası oxunur (yalnız oxunur).
# Sayılan: tərif, çağırış, sahə (oxunan / yazılan), mətn, idxal. İstisnalar burada ayrıca yazılıb (dilin öz adları, SQL, docstring…).
import ast, builtins, collections, os, re, symtable, sys, time, warnings
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib'))
sys.dont_write_bytecode = True
import oxu_py
warnings.simplefilter('ignore')
kok, say = (os.path.dirname(os.__file__) if sys.argv[1] == '-' else sys.argv[1]), int(next(iter([x for x in sys.argv[2:] if x.isdigit()]), 250))
goster = '--goster' in sys.argv
F = []
for d, ds, fs in os.walk(kok):
    ds[:] = sorted(x for x in ds if x not in ('test', 'tests', 'idle_test', '__pycache__', 'site-packages'))
    F += [os.path.join(d, f) for f in sorted(fs) if f.endswith('.py')]
if len(F) > say:                                    # bərabər aralıqla seçilir
    F = [F[int(i * len(F) / say)] for i in range(say)]
B = set(dir(builtins))


def musteqil(t):
    """ast.walk ilə düz sayma: oxu_py-nin məntiqindən heç nə götürmür."""
    N = collections.defaultdict(set)
    ata, sened = {}, set()
    for n in ast.walk(t):
        for u in ast.iter_child_nodes(n):
            ata[u] = n
        if isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant):
            sened.add(n.value)
    izah = set()                                    # tip izahının içi (mətn orada addır)
    for n in ast.walk(t):
        for z in ('annotation', 'returns'):
            x = getattr(n, z, None)
            if isinstance(x, ast.AST):
                izah.update(ast.walk(x))
    ust = set()                                     # sətir → kənardan da görünən adlar (tərif + idxal), yerli adlar çağırışda sayılmır
    yerli = collections.defaultdict(set)
    for n in ast.walk(t):
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            N['tərif'].add(n.name); ust.add(n.name)
        elif isinstance(n, (ast.Import, ast.ImportFrom)):
            for a in n.names:
                ad = a.asname or (a.name.split('.')[0] if isinstance(n, ast.Import) else a.name)
                N['idxal'].add((ad, ('.' * n.level + (n.module or '')) if isinstance(n, ast.ImportFrom) else (a.name if a.asname else ad)))
                ust.add(ad)
    def ustde(b):
        for s in b:
            if isinstance(s, (ast.Assign, ast.AnnAssign, ast.AugAssign)):
                for h in (s.targets if isinstance(s, ast.Assign) else [s.target]):
                    for x in ast.walk(h):
                        if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Store):
                            N['tərif'].add(x.id); ust.add(x.id)
            elif not isinstance(s, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                for z in ('body', 'orelse', 'finalbody'):
                    ustde(getattr(s, z, []) or [])
                for z in getattr(s, 'handlers', []) or []:
                    ustde(z.body)
    ustde(t.body)
    # artıq yoxlaması üçün faylda həmin rolda ola bilən bütün adlar
    X = N['_ola'] ; K = N['_mətnlər']; Z = N['_çağırılan']
    for n in ast.walk(t):
        if isinstance(n, ast.Constant) and isinstance(n.value, str):
            K.add(n.value.strip()); X.update([n.value, *re.findall(r'\w+', n.value)])
        elif isinstance(n, ast.keyword) and n.arg:
            X.add(n.arg)
        elif isinstance(n, ast.MatchClass):
            X.update(n.kwd_attrs)
        elif isinstance(n, ast.Call):
            Z.add(getattr(n.func, 'id', None))
        elif isinstance(n, ast.Global):
            X.update(n.names)
        elif isinstance(n, ast.ClassDef):          # sinif sahələri və sinif içində oxunan adlar
            yig = list(n.body)
            while yig:
                u = yig.pop()
                if isinstance(u, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                    X.add(u.name); yig += u.decorator_list
                    continue
                if isinstance(u, ast.Name):
                    X.add(u.id)
                yig += ast.iter_child_nodes(u)
    baglanan = set()                                # faylda haradasa bağlanan ad (parametr, dəyişən): çağırışı mübahisəlidir
    for n in ast.walk(t):
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
            baglanan.add(n.id)
        elif isinstance(n, ast.arg):
            baglanan.add(n.arg)
        elif isinstance(n, (ast.ExceptHandler, ast.MatchAs, ast.MatchStar)) and n.name:
            baglanan.add(n.name)
    for n in ast.walk(t):
        if isinstance(n, ast.Call):
            if isinstance(n.func, ast.Attribute):
                N['çağırış'].add('.' + n.func.attr)
            elif isinstance(n.func, ast.Name) and n.func.id not in baglanan and (n.func.id in ust or n.func.id not in B):
                N['çağırış'].add(n.func.id)
        if isinstance(n, ast.Attribute) and not (isinstance(ata[n], ast.Call) and ata[n].func is n):
            if n.attr in ('setter', 'getter', 'deleter'):
                continue
            N['yazılan' if not isinstance(n.ctx, ast.Load) else 'oxunan'].add(n.attr)
        elif isinstance(n, ast.Subscript) and isinstance(n.slice, ast.Constant) and isinstance(n.slice.value, str) and n not in izah:
            if len(n.slice.value) <= 120 and n.slice.value:
                N['oxunan' if isinstance(n.ctx, ast.Load) else 'yazılan'].add(n.slice.value)
        elif isinstance(n, ast.Dict):
            for k in n.keys:
                if isinstance(k, ast.Constant) and isinstance(k.value, str) and 0 < len(k.value) <= 120:
                    N['yazılan'].add(k.value)
        elif isinstance(n, ast.Constant) and isinstance(n.value, str) and n not in sened and n not in izah:
            a = ata[n]
            if isinstance(a, (ast.JoinedStr, ast.Subscript)) or a.__class__.__name__ == 'TemplateStr' or isinstance(a, ast.Dict) and n in a.keys or isinstance(a, ast.BinOp):
                continue
            s = n.value.strip()
            if 2 <= len(s) <= 120 and any(c.isalnum() for c in s) and not oxu_py.SQL_BAS.match(n.value):
                N['mətn'].add(s)
    return N


def gorunme(s, t, o):
    """Python-un öz symtable-ı ilə: funksiyanın gövdəsindən kənara çıxan adlar = yazılan 'o' / 'c'."""
    try:
        kok_ = symtable.symtable(s, 'f', 'exec')
    except (SyntaxError, ValueError, RecursionError):
        return None
    G = {}
    def gez(T, sahib):
        if T.get_type() == 'function' and T.get_name() not in ('lambda', 'genexpr', 'listcomp', 'setcomp', 'dictcomp', '__annotate__') or str(T.get_type()).endswith('FUNCTION') and T.get_name() not in ('lambda', 'genexpr', 'listcomp', 'setcomp', 'dictcomp', '__annotate__'):
            sahib = (T.get_name(), T.get_lineno()); G.setdefault(sahib, set())
        elif 'class' in str(T.get_type()).lower() or T.get_name() == '__annotate__' or 'annot' in str(T.get_type()).lower() or 'type' in str(T.get_type()).lower():
            sahib = None
        if sahib:
            G[sahib] |= {x.get_name() for x in T.get_symbols() if x.is_global() and x.is_referenced()}
        for u in T.get_children():
            gez(u, sahib)
    for u in kok_.get_children():
        gez(u, None)
    lambda_ = {(h['a'], h['b']) for h in o['h'] if h['nov'] == 'cagri'}
    lam = {(q.id, y.lineno) for y in ast.walk(t) if isinstance(y, ast.Assign) and isinstance(y.value, ast.Lambda) for q in y.targets if isinstance(q, ast.Name)}
    adli = {(i, h['ad']) for i, h in enumerate(o['h']) if (h['ad'], h['a']) in lam}
    R = collections.defaultdict(set)
    for h, nov, ad, l, el in o['r']:
        while h > 0 and o['h'][h]['nov'] == 'cagri': h = o['h'][h]['ata']
        if nov in 'oc': R[h].add(ad)
        while nov in 'oc' and h > 0 and (h, o['h'][h]['ad']) in adli and o['h'][h]['ata'] > 0:  # «x = lambda …» öz hüceyrəsidir, symtable isə onu sahibinə yazır
            h = o['h'][h]['ata']; R[h].add(ad)
    n, iten, artiq = 0, set(), set()
    fn = {}
    for x in ast.walk(t):
        if isinstance(x, (ast.FunctionDef, ast.AsyncFunctionDef)):
            xaric = {y.id for z in [*x.decorator_list, *x.args.defaults, *x.args.kw_defaults, x.returns, *(a.annotation for a in [*x.args.posonlyargs, *x.args.args, *x.args.kwonlyargs, x.args.vararg, x.args.kwarg] if a)] if z for y in ast.walk(z) if isinstance(y, ast.Name)}
            xaric |= {y.value for z in [x.returns, *(a.annotation for a in [*x.args.posonlyargs, *x.args.args, *x.args.kwonlyargs, x.args.vararg, x.args.kwarg] if a)] if z for y in ast.walk(z) if isinstance(y, ast.Constant)}
            ic = {y.name for y in ast.walk(x) if isinstance(y, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))} | {a.asname or a.name.split('.')[0] for y in ast.walk(x) if isinstance(y, (ast.Import, ast.ImportFrom)) for a in y.names}
            ic |= {q.id for y in ast.walk(x) if isinstance(y, ast.Assign) and isinstance(y.value, ast.Lambda) for q in y.targets if isinstance(q, ast.Name)} | {y.id for y in ast.walk(x) if isinstance(y, ast.AnnAssign) for y in ast.walk(y.annotation) if isinstance(y, ast.Name)}
            fn[(x.name, x.lineno)] = (xaric, ic); fn[(x.name, min([x.lineno] + [d.lineno for d in x.decorator_list]))] = (xaric, ic)
    H = {(h['ad'], h['a']): i for i, h in enumerate(o['h']) if 'p' in h}
    dl = {(x.name, x.lineno): min([x.lineno] + [d.lineno for d in x.decorator_list]) for x in ast.walk(t) if isinstance(x, (ast.FunctionDef, ast.AsyncFunctionDef))}
    ustu = {z[0] for z in o['x']}
    ust_ic = {y.name for y in ast.walk(t) if isinstance(y, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))}
    for (ad, l), g in G.items():
        k = (ad, dl.get((ad, l), l))
        if k not in H or k not in fn: continue
        xaric, ic = fn[k]
        g = {x for x in g if x not in oxu_py.DAXILI or x in ustu}; r = R[H[k]]
        dovr = {z[0] for z in o['x'] if z[1] == 0}  # üst səviyyədə for / with ilə bağlanan ad qəsdən yazılmır
        n += len(g); iten |= {ad + ':' + x for x in g - r - dovr}
        artiq |= {ad + ':' + x for x in r - g - xaric - ic - ust_ic}
    return n, iten, artiq


def oxunan(o):
    N = collections.defaultdict(set)
    N['tərif'] = {h['ad'] for h in o['h'][1:] if h['nov'] != 'cagri'}
    N['idxal'] = {(z[0], z[1]) for z in o['i'] if z[0]}
    for h, nov, ad, l, el in o['r']:
        if el == 'sql':
            continue
        N[{'c': 'çağırış', 'm': 'çağırış', 'u': 'oxunan', 'y': 'yazılan', 's': 'mətn'}.get(nov, nov)].add('.' + ad if nov == 'm' else ad)
    return N


C = collections.defaultdict(lambda: [0, 0, 0]); ITEN = collections.defaultdict(collections.Counter); ARTIQ = collections.defaultdict(collections.Counter)
vaxt = setir = xeta = 0
for f in F:
    s = open(f, encoding='utf-8', errors='replace').read()
    try:
        t = ast.parse(s)
    except (SyntaxError, ValueError):
        xeta += 1; continue
    a = time.perf_counter(); o = oxu_py.oxu(os.path.relpath(f, kok), s); vaxt += time.perf_counter() - a
    setir += s.count('\n')
    M, O = musteqil(t), oxunan(o)
    for k in ('tərif', 'çağırış', 'oxunan', 'yazılan', 'mətn', 'idxal'):
        i, a = M[k] - O[k], O[k] - M[k]
        if k == 'mətn':                            # başqa növlə yazılıbsa ('u', 'y', 'o', idxal) — itməyib; '*' — şablondur
            i = {x for x in i if x != '__main__' and x not in O['oxunan'] | O['yazılan'] | O['o'] | {z[1] for z in o['i']} and not re.fullmatch(r'\w+(\.\w+)+', x)}
            a = {x for x in a if '*' not in x and x not in M['_mətnlər']}
        elif k in ('oxunan', 'yazılan'):
            a = a - M['_ola']
        elif k == 'çağırış':
            i = {x for x in i if x not in B}       # faylda eyni adlı tərif var, çağırılan isə dilin özününküdür
            a = {x for x in a if x not in M['_çağırılan'] and x[1:] not in M['_çağırılan']}
        c = C[k]; c[0] += len(M[k]); c[1] += len(i); c[2] += len(a)
        for x in i: ITEN[k][(x, os.path.basename(f))] += 1
        for x in a: ARTIQ[k][(x, os.path.basename(f))] += 1
    g = gorunme(s, t, o)
    if g: c = C['görünmə']; c[0] += g[0]; c[1] += len(g[1]); c[2] += len(g[2]); [ITEN['görünmə'].update([(x, os.path.basename(f))]) for x in g[1]]; [ARTIQ['görünmə'].update([(x, os.path.basename(f))]) for x in g[2]]
print(f'{len(F)} fayl, {setir} sətir, oxunmayan {xeta}; oxuma {vaxt:.2f} s')
ci = ca = cs = 0
for k, (n, i, a) in C.items():
    cs += n; ci += i; ca += a
    print(f'{k:9} {n:7}  itən {i:5} ({100 * i / max(n, 1):.2f} %)  artıq {a:5} ({100 * a / max(n, 1):.2f} %)')
    if goster:
        print('   itən:', list(ITEN[k])[:25]); print('   artıq:', list(ARTIQ[k])[:25])
print(f'cəmi      {cs:7}  itən {ci:5} ({100 * ci / max(cs, 1):.2f} %)  artıq {ca:5} ({100 * ca / max(cs, 1):.2f} %)')
