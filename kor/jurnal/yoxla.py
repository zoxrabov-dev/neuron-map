"""Bütün dəyişiklikləri bir-bir yoxlayıb cavab.json ilə tutuşdurur.

    nice -n 19 python -X utf8 yoxla.py            hamısı
    nice -n 19 python -X utf8 yoxla.py 05 13      yalnız bunlar
    nice -n 19 python -X utf8 yoxla.py --yaz      düşən testləri cavab.json-a yazır
"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

QOVLUQ = Path(__file__).resolve().parent
ESAS = QOVLUQ / "esas"
DEYISIKLIK = QOVLUQ / "deyisiklik"
CAVAB = QOVLUQ / "cavab.json"

ISLEDEN = """
import io, json, sys, unittest
sys.path.insert(0, '.')
desti = unittest.defaultTestLoader.discover('testler')
n = unittest.TextTestRunner(stream=io.StringIO()).run(desti)
dusen = sorted({t.id() for t, _ in n.failures + n.errors})
print('NETICE' + json.dumps({'say': n.testsRun, 'dusen': dusen}))
"""


def qac(ust=None):
    """esas-ın müvəqqəti nüsxəsində (üstünə dəyişiklik qoyub) testləri işlədir."""
    with tempfile.TemporaryDirectory(prefix="_nusxe-", dir=QOVLUQ) as yer:
        nusxe = Path(yer) / "l"
        shutil.copytree(ESAS, nusxe, ignore=shutil.ignore_patterns("__pycache__"))
        if ust:
            shutil.copytree(ust, nusxe, dirs_exist_ok=True)
        muhit = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}
        cixis = subprocess.run(
            [sys.executable, "-X", "utf8", "-c", ISLEDEN], cwd=nusxe, env=muhit,
            capture_output=True, text=True, encoding="utf-8", timeout=60,
            creationflags=getattr(subprocess, "IDLE_PRIORITY_CLASS", 0))
    for setir in cixis.stdout.splitlines():
        if setir.startswith("NETICE"):
            return json.loads(setir[6:])
    raise RuntimeError(f"testlər işə düşmədi:\n{cixis.stdout}{cixis.stderr}")


def fayl_xetalari(ust):
    xetalar = []
    for f in ust.rglob("*"):
        if f.is_file():
            esas = ESAS / f.relative_to(ust)
            if esas.exists() and esas.read_bytes() == f.read_bytes():
                xetalar.append(f"dəyişməyən fayl: {f.relative_to(ust)}")
    return xetalar


def main(argv):
    yaz = "--yaz" in argv
    secilen = [a for a in argv if not a.startswith("-")]
    cavab = json.loads(CAVAB.read_text(encoding="utf-8"))
    bas = time.time()
    esas = qac()
    print(f"esas: {esas['say']} test, düşən {len(esas['dusen'])}")
    pis = len(esas["dusen"])
    for c in cavab:
        if secilen and c["id"] not in secilen:
            continue
        qovluqlar = list(DEYISIKLIK.glob(c["id"] + "-*"))
        if len(qovluqlar) != 1:
            print(f"{c['id']}: qovluq tapılmadı")
            pis += 1
            continue
        n = qac(qovluqlar[0])
        xetalar = fayl_xetalari(qovluqlar[0])
        if n["say"] != esas["say"]:
            xetalar.append(f"test sayı fərqlidir: {n['say']}")
        if (c["nov"] == "temiz") != (not n["dusen"]):
            xetalar.append(f"növ «{c['nov']}», düşən {len(n['dusen'])}")
        if yaz:
            c["dusen"] = n["dusen"]
        elif c["dusen"] != n["dusen"]:
            xetalar.append("düşən testlər cavab.json-dakından fərqlidir")
        pis += bool(xetalar)
        print(f"{qovluqlar[0].name:34} {c['nov']:6} düşən {len(n['dusen']):2}  "
              + ("; ".join(xetalar) or "uyğun"))
        if yaz:
            for d in n["dusen"]:
                print("      ", d)
    if yaz:
        CAVAB.write_text(json.dumps(cavab, ensure_ascii=False, indent=2) + "\n",
                         encoding="utf-8", newline="\n")
    print(f"{'HAMISI UYĞUN' if not pis else f'UYĞUN DEYİL: {pis}'}, {time.time() - bas:.0f} s")
    return 1 if pis else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
