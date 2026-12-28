"""Hər dəyişikliyi esas-ın təzə nüsxəsində işlədir və cavab.json ilə tutuşdurur.

    nice -n 19 python -X utf8 -B yoxla.py            hamısı, bir-bir
    nice -n 19 python -X utf8 -B yoxla.py 05 12      yalnız bu nömrələr
    … --json                                         əsl qaçışın nəticəsi JSON kimi

Yoxlanan: düşən testlər (`dusen`), dəyişən yerlər (`yer`), pozulan yerlərin esas-da
olması və dəyişməməsi (`pozulan_yer`), növlərin sayı. Fərq varsa, çıxış kodu 1-dir.
"""
import argparse
import ast
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from collections import Counter
from pathlib import Path

BURA = Path(__file__).resolve().parent
ESAS = BURA / "esas"
DEYISIKLIK = BURA / "deyisiklik"
EMR = [sys.executable, "-X", "utf8", "-B", "-m", "unittest", "discover", "-s", "testler", "-t", "."]
SAY = {"uzaq": 14, "yaxin": 5, "temiz": 7}
GIZLI_AZ = 8


# --- kodun quruluşu: hansı ad dəyişib


class _Ayiran(ast.NodeTransformer):
    """Hər funksiya və sinfi öz adı ilə ayırır; içindəki adlar valideynə düşmür."""

    def __init__(self):
        self.yol = []
        self.adlar = {}

    def _ayir(self, dugum):
        self.yol.append(dugum.name)
        self.generic_visit(dugum)
        self.adlar[".".join(self.yol)] = ast.dump(dugum)
        self.yol.pop()
        return None

    visit_FunctionDef = visit_AsyncFunctionDef = visit_ClassDef = _ayir


def adlar(metn):
    """{ad: məzmun}: funksiya, Sinif.metod, fabrik.funksiya, sabit."""
    ayiran = _Ayiran()
    modul = ayiran.visit(ast.parse(metn))
    for dugum in modul.body:
        hedefler = dugum.targets if isinstance(dugum, ast.Assign) else [getattr(dugum, "target", None)]
        for h in hedefler:
            if isinstance(h, ast.Name):
                ayiran.adlar[h.id] = ast.dump(dugum)
    return ayiran.adlar


def deyisen_yerler(qovluq):
    """esas-da olan və bu dəyişiklikdə başqa cür yazılan adlar (təzə adlar sayılmır)."""
    yerler = set()
    for yol in sorted(p for p in qovluq.rglob("*") if p.is_file()):
        nisbi = yol.relative_to(qovluq).as_posix()
        kohne = ESAS / nisbi
        if yol.suffix != ".py" or not kohne.exists():
            yerler.add(nisbi)
            continue
        evvel, indi = (adlar(f.read_text(encoding="utf-8")) for f in (kohne, yol))
        deyisen = {f"{nisbi}#{ad}" for ad, mezmun in evvel.items() if indi.get(ad) != mezmun}
        yerler |= deyisen or {nisbi}
    return yerler


def esasda_var(yer):
    fayl, _, ad = yer.partition("#")
    yol = ESAS / fayl
    return yol.is_file() and (not ad or ad in adlar(yol.read_text(encoding="utf-8")))


# --- testlər


def test_adi(noqteli):
    *modul, sinif, metod = noqteli.split(".")
    return f"{'/'.join(modul)}.py › {sinif} › {metod}"


def qac(qovluq, vaxt_heddi=60):
    """Bütün testlər: (test sayı, düşənlər, saniyə, çıxan mətn)."""
    muhit = dict(os.environ, TEMP=str(qovluq.parent), TMP=str(qovluq.parent), TMPDIR=str(qovluq.parent))
    muhit.pop("SEX_AYAR", None)
    bas = time.perf_counter()
    netice = subprocess.run(
        EMR,
        cwd=qovluq,
        env=muhit,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=vaxt_heddi,
        creationflags=getattr(subprocess, "IDLE_PRIORITY_CLASS", 0),
    )
    cixan = netice.stderr + netice.stdout
    say = re.search(r"^Ran (\d+) tests?", cixan, re.M)
    dusen = sorted({test_adi(ad) for ad in re.findall(r"^(?:FAIL|ERROR): \w+ \(([\w.]+)\)", cixan, re.M)})
    return int(say.group(1)) if say else 0, dusen, time.perf_counter() - bas, cixan


def isle(is_qovlugu, deyisiklik=None):
    """esas-ın təzə nüsxəsi + dəyişən fayllar → testlər."""
    nusxe = is_qovlugu / (deyisiklik.name if deyisiklik else "esas")
    shutil.copytree(ESAS, nusxe, ignore=shutil.ignore_patterns("__pycache__"))
    try:
        if deyisiklik:
            shutil.copytree(deyisiklik, nusxe, dirs_exist_ok=True)
        return qac(nusxe)
    finally:
        shutil.rmtree(nusxe, ignore_errors=True)


# --- tutuşdurma


def ferqler(yazi, qovluq, say, dusen, esas_say):
    """cavab.json-dakı yazı ilə əsl nəticənin fərqləri."""
    tapilan = []
    if say != esas_say:
        tapilan.append(f"test sayı {say}, esas-da {esas_say}")
    if sorted(yazi["dusen"]) != dusen:
        tapilan.append(f"dusen: yazılıb {sorted(yazi['dusen'])}, əslində {dusen}")
    if bool(dusen) != (yazi["nov"] != "temiz"):
        tapilan.append(f"növ «{yazi['nov']}», düşən test {len(dusen)}")
    yerler = deyisen_yerler(qovluq)
    if set(yazi["yer"]) != yerler:
        tapilan.append(f"yer: yazılıb {sorted(yazi['yer'])}, əslində {sorted(yerler)}")
    for yer in yazi["pozulan_yer"]:
        if not esasda_var(yer):
            tapilan.append(f"pozulan_yer esas-da yoxdur: {yer}")
        elif yer in yerler:
            tapilan.append(f"pozulan_yer dəyişib: {yer}")
    if yazi["nov"] == "uzaq" and not yazi["pozulan_yer"]:
        tapilan.append("uzaq dəyişiklikdə pozulan_yer boşdur")
    return tapilan


def main():
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("nomreler", nargs="*", metavar="NN")
    p.add_argument("--json", action="store_true", help="yalnız əsl nəticəni çap edir")
    args = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    qovluqlar = {q.name.split("-", 1)[0]: q for q in sorted(DEYISIKLIK.iterdir()) if q.is_dir()}
    secilen = args.nomreler or list(qovluqlar)
    yazilar = {}
    if not args.json:
        yazilar = {y["id"]: y for y in json.loads((BURA / "cavab.json").read_text(encoding="utf-8"))}

    pis, netice = 0, {}
    bas = time.perf_counter()
    with tempfile.TemporaryDirectory(prefix="sex-yoxla-", ignore_cleanup_errors=True) as ad:
        is_qovlugu = Path(ad)
        esas_say, dusen, saniye, cixan = isle(is_qovlugu)
        if dusen or not esas_say:
            print(cixan)
            sys.exit("esas-ın öz testləri keçmir")
        if not args.json:
            print(f"esas: {esas_say} test keçir, {saniye:.1f} s")
        for nomre in secilen:
            qovluq = qovluqlar[nomre]
            say, dusen, saniye, cixan = isle(is_qovlugu, qovluq)
            if args.json:
                netice[nomre] = {"ad": qovluq.name, "yer": sorted(deyisen_yerler(qovluq)), "dusen": dusen, "say": say}
                continue
            if nomre in yazilar:
                tapilan = ferqler(yazilar[nomre], qovluq, say, dusen, esas_say)
            else:
                tapilan = ["cavab.json-da yoxdur"]
            pis += bool(tapilan)
            nov = yazilar.get(nomre, {}).get("nov", "?")
            print(f"{'FƏRQ ' if tapilan else 'düz  '} {qovluq.name:28} {nov:6} düşən {len(dusen):2}  {saniye:.1f} s")
            for setir in tapilan:
                print(f"      {setir}")

    if args.json:
        print(json.dumps(netice, ensure_ascii=False, indent=1))
        return 0
    if not args.nomreler:
        novler = Counter(y["nov"] for y in yazilar.values())
        gizli = sum(1 for y in yazilar.values() if y["nov"] == "uzaq" and y["gizli"])
        if dict(novler) != SAY or gizli < GIZLI_AZ or set(yazilar) != set(qovluqlar):
            print(f"FƏRQ  say: {dict(novler)}, gizli {gizli}, yazı {len(yazilar)}, qovluq {len(qovluqlar)}")
            pis += 1
    sonda = f"{pis} fərq var" if pis else "hamısı düzdür"
    print(f"{sonda}: {len(secilen)} dəyişiklik, {time.perf_counter() - bas:.0f} s")
    return 1 if pis else 0


if __name__ == "__main__":
    sys.exit(main())
