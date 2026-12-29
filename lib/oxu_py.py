# Python oxuyucusu: faylı İŞLƏTMƏDƏN (yalnız ast və tokenize) hüceyrələri və istinadları çıxarır.
# Müqavilə: sened/QURULUS.md. Giriş (stdin): [{"yol": "a/b.py", "metn": "…"}]; çıxış (stdout): hər fayl üçün Oxu və ya null.
# Python ≥ 3.8 ilə işləyir. Yarımçıq (hələ yazılan) faylı da oxuyur, heç vaxt atmır.
import ast
import builtins
import hashlib
import io
import json
import os
import re
import sys
import time
import tokenize
import warnings

warnings.simplefilter('ignore')
sys.setrecursionlimit(30000)

# 3.8-də d[x] düyününün içində əlavə Index / ExtSlice qatı var: ağac 3.9+ quruluşuna salınır
def parse(s, **k):
    t = ast.parse(s, **k)
    if sys.version_info < (3, 9):
        for n in ast.walk(t):
            if n.__class__ is ast.Subscript:
                q = n.slice
                if q.__class__.__name__ == 'Index':
                    n.slice = q.value
                elif q.__class__.__name__ == 'ExtSlice':
                    n.slice = ast.copy_location(ast.Tuple(elts=[getattr(x, 'value', x) for x in q.dims], ctx=ast.Load()), n)
    return t


DAXILI = set(dir(builtins)) | set('__file__ __path__ __builtins__ __class__ __module__ __qualname__ __annotations__ __dict__ '
                                  'WindowsError unicode basestring xrange raw_input unichr reload long reduce cmp execfile'.split())
TIP_SOZ = set('Any Callable Dict List Set FrozenSet Tuple Type Optional Union Iterable Iterator Generator AsyncIterator AsyncIterable '
              'AsyncGenerator Awaitable Coroutine Mapping MutableMapping Sequence MutableSequence Collection Container Hashable Literal '
              'Annotated ClassVar Final Generic Protocol Self NoReturn Never TypeVar AnyStr Text NamedTuple TypedDict Concatenate ParamSpec'.split())


# ---- SQL (lib/ortaq.mjs-in güzgüsü: nəticə eyni olmalıdır) ----
_F = re.I | re.A
SQL_BAS = re.compile(r'\s*(?:--[^\n]*\n\s*)*(select|insert|update|delete|create|alter|drop|with|replace|merge|truncate)\b', _F)
SQL_SOZ = set('select from where and or not in is null as on by group order having limit offset insert into values update set delete create table index unique primary key foreign references join left right inner outer full cross using distinct count sum avg min max case when then else end like ilike between exists union all asc desc default autoincrement integer int bigint smallint text varchar char real float double numeric decimal boolean bool blob date time timestamp datetime json jsonb serial if view trigger function returning conflict do nothing begin commit rollback with recursive replace alter add column drop constraint check cascade true false coalesce ifnull nullif cast now current_timestamp strftime lower upper length substr substring trim round abs total over partition row_number rank pragma explain temp temporary virtual'.split())
_SERH = re.compile(r'--[^\n]*')
_SMETN = re.compile(r"'(?:[^']|'')*'")
_AD = r'(["`\[]?[\w$.]+["`\]]?)'
_OXU = re.compile(r'\b(?:from|join)\s+(?:only\s+)?' + _AD, _F)
_YAZ = re.compile(r'\b(?:insert\s+(?:or\s+\w+\s+)?into|replace\s+into|update(?:\s+or\s+\w+)?|delete\s+from|merge\s+into|truncate(?:\s+table)?|(?:create|alter|drop)\s+(?:temp(?:orary)?\s+)?(?:table|view)(?:\s+if\s+(?:not\s+)?exists)?)\s+' + _AD, _F)
_SIL = re.compile(r'\bdelete\s+from\s+([\w$."`]+)', _F)
_INS = re.compile(r'\b(?:insert\s+(?:or\s+\w+\s+)?|replace\s+)into\s+[\w$."`]+\s*\(([^)]*)\)', _F)
_SET = re.compile(r'\bset\s+([\s\S]*?)(?:\bwhere\b|\breturning\b|\Z)', _F)
_UPD = re.compile(r'\bupdate\b|\bdo\s+update\b', _F)
_SETAD = re.compile(r'([\w$"`.]+)\s*=', re.A)
_SOZ = re.compile(r'[A-Za-z_][\w$]*', re.A)
_TMZ = re.compile(r'["`\[\]]')


def _tek(x):
    return _TMZ.sub('', x).split('.')[-1].lower()


def sql_bax(s):
    if not SQL_BAS.match(s):
        return None
    t = _SMETN.sub("''", _SERH.sub(' ', s))
    oxu, yaz, sutun, yaz_sutun = {}, {}, {}, {}
    for m in _OXU.finditer(t):
        if _tek(m[1]) not in SQL_SOZ:
            oxu[_tek(m[1])] = 1
    for m in _YAZ.finditer(t):
        if _tek(m[1]) not in SQL_SOZ:
            yaz[_tek(m[1])] = 1
    m = _SIL.search(t)
    if m:
        oxu.pop(_tek(m[1]), None)
    m = _INS.search(t)
    if m:
        for c in m[1].split(','):
            k = _tek(c.strip())
            if re.fullmatch(r'\w+', k, re.A):
                yaz_sutun[k] = 1
    m = _SET.search(t)
    if m and _UPD.search(t):
        for z in _SETAD.finditer(m[1]):
            yaz_sutun[_tek(z[1])] = 1
    for m in _SOZ.finditer(t):
        k = m[0].lower()
        if len(k) > 1 and k not in SQL_SOZ and k not in oxu and k not in yaz and k not in yaz_sutun and t[m.end():m.end() + 1] != '(':
            sutun[k] = 1
    return {'oxu': list(oxu), 'yaz': list(yaz), 'sutun': list(sutun), 'yazSutun': list(yaz_sutun)}


# ---- görünmə sahəsi ----
# d: ad → mənşə. '#' — burada elan olunan hissə, '@' — idxal, qalanı yerli dəyişən ('' — mənşəyi bilinmir)
class Sahe:
    __slots__ = ('nov', 'd', 'ata', 'qlobal', 'hisse', 'dk')

    def __init__(self, nov, ata, hisse=None):
        self.nov, self.ata, self.hisse = nov, ata, hisse    # nov: m — modul, f — funksiya, c — sinif, k — siyahı ifadəsi / lambda
        self.d, self.qlobal, self.dk = {}, set(), {}


def adlar(t):
    """Təyinat hədəfindəki sadə adlar."""
    if isinstance(t, ast.Name):
        yield t.id
    elif isinstance(t, (ast.Tuple, ast.List)):
        for x in t.elts:
            yield from adlar(x)
    elif isinstance(t, ast.Starred):
        yield from adlar(t.value)


def metn(n):
    return n.value if isinstance(n, ast.Constant) and isinstance(n.value, str) else None


def sablon(n):
    """Mətn sabiti və ya f-sətir; dəyişən yer '*'."""
    if n.__class__.__name__ in ('JoinedStr', 'TemplateStr'):
        return ''.join(v.value if isinstance(v, ast.Constant) and isinstance(v.value, str) else '*' for v in n.values)
    return metn(n)


def bosalt(s, n=200):
    return re.sub(r'\s+', ' ', s).strip()[:n]


SQL_SABIT = re.compile(r"'((?:[^'\n]|''){2,60})'")
JSON_YOL = re.compile(r'\$\.[\w.]+')
AD_SOZ = re.compile(r'[^\W\d][\w.:-]+')
FAIZ = re.compile(r'%(?:\(\w+\))?[-#0 +]*\d*(?:\.\d+)?[sdrfxi]')
UNVAN = re.compile(r'/|https?://')
ACAR = re.compile(r'[\w$.-]+')
ATLA = {'ctx', 'op', 'ops', 'type_comment', 'kind', 'conversion', 'simple', 'is_async', 'level', 'lineno', 'str'}


def rollar(agac):
    """Hər mətnin və sözlüyün rolu: kimə verilir, nə ilə tutuşdurulur, hansı sahəyə yazılır (JS oxuyucusundakı ilə eyni)."""
    for n in ast.walk(agac):
        c = n.__class__
        if c is ast.Subscript and n.slice.__class__ in (ast.BinOp, ast.JoinedStr):
            n.slice._r = 'ad[]'                                 # ad kodda yığılır: d['budget.' + hal]
        if c is ast.Call:
            f = n.func
            ad = f.id if f.__class__ is ast.Name else f.attr if f.__class__ is ast.Attribute else ''
            if ad:
                for a in n.args:
                    for x in qollar(a):
                        x._r = ad + '('
            for k in n.keywords:
                if k.arg:
                    k.value._r = k.arg + ':'
        elif c is ast.Compare:
            for x in (n.left, *n.comparators):
                x._r = '=='
                if x.__class__ in (ast.Tuple, ast.List, ast.Set):
                    for y in x.elts:
                        y._r = '=='
        elif c is getattr(ast, 'MatchValue', None):                # 3.10-dan
            n.value._r = '=='
        elif c is ast.Dict:
            for k, v in zip(n.keys, n.values):
                q = metn(k)
                if q and len(q) <= 60:
                    v._r = q + ':'
                    if v.__class__ is ast.Dict:
                        v._ust = q
        elif c in (ast.List, ast.Tuple, ast.Set):
            for x in n.elts:
                if not hasattr(x, '_r'):
                    x._r = '['
        elif c is ast.Return:
            if n.value is not None:
                n.value._r = 'return'
        elif c is ast.Assign and len(n.targets) == 1:
            t = n.targets[0]
            if t.__class__ is ast.Name:
                n.value._r = t.id
            elif t.__class__ is ast.Attribute:
                n.value._r = t.attr + ':'
            elif t.__class__ is ast.Subscript and metn(t.slice):
                n.value._r = metn(t.slice)[:60] + ':'


def qollar(n):
    """Arqument şərtli ifadədirsə ('a' if c else 'b', x or 'b') - özü və bütün qolları: hər qol arqumentin rolunu alır."""
    yield n
    for x in ((n.body, n.orelse) if n.__class__ is ast.IfExp else n.values if n.__class__ is ast.BoolOp and n.op.__class__ is ast.Or else ()):
        yield from qollar(x)


def rol_s(n):
    r = getattr(n, '_r', '')
    return r if r in ('==', '[', 'ad[]') or r[-1:] in '(:' else ''


def rol_d(n):
    r = getattr(n, '_r', '')
    return '' if r in ('==', '[', 'ad[]') else '.' + r[:-1] if r[-1:] == ':' else r


RE_ROL = re.compile(r'(compile|match|search|fullmatch|findall|finditer|sub|subn|split)\($')
RE_ISARE = re.compile(r'\\[dDwWsSbB.()\[\]{}*+?^$|/-]|[\[(][^)\]]*[)\]]|[*+?|^$]')
AD_KICIK = re.compile(r'[\w$-]{2,40}')
AYIR = re.compile(r'(split|rsplit|partition|rpartition|join|find|index|startswith|endswith)\($|(delimiter|separator|sep|ayirici):$')


class Oxucu:
    def __init__(self, yol, metn_, agac, dusen=()):
        rollar(agac)
        self.setirler = metn_.split('\n')
        self.metn = metn_
        self.H = [{'ad': re.split(r'[\\/]', yol)[-1], 'nov': 'fayl', 'a': 1, 'b': len(self.setirler), 'ata': -1}]
        self.R, self.I, self.X, self.KOR = [], [], [], []
        self.gor, self.igor, self.qoruq = set(), {}, 0
        self.sahib = (0,)
        self.yer = []                       # hissələrin yeri: (başlanğıc, son, sahiblər) — söz sayı və heş üçün
        self.senedler = set()               # docstring-lərin başladığı yerlər
        self.ust = {}                       # üst səviyyə ad → hissə
        self.hamisi = []                    # __all__
        self.dh, self.acig_q = {}, set()    # def düyünü → hissə; nəticə şəkli açıq olan hissələr
        self.valrus = ':=' in metn_
        self.yd = {}                        # (hissə, yerli ad) → onu dolduran çağırış
        self.S = self.M = Sahe('m', None, 0)
        self.hs = {0: self.S}
        self.topla(agac.body, self.S)
        self.docstring(agac, 0)
        for st in agac.body:
            self.v(st)
        for h in self.acig_q:               # lüğətdən başqa şey də qaytarır: açarların siyahısı tam deyil
            q = self.H[h].get('q')
            if q and '*' not in q:
                q.append('*')
        self.alternativ(agac)
        for l, s in dusen:
            self.kaba_setir(l, s)
        self.sozler()
        self.ixrac()

    # ---- köməkçilər ----
    def ver(self, nov, ad, l, el=''):
        if not ad:
            return
        for h in self.sahib:
            k = (h, nov, ad, el)
            if k not in self.gor:
                self.gor.add(k)
                self.R.append([h, nov, ad, l, el])

    def metn_ver(self, s, l, rol=''):
        if SQL_BAS.match(s):
            q = sql_bax(s)
            for nov, ac in (('u', 'oxu'), ('y', 'yaz'), ('u', 'sutun'), ('y', 'yazSutun')):
                for c in q[ac]:
                    self.ver(nov, c, l, 'sql')
            for m in SQL_SABIT.finditer(s):                 # sorğudakı sabit: hadisə / status adı; '$.user' — JSON sahəsi
                x = m[1].strip()
                if JSON_YOL.fullmatch(x):
                    self.ver('u', x.split('.')[-1], l)
                elif len(x) > 2 and AD_SOZ.fullmatch(x):
                    self.ver('s', x, l, '==')
            return
        if 0 < len(s) <= 2 and not any(c.isalnum() for c in s):   # ayırıcı işarə: split(';'), delimiter=';', AYIRICI = ';'
            h = self.H[self.sahib[0]]
            if AYIR.match(rol) or (rol == '==' and s in ';|~^\t') or (h['nov'] == 'deyer' and h['ad'].isupper()):
                self.ver('s', '‹' + s.replace('\n', '\\n').replace('\t', '\\t') + '›', l, rol)
            return
        k = s.strip()
        if len(k) > 2 and len(k) <= 3000 and RE_ROL.match(rol) and (RE_ISARE.search(k) if rol[:5] != 'split' else '\\' in k or '[' in k):
            self.ver('s', k, l, 're')       # axtarış qəlibi: içindəki adları şəbəkə açır
            return
        if 2 <= len(k) <= 120 and k != '__main__' and any(c.isalnum() for c in k):
            self.ver('s', k, l, rol)

    def hisse(self, ad, nov, yer, ata=None, **x):
        a, _, b, _ = yer
        self.H.append(dict(ad=ad, nov=nov, a=a, b=b, ata=self.sahib[0] if ata is None else ata, **x))
        h = len(self.H) - 1
        self.yer.append((yer[:2], yer[2:], (h,)))
        return h

    @staticmethod
    def yeri(n):
        l, c = n.lineno, n.col_offset
        for d in getattr(n, 'decorator_list', ()):
            if d.lineno < l:
                l, c = d.lineno, 0
        return l, c, n.end_lineno, n.end_col_offset

    def bax(self, ad):
        s, ilk = self.S, True
        while s:
            if (ilk or s.nov != 'c') and ad in s.d and ad not in s.qlobal:
                return s.d[ad], s
            if ad in s.qlobal:
                return (self.M.d[ad], self.M) if ad in self.M.d else None
            if s.nov != 'k':
                ilk = False
            s = s.ata
        return None

    def idx(self, y, menbe, x, l):
        # 'q' — idxal «try: … except ImportError» altındadır: yoxdursa, proqram ehtiyat yolla gedir (bax qiriq.mjs, B).
        # Eyni idxal qoruqsuz da yazılıbsa, nişan götürülür: o yer yıxılacaq.
        k = (y, menbe, x)
        e = self.igor.get(k)
        if e is None:
            e = self.igor[k] = [y, menbe, x, l] + (['q'] if self.qoruq else [])
            self.I.append(e)
        elif not self.qoruq and len(e) > 4:
            del e[4:]

    def docstring(self, n, h):
        b = n.body
        if b and isinstance(b[0], ast.Expr) and metn(b[0].value) is not None:
            q = bosalt(b[0].value.value)
            if q:
                self.H[h]['qeyd'] = q

    # ---- adları əvvəlcədən yığmaq (Python-da ad bütün sahə üçün yerlidir) ----
    def topla(self, body, S):
        d = S.d
        ust = '#' if S.nov in 'mc' else ''

        def qoy(ad, m):
            k = d.get(ad)
            if k is None or m == '#' and k == '' or m == '@' and k != '#' or k == '' and m:
                d[ad] = m

        def gez(body):
            for st in body:
                c = st.__class__.__name__
                if c in ('Assign', 'AnnAssign', 'AugAssign', 'TypeAlias'):
                    for t in st.targets if c == 'Assign' else (st.name if c == 'TypeAlias' else st.target,):
                        for ad in adlar(t):
                            if ust and d.get(ad) == '@':
                                continue                    # try: import x / except: x = None — idxal qalır
                            qoy(ad, '#' if c == 'TypeAlias' else ust)
                elif c in ('FunctionDef', 'AsyncFunctionDef', 'ClassDef'):
                    d[st.name] = '#'
                elif c in ('Import', 'ImportFrom'):
                    for z in st.names:
                        if z.name != '*':
                            ad = z.asname or (z.name.split('.')[0] if c == 'Import' else z.name)
                            if ad in d and d[ad] == '#' and ad not in elan:
                                d[ad] = '@'
                            qoy(ad, '@')
                elif c == 'Global':
                    if S.nov != 'm':
                        S.qlobal.update(st.names)
                elif c == 'Nonlocal':
                    kenar.update(st.names)
                elif c in ('For', 'AsyncFor'):
                    for ad in adlar(st.target):
                        qoy(ad, '')
                    gez(st.body)
                    gez(st.orelse)
                elif c in ('If', 'While'):
                    gez(st.body)
                    gez(st.orelse)
                elif c in ('With', 'AsyncWith'):
                    for z in st.items:
                        if z.optional_vars is not None:
                            for ad in adlar(z.optional_vars):
                                qoy(ad, '')
                    gez(st.body)
                elif c in ('Try', 'TryStar'):
                    gez(st.body)
                    for z in st.handlers:
                        if z.name:
                            qoy(z.name, '')
                        gez(z.body)
                    gez(st.orelse)
                    gez(st.finalbody)
                elif c == 'Match':
                    for z in st.cases:
                        for p in ast.walk(z.pattern):
                            for f in ('name', 'rest'):
                                ad = getattr(p, f, None)
                                if isinstance(ad, str):
                                    qoy(ad, '')
                        gez(z.body)

        elan = {st.name for st in body if isinstance(st, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))}
        kenar = set()
        gez(body)
        if self.valrus and S.nov != 'c':                    # := funksiyanın özünə bağlanır (siyahı ifadəsinin içindən də)
            yig = list(body)
            while yig:
                n = yig.pop()
                if isinstance(n, ast.NamedExpr):
                    qoy(n.target.id, '')
                for x in ast.iter_child_nodes(n):
                    if not isinstance(x, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Lambda)):
                        yig.append(x)
        for ad in kenar:
            d.pop(ad, None)
        for ad in S.qlobal:
            d.pop(ad, None)

    # ---- mənşə və alıcı ----
    @staticmethod
    def sinif_ad(ad):
        return ad.lstrip('_')[:1].isupper()

    def alici(self, n):
        c = n.__class__
        if c is ast.Name:
            if n.id in ('self', 'cls'):
                return n.id
            r = self.bax(n.id)
            return n.id if r is None or r[0] in ('#', '@', '') else r[0]
        if c is ast.Attribute:
            return '.' + n.attr
        if c is ast.Call:
            f = n.func
            if isinstance(f, ast.Name):
                r = self.bax(f.id)
                if r is None and f.id == 'super':
                    return 'super'
                if f.id == 'cls' or r and r[0] == 'cls':
                    return 'self'
                if r and r[0] not in ('#', '@'):
                    return ''
                h = self.ust.get(f.id)
                return 'new ' + f.id if self.sinif_ad(f.id) or h and self.H[h]['nov'] == 'sinif' else f.id + '()'
            if isinstance(f, ast.Attribute):
                if f.attr == '__class__':
                    return 'self' if self.alici(f.value) == 'self' else ''
                return 'new ' + f.attr if self.sinif_ad(f.attr) else '.' + f.attr + '()'
            return ''
        if c is ast.Subscript:
            k = metn(n.slice)
            if k and ACAR.fullmatch(k):
                return '.' + k
            return self.element(n.value)
        if c is ast.Await or c is ast.NamedExpr or c is ast.Starred:
            return self.alici(n.value)
        if c is ast.BoolOp:
            return next((x for x in map(self.alici, n.values) if x), '')
        if c is ast.IfExp:
            return self.alici(n.body) or self.alici(n.orelse)
        return ''

    def element(self, n):
        """Dövrədə n-in bir elementinin mənşəyi: orders → 'orders[]'."""
        if isinstance(n, ast.Call) and n.args and isinstance(n.func, ast.Name) and n.func.id in ('sorted', 'reversed', 'list', 'tuple', 'set', 'iter'):
            return self.element(n.args[0])
        if isinstance(n, ast.Call) and not n.args and isinstance(n.func, ast.Attribute) and n.func.attr in ('values', 'copy'):
            return self.element(n.func.value)
        x = n.id if isinstance(n, ast.Name) else self.alici(n)
        return x + '[]' if x else ''

    def tip(self, n):
        """Tip izahından mənşə: Store, 'Store', Optional[Store], Store | None → 'new Store'."""
        if n is None:
            return ''
        s = metn(n)
        if s is not None:
            m = re.fullmatch(r'(?:[\w.]+\.)?([A-Za-z_]\w*)', s.strip())
            ad = m[1] if m else ''
        elif isinstance(n, ast.Name):
            ad = n.id
        elif isinstance(n, ast.Attribute):
            ad = n.attr
        elif isinstance(n, ast.Subscript):
            return self.tip(n.slice) if getattr(n.value, 'id', getattr(n.value, 'attr', '')) == 'Optional' else ''
        elif isinstance(n, ast.BinOp):
            a, b = self.tip(n.left), self.tip(n.right)
            return a or b if not (a and b) else ''
        else:
            return ''
        return 'new ' + ad if ad and self.sinif_ad(ad) and ad not in TIP_SOZ and ad not in DAXILI and len(ad) > 1 else ''

    def bagla(self, t, m, l):
        """Hədəfi bağlayır: yerli ad — mənşə ilə; sahə və açar — yazılma."""
        c = t.__class__
        if c is ast.Name:
            S = self.S
            if t.id in S.qlobal:
                self.ver('y', t.id, t.lineno)
            elif t.id in S.d:
                if S.d[t.id] not in ('#', '@'):
                    S.d[t.id] = m
                elif S.nov == 'm' and S.d[t.id] == '@':
                    self.ver('y', t.id, t.lineno)
            else:                                           # nonlocal və ya := (siyahı ifadəsinin içindən)
                r = self.bax(t.id)
                if r and r[0] not in ('#', '@'):
                    r[1].d[t.id] = m
        elif c is ast.Tuple or c is ast.List:
            for i, x in enumerate(t.elts):
                self.bagla(x, m[i] if isinstance(m, (list, tuple)) and i < len(m) else '', l)
        elif c is ast.Starred:
            self.bagla(t.value, '', l)
        else:
            self.v(t)

    def element_bagla(self, t, it):
        """for hədəfi: enumerate, zip, items açılır."""
        m = ''
        cok = isinstance(t, (ast.Tuple, ast.List))
        if isinstance(it, ast.Call) and it.args and isinstance(it.func, ast.Name) and it.func.id in ('enumerate', 'zip') and cok:
            if it.func.id == 'enumerate':
                self.bagla(t.elts[0], '', t.lineno)
                if len(t.elts) == 2:
                    self.element_bagla(t.elts[1], it.args[0])
                return
            m = [self.element(x) for x in it.args]
        elif isinstance(it, ast.Call) and isinstance(it.func, ast.Attribute) and it.func.attr == 'items' and cok:
            m = ['', self.element(it.func.value)]
        elif not cok:
            m = self.element(it)
        self.bagla(t, m, t.lineno)

    # ---- gəzinti ----
    def v(self, n):
        c = n.__class__
        f = IS.get(c)
        if f:
            f(self, n)
            return
        uy = USAQ.get(c)
        if uy is None:
            uy = USAQ[c] = tuple(x for x in c._fields if x not in ATLA)
        for x in uy:
            z = getattr(n, x, None)
            if z.__class__ is list:
                for q in z:
                    if isinstance(q, ast.AST):
                        self.v(q)
            elif isinstance(z, ast.AST):
                self.v(z)

    def vh(self, xs):
        for x in xs:
            if x is not None:
                self.v(x)

    def constant(self, n):
        if n.value.__class__ is str:
            self.metn_ver(n.value, n.lineno, rol_s(n))

    def expr(self, n):
        if not isinstance(n.value, ast.Constant):           # tək duran mətn — sənəddir, istinad deyil
            self.v(n.value)
        elif isinstance(n.value.value, str):
            self.senedler.add((n.lineno, n.col_offset))

    def name(self, n):
        ad = n.id
        r = self.bax(ad)
        q = getattr(n, '_r', '')
        if q[-1:] == ':':
            d = self.yd.get((self.sahib[0], ad))
            if d:
                self.ver('w', q[:-1], n.lineno, d)
        if r is None:
            if ad not in DAXILI:
                self.ver('o', ad, n.lineno)
        elif r[0] == '#' or r[0] == '@':
            if r[1].nov == 'c':
                self.ver('u', ad, n.lineno, 'self')
            else:
                self.ver('o', ad, n.lineno)

    def attribute(self, n):
        nov = 'u' if n.ctx.__class__ is ast.Load else 'y'
        self.ver(nov, n.attr, n.end_lineno, self.alici(n.value))
        self.v(n.value)

    def subscript(self, n):
        k = metn(n.slice)
        ox = n.ctx.__class__ is ast.Load
        f = n.value.func if isinstance(n.value, ast.Call) else None
        if isinstance(f, ast.Name) and f.id in ('globals', 'locals', 'vars') and self.bax(f.id) is None:
            if k is None:
                # oxunuş gizli çağırışdır; yazılış isə modulun adlarını işləyəndə qurur (qiriq.mjs bunları ayırır)
                self.KOR.append([n.lineno, f.id + ('()[…]' if ox else '()[…] =')])
                self.v(n.slice)
            elif f.id == 'globals':
                self.ver('o' if ox else 'y', k, n.lineno)
            else:
                self.ver('u' if ox else 'y', k, n.lineno)
            self.vh(n.value.args)
            return
        if k:
            if len(k) <= 120:
                self.ver('u' if ox else 'y', k, n.slice.lineno, self.alici(n.value))
            if not ox and isinstance(n.value, ast.Name):
                z = self.S.dk.get(n.value.id)
                if z is not None and k not in z:
                    z.append(k)
        else:
            self.v(n.slice)
        self.v(n.value)

    def dict_(self, n):
        for k, v in zip(n.keys, n.values):
            s = metn(k)
            if s:
                u = getattr(n, '_ust', None)
                if u and AD_KICIK.fullmatch(u) and AD_KICIK.fullmatch(s):
                    self.ver('s', u + '.' + s, k.lineno, 'yol')
                if len(s) <= 120:
                    self.ver('y', s, k.lineno, rol_d(n))
                    if v.__class__ in (ast.Name, ast.Attribute):
                        self.qosma(s, k.lineno, v, 'açar')
                if s[0] == '/':
                    self.metn_ver(s, k.lineno)
            elif k is not None:
                self.v(k)
            self.v(v)

    def fstr(self, n):
        self.metn_ver(sablon(n), n.lineno, rol_s(n))
        for x in n.values:
            if not isinstance(x, ast.Constant):
                self.v(x)

    def fdeyer(self, n):                                    # {ifadə:format}
        self.v(n.value)
        if n.format_spec is not None:
            for x in n.format_spec.values:
                if not isinstance(x, ast.Constant):
                    self.v(x)

    def binop(self, n):
        if isinstance(n.op, ast.Mod):
            s = metn(n.left)
            if s and UNVAN.match(s):
                self.metn_ver(FAIZ.sub('*', s), n.left.lineno)
                self.v(n.right)
                return
        elif isinstance(n.op, ast.Add):                     # hissə-hissə yığılan SQL bir mətndir
            z, sol = [n.right], n.left
            while isinstance(sol, ast.BinOp) and isinstance(sol.op, ast.Add):
                z.append(sol.right)
                sol = sol.left
            z.append(sol)
            bas = sablon(sol)
            if bas and SQL_BAS.match(bas):
                z.reverse()
                self.metn_ver(''.join('*' if sablon(x) is None else sablon(x) for x in z), n.lineno)
                for x in z:
                    if sablon(x) is None:
                        self.v(x)
                    elif metn(x) is None:
                        self.vh([q for q in x.values if not isinstance(q, ast.Constant)])
                return
            z.reverse()                                     # 'budget.' + hal — hissə-hissə yığılan ad bir addır: 'budget.*'
            S, p, bit = [sablon(x) for x in z], '', False
            say = sum(1 for q in S if q)
            if say:
                for q in S:
                    if q is None and p[:1] == '/' and p[-1] not in '/=_.:*-':   # '/orders' + sorğu
                        break
                    p += '*' if q is None else q
                p = re.sub(r'\*{2,}', '*', p)
                bit = ('*' in p or say > 1) and sum(1 for c in p if c.isalpha()) > 1
                if bit:
                    self.metn_ver(p, n.lineno, rol_s(n))
            for i, x in enumerate(z):                       # uzun zəncir dərin çağırış yaratmasın
                q = metn(x)
                if q and q[0] == '/' and any(c.isalpha() for c in q) and (bit or i):
                    if not i and q[-1] == '/':
                        self.ver('s', q, x.lineno, 'baş')
                    continue
                self.v(x)
            return
        self.v(n.left)
        self.v(n.right)

    # ---- çağırış ----
    @staticmethod
    def say(n):
        """Mövqeli çağırış üçün say, adla verilənlər üçün (say, ad...). Dəyər saxlanmır."""
        if any(isinstance(a, ast.Starred) for a in n.args) or any(k.arg is None for k in n.keywords):
            return -1
        return (len(n.args), *(k.arg for k in n.keywords)) if n.keywords else len(n.args)

    def call(self, n):
        f = n.func
        ilk = sablon(n.args[0]) if n.args else None
        if ilk is not None and isinstance(f, (ast.Name, ast.Attribute)) and (
                any(isinstance(a, ast.Lambda) for a in n.args) or any(isinstance(k.value, ast.Lambda) for k in n.keywords)):
            ad = f.id if isinstance(f, ast.Name) else f.attr
            h = self.hisse(ad + ' ' + re.sub('[\\s\x00-\x1f\x7f-\x9f\u2028\u2029\u2063]+', ' ', ilk)[:90], 'cagri', self.yeri(n))  # adda sətirbaşı qalmır
            self.hs[h] = self.S
            kohne, self.sahib = self.sahib, (h,)
            self.call1(n, f)
            self.sahib = kohne
        else:
            self.call1(n, f)

    def qosma(self, ad, l, x, rol):
        """f('ad', X) və {'ad': X}: X bu adın cavabdehidir (yerli dəyişən deyil)."""
        if not ad or len(ad) > 80:
            return
        if x.__class__ is ast.Name:
            r = self.bax(x.id)
            if r is None and x.id not in DAXILI or r and r[0] in ('#', '@'):
                self.ver('q', ad.strip(), l, (x.id, None, rol))
        elif x.__class__ is ast.Attribute:
            self.ver('q', ad.strip(), l, (x.attr, self.alici(x.value), rol))

    def call1(self, n, f):
        args, l = n.args, n.lineno
        fad = f.id if f.__class__ is ast.Name else f.attr if f.__class__ is ast.Attribute else ''
        q = getattr(n, '_r', '')
        if q and fad and not (f.__class__ is ast.Name and fad in DAXILI):    # dəyərin axını: {'at': vaxt(x)}, o.at = vaxt(x), at = vaxt(x)
            d = (fad, None if f.__class__ is ast.Name else self.alici(f.value))
            if q[-1] == ':':
                self.ver('w', q[:-1], l, d)
            elif q[-1] != '(' and q not in ('==', '[', 'return'):
                self.yd[(self.sahib[0], q)] = d
        if fad and len(args) + len(n.keywords) > 1:
            for a in args[:3]:
                s = metn(a)
                if s:
                    for x in (*args, *(k.value for k in n.keywords)):
                        if x.__class__ in (ast.Name, ast.Attribute):
                            self.qosma(s, l, x, fad + '(')
        if isinstance(f, ast.Name):
            r = self.bax(f.id)
            if r is None:
                if f.id in DAXILI:
                    if self.daxili(n, f.id):
                        return
                else:
                    self.ver('c', f.id, f.lineno, self.say(n))
            elif r[0] == '#' or r[0] == '@':
                if r[1].nov == 'c':
                    self.ver('m', f.id, f.lineno, ('self', self.say(n)))
                else:
                    self.ver('c', f.id, f.lineno, self.say(n))
            ad = f.id
        elif isinstance(f, ast.Attribute):
            ad, l = f.attr, f.end_lineno
            al = self.alici(f.value)
            if (ad in ('update', 'setdefault', '__setitem__') and isinstance(f.value, ast.Call) and isinstance(f.value.func, ast.Name)
                    and f.value.func.id in ('globals', 'locals', 'vars') and not f.value.args and self.bax(f.value.func.id) is None):
                self.KOR.append([l, f.value.func.id + '()[…] ='])
            self.ver('m', ad, l, (al, self.say(n)))
            s = metn(args[0]) if args else None
            if s is not None:
                if ad in ('get', 'pop', 'setdefault') and ACAR.fullmatch(s) and len(s) <= 120:
                    self.ver('u', s, args[0].lineno, al)
                    if ad == 'setdefault':
                        self.ver('y', s, args[0].lineno, al)
                    args = args[1:]
                elif ad == 'getenv':
                    self.ver('u', s, l, '.environ')
                    args = args[1:]
            s = metn(f.value)
            if s and ad == 'format' and UNVAN.match(s):
                self.metn_ver(re.sub(r'\{[^{}]*\}', '*', s), f.value.lineno)
            else:
                self.v(f.value)
        else:
            if isinstance(f, ast.Subscript) and not isinstance(f.slice, ast.Constant):
                self.KOR.append([l, 'dəyişən adla çağırış'])
            self.v(f)
            ad = ''
        if ad in ('import_module', '__import__') and args:
            s = metn(args[0])
            if s:
                self.idx('', s, '*', l)
                args = args[1:]
            else:
                self.KOR.append([l, 'dəyişən adla idxal'])
        elif ad in ('attrgetter', 'itemgetter', 'methodcaller') and args:
            for a in args:
                s = metn(a)
                if s:
                    for x in s.split('.'):
                        self.ver('u', x, a.lineno)
            args = [a for a in args if metn(a) is None]
        elif ad in ('namedtuple', 'NamedTuple', 'make_dataclass', 'Enum', 'IntEnum', 'StrEnum', 'Flag', 'IntFlag') and len(args) > 1:
            self.saheler(args[1])
        elif ad == 'cast' and len(args) == 2:
            self.izah(args[0])
            args = args[1:]
        self.vh(args)
        acar = self.sinif_ad(ad) or ad in ('_replace', 'replace', 'update', 'dict')
        for k in n.keywords:
            if acar and k.arg:                              # Order(price=1) — sahəyə yazılır
                self.ver('y', k.arg, k.value.lineno, ad)
            elif k.arg:                                     # f(zay=1): f(**sahələr) alırsa, bu da sahədir — şəbəkə həll edir
                self.ver('k', k.arg, k.value.lineno, ad)
            if k.arg == 'bound':
                self.izah(k.value)
            else:
                self.v(k.value)

    def saheler(self, n):
        """namedtuple('P', 'x y') / ['x', 'y'] / [('x', int)] → sahələr."""
        s = metn(n)
        if s is not None:
            z = re.findall(r'\w+', s)
        elif isinstance(n, (ast.List, ast.Tuple)):
            z = [metn(x) or (metn(x.elts[0]) if isinstance(x, (ast.Tuple, ast.List)) and x.elts else None) for x in n.elts]
        else:
            z = []
        for x in z:
            if x:
                self.ver('y', x, n.lineno, 'self')

    def daxili(self, n, ad):
        """Dilin öz funksiyaları: adla işləyənlər. True — arqumentlər burada oxundu."""
        a, l = n.args, n.lineno
        if ad in ('getattr', 'setattr', 'hasattr', 'delattr') and len(a) >= 2:
            s = metn(a[1])
            if s:
                self.ver('u' if ad in ('getattr', 'hasattr') else 'y', s, a[1].lineno, self.alici(a[0]))
                self.vh([a[0], *a[2:]])
                return True
            self.KOR.append([l, ad])
        elif ad in ('eval', 'exec', 'execfile'):
            self.KOR.append([l, ad])
        elif ad == 'dict':
            for k in n.keywords:
                if k.arg:
                    self.ver('y', k.arg, k.value.lineno)
        elif ad == '__import__' and a:
            s = metn(a[0])
            if s:
                self.idx('', s, '*', l)
                self.vh(a[1:])
                return True
            self.KOR.append([l, 'dəyişən adla idxal'])
        self.vh(a)
        self.vh([k.value for k in n.keywords])
        return True

    # ---- tip izahı: adlar 'o', sətir içində tip də ----
    def izah(self, n):
        if n is None:
            return
        c = n.__class__
        if c is ast.Constant:
            if isinstance(n.value, str):
                try:
                    t = parse(n.value.strip(), mode='eval').body
                except (SyntaxError, ValueError, RecursionError, MemoryError):
                    return
                for x in ast.walk(t):
                    if hasattr(x, 'lineno'):
                        x.lineno = x.end_lineno = n.lineno
                if not isinstance(t, ast.Constant) or isinstance(t.value, str) and t.value != n.value:
                    self.izah(t)
        elif c is ast.Subscript:
            b = getattr(n.value, 'id', getattr(n.value, 'attr', ''))
            self.izah(n.value)
            if b == 'Literal':
                self.v(n.slice)
            elif b == 'Annotated' and isinstance(n.slice, ast.Tuple) and n.slice.elts:
                self.izah(n.slice.elts[0])
                self.vh(n.slice.elts[1:])
            else:
                self.izah(n.slice)
        elif c is ast.Name or c is ast.Attribute or c is ast.Call:
            self.v(n)
        else:
            for x in ast.iter_child_nodes(n):
                self.izah(x)

    # ---- təyinat ----
    def assign(self, n):
        self.teyin(n, n.targets, n.value, None)

    def annassign(self, n):
        self.teyin(n, [n.target], n.value, n.annotation)

    def typealias(self, n):
        S = self.tip_param(n)
        self.teyin(n, [n.name], None, n.value)
        self.S = S

    def augassign(self, n):
        t = n.target
        if isinstance(t, ast.Name):
            if self.S.nov == 'm' and self.S.d.get(t.id) == '#':
                self.teyin(n, [t], n.value, None)
                return
            r = self.bax(t.id)
            if t.id in self.S.qlobal:
                self.ver('y', t.id, t.lineno)
                self.ver('o', t.id, t.lineno)
            elif self.S.nov == 'c' and r:
                self.ver('y', t.id, t.lineno, 'self')
        else:
            if isinstance(t, ast.Attribute):
                self.ver('u', t.attr, t.end_lineno, self.alici(t.value))
            elif isinstance(t, ast.Subscript) and metn(t.slice):
                self.ver('u', metn(t.slice), t.slice.lineno, self.alici(t.value))
            self.v(t)
        self.v(n.value)

    def teyin(self, n, hedef, deyer, izah):
        S = self.S if self.S.nov != 'k' else self.S.ata     # 'k' — yalnız type X[T] = … parametrləri
        if S.nov == 'm':
            ad = [x for t in hedef for x in adlar(t) if S.d.get(x) == '#']
            if ad:
                self.teyin_ust(n, hedef, deyer, izah, ad)
                return
        if S.nov == 'c':
            for t in hedef:
                for x in adlar(t):
                    if isinstance(deyer, ast.Lambda) and len(hedef) == 1:
                        self.lambda_hisse(n, x, 'metod', deyer)
                        return
                    if S.d.get(x) != '@':
                        self.ver('y', x, n.lineno, 'self')
                    if x == '__slots__' and isinstance(deyer, (ast.Tuple, ast.List)):
                        self.saheler(deyer)
        self.izah(izah)
        if isinstance(deyer, ast.Lambda) and S.nov == 'f' and len(hedef) == 1 and isinstance(hedef[0], ast.Name) and hedef[0].id in S.d:
            S.d[hedef[0].id] = '#'
            self.lambda_hisse(n, hedef[0].id, 'fn', deyer)
            return
        if deyer is not None:
            self.v(deyer)
        for t in hedef:
            if isinstance(t, ast.Name):
                if S.nov == 'c':
                    continue
                m = self.tip(izah) or (self.alici(deyer) if deyer is not None else '')
                if m or not (isinstance(deyer, ast.Constant) and deyer.value is None) or t.id in S.qlobal:
                    self.bagla(t, '' if m == t.id else m, n.lineno)
                if isinstance(deyer, ast.Dict):
                    S.dk[t.id] = self.acarlar(deyer)
                else:
                    S.dk.pop(t.id, None)
            elif isinstance(t, (ast.Tuple, ast.List)) and isinstance(deyer, (ast.Tuple, ast.List)) and len(t.elts) == len(deyer.elts):
                self.bagla(t, [self.alici(x) for x in deyer.elts], n.lineno)
            else:
                self.bagla(t, '', n.lineno)

    def teyin_ust(self, n, hedef, deyer, izah, ad):
        """Üst səviyyə ad: 'deyer' hissəsi. Eyni ad yenidən təyin olunsa, ilk hissəyə qatılır."""
        yer = self.yeri(n)
        if isinstance(deyer, ast.Lambda) and len(ad) == 1 and ad[0] not in self.ust:
            self.ust[ad[0]] = self.lambda_hisse(n, ad[0], 'fn', deyer)
            return
        hs, m = [], self.tip(izah) or (self.alici(deyer) if deyer is not None else '')
        for x in ad:
            h = self.ust.get(x)
            if h is None:
                h = self.ust[x] = self.hisse(x, 'deyer', yer)
                self.yer.pop()
                self.hs[h] = self.S
            if m and len(ad) == 1 and m != x and not self.H[h].get('mense') and self.H[h]['nov'] == 'deyer':
                self.H[h]['mense'] = m
            if h not in hs:
                hs.append(h)
        hs = tuple(hs)
        self.yer.append((yer[:2], yer[2:], hs))
        kohne, self.sahib = self.sahib, hs
        self.izah(izah)
        if '__all__' in ad:
            self.hamisi_oxu(deyer)
        elif len(hedef) == 1 and isinstance(hedef[0], ast.Tuple) and isinstance(deyer, ast.Tuple) and len(hs) == len(hedef[0].elts) == len(deyer.elts) \
                and all(isinstance(t, ast.Name) for t in hedef[0].elts):
            for t, d in zip(hedef[0].elts, deyer.elts):     # A, B = f(), g() — hər ad öz dəyəri ilə
                self.sahib = (self.ust[t.id],)
                m = self.alici(d)
                if m and not self.H[self.ust[t.id]].get('mense'):
                    self.H[self.ust[t.id]]['mense'] = m
                self.v(d)
        elif deyer is not None:
            self.v(deyer)
        self.sahib = kohne
        for t in hedef:
            for z in t.elts if isinstance(t, (ast.Tuple, ast.List)) else (t,):
                if not list(adlar(z)):
                    self.v(z)

    def hamisi_oxu(self, n):
        s = metn(n)
        if s:
            self.hamisi.append(s)
            self.ver('o', s, n.lineno)
        elif isinstance(n, (ast.List, ast.Tuple)):
            for x in n.elts:
                self.hamisi_oxu(x)
        elif isinstance(n, ast.BinOp):
            self.hamisi_oxu(n.left)
            self.hamisi_oxu(n.right)
        elif n is not None:
            self.v(n)

    def lambda_hisse(self, n, ad, nov, f):
        h = self.hisse(ad, nov, self.yeri(n))
        kohne, self.sahib = self.sahib, (h,)
        self.lambda_(f, h, nov == 'metod')
        self.sahib = kohne
        return h

    # ---- funksiya və sinif ----
    @staticmethod
    def imza(a, metod, qeyri_mueyyen=False):
        """p görünən adları saxlayır. /, *, *args, **kwargs sərhədləri ayrıca lazımdır."""
        tek = len(getattr(a, 'posonlyargs', ()))
        yer = tek + len(a.args)
        x = {'yer': yer, 'tek': tek, 'cox': bool(a.vararg), 'acar': bool(a.kwarg)}
        if metod:
            x['bag'] = metod
            if yer:
                ilk = (a.posonlyargs if tek else a.args)[0]
                x['ilk'] = ilk.arg + ('=' if len(a.defaults) == yer else '')
        if qeyri_mueyyen:
            x['dolayi'] = True
        return x

    def parametr(self, a, S, metod):
        z = []
        pos = [*getattr(a, 'posonlyargs', ()), *a.args]
        sus = [None] * (len(pos) - len(a.defaults)) + list(a.defaults)
        for p, d in zip(pos, sus):
            z.append(p.arg + ('=' if d is not None else ''))
            S.d[p.arg] = self.tip(p.annotation)
        if metod and pos:                                   # obyektin özü parametr sayılmır (çağırışda da yazılmır)
            z.pop(0)
            S.d[pos[0].arg] = metod
        if a.vararg:
            z.append('...' + a.vararg.arg)
            S.d[a.vararg.arg] = ''
        for p, d in zip(a.kwonlyargs, a.kw_defaults):
            z.append(p.arg + ('=' if d is not None else ''))
            S.d[p.arg] = self.tip(p.annotation)
        if a.kwarg:
            z.append('...' + a.kwarg.arg)
            S.d[a.kwarg.arg] = ''
        return z

    def dekorator(self, d):
        f = d.func if isinstance(d, ast.Call) else d
        if isinstance(f, ast.Name):
            r = self.bax(f.id)
            if (r is None and f.id not in DAXILI) or r and r[0] in ('#', '@') and r[1].nov != 'c':
                self.ver('e', f.id, f.lineno)
                if f is d:
                    return
        elif isinstance(f, ast.Attribute) and f.attr not in ('setter', 'getter', 'deleter'):
            self.ver('e', f.attr, f.end_lineno)
        elif isinstance(f, ast.Attribute):
            self.v(f.value)                                 # @x.setter — yalnız x-ə bağlıdır
            return
        self.v(d)

    def tip_param(self, n):
        """def f[T](…), class A[T]: T yalnız burada görünür. Əvvəlki sahəni qaytarır."""
        kohne = self.S
        tp = getattr(n, 'type_params', None)
        if tp:
            self.S = Sahe('k', kohne)
            for t in tp:
                self.S.d[t.name] = ''
                self.izah(getattr(t, 'bound', None))
                self.izah(getattr(t, 'default_value', None))
        return kohne

    def funksiya(self, n):
        S0 = self.S
        sinifde = S0.nov == 'c'
        h = self.hisse(n.name, 'metod' if sinifde else 'fn', self.yeri(n))
        if S0.nov == 'm':
            self.ust.setdefault(n.name, h)
        elif S0.nov == 'f':
            S0.d[n.name] = '#'
        self.dh[id(n)] = h
        kohne, self.sahib = self.sahib, (h,)
        dek = set()
        for d in n.decorator_list:
            dek.add(getattr(d, 'id', ''))
            self.dekorator(d)
        self.tip_param(n)
        a = n.args
        self.vh(a.defaults)
        self.vh(a.kw_defaults)
        for p in [*getattr(a, 'posonlyargs', ()), *a.args, a.vararg, *a.kwonlyargs, a.kwarg]:
            if p is not None:
                self.izah(p.annotation)
        self.izah(n.returns)
        S = self.S = self.hs[h] = Sahe('f', self.S, h)
        metod = '' if not sinifde or 'staticmethod' in dek else 'cls' if 'classmethod' in dek or n.name in ('__new__', '__init_subclass__', '__class_getitem__') else 'self'
        p = self.parametr(a, S, metod)
        self.H[h]['p'] = p
        # İstənilən başqa dekorator işləyən funksiyanın imzasını dəyişə bilər.
        self.H[h]['py'] = self.imza(a, metod, bool(dek - {'classmethod', 'staticmethod'})
                                   or (sinifde and n.name == '__new__'))
        self.topla(n.body, S)
        self.docstring(n, h)
        if sinifde and n.name in ('__getattr__', '__getattribute__', '__setattr__'):
            self.KOR.append([n.lineno, n.name])
        if S0.nov == 'm' and n.name == '__getattr__':
            self.KOR.append([n.lineno, 'modul __getattr__'])
        q, self.qoruq = self.qoruq, 0                       # gövdə sonra işləyir: çöldəki try onu qorumur
        for st in n.body:
            self.v(st)
        self.qoruq = q
        self.S, self.sahib = S0, kohne

    def lambda_(self, n, h=None, metod=False):
        S0 = self.S
        self.vh(n.args.defaults)
        self.vh(n.args.kw_defaults)
        self.S = Sahe('f' if h else 'k', S0, h)
        p = self.parametr(n.args, self.S, 'self' if metod else '')
        if h:
            self.H[h]['p'] = p
            self.H[h]['py'] = self.imza(n.args, 'self' if metod else '')
            self.hs[h] = self.S
            self.qaytar(n.body, h)
        self.v(n.body)
        self.S = S0

    def sinif(self, n):
        h = self.hisse(n.name, 'sinif', self.yeri(n))
        S0, kohne = self.S, self.sahib
        if S0.nov == 'm':
            self.ust.setdefault(n.name, h)
        elif S0.nov == 'f':
            S0.d[n.name] = '#'
        self.sahib = (h,)
        for d in n.decorator_list:
            self.dekorator(d)
        self.tip_param(n)
        for b in n.bases:
            self.varis(b)
        for k in n.keywords:
            if k.arg == 'metaclass':
                self.varis(k.value)
            else:
                self.v(k.value)
        self.S = self.hs[h] = Sahe('c', self.S, h)
        self.topla(n.body, self.S)
        self.docstring(n, h)
        for st in n.body:
            self.v(st)
        self.S, self.sahib = S0, kohne

    def varis(self, b):
        if isinstance(b, ast.Name):
            r = self.bax(b.id)
            if r is None and b.id not in DAXILI or r and r[0] in ('#', '@'):
                self.ver('e', b.id, b.lineno)
        elif isinstance(b, ast.Attribute):
            self.ver('e', b.attr, b.end_lineno, self.alici(b.value))
            self.v(b)
        elif isinstance(b, ast.Subscript):
            self.varis(b.value)
            self.izah(b.slice)
        else:
            self.v(b)

    def acarlar(self, n):
        return ['*' if k is None else metn(k) for k in n.keys if k is None or metn(k)]

    def qaytar(self, v, h):
        # açarlar yalnız hər return sabit açarlı lüğət (və ya None) olanda tamdır
        if not (isinstance(v, ast.Constant) and v.value is None or isinstance(v, ast.IfExp)
                or isinstance(v, ast.Dict) and all(isinstance(k, ast.Constant) for k in v.keys)):
            self.acig_q.add(h)
        if isinstance(v, ast.Dict):
            z = self.acarlar(v)
        elif isinstance(v, ast.Call) and isinstance(v.func, ast.Name) and v.func.id == 'dict' and v.keywords:
            z = [k.arg or '*' for k in v.keywords]
        elif isinstance(v, ast.Name) and v.id in self.S.dk:
            z = self.S.dk[v.id]
        elif isinstance(v, ast.IfExp):
            self.qaytar(v.body, h)
            self.qaytar(v.orelse, h)
            return
        else:
            return
        q = self.H[h].setdefault('q', [])
        q.extend(x for x in dict.fromkeys(z) if x not in q)

    def return_(self, n):
        if n.value is not None:
            if self.S.nov == 'f':
                self.qaytar(n.value, self.S.hisse)
            self.v(n.value)

    # ---- dövrə, with, except, match, siyahı ifadəsi ----
    def for_(self, n):
        self.v(n.iter)
        self.element_bagla(n.target, n.iter)
        self.vh(n.body)
        self.vh(n.orelse)

    def withitem(self, n):
        self.v(n.context_expr)
        if n.optional_vars is not None:
            self.bagla(n.optional_vars, self.alici(n.context_expr), 0)

    def try_(self, n):                                      # try: import x / except ImportError: …
        q = self.qoruq
        tutan = next((h for h in n.handlers if idxal_tutur(h.type)), None)
        if tutan is not None and not any(isinstance(s, ast.Raise) for s in tutan.body):
            self.qoruq = q + 1                              # except ImportError: raise … — ehtiyat yol yoxdur, idxal məcburidir
        self.vh(n.body)
        self.qoruq = q
        self.vh(n.handlers)
        self.vh(n.orelse)
        self.vh(n.finalbody)

    def with_(self, n):                                     # with suppress(ImportError): from .x import y
        self.vh(n.items)
        q = self.qoruq
        if any(susdurur(i.context_expr) for i in n.items):
            self.qoruq = q + 1
        self.vh(n.body)
        self.qoruq = q

    def handler(self, n):
        if n.type is not None:
            self.v(n.type)
        if n.name and n.name in self.S.d and self.S.d[n.name] not in ('#', '@'):
            self.S.d[n.name] = self.tip(n.type) if isinstance(n.type, (ast.Name, ast.Attribute)) else ''
        self.vh(n.body)

    def siyahi(self, n):
        S0 = self.S
        self.v(n.generators[0].iter)
        S = Sahe('k', S0)
        for i, g in enumerate(n.generators):
            for ad in adlar(g.target):
                S.d.setdefault(ad, '')
        self.S = S
        for i, g in enumerate(n.generators):
            if i:
                self.v(g.iter)
            self.element_bagla(g.target, g.iter)
            self.vh(g.ifs)
        if isinstance(n, ast.DictComp):
            self.v(n.key)
            if n.value is not None:
                self.v(n.value)
        else:
            self.v(n.elt)
        self.S = S0

    def valrus_(self, n):
        self.v(n.value)
        self.bagla(n.target, self.alici(n.value), n.lineno)

    def mxerite(self, n):                                   # case {"k": x}
        for k in n.keys:
            if metn(k):
                self.ver('u', metn(k), k.lineno)
            else:
                self.v(k)
        self.vh(n.patterns)

    def msinif(self, n):                                    # case Order(price=x)
        self.v(n.cls)
        for k in n.kwd_attrs:
            self.ver('u', k, n.lineno, self.tip(n.cls))
        self.vh(n.patterns)
        self.vh(n.kwd_patterns)

    # ---- idxal ----
    def import_(self, n):
        for z in n.names:
            if z.asname:
                self.idx(z.asname, z.name, '*', n.lineno)
            else:
                bas = z.name.split('.')[0]
                self.idx(bas, bas, '*', n.lineno)
                if bas != z.name:
                    self.idx('', z.name, '*', n.lineno)

    def importfrom(self, n):
        mb = '.' * (n.level or 0) + (n.module or '')
        for z in n.names:
            if z.name == '*':
                self.idx('*', mb, '*', n.lineno)
            else:
                self.idx(z.asname or z.name, mb, z.name, getattr(z, 'lineno', n.lineno))

    def ixrac(self):
        X, var = self.X, set()
        for ad, h in self.ust.items():
            X.append([ad, h, None, None])
            var.add(ad)
        im = {z[0]: z for z in self.I if z[0]}
        for ad, m in self.M.d.items():
            if ad not in var:
                var.add(ad)
                X.append([ad, -1, im[ad][1], im[ad][2]] if m == '@' and ad in im else [ad, 0, None, None])
        ulduz = [z[1] for z in self.I if z[0] == '*']
        for ad in dict.fromkeys(self.hamisi):
            if ad in var:
                continue
            if len(ulduz) == 1:
                X.append([ad, -1, ulduz[0], ad])
            elif not ulduz:                                 # __init__.py: ad alt modul ola bilər
                X.append([ad, -1, '.' + ad, '*'] if self.H[0]['ad'] == '__init__.py' else [ad, 0, None, None])

    # ---- ast ilə oxunmayan (yarımçıq) sətir: sözlərdən təxmini oxu ----
    def kaba_setir(self, l, s):
        h = min((i for i, x in enumerate(self.H) if x['a'] <= l <= x['b']), key=lambda i: (self.H[i]['b'] - self.H[i]['a'], -i), default=0)
        self.sahib, self.S = (h,), self.hs.get(h, self.M)
        m = re.match(r'\s*(?:from\s+([.\w]+)\s+)?import\s+(.*)', s)
        if m:
            for x in re.split(r'[,()\s]+(?!as\b)', re.sub(r'\s+as\s+', ':', m[2])):
                a, _, y = x.partition(':')
                if re.fullmatch(r'[A-Za-z_][\w.]*', a):
                    self.idx(y or a.split('.')[0], m[1] or a, a if m[1] else '*', l)
            return
        for q in re.finditer(r'"([^"\\]*)"|\'([^\'\\]*)\'', s):
            self.metn_ver(q[1] or q[2] or '', l)
        s = re.sub(r'#.*', '', re.sub(r'"[^"\\]*("|$)|\'[^\'\\]*(\'|$)', '""', s))
        s = re.sub(r'^\s*(?:async\s+)?(?:def|class)\s+\w+', '', s)
        evvel = ''
        for q in re.finditer(r'(\.\s*)?([^\W\d]\w*)\s*(\(|=(?!=))?', s):
            ad = q[2]
            if ad in SOZLER:
                evvel = ''
                continue
            if q[1]:
                nov = 'm' if q[3] == '(' else 'y' if q[3] == '=' else 'u'
                al = evvel
                if al and al[0] != '.' and al not in ('self', 'cls'):
                    r = self.bax(al)
                    al = al if r is None or r[0] in ('#', '@', '') else r[0]
                self.ver(nov, ad, l, (al, -1) if nov == 'm' else al)
                evvel = '.' + ad
                continue
            evvel = ad
            r = self.bax(ad)
            if q[3] != '=' and (r is None and ad not in DAXILI or r and r[0] in ('#', '@')):
                self.ver('c', ad, l, -1) if q[3] == '(' else self.ver('o', ad, l)

    # ---- sözlər: heş, say, şərh ----
    def sozler(self):
        H, S = self.H, self.setirler

        def sutun(l, c):                                    # ast sütunu baytladır, tokenize işarə ilə
            s = S[l - 1] if l <= len(S) else ''
            return (l, c if s.isascii() else len(s.encode('utf-8', 'surrogatepass')[:c].decode('utf-8', 'ignore')))
        yer = sorted((sutun(*a), sutun(*b), h) for a, b, h in self.yer)
        yer.sort(key=lambda z: (z[0], (-z[1][0], -z[1][1])))
        soz = [[] for _ in H]
        say = [0] * len(H)
        esas = [None] * len(H)
        serh, tam = {}, set()                               # sətir → şərh; bütöv şərh sətirləri
        yig, cari, son = [], (0,), (1 << 60, 0)
        k, nk = 0, len(yer)
        novb = yer[0][0] if yer else (1 << 60, 0)
        derin, bas, sened, iz = 0, True, self.senedler, []  # iz: bütün faylın sözləri, sırası və girintisi ilə
        SERH, YENI, NL, GIR, CIX, SON = tokenize.COMMENT, tokenize.NEWLINE, tokenize.NL, tokenize.INDENT, tokenize.DEDENT, tokenize.ENDMARKER
        try:
            for t in sozle(self.metn):
                nov, s, p = t[0], t[1], t[2]
                if nov == NL or nov == SON:
                    continue
                if nov == SERH:
                    serh[p[0]] = s
                    if not S[p[0] - 1][:p[1]].strip():
                        tam.add(p[0])
                    continue
                if nov == YENI:
                    bas = True
                    continue
                if nov == GIR:
                    derin += 1
                    continue
                if nov == CIX:
                    derin -= 1
                    continue
                while p >= son or p >= novb:
                    if p >= son and (son <= novb or p < novb):
                        yig.pop()
                        cari, son = (yig[-1][1], yig[-1][0]) if yig else ((0,), (1 << 60, 0))
                    else:
                        yig.append((yer[k][1], yer[k][2]))
                        son, cari = yig[-1]
                        k += 1
                        novb = yer[k][0] if k < nk else (1 << 60, 0)
                if bas:
                    bas = False
                    iz.append('\n%d' % derin)
                    if p in sened:
                        continue
                    for h in cari:
                        if esas[h] is None:
                            esas[h] = derin
                        soz[h].append('\n%d' % (derin - esas[h]))
                iz.append(s)
                for h in cari:
                    soz[h].append(s)
                    say[h] += 1
        except (tokenize.TokenError, SyntaxError, IndexError):
            iz.append(self.metn)
        self.iz = hashlib.sha1(' '.join(iz).encode('utf-8', 'surrogatepass')).hexdigest()[:8]
        for h, x in enumerate(H):
            x['hes'] = hashlib.sha1(' '.join(soz[h]).encode('utf-8', 'surrogatepass')).hexdigest()[:8]
            x['say'] = say[h]

        def tmz(xs):
            return bosalt(re.sub(r'(?m)^[\s#!=*-]+|[\s=*#-]+$', ' ', '\n'.join(xs)))
        ilk = next((l for l in range(1, 4) if l in tam and not re.match(r'#!|#.*coding[:=]', serh[l])), None)
        bitir = 0
        if ilk:
            bitir = ilk
            while bitir + 1 in tam:
                bitir += 1
            q = tmz([serh[l] for l in range(ilk, bitir + 1)])
            if q and 'qeyd' not in H[0]:
                H[0]['qeyd'] = q
        for i, x in enumerate(H):
            if not i or 'qeyd' in x:
                continue
            l = x['a'] - 1
            xs = []
            while l in tam and l > (bitir if i > 1 else 0) and len(xs) < 12:
                xs.append(serh[l])
                l -= 1
            q = tmz(xs[::-1] or ([serh[x['a']]] if x['a'] in serh else []))
            if len(q) > 2:
                x['qeyd'] = q

    # ---- alternativ yollarda eyni ad ----
    def alternativ(self, agac):
        """if/else, try/except, match budaqlarında (və @overload ilə) bir neçə dəfə təyin olunan adın tək imzası yoxdur:
        hər tərif birləşmiş imza alır — alternativlərdən birinə uyan çağırış ona da uyur."""
        G, siniflar = {}, {}                # (sahə, ad) → [(yol, növ, düyün)]

        def qoy(T, sahe, ad, *x):
            T.setdefault((sahe, ad), []).append(x)

        def gez(body, sahe, yol):
            for st in body:
                c = st.__class__.__name__
                if c in ('FunctionDef', 'AsyncFunctionDef', 'ClassDef'):
                    T = siniflar if c == 'ClassDef' else G
                    qoy(T, sahe, st.name, yol, 'f', st)
                    gez(st.body, sahe + (st.name,), yol)
                elif c in ('Import', 'ImportFrom'):
                    for z in st.names:
                        ad = z.asname or z.name.split('.')[0]
                        qoy(G, sahe, ad, yol, 'i', None)
                        qoy(siniflar, sahe, ad, yol, 'i', None)
                elif c in ('Assign', 'AnnAssign'):  # yalnız şərti yoldakı mənimsətmə alternativdir: imzası bilinmir
                    if yol and st.value is not None and not isinstance(st.value, ast.Constant):
                        for t in st.targets if c == 'Assign' else (st.target,):
                            if isinstance(t, ast.Name):
                                qoy(G, sahe, t.id, yol, 'x', None)
                                qoy(siniflar, sahe, t.id, yol, 'x', None)
                elif c in ('If', 'While', 'For', 'AsyncFor'):
                    gez(st.body, sahe, yol + ((id(st), 0),))
                    gez(st.orelse, sahe, yol + ((id(st), 1),))
                elif c in ('With', 'AsyncWith'):
                    gez(st.body, sahe, yol)
                elif c in ('Try', 'TryStar'):
                    y = yol + ((id(st), 0),)
                    gez(st.body, sahe, y)
                    gez(st.orelse, sahe, y)
                    for k, z in enumerate(st.handlers):
                        gez(z.body, sahe, yol + ((id(st), k + 1),))
                    gez(st.finalbody, sahe, yol)
                elif c == 'Match':
                    for k, z in enumerate(st.cases):
                        gez(z.body, sahe, yol + ((id(st), k),))

        gez(agac.body, (), ())

        def canli(L):                       # sonrakı tərif həmişə üstündən yazırsa, əvvəlki ölüdür
            return [e for i, e in enumerate(L) if not any(z[0] == e[0][:len(z[0])] for z in L[i + 1:])]

        # sinfin özü idxalla əvəz oluna bilirsə, metodlarının imzası da bilinmir
        acig = {sahe + (ad,) for (sahe, ad), L in siniflar.items()
                if any(e[1] == 'f' for e in L) and any(e[1] != 'f' for e in canli(L)) and len(canli(L)) > 1}
        for (sahe, ad), L in G.items():
            defler = [e[2] for e in L if e[1] == 'f']
            if not defler:
                continue
            ustluk = {id(d) for d in defler if any(getattr(x, 'id', getattr(x, 'attr', '')) == 'overload' for x in d.decorator_list)}
            C = canli([e for e in L if e[1] != 'f' or id(e[2]) not in ustluk])
            if not C:                       # yalnız @overload elanları (.pyi, Protocol)
                C = canli([(((i, 0),), 'f', d) for i, d in enumerate(defler)])
            hedef = defler if len(C) > 1 or sahe in acig else [d for d in defler if id(d) in ustluk]
            if not hedef:
                continue
            hs = [self.dh[id(d)] for d in hedef if id(d) in self.dh]
            alt = [e[2] for e in C if e[1] == 'f' and id(e[2]) in self.dh]
            bag = {self.H[self.dh[id(d)]]['py'].get('bag') for d in alt}
            if sahe in acig or len(alt) != len(C) or len(bag) != 1 or any(self.H[self.dh[id(d)]]['py'].get('dolayi') for d in alt):
                for h in hs:
                    self.H[h]['py'] = dict(self.H[h]['py'], dolayi=True)
                continue
            p, py = self.birles(alt, bag.pop())
            q = [self.H[self.dh[id(d)]].get('q') for d in alt]
            for h in hs:
                self.H[h]['p'], self.H[h]['py'] = list(p), dict(py)
                if any(q):                  # hansı tərifin işlədiyi bilinmir: açarlar birləşir
                    z = list(dict.fromkeys(x for y in q for x in y or ['*']))
                    self.H[h]['q'] = z

    @staticmethod
    def birles(alt, bag):
        """Alternativ imzaların birləşməsi: məcburi yalnız hamısında məcburi olan, qəbul olunan isə hər hansında olandır.
        Eyni mövqedə ad (və ya «yalnız mövqeli» olmaq) fərqlidirsə, o mövqe istəyə bağlıdır və **kwargs açılır."""
        A = [d.args for d in alt]
        M = [[*getattr(a, 'posonlyargs', ()), *a.args] for a in A]
        tekler = [len(getattr(a, 'posonlyargs', ())) for a in A]
        n = max(len(m) for m in M)
        z, tek, qarisiq, ilk = [], 0, False, None
        for i in range(n):
            var = [(m[i].arg, i < t, i >= len(m) - len(a.defaults)) for m, a, t in zip(M, A, tekler) if i < len(m)]
            az = len(var) < len(alt) or any(v[2] for v in var)
            if bag and i == 0:              # obyektin özü: adla verilmir
                ilk = var[0][0] + ('=' if az else '')
                tek += any(v[1] for v in var)
                continue
            adlar_ = list(dict.fromkeys(v[0] for v in var))
            ferqli = len(adlar_) > 1 or len({v[1] for v in var}) > 1
            qarisiq |= ferqli
            if not ferqli and var[0][1] and tek == i:
                tek += 1
            z.append('|'.join(adlar_) + ('=' if az or ferqli else ''))
        cox = next((a.vararg.arg for a in A if a.vararg), None)
        if cox:
            z.append('...' + cox)
        movqeli = {x for p in z for x in p.rstrip('=').split('|')}
        for ad in dict.fromkeys(p.arg for a in A for p in a.kwonlyargs):
            if ad not in movqeli:
                mecburi = all(any(p.arg == ad and d is None for p, d in zip(a.kwonlyargs, a.kw_defaults)) for a in A)
                z.append(ad + ('' if mecburi else '='))
        acar = next((a.kwarg.arg for a in A if a.kwarg), 'kwargs' if qarisiq else None)
        if acar:
            z.append('...' + acar)
        py = {'yer': n, 'tek': tek, 'cox': bool(cox), 'acar': bool(acar)}
        if bag:
            py['bag'] = bag
            if ilk:
                py['ilk'] = ilk
        return z, py

    def netice(self):
        return {'dil': 'py', 'h': self.H, 'r': self.R, 'i': self.I, 'x': self.X, 'kor': self.KOR, 'iz': getattr(self, 'iz', '')}


SOZLER = set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case print exec'.split())
USAQ = {}
IDXAL_TUTAN = {'ImportError', 'ModuleNotFoundError', 'Exception', 'BaseException'}


def susdurur(e):
    """contextlib.suppress(ImportError, …) çağırışıdırmı"""
    if not isinstance(e, ast.Call):
        return False
    f = e.func
    ad = f.id if isinstance(f, ast.Name) else f.attr if isinstance(f, ast.Attribute) else None
    return ad == 'suppress' and any(idxal_tutur(a) for a in e.args)


def idxal_tutur(t):
    """except bəndi idxalın alınmamasını tuturmu: except: / except ImportError / except (A, ImportError) / except Exception"""
    if t is None:
        return True
    if isinstance(t, ast.Tuple):
        return any(idxal_tutur(x) for x in t.elts)
    ad = t.id if isinstance(t, ast.Name) else t.attr if isinstance(t, ast.Attribute) else None
    return ad in IDXAL_TUTAN


IS = {}
for _ad, _f in {
    'Constant': Oxucu.constant, 'Expr': Oxucu.expr, 'Name': Oxucu.name, 'Attribute': Oxucu.attribute, 'Subscript': Oxucu.subscript,
    'Dict': Oxucu.dict_, 'JoinedStr': Oxucu.fstr, 'TemplateStr': Oxucu.fstr, 'FormattedValue': Oxucu.fdeyer, 'Interpolation': Oxucu.fdeyer,
    'BinOp': Oxucu.binop, 'Call': Oxucu.call, 'Assign': Oxucu.assign, 'AnnAssign': Oxucu.annassign, 'AugAssign': Oxucu.augassign,
    'TypeAlias': Oxucu.typealias, 'FunctionDef': Oxucu.funksiya, 'AsyncFunctionDef': Oxucu.funksiya, 'Lambda': Oxucu.lambda_, 'ClassDef': Oxucu.sinif,
    'Return': Oxucu.return_, 'For': Oxucu.for_, 'AsyncFor': Oxucu.for_, 'withitem': Oxucu.withitem, 'ExceptHandler': Oxucu.handler,
    'ListComp': Oxucu.siyahi, 'SetComp': Oxucu.siyahi, 'GeneratorExp': Oxucu.siyahi, 'DictComp': Oxucu.siyahi, 'NamedExpr': Oxucu.valrus_,
    'MatchMapping': Oxucu.mxerite, 'MatchClass': Oxucu.msinif, 'Import': Oxucu.import_, 'ImportFrom': Oxucu.importfrom,
    'Try': Oxucu.try_, 'TryStar': Oxucu.try_, 'With': Oxucu.with_, 'AsyncWith': Oxucu.with_,
    'Global': lambda s, n: None, 'Nonlocal': lambda s, n: None, 'Pass': lambda s, n: None,
}.items():
    if hasattr(ast, _ad):
        IS[getattr(ast, _ad)] = _f


def sozle(s):
    return tokenize.generate_tokens(io.StringIO(s).readline)


# ==== yarımçıq kodun bərpası: sətir sayı dəyişmir, oxunmayan sətirlər ayrıca (təxmini) oxunur ====
BAS = re.compile(r'(\s*)(async\s+def|def|class|if|elif|else|for|async\s+for|while|with|async\s+with|try|except|finally|match|case)\b')
YENI_BAS = re.compile(r'\s*(?:@|(?:async|def|class|if|for|while|return|import|from|with|try|raise|elif|else|except|finally|del|assert|global)\b|[\w.\[\]\'"]+\s*[-+*/|&]?=(?!=))')
_LEX = re.compile(r'(#[^\n]*)|([rRbBuUfFtT]{0,2})("""|\'\'\'|"|\')|([(\[{])|([)\]}])|\n')
CUT = {'(': ')', '[': ']', '{': '}'}


def acilar(s):
    """Sətirlərin sonunda bağlanmayan mötərizələr və mətn dırnağı; son şərhin yeri."""
    st, i, n, serh = [], 0, len(s), -1
    while i < n:
        m = _LEX.search(s, i)
        if not m:
            break
        i = m.end()
        if m[1]:
            serh = m.start()
        elif m[3]:
            q = m[3]
            while True:
                j = s.find(q, i)
                e = s.find('\n', i) if len(q) == 1 else -1
                if j < 0 or 0 <= e < j:
                    if e < 0 or e >= n:
                        return st, q, serh
                    i = e
                    break
                b = j - 1
                while b >= i and s[b] == '\\':
                    b -= 1
                i = j + (1 if (j - 1 - b) % 2 else len(q))
                if not (j - 1 - b) % 2:
                    break
        elif m[4]:
            st.append(m[4])
            serh = -1
        elif m[5]:
            if st and CUT[st[-1]] == m[5]:
                st.pop()
    return st, None, serh


def girinti(s):
    return len(s) - len(s.lstrip(' \t'))


def bagli(s):
    """Mətni bağlayıcılarla tamamlayır: foo(a, "b → foo(a, "b")"""
    st, q, serh = acilar(s)
    if serh >= 0 and '\n' not in s[serh:]:
        s = s[:serh].rstrip()
    if q:
        if s.endswith('\\'):
            s = s[:-1]
        s += q
    else:
        for _ in range(4):
            y = re.sub(r'(?:[.=+\-*/%&|<>^~@:\\!]+|\b(?:and|or|not|in|is|if|else|for|lambda|await|as))\s*$', '', s.rstrip())
            if y == s.rstrip() or not st:
                break
            s = y
        if st and st[-1] == '{' and re.search(r'[{,]\s*[^,{}:]+$', s) and re.search(r'\{[^{}]*:', s):
            s = re.sub(r',\s*[^,{}]*$', '', s)              # yarımçıq açar: {"a": 1, "b
    return s + ''.join(CUT[c] for c in reversed(st))


def py2(s):
    """Python 2 sintaksisi: print, except E, e, raise E, x, exec, <>, `x`, 0777, 10L, ur''."""
    ls = []
    for l in s.split('\n'):
        l = re.sub(r'^(\s*except\s+(?:[\w.]+|\([^)]*\)))\s*,\s*(\w+)\s*:', r'\1 as \2:', l)
        l = re.sub(r'^(\s*(?:[^#\'"]*:\s*)?raise\s+)([\w.]+)\s*,\s*(.+)$', r'\1\2(\3)', l)
        l = re.sub(r'(?<![\w.])0([0-7]+)(?![\w.])', r'0o\1', l)
        l = re.sub(r'(?<![\w.])(\d+|0[xX][0-9a-fA-F]+)[lL]\b', r'\1', l)
        l = re.sub(r'\b[uU][rR](?=[\'"])', 'r', l)
        l = re.sub(r'`([^`\'"]+)`', r'repr(\1)', l)
        ls.append(l.replace('<>', '!='))
    out, i = [], 0
    while i < len(ls):
        l = ls[i]
        i += 1
        m = re.match(r'(\s*(?:[^#\'"]*[:;]\s*)?)(print|exec)\b(?!\s*(?:\(.*\)\s*$|=|\.|,))\s*(.*)$', l)
        if not m:
            out.append(l)
            continue
        g, j = m[3], i
        while i < len(ls) and (acilar(g)[0] or g.endswith('\\')) and i - j < 40:
            g += '\n' + ls[i]
            i += 1
        sr = acilar(g)[2]
        serh = g[sr:] if sr >= 0 and '\n' not in g[sr:] else ''
        g = re.sub(r'^>>\s*', '', (g[:sr] if serh else g).rstrip())
        if m[2] == 'exec':
            g = re.sub(r'\s+in\s+', ', ', g, count=1)
        out.extend((m[1] + m[2] + '(' + g.rstrip(',;') + ')' + ('  ' + serh if serh else '')).split('\n'))
    return '\n'.join(out)


def sina(s):
    """→ (ağac, None) və ya (None, xəta)"""
    try:
        return parse(s), None
    except SyntaxError as e:
        return None, e
    except (RecursionError, MemoryError, ValueError) as e:
        x = SyntaxError(str(e))
        x.lineno, x.msg = 1, 'oxunmur'
        return None, x


def govde_qoy(ls, k):
    """k sətrindəki başlığa boş gövdə verir."""
    s = ls[k]
    _, _, serh = acilar(s)
    ls[k] = (s[:serh] if serh >= 0 else s).rstrip() + ' pass'


def hisse_duzelt(ls, bitme):
    """Bir üst səviyyə parçasını oxunan hala salır → (sətirlər, düşən sətirlərin nömrələri)."""
    esl, ls, dusen, cehd = ls, list(ls), set(), {}
    N = len(ls)
    for dovr in range(60):
        _, e = sina('\n'.join(ls))
        if e is None:
            return ls, dusen
        if time.perf_counter() > bitme:
            break
        msg, k = e.msg or '', min(max((e.lineno or 1) - 1, 0), N - 1)
        while k > 0 and not ls[k].strip():
            k -= 1
        c = cehd[k] = cehd.get(k, 0) + 1
        g = girinti(ls[k])
        if 'expected an indented block' in msg:
            m = re.search(r'on line (\d+)', msg)
            k0 = int(m[1]) - 1 if m else k
            q = (e.lineno or N + 1) - 2 if (e.lineno or 0) - 1 > k0 else N - 1
            q = min(q, N - 1)
            while q > k0 and (not ls[q].strip() or ls[q].lstrip().startswith('#')):
                q -= 1
            if c <= 3:
                govde_qoy(ls, q)
                continue
        elif 'unexpected indent' in msg and c <= 3:
            p = k - 1
            while p >= 0 and (not ls[p].strip() or ls[p].lstrip().startswith('#')):
                p -= 1
            y = girinti(ls[p]) if p >= 0 else 0
            q = k
            while q < N and (not ls[q].strip() or girinti(ls[q]) >= g):
                if ls[q].strip():
                    ls[q] = ' ' * (y + girinti(ls[q]) - g) + ls[q].lstrip()
                q += 1
            continue
        elif 'unindent does not match' in msg and c <= 3:
            y, p = 0, k - 1
            while p >= 0:
                if ls[p].strip() and girinti(ls[p]) < g:
                    y = girinti(ls[p])
                    y = y if not ls[p].rstrip().endswith(':') else next((girinti(x) for x in ls[p + 1:k] if x.strip()), y)
                    break
                p -= 1
            q = k
            while q < N and (not ls[q].strip() or girinti(ls[q]) >= g):
                if ls[q].strip():
                    ls[q] = ' ' * (y + girinti(ls[q]) - g) + ls[q].lstrip()
                q += 1
            continue
        elif "expected 'except' or 'finally'" in msg and c <= 3:
            p = min((e.lineno or N) - 1, N - 1)
            t = p
            while t >= 0 and not (re.match(r'\s*try\s*:', ls[t]) and not any(
                    girinti(x) == girinti(ls[t]) and re.match(r'\s*(except|finally)\b', x) for x in ls[t + 1:p + 1])):
                t -= 1
            if t >= 0:
                ls[t] = re.sub(r'try\s*:', 'if 1:', ls[t], count=1)
                continue
        elif c == 1 and 'triple-quoted' in msg:
            q = next((j for j in range(k + 1, N) if re.match(r'\s*(?:async\s+)?(?:def|class)\s+\w+.*:', ls[j])), None)
            if q is None:
                x = bagli('\n'.join(ls[k:])).split('\n')
                ls[k:] = x + [''] * (N - k - len(x))
            else:
                ls[k] = bagli(ls[k])
            continue
        elif c == 1 and ('never closed' in msg or 'unterminated' in msg or 'does not match' in msg or "expected '}'" in msg):
            if 'never closed' in msg:                       # açılan yerdən növbəti bəyana qədər
                q = k + 1
                while q < N and not (ls[q].strip() and girinti(ls[q]) <= g and YENI_BAS.match(ls[q])):
                    q += 1
                while q > k + 1 and not ls[q - 1].strip():
                    q -= 1
                x = bagli('\n'.join(ls[k:q])).split('\n')
                ls[k:q] = x + [''] * (q - k - len(x))
            else:
                b = k                                       # bəyanın başı: mötərizə yuxarıda açıla bilər
                while b > 0 and k - b < 60 and acilar('\n'.join(ls[b:k]))[0] == [] and (ls[b - 1].rstrip().endswith((',', '(', '[', '{')) or girinti(ls[b]) > girinti(ls[b - 1]) and not ls[b - 1].rstrip().endswith(':')):
                    b -= 1
                davam = any(x.strip() for x in ls[k + 1:])
                if davam:
                    st, q, _ = acilar(ls[k])
                    if q:                                   # 'abc),  →  'abc'),
                        x = re.search(r'[)\]},:\s]*$', ls[k]).start()
                        ls[k] = ls[k][:x] + q + ls[k][x:] if x < len(ls[k]) and ls[k][x - 1:x] != q else bagli(ls[k])
                    if not q:
                        dusen.add(k)
                        ls[k] = '' if acilar('\n'.join(ls[:k]))[0] else ' ' * g + 'pass'
                else:
                    x = bagli('\n'.join(ls[b:k + 1])).split('\n')
                    ls[b:k + 1] = x + [''] * (k + 1 - b - len(x))
            continue
        elif "expected ':'" in msg and c <= 2:
            _, _, sr = acilar(ls[k])
            ls[k] = (ls[k][:sr] if sr >= 0 else ls[k]).rstrip() + ':'
            continue
        elif 'must be parenthesized' in msg and re.match(r'\s*except\b', ls[k]) and c == 1:     # köhnə Python: except A, B:
            ls[k] = re.sub(r'(except\*?\s+)(.+?)\s*:', r'\1(\2):', ls[k], count=1)
            continue
        # sətir düşür (başlıqdırsa, gövdəsi qalsın deyə sadə başlıqla əvəz olunur)
        dusen.add(k)
        if c <= 3 and k and acilar('\n'.join(ls[:k]))[0]:    # çoxsətirli siyahının içi: yalnız bu sətir çıxır
            ls[k] = ''
            continue
        m = BAS.match(ls[k])
        if m and c <= 3:
            s, soz = ls[k], re.sub(r'\s+', ' ', m[2])
            ad = re.match(r'\s*(?:async\s+)?(?:def|class)\s+([^\W\d]\w*)', s)
            p = ' ' * g
            nov = {'elif': 'elif 1:', 'else': 'else:', 'try': 'try:', 'except': 'except Exception:', 'finally': 'finally:'}.get(soz, 'if 1:')
            if ad and c <= 2:
                nov = 'class ' + ad[1] + ':' if soz == 'class' else 'def ' + ad[1] + '(*_a, **_k):'
            elif c > 1 or soz == 'case' and sys.version_info >= (3, 10) and c > 1:
                nov = 'if 1:'
            elif soz == 'case':
                nov = 'case _:' if any(re.match(r'\s*match\b', x) for x in ls[:k]) else 'if 1:'
            st = acilar(s)[0]
            q = k + 1
            while st and q < N and q - k < 40 and acilar('\n'.join(ls[k:q]))[0]:
                dusen.add(q)
                q += 1
            for j in range(k + 1, q):
                ls[j] = ''
            ls[k] = p + nov
            continue
        ls[k] = ' ' * g + 'pass' if c == 1 else ''
        if c > 4:
            break
    # alınmadı: yalnız başlıqlar qalır, qalan sətirlər sözlərdən oxunur
    ls, yig, dusen = [], [(-1, 0)], set(range(N))
    for k, s in enumerate(esl):
        m = re.match(r'(\s*)(?:async\s+)?(def|class)\s+([^\W\d]\w*)', s)
        if not m:
            ls.append('')
            continue
        g = girinti(s)
        while yig[-1][0] >= g:
            yig.pop()
        y = yig[-1][1]
        yig.append((g, y + 1))
        ls.append(' ' * y + ('class ' + m[3] + ':' if m[2] == 'class' else 'def ' + m[3] + '(*_a, **_k):'))
    for k in range(N):                                      # içi olmayan başlığa gövdə
        if ls[k]:
            q = next((j for j in range(k + 1, N) if ls[j]), None)
            if q is None or girinti(ls[q]) <= girinti(ls[k]):
                ls[k] += ' pass'
    return ls, dusen


def bol(ls):
    """Üst səviyyə parçaların başlanğıc sətirləri."""
    z, dek = [], False
    for k, s in enumerate(ls):
        if s[:1] in ('', ' ', '\t', '#', ')', ']', '}') or not s.strip() or re.match(r'(else|elif|except|finally|case)\b', s):
            continue
        if not dek:
            z.append(k)
        dek = s[0] == '@'
    return sorted({0, *z})


def duzelt(s):
    """Sintaksis xətası olan mətn → (oxunan mətn, düşən sətirlər [(n, mətn)])"""
    bitme = time.perf_counter() + 2.0
    t, e = sina(s)
    if t is not None:
        return t, s, []
    if e.__class__ is TabError or '\t' in s and 'tabs' in (e.msg or ''):
        s = s.expandtabs(8)
        t, e = sina(s)
        if t is not None:
            return t, s, []
    if re.search(r'^\s*(?:[^#\'"\n]*:\s*)?(?:print|exec)\s+[^\s(=.,]|^\s*except\s+[\w.()]+\s*,\s*\w+\s*:|^\s*raise\s+[\w.]+\s*,|<>|\b[uU][rR][\'"]|(?<![\w.])\d+L\b', s, re.M):
        y = py2(s)
        t, e2 = sina(y)
        if t is not None:
            return t, y, []
        if (e2.lineno or 0) > (e.lineno or 0):
            s = y
    esl = s.split('\n')
    ls, dusen = list(esl), set()
    bas = [*bol(ls), len(ls)]
    i = 0
    while i < len(bas) - 1:
        a, b = bas[i], bas[i + 1]
        i += 1
        _, e = sina('\n'.join(ls[a:b]))
        if e is None:
            continue
        m = e.msg or ''
        if 'triple-quoted' in m or 'never closed' in m:      # mətn və ya mötərizə sütun 0-dan davam edir
            q = acilar('\n'.join(ls[a:b]))[1]
            j = i
            if q and len(q) == 3:
                son = next((x for x in range(b, len(ls)) if q in ls[x]), None)
                if son is not None and not any(re.match(r'(?:async def|def|class|import|from)\s+\w', x) for x in ls[b:son]):
                    while bas[j] <= son:
                        j += 1
            else:
                j = min(i + 1, len(bas) - 1)
                while j < min(i + 30, len(bas) - 1) and not YENI_BAS.match(ls[bas[j]]):
                    j += 1
            if j > i and sina('\n'.join(ls[a:bas[j]]))[1] is None:
                i = j
                continue
            if j > i and q and len(q) == 3:
                b, i = bas[j], j
        y, d = hisse_duzelt(ls[a:b], bitme)
        ls[a:b] = y
        dusen.update(a + x for x in d)
    y = '\n'.join(ls)
    t, e = sina(y)
    if t is None:                                           # parçalar birlikdə alınmadı: yalnız başlıqlar
        ls, dusen = hisse_duzelt(esl, 0)
        y = '\n'.join(ls)
        t, e = sina(y)
        if t is None:
            y, t, dusen = '\n' * (len(esl) - 1), parse(''), set(range(len(esl)))
    return t, y, [(k + 1, esl[k]) for k in sorted(dusen) if esl[k].strip()]


# ---- işləyən Python-dan yeni yazılış: belə xəta layihə haqqında heç nə demir ----
SETIR = re.compile(r'''#[^\n]*|(?<![A-Za-z0-9_])[rRbBuUfFtT]{0,3}(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')''')


def fsetir(s, i, q):
    """s[i:] — q dırnağı ilə açılmış f-sətrin içi (PEP 701 qaydası ilə). (son, 3.12 tələb edir) və ya None."""
    yeni = False
    while i < len(s):
        if s.startswith(q, i):
            return i + len(q), yeni
        c = s[i]
        if c == '\\':
            i += 1 if s[i + 1:i + 2] in ('{', '}') else 2
        elif c == '\n' and len(q) == 1:
            return None
        elif s[i:i + 2] in ('{{', '}}'):
            i += 2
        elif c == '{':
            r = fifade(s, i + 1, q)
            if r is None:
                return None
            i, yeni = r[0], yeni or r[1]
        elif c == '}':
            return None
        else:
            i += 1
    return None


def fifade(s, i, q):
    yigin, yeni = [], False
    while i < len(s):
        c = s[i]
        if c in '([{':
            yigin.append(')' if c == '(' else ']' if c == '[' else '}')
        elif c in ')]}':
            if yigin:
                if yigin.pop() != c:
                    return None
            else:
                return (i + 1, yeni) if c == '}' else None
        elif c in '"\'':
            d = c * 3 if s.startswith(c * 3, i) else c
            yeni |= c == q[0] and (len(q) == 1 or d == q)
            if re.search(r'(?<![A-Za-z0-9_])(?:[rR]?[fF]|[fF][rR])$', s[max(0, i - 3):i]):
                r = fsetir(s, i + len(d), d)
                if r is None:
                    return None
                i, yeni = r[0], yeni or r[1]
            else:
                j = i + len(d)
                while j < len(s) and not s.startswith(d, j) and (len(d) == 3 or s[j] != '\n'):
                    yeni |= s[j] == '\\'
                    j += 2 if s[j] == '\\' else 1
                if not s.startswith(d, j):
                    return None
                i = j + len(d)
            continue
        elif c == '\\':
            yeni = True
        elif c == '#' and len(q) == 1:
            j = s.find('\n', i)
            if j < 0:
                return None
            yeni, i = True, j
        elif c == ':' and not yigin:        # format hissəsi: içində yalnız {…} ifadədir
            i += 1
            while i < len(s) and s[i] != '}':
                if s[i] == '{':
                    r = fifade(s, i + 1, q)
                    if r is None:
                        return None
                    i, yeni = r[0], yeni or r[1]
                elif s.startswith(q, i):
                    return None
                else:
                    i += 1
            return (i + 1, yeni) if i < len(s) else None
        i += 1
    return None


def f312(s):
    i = 0
    ac = re.compile(r'''#[^\n]*|(?<![A-Za-z0-9_])([rRbBuUfF]{0,2})("{3}|'{3}|"|')''')
    while True:
        x = ac.search(s, i)
        if not x:
            return False
        i = x.end()
        if x.group(2) is None:
            continue
        q = x.group(2)
        if 'f' in x.group(1).lower():
            r = fsetir(s, i, q)
            if r:
                if r[1]:
                    return True
                i = r[0]
        else:
            while i < len(s) and not s.startswith(q, i) and (len(q) == 3 or s[i] != '\n'):
                i += 2 if s[i] == '\\' else 1
            i += len(q)


def elan_minimum(yol):
    """Layihənin elan etdiyi ən kiçik Python: faylın yanındakı və ya yuxarısındakı ilk elan. İş qovluğu kök olanda görünür."""
    if os.path.isabs(yol) or '..' in re.split(r'[\\/]', yol) or not os.path.isfile(yol):
        return None
    d = os.path.dirname(yol)
    while True:
        V = []
        for ad in ('.python-version', 'pyproject.toml', 'setup.cfg', 'ruff.toml', '.ruff.toml'):
            f = os.path.join(d, ad)
            if not os.path.isfile(f):
                continue
            try:
                with open(f, encoding='utf-8', errors='replace') as h:
                    s = h.read(200000)
            except OSError:
                continue
            if ad == '.python-version':
                x = re.match(r'\s*(?:c?python-?)?(3)\.(\d+)', s)
                if x:
                    V.append((3, int(x.group(2))))
                continue
            for x in re.finditer(r'''(?m)^\s*(?:requires-python|python_requires)\s*=\s*["']?([^"'\n#]+)''', s):
                V += [(3, int(k)) for k in re.findall(r'(?:>=|~=|==)\s*3\.(\d+)', x.group(1))]
            for x in re.finditer(r'(?m)^\s*target-version\s*=\s*(\[[^\]]*\]|[^\n#]+)', s):
                t = [int(k) for k in re.findall(r'py3(\d+)', x.group(1))]
                if t:
                    V.append((3, min(t)))
        if V:
            return max(V)
        if not d:
            return None
        d = os.path.dirname(d)


# adi yazı səhvi: mötərizə, dırnaq, girinti — elan olunmuş versiya bunu dəyişmir
SEHV = re.compile(r'was never closed|unmatched|does not match|unterminated|unexpected EOF|EOL while|EOF while|indent|inconsistent use of tabs', re.I)


def yeni_yazilis(e, m, yol):
    if not isinstance(e, SyntaxError):
        return False
    v, msg, ls, l = sys.version_info[:2], str(e.msg), m.split('\n'), e.lineno or 1
    s = ls[l - 1] if 0 < l <= len(ls) else ''
    if (v < (3, 10) and re.match(r'\s*(match\s+[^=]*[^=\s]\s*:\s*(#.*)?$|(async\s+)?with\s*\(\s*(#.*|.*\bas\b.*,.*)?$)', s)
            or v < (3, 11) and re.match(r'\s*except\s*\*', s)
            or v < (3, 12) and (re.match(r'\s*((async\s+)?def|class)\s+\w+\s*\[|\s*type\s+\w+\s*(\[.*\])?\s*=', s)
                                or f312(m if msg.startswith('f-string') else s))):
        return True
    if v < (3, 14):
        ad = r'(?:\w+\.)+\w+|_*[A-Z]\w*'    # Python 2-nin «except X, e:» yazılışı bura düşmür
        if re.match(r'\s*except\s*\*?\s*(?:%s)(?:\s*,\s*(?:%s))+\s*,?\s*:' % (ad, ad), s):
            return True
        if any(x.group()[0] != '#' and 't' in re.match(r'\w*', x.group()).group().lower() for x in SETIR.finditer(s)):
            return True
    if isinstance(e, IndentationError) or SEHV.search(msg):
        return False
    k = elan_minimum(yol)
    return k is not None and k > v


def oxu(yol, m):
    if not isinstance(m, str):
        return None
    m = m.replace('\r\n', '\n').lstrip('\ufeff').replace('\0', ' ')
    m = m.replace('\r', '\n' if '\n' not in m else ' ')
    if not m.isascii():
        m = re.sub('[\ud800-\udfff]', '?', m)
    try:
        t, dusen, y = parse(m), [], m
        kesik = xeta = None
    except (SyntaxError, RecursionError, MemoryError, ValueError) as e:
        t, y, dusen = duzelt(m)
        kohne = yeni_yazilis(e, m, yol)
        bas = 'bu Python (%d.%d) faylı aça bilmir: ' % sys.version_info[:2] if kohne else 'yarımçıq kod: '
        msg, l = str(getattr(e, 'msg', e))[:80], getattr(e, 'lineno', None) or 1
        xeta = [l, bas + msg.split(' (', 1)[0], 'surum'] if kohne else [l, msg.split(' (', 1)[0]]
        kesik = [l, bas + msg + (' (%d sətir təxmini oxundu)' % len(dusen) if dusen else '')]
    try:
        o = Oxucu(yol, y, t, dusen).netice()
    except RecursionError:                                  # çox dərin ifadə: yalnız başlıqlar və sözlər
        ls, d = hisse_duzelt(m.split('\n'), 0)
        y = '\n'.join(ls)
        kesik, xeta = [1, 'yarımçıq oxundu: çox dərin ifadə'], None
        o = Oxucu(yol, y, parse(y), [(k + 1, s) for k, s in enumerate(m.split('\n')) if k in d and s.strip()]).netice()
    if kesik:
        o['kor'].insert(0, kesik)
        o['iz'] = hashlib.sha1(m.encode('utf-8', 'surrogatepass')).hexdigest()[:8]
        if xeta:
            o['pozuq'] = xeta
    return o


def main():
    fayllar = json.loads(sys.stdin.buffer.read().decode('utf-8', 'surrogatepass'))
    cixis = sys.stdout.buffer
    cixis.write(b'[')
    for i, f in enumerate(fayllar):
        try:
            o = oxu(f['yol'], f['metn'])
        except Exception as e:                              # bir faylın xətası qalanını dayandırmır
            sys.stderr.write('%s: %s: %s\n' % (f.get('yol'), e.__class__.__name__, e))
            o = None
        cixis.write((b',\n' if i else b'') + json.dumps(o, separators=(',', ':')).encode('ascii'))
    cixis.write(b']')


if __name__ == '__main__':
    import gc
    gc.disable()                                            # qısa proses: zibil yığanı söndürmək ~20 % sürət verir
    main()
