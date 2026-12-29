"""Yol yazan — Python tərəfi. Layihənin koduna toxunmur: PYTHONPATH-dakı müvəqqəti sitecustomize ilə qoşulur,
hər unittest metodunun / pytest sınağının (başqa skriptdə bütöv prosesin) keçdiyi funksiyaları yazır.
3.12+ — sys.monitoring (hər funksiya hər hissədə bir dəfə xəbər verir, əlavə yük azdır); köhnə Python — sys.setprofile.
Jurnal yol-js.mjs ilə eynidir, yalnız yerlər hazır yazılır: ['S', hallar, sahiblər, [[fayl, sətir, ad], …]], ['M', fayl, [idxal etdiyi fayllar]]."""
import atexit, os, re, sys, threading, time
from json import dumps as _json

# Testlər os və saatı əvəzləyə bilər — əvvəldən tutulur
_ayri, _saat, _ac, _yazici, _yaddas = os.path.normcase, time.perf_counter, os.open, os.write, {}


class Yazan:
    def __init__(self, qovluq, kok):
        self.qovluq, self.kok = qovluq, os.path.join(_ayri(os.path.realpath(kok)), '')
        self.kod = {}        # id(kod) → (kod, [fayl, sətir, ad] | None)
        self.vaxt = _saat()
        self.metn = {}       # fayl → sətirlər
        self.yol = {}        # fayl adı → layihədəki yolu (realpath baha başa gəlir)
        self.ilk = os.getcwd()
        kenar = {sys.prefix, sys.base_prefix, sys.exec_prefix}
        self.kenar = tuple(os.path.join(_ayri(os.path.realpath(p)), '') for p in kenar if _ayri(os.path.realpath(p)) + os.sep != self.kok)
        self.basla()

    def basla(self):
        self.ata, self.ust = os.environ.get('NEYRON_ATA', ''), os.environ.get('NEYRON_UST', '')
        self.bu = '%d-p-%x' % (os.getpid(), time.time_ns() & 0xffffffff)
        self.fd = _ac(os.path.join(self.qovluq, self.bu + '.jsonl'), os.O_CREAT | os.O_APPEND | os.O_WRONLY | getattr(os, 'O_BINARY', 0) | getattr(os, 'O_NOINHERIT', 0), 0o644)
        self.cari = {}       # indiki hissədə keçilən funksiyalar
        self.hal = None      # (nömrə, başlanğıc, dərinlik kadrı, nəticə saylan)
        self.sahib = []      # setUpClass / setUpModule / geniş sahəli fixture
        self.modul = []      # yüklənən layihə modulları (içəridən bayıra)
        self.nomre, self.adlar, self.sahibler, self.yuklenen, self.bitdi = 0, {}, {}, set(), False
        self.kilid = threading.RLock()
        self.yaz(['P', {'id': self.bu, 'ata': self.ata.split(',') if self.ata else [], 'ust': self.ust, 'esas': '', 'qovluq': self.ilk, 'testler': False, 'py': True}])
        os.environ['NEYRON_UST'] = self.bu

    def yaz(self, r):
        _yazici(self.fd, (_json(r, ensure_ascii=False) + '\n').encode('utf-8', 'replace'))

    # ---- kod obyekti → layihədəki yeri ----
    def nisbi(self, p):
        if not p or p[0] == '<':
            return None
        if p not in self.yol:
            self.yol[p] = self._nisbi(p)
        return self.yol[p]

    def _nisbi(self, p):
        q = os.path.realpath(os.path.join(self.ilk, p))
        k = _ayri(q)
        if not k.startswith(self.kok) or k.startswith(self.kenar) or 'site-packages' in k or 'dist-packages' in k or os.sep + 'node_modules' + os.sep in k:
            return None
        return q[len(self.kok):].replace(os.sep, '/')

    def yer(self, kod):
        v = self.kod.get(id(kod))
        if v is None:
            y, f, ad = None, self.nisbi(kod.co_filename), kod.co_name
            if f:
                if ad == '<module>':
                    y = [f, 1, '<modul>']
                elif kod.co_flags & 1 and ad != '__annotate__' and (ad[0] != '<' or ad == '<lambda>'):  # sinif gövdəsi, generator ifadəsi funksiya deyil
                    y = [f, self.setir(f, kod.co_firstlineno, ad), '' if ad == '<lambda>' else ad]
            v = self.kod[id(kod)] = (kod, y)
        return v[1]

    # Dekoratorlu funksiyada co_firstlineno dekoratoru göstərir — `def` sətri tapılır
    def setir(self, f, n, ad):
        if ad == '<lambda>':
            return n
        s = self.metn.get(f)
        if s is None:
            try:
                with open(os.path.join(self.kok, f), encoding='utf-8', errors='replace') as h:
                    s = h.read().split('\n')
            except OSError:
                s = []
            self.metn[f] = s
        r = re.compile(r'^\s*(?:async\s+)?def\s+' + re.escape(ad) + r'\b')
        for i in range(n - 1, min(len(s), n + 200)):
            if r.match(s[i]):
                return i + 1
        return n

    # ---- hissələr ----
    def kes(self):
        if self.cari:
            c, self.cari = self.cari, {}
            h = [self.hal[0]] if self.hal else []
            q = [self.sahib[-1]] if self.sahib else []
            if q:
                h = []
            m = self.modul[-1] if self.modul and not h and not q else None
            self.yaz(['S', h, q, list(c.values())] + ([m] if m else []))
            self.yenile()  # yalnız bu hissədə susdurulan varsa

    def yenile(self):
        pass

    def kecdi(self, kod):
        y = self.yer(kod)
        if y:
            self.cari[id(kod)] = y
        return y

    def halAc(self, ad, fayl, kadr, sayici):
        self.kes()
        self.modul = []
        self.nomre += 1
        k = '%s:%d' % (self.bu, self.nomre)
        self.yaz(['H', k, '', 'hal', ad, fayl or ''])
        self.hal = (k, _saat(), kadr, sayici)
        if not self.ata:
            os.environ['NEYRON_ATA'] = k

    def halBagla(self, kecdi, atlanib=False, sahibler=()):
        if not self.hal:
            return
        k, b, _, _ = self.hal
        ms = (_saat() - b) * 1000
        self.kes()
        self.hal = None
        if not self.ata:
            os.environ.pop('NEYRON_ATA', None)
        self.yaz(['B', k, bool(kecdi), ms, bool(atlanib), False, list(sahibler)])

    def sahibAc(self, k):
        self.kes()
        self.sahib.append(k)

    def sahibBagla(self):
        self.kes()
        if self.sahib:
            self.sahib.pop()

    # ---- standart kitabxananın tanınan yerləri: (fayl sonu, ad) → (başlayanda, bitəndə) ----
    def tanis(self, kod):
        f = kod.co_filename.replace('\\', '/')
        ad = kod.co_name
        if self.ata:
            hal = {}
        else:
            hal = {'/unittest/case.py': {'run': (self.utAc, self.utBagla)},
                   '/unittest/suite.py': {'_handleClassSetUp': (self.sinifAc, self.sonra), '_tearDownPreviousClass': (self.sinifSon, self.sonra), '_handleModuleFixture': (self.modulAc, self.sonra), '_handleModuleTearDown': (self.modulSon, self.sonra)},
                   '/_pytest/runner.py': {'runtestprotocol': (self.ptAc, self.ptBagla)},
                   '/_pytest/fixtures.py': {'pytest_fixture_setup': (self.fxAc, self.sonra)}}
        # pytest-in assert keşi köçürülmüş layihənin köhnə yolunu saxlayır (co_filename) və sınaq funksiyaları izdən itir: keş boş yerdə axtarılır
        hal['/_pytest/assertion/rewrite.py'] = {'get_cache_dir': (self.keshAc, self.keshBagla)}
        hal['/multiprocessing/process.py'] = {'_bootstrap': (None, self.usaqSon)}

        for s, m in hal.items():
            if f.endswith(s) and ad in m:
                if s == '/unittest/case.py' and 'result' not in kod.co_varnames:
                    return None
                return m[ad]
        return None

    @staticmethod
    def adSinif(t):
        return '%s.%s' % (t.__module__, t.__qualname__)

    def utAc(self, kadr):
        t = kadr.f_locals.get('self')
        if self.hal or t is None or not hasattr(t, '_testMethodName'):
            return
        m = sys.modules.get(type(t).__module__)
        f = self.nisbi(getattr(m, '__file__', None))
        ad = type(t).__qualname__ + ' › ' + t._testMethodName
        if type(t).__module__ == 'unittest.loader':
            ad = 'yükləmə xətası › ' + t._testMethodName
        elif not hasattr(type(t), t._testMethodName):
            ad = str(t)
        r = kadr.f_locals.get('result')
        self.halAc(ad, f, kadr, self.say(r))
        self.sahibler[self.hal[0]] = ['m:' + type(t).__module__, 'c:' + self.adSinif(type(t))]

    @staticmethod
    def say(r):
        return [len(getattr(r, k, ())) for k in ('failures', 'errors', 'unexpectedSuccesses', 'skipped')] if r is not None else [0, 0, 0, 0]

    def utBagla(self, kadr, dey):
        if not self.hal or self.hal[2] is not kadr:
            return
        r = kadr.f_locals.get('result')
        a, b = self.hal[3], self.say(r)
        self.halBagla(a[:3] == b[:3], b[3] > a[3] and a[:3] == b[:3], self.sahibler.pop(self.hal[0], ()))

    def sinifAc(self, kadr):
        self.sahibAc('c:' + self.adSinif(type(kadr.f_locals.get('test'))))

    def sinifSon(self, kadr):
        p = getattr(kadr.f_locals.get('result'), '_previousTestClass', None)
        self.sahibAc('c:' + (self.adSinif(p) if p else ''))

    def modulAc(self, kadr):
        self.sahibAc('m:' + type(kadr.f_locals.get('test')).__module__)

    def modulSon(self, kadr):
        p = getattr(kadr.f_locals.get('result'), '_previousTestClass', None)
        self.sahibAc('m:' + (p.__module__ if p else ''))

    def sonra(self, kadr, dey):
        self.sahibBagla()

    def ptAc(self, kadr):
        i = kadr.f_locals.get('item')
        if self.hal or i is None:
            return
        f, _, ad = getattr(i, 'nodeid', '').partition('::')
        self.halAc(ad.replace('::', ' › '), self.nisbi(str(getattr(i, 'path', '') or getattr(i, 'fspath', ''))) or f, kadr, getattr(getattr(i, 'session', None), 'testsfailed', 0))

    def ptBagla(self, kadr, dey):
        if not self.hal or self.hal[2] is not kadr:
            return
        i, s = kadr.f_locals.get('item'), []
        try:
            s = ['f:%d' % id(d) for q in i._fixtureinfo.name2fixturedefs.values() for d in q if getattr(d, 'scope', 'function') != 'function']
        except Exception:
            pass
        n = [getattr(r, 'outcome', '') for r in dey] if isinstance(dey, list) else ['failed']
        # düşən subTest qaytarılan siyahıda yoxdur, yalnız sessiyanın sayğacında görünür
        dusdu = 'failed' in n or getattr(getattr(i, 'session', None), 'testsfailed', 0) > self.hal[3]
        self.halBagla(not dusdu, 'skipped' in n and not dusdu, s)

    def fxAc(self, kadr):
        d = kadr.f_locals.get('fixturedef')
        genis = getattr(d, 'scope', 'function') != 'function'
        self.sahibAc('f:%d' % id(d)) if genis or not self.hal else self.sahibAc(self.sahib[-1] if self.sahib else 'h:' + self.hal[0])

    # Python 3.12 və əvvəlki versiyalarda kadr.f_locals yazılan dəyəri
    # çağırışa ötürmür. Popen-a verilmiş lüğəti dəyişmədən, proses
    # yaradılarkən yalnız yazıcıya aid parametrləri onun surətinə əlavə et.
    def altMuhit(self, e):
        if e is None or 'NEYRON_YOL' in e:
            return e
        n = dict(e)
        for k in ('NEYRON_YOL', 'NEYRON_KOK', 'NEYRON_ATA', 'NEYRON_UST', 'NEYRON_OPT', 'NEYRON_PY'):
            if k in os.environ:
                n[k] = os.environ[k]
        opt, py = n.get('NEYRON_OPT'), n.get('NEYRON_PY')
        if opt and opt not in n.get('NODE_OPTIONS', ''):
            n['NODE_OPTIONS'] = (n.get('NODE_OPTIONS', '') + ' ' + opt).strip()
        if py and py not in n.get('PYTHONPATH', '').split(os.pathsep):
            n['PYTHONPATH'] = py + (os.pathsep + n['PYTHONPATH'] if n.get('PYTHONPATH') else '')
        return n

    def altQos(self):
        import functools
        import subprocess
        old = subprocess.Popen.__init__
        # 'env' həm mövqeyinə görə, həm adı ilə ötürülə bilər.
        index = old.__code__.co_varnames.index('env') - 1

        @functools.wraps(old)
        def traced(proc, *args, **kwargs):
            try:
                if 'env' in kwargs:
                    kwargs['env'] = self.altMuhit(kwargs['env'])
                elif len(args) > index:
                    args = args[:index] + (self.altMuhit(args[index]),) + args[index + 1:]
            except Exception:
                self.yaz(['D', 'Alt prosesin mühiti izlənə bilmədi'])
            return old(proc, *args, **kwargs)
        subprocess.Popen.__init__ = traced
        self.alt = (subprocess.Popen, traced, old)

    def keshAc(self, kadr):
        self.prefiks, sys.pycache_prefix = sys.pycache_prefix, os.path.join(self.qovluq, 'pyc')

    def keshBagla(self, kadr, dey):
        sys.pycache_prefix = self.prefiks

    def usaqSon(self, kadr, dey):
        self.son()

    # ---- modul yüklənməsi ----
    def modulBasla(self, kadr):
        if self.hal or self.sahib:
            return
        self.kes()
        self.modul = []
        k = kadr.f_back
        while k is not None:
            if k.f_code.co_name == '<module>':
                y = self.yer(k.f_code)
                if y:
                    self.modul.insert(0, y[0])
            k = k.f_back
        y = self.yer(kadr.f_code)
        self.modul.append(y[0])
        self.yuklenen.add(y[0])

    def modulBit(self, kadr):
        if self.modul and not self.hal and not self.sahib:
            self.kes()
            if self.modul:
                self.modul.pop()

    # Hansı modul hansını idxal edir (yükləmə işi üçün): keşdən gələn idxal işləyəndə görünmür, ona görə mətndən
    def idxallar(self):
        import ast
        pk = {}
        for ad, m in list(sys.modules.items()):
            f = self.nisbi(getattr(m, '__file__', None) or '')
            if f:
                pk[f] = m
        for f, m in pk.items():
            o = set()
            try:
                with open(os.path.join(self.kok, f), encoding='utf-8') as h:
                    a = ast.parse(h.read())
            except Exception:
                continue
            for n in ast.walk(a):
                adlar = []
                if isinstance(n, ast.Import):
                    adlar = [x.name for x in n.names]
                elif isinstance(n, ast.ImportFrom):
                    b = n.module or ''
                    if n.level:
                        p = (getattr(m, '__package__', '') or '').split('.')
                        p = p[:len(p) - n.level + 1]
                        b = '.'.join(p + ([n.module] if n.module else []))
                    adlar = [b] + [b + '.' + x.name for x in n.names]
                for x in adlar:
                    p = x.split('.')
                    for i in range(1, len(p) + 1):
                        q = self.nisbi(getattr(sys.modules.get('.'.join(p[:i])), '__file__', None) or '')
                        if q and q != f:
                            o.add(q)
            self.yaz(['M', f, sorted(o)])

    def son(self):
        with self.kilid:
            if self.bitdi:
                return
            self.bitdi = True
            if hasattr(self, 'alt'):
                proc, traced, old = self.alt
                if proc.__init__ is traced:
                    proc.__init__ = old
            self.sondur()
            try:
                m = sys.modules.get('__main__')
                self.kes()
                if self.hal:
                    self.halBagla(False)
                self.yaz(['Z', self.nisbi(getattr(m, '__file__', None) or '') or ''])
                self.idxallar()
                self.yaz(['E', 0, (_saat() - self.vaxt) * 1000])
            except Exception as e:
                self.yaz(['D', 'yazının sonu: %r' % (e,)])

    def sondur(self):
        pass


class Nezaret(Yazan):
    """sys.monitoring (3.12+): hər kod obyekti hissədə bir dəfə xəbər verir, sonra susur."""

    def qos(self):
        M = self.M = sys.monitoring
        self.alet = next((i for i in (4, 3, 1, 0, 2, 5) if M.get_tool(i) is None), None)
        if self.alet is None:
            raise RuntimeError('sys.monitoring yeri boş deyil')
        M.use_tool_id(self.alet, 'neyron-yol')
        E = M.events
        self.taninan = {}
        sondur, bax, kecdi, bu = M.DISABLE, self.tanis, self.kecdi, self

        def girdi(kod, _):
            t = bu.taninan.get(id(kod), 0)
            if t == 0:
                t = bu.taninan[id(kod)] = bax(kod)
                if t and t[1]:
                    M.set_local_events(bu.alet, kod, E.PY_RETURN)
                    bu.kod.setdefault(id(kod), (kod, None))
            if t:
                if t[0]:
                    try:
                        t[0](sys._getframe(1))
                    except Exception as e:
                        bu.yaz(['D', '%s: %r' % (kod.co_name, e)])
                return None
            if kod.co_name == '<module>' and bu.yer(kod):
                bu.modulBasla(sys._getframe(1))
                M.set_local_events(bu.alet, kod, E.PY_RETURN)
            kecdi(kod)
            return sondur

        def davam(kod, _):
            kecdi(kod)
            return sondur

        def bitdi(kod, _, dey):
            t = bu.taninan.get(id(kod))
            if t and t[1]:
                try:
                    t[1](sys._getframe(1), dey)
                except Exception as e:
                    bu.yaz(['D', '%s: %r' % (kod.co_name, e)])
            elif kod.co_name == '<module>':
                bu.modulBit(sys._getframe(1))

        M.register_callback(self.alet, E.PY_START, girdi)
        M.register_callback(self.alet, E.PY_RESUME, davam)
        M.register_callback(self.alet, E.PY_RETURN, bitdi)
        M.set_events(self.alet, E.PY_START | E.PY_RESUME)

    def yenile(self):
        self.M.restart_events()

    def sondur(self):
        self.M.set_events(self.alet, 0)
        self.M.free_tool_id(self.alet)


class Profil(Yazan):
    """sys.setprofile (3.8–3.11): hər çağırışda xəbər — ağırdır, amma eyni nəticəni verir."""

    def qos(self):
        self.taninan = {}
        bu = self

        def izle(kadr, hadise, dey):
            kod = kadr.f_code
            if hadise == 'call':
                t = bu.taninan.get(id(kod), 0)
                if t == 0:
                    t = bu.taninan[id(kod)] = bu.tanis(kod)
                    bu.kod.setdefault(id(kod), (kod, None)) if t else None
                if t:
                    t[0] and t[0](kadr)
                    return
                y = bu.yer(kod)
                if y:
                    if kod.co_name == '<module>':
                        bu.modulBasla(kadr)
                    bu.cari[id(kod)] = y
            elif hadise == 'return':
                t = bu.taninan.get(id(kod))
                if t:
                    t[1] and t[1](kadr, dey)
                elif kod.co_name == '<module>' and bu.yer(kod):
                    bu.modulBit(kadr)

        threading.setprofile(izle)
        sys.setprofile(izle)

    def sondur(self):
        sys.setprofile(None)
        threading.setprofile(None)


def basla():
    q, k = os.environ.get('NEYRON_YOL'), os.environ.get('NEYRON_KOK')
    if not q or not k or _yaddas.get('y'):
        return
    try:
        y = _yaddas['y'] = (Nezaret if hasattr(sys, 'monitoring') and not os.environ.get('YOL_PROFIL') else Profil)(q, k)
        y.altQos()
        y.qos()
        atexit.register(y.son)
        if hasattr(os, 'register_at_fork'):
            os.register_at_fork(after_in_child=y.basla)
    except Exception as e:
        try:
            with open(os.path.join(q, 'xeta.txt'), 'a', encoding='utf-8') as h:
                h.write('%s: %r\n' % (sys.argv[:1], e))
        except OSError:
            pass
