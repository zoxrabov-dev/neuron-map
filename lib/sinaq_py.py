# unittest / pytest işlədən: hər halın adı və nəticəsi, bir sətir — bir JSON. İşlətmə: sinaq_py.py <çıxış> <unittest|pytest> <kök qovluq> <adlar.json>
import json, os, sys, time, unittest
cixis, nov, kok = sys.argv[1:4]
with open(sys.argv[4], encoding='utf-8') as f: hedef = json.load(f)
sys.path.insert(0, os.getcwd())
if kok != '.': sys.path.insert(0, os.path.abspath(kok))
F = open(cixis, 'w', encoding='utf-8', errors='backslashreplace')
def yaz(**k): F.write(json.dumps(k, ensure_ascii=False) + '\n'); F.flush()
def yol(obyekt):
    try: return os.path.relpath(sys.modules[type(obyekt).__module__].__file__, os.getcwd()).replace('\\', '/')
    except Exception: return None
if nov == 'pytest':
    import pytest
    class P:
        def __init__(self):
            self.gozleyen = {}
            self.natamam = False
            self.toplanan = 0
            self.bitmis = 0

        def pytest_collectreport(self, report):
            if report.skipped or report.failed:
                self.natamam = True

        def pytest_deselected(self, items):
            if items:
                self.natamam = True

        def pytest_collection_finish(self, session):
            self.toplanan = len(session.items)

        def pytest_runtest_logreport(self, report):
            # Eyni test üçün setup, call və teardown bir yekun nəticə verir.
            # call keçsə belə teardown xətası həmin testin uğurunu ləğv edir.
            id_ = report.nodeid
            if report.when == 'setup' and report.passed:
                return
            if report.when != 'teardown':
                # pytest 9: düşən subTest hesabatından sonra eyni mərhələnin «passed» hesabatı gəlir — xətanı ört-basdır etməsin
                if not getattr(self.gozleyen.get(id_), 'failed', False):
                    self.gozleyen[id_] = report
                return
            self.bitmis += 1
            evvel = self.gozleyen.pop(id_, None)
            if report.failed or (report.skipped and not (evvel and evvel.failed)):
                netice = report
            elif evvel is None:
                yaz(ad=id_, fayl=id_.split('::')[0], kecdi=False, kec=False, ms=0,
                    sehv='Sınağın nəticəsi çatmır')
                return
            else:
                netice = evvel
            yaz(ad=id_.split('::', 1)[-1].replace('::', '.'), fayl=id_.split('::')[0],
                kecdi=not netice.failed, kec=netice.skipped or hasattr(netice, 'wasxfail'),
                ms=round(1000 * getattr(netice, 'duration', 0)),
                sehv=str(netice.longrepr)[-200:] if netice.failed else None)

    p = P()
    kod = pytest.main(['-q', '-p', 'no:cacheprovider', *hedef], plugins=[p])
    # Yarımçıq sınaqda heç bir ilkin uğur yekun uğur sayılmır.
    sys.exit(3 if p.gozleyen or p.natamam or p.toplanan != p.bitmis else kod)
class R(unittest.TestResult):
    def startTest(self, t): super().startTest(t); self.t0 = time.perf_counter(); self.oz = None
    def _son(self, t, ok, kec=False, sehv=None): yaz(ad=t.id(), fayl=SAHIB.get(t.id()) or yol(t), kecdi=ok, kec=kec, ms=round(1000 * (time.perf_counter() - getattr(self, 't0', time.perf_counter()))), sehv=sehv)
    def addSuccess(self, t): self._son(t, True) if not self.oz else None
    def addError(self, t, e): super().addError(t, e); self._son(t, False, sehv=str(e[1])[:200])
    def addFailure(self, t, e): super().addFailure(t, e); self._son(t, False, sehv=str(e[1])[:200])
    def addSkip(self, t, s): super().addSkip(t, s); self._son(t, True, kec=True)
    def addExpectedFailure(self, t, e): super().addExpectedFailure(t, e); self._son(t, True, kec=True)
    def addUnexpectedSuccess(self, t): super().addUnexpectedSuccess(t); self._son(t, False, sehv='Gözlənilməz uğur')
    def addSubTest(self, t, s, e):
        super().addSubTest(t, s, e)
        if e is not None and not self.oz: self.oz = True; self._son(t, False, sehv=str(e[1])[:200])
yukle = unittest.defaultTestLoader
dest = unittest.TestSuite()
fayl_adi = lambda h: os.path.relpath(os.path.join(kok, *h.split('.')) + '.py').replace('\\', '/')
FAYLLAR, SAHIB = {fayl_adi(h) for h in hedef}, {}   # sarğıda (support) qurulan sinif onu yükləyən sınaq faylınındır
def hallar(s):
    for t in s:
        if isinstance(t, unittest.TestSuite): yield from hallar(t)
        else: yield t
for h in hedef:      # bir fayl açılmasa, qalanları yenə işləyir
    try:
        s = yukle.loadTestsFromName(h)
        for t in hallar(s):
            if yol(t) not in FAYLLAR: SAHIB[t.id()] = fayl_adi(h)
        dest.addTests(s)
    except Exception as e: yaz(ad=h, fayl=fayl_adi(h), kecdi=False, kec=False, ms=0, sehv=('açılmır: ' + repr(e))[:200])
gozlenen = dest.countTestCases()
r = R()
dest.run(r)
if r.testsRun != gozlenen:
    sys.exit(3)
sys.exit(0 if r.wasSuccessful() else 1)
