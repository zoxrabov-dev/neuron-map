"""Dəyişiklikləri bir-bir esas-ın müvəqqəti nüsxəsinə qoyur, testləri işlədir, cavab.json ilə tutuşdurur.

    nice -n 19 python -X utf8 yoxla.py            hamısı
    nice -n 19 python -X utf8 yoxla.py 03 17      yalnız bunlar

Müvəqqəti nüsxə YOXLA_QOVLUQ mühit dəyişənindəki (yoxdursa, sistemin) müvəqqəti qovluqda açılır və sonda silinir.
"""
import ast
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from collections import Counter
from pathlib import Path

KOK = Path(__file__).resolve().parent
ESAS, DEYISIKLIK = KOK / "esas", KOK / "deyisiklik"
SAY = {"uzaq": 14, "yaxin": 5, "temiz": 7}

# Nüsxənin içində ayrıca prosesdə işləyir, bir sətir JSON verir.
QACIRAN = r"""
import json, sys, unittest

def ad(test):
    test = getattr(test, "test_case", test)
    modul, sinif, metod = test.id().rsplit(".", 2)
    return f"{modul.replace('.', '/')}.py › {sinif} › {metod}"

deste = unittest.defaultTestLoader.discover("testler", top_level_dir=".")
say = deste.countTestCases()
netice = unittest.TestResult()
deste.run(netice)
dusen = sorted({ad(t) for t, _ in netice.failures + netice.errors})
sys.stdout.write("\n" + json.dumps({"say": say, "dusen": dusen}, ensure_ascii=False))
"""


def qos(qovluq):
    """Qovluqdakı layihənin testləri: {"say": n, "dusen": [ad, …]}."""
    proses = subprocess.run(
        [sys.executable, "-X", "utf8", "-B", "-c", QACIRAN], cwd=qovluq,
        capture_output=True, text=True, encoding="utf-8", timeout=60)
    if proses.returncode:
        raise RuntimeError(proses.stderr[-2000:])
    return json.loads(proses.stdout.splitlines()[-1])


def nusxe(hara, deyisiklik=None):
    """esas-ın təmiz nüsxəsi, üstünə dəyişən fayllar."""
    if hara.exists():
        shutil.rmtree(hara)
    shutil.copytree(ESAS, hara, ignore=shutil.ignore_patterns("__pycache__"))
    if deyisiklik:
        shutil.copytree(deyisiklik, hara, dirs_exist_ok=True)
    return hara


def adlar(yol):
    """Python faylındakı adlar: funksiya, Sinif.metod, fabrik.funksiya, AD."""
    tapilan = set()

    def gez(dugun, on):
        for ic in dugun.body:
            if isinstance(ic, (ast.FunctionDef, ast.ClassDef)):
                tapilan.add(on + ic.name)
                gez(ic, on + ic.name + ".")
            elif isinstance(ic, ast.Assign) and not isinstance(dugun, ast.FunctionDef):
                tapilan.update(on + h.id for h in ic.targets if isinstance(h, ast.Name))
    gez(ast.parse(yol.read_text(encoding="utf-8")), "")
    return tapilan


def yer_xetasi(yer):
    fayl, _, ad = yer.partition("#")
    yol = ESAS / fayl
    if not yol.is_file():
        return f"belə fayl yoxdur: {yer}"
    if ad and ad not in adlar(yol):
        return f"faylda belə ad yoxdur: {yer}"


def qurulus(cavablar):
    """Testsiz yoxlama: saylar, qovluqlar, fayllar, yazılan yerlər."""
    xetalar = []
    novler = Counter(c["nov"] for c in cavablar)
    if dict(novler) != SAY:
        xetalar.append(f"növlərin sayı: {dict(novler)}, olmalı: {SAY}")
    if sum(c["gizli"] for c in cavablar if c["nov"] == "uzaq") < 8:
        xetalar.append("gizli uzaq dəyişiklik 8-dən azdır")
    qovluqlar = {q.name[:2]: q for q in sorted(DEYISIKLIK.iterdir())}
    if sorted(qovluqlar) != sorted(c["id"] for c in cavablar):
        xetalar.append("deyisiklik/ ilə cavab.json-un nömrələri fərqlidir")
    for c in cavablar:
        fayllar = [y.relative_to(qovluqlar[c["id"]]).as_posix() for y in qovluqlar[c["id"]].rglob("*") if y.is_file()]
        for fayl in fayllar:
            if (ESAS / fayl).is_file() and (ESAS / fayl).read_bytes() == (qovluqlar[c["id"]] / fayl).read_bytes():
                xetalar.append(f"{c['id']}: {fayl} dəyişməyib")
        deyisen = {y.partition("#")[0] for y in c["yer"]}
        if deyisen != set(fayllar):
            xetalar.append(f"{c['id']}: yer {sorted(deyisen)}, qovluqda {sorted(fayllar)}")
        xetalar += [f"{c['id']}: {x}" for x in map(yer_xetasi, c["yer"] + c["pozulan_yer"]) if x]
        if set(c["yer"]) & set(c["pozulan_yer"]):
            xetalar.append(f"{c['id']}: eyni yer həm dəyişən, həm pozulandır")
        if (c["nov"] == "temiz") != (not c["dusen"]):
            xetalar.append(f"{c['id']}: növ {c['nov']}, düşən test {len(c['dusen'])}")
    return xetalar, qovluqlar


def main(secilen):
    cavablar = json.loads((KOK / "cavab.json").read_text(encoding="utf-8"))
    xetalar, qovluqlar = qurulus(cavablar)
    is_yeri = Path(tempfile.mkdtemp(prefix="kurs-yoxla-", dir=os.environ.get("YOXLA_QOVLUQ")))
    try:
        baslangic = time.perf_counter()
        esas = qos(nusxe(is_yeri / "esas"))
        print(f"esas: {esas['say']} hal, düşən {len(esas['dusen'])}, {time.perf_counter() - baslangic:.1f} s")
        if esas["dusen"]:
            xetalar.append(f"esas-da düşən var: {esas['dusen']}")
        for c in cavablar:
            if secilen and c["id"] not in secilen:
                continue
            netice = qos(nusxe(is_yeri / "esas", qovluqlar[c["id"]]))
            duz = netice["dusen"] == sorted(c["dusen"]) and netice["say"] == esas["say"]
            print(f"{c['id']} {c['nov']:5} {'gizli' if c['gizli'] else 'açıq':5} düşən {len(netice['dusen']):2}  "
                  f"{'uyğundur' if duz else 'FƏRQLİDİR'}  {qovluqlar[c['id']].name}")
            if not duz:
                xetalar.append(f"{c['id']}: cavabda {c['dusen']}, qaçışda {netice['dusen']}")
    finally:
        shutil.rmtree(is_yeri, ignore_errors=True)
    print(f"cəmi {time.perf_counter() - baslangic:.1f} s, xəta {len(xetalar)}")
    print("\n".join(xetalar))
    return 1 if xetalar else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
