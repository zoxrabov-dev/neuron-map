"""Testlərin ortaq hazırlığı: yaddaşda açılan kiçik mebel sexi."""
import shutil
import tempfile
import unittest
from datetime import date
from pathlib import Path

from istehsal import Sex
from istehsal.ayar import KOK, yukle

GUN = date(2026, 12, 14)  # bazar ertəsi

XAMMAL = [
    # kod, ad, vahid, qiymət (qəpik), minimum, itki %
    ("taxta", "Taxta lövhə", "m2", 2400, 10, 8),
    ("vint", "Vint 4x40", "ədəd", 5, 100, 0),
    ("lak", "Lak", "l", 980, 2, 3),
    ("yapisqan", "Yapışqan", "kg", 640, 1, 0),
    ("parca", "Parça", "m", 1150, 5, 5),
]

MEHSUL = [
    ("ayaq", "Ayaq", 10, True),
    ("ust_lovhe", "Üst lövhə", 25, True),
    ("masa", "Masa «Nar»", 90, False),
    ("stul", "Stul «Qoz»", 45, False),
]

RESEPT = {
    "ayaq": {"taxta": 0.12, "lak": 0.02},
    "ust_lovhe": {"taxta": 1.2, "yapisqan": 0.15},
    "masa": {"ayaq": 4, "ust_lovhe": 1, "vint": 16, "lak": 0.4},
    "stul": {"ayaq": 4, "taxta": 0.35, "vint": 8, "parca": 0.5},
}

STOK = {"taxta": 60, "vint": 1000, "lak": 12, "yapisqan": 5, "parca": 20}

YAXSI_MASA = {"hundurluk": 750, "rutubet": 9, "sethi": []}
EYRI_MASA = {"hundurluk": 731, "rutubet": 9, "sethi": []}


def sex_ac(qovluq):
    ayar = yukle(KOK / "ayar.toml")
    ayar.qoy("hesabat.qovluq", str(qovluq))
    sex = Sex(ayar, ":memory:")
    for kart in XAMMAL:
        sex.anbar.xammal_yaz(*kart)
    for kart in MEHSUL:
        sex.resept.mehsul_yaz(*kart)
    for kod, hisseler in RESEPT.items():
        sex.resept.yaz(kod, hisseler)
    return sex


class SexTesti(unittest.TestCase):
    """Hər test öz təzə sexini və öz boş qovluğunu alır."""

    def setUp(self):
        self.qovluq = Path(tempfile.mkdtemp(prefix="sex-"))
        self.addCleanup(shutil.rmtree, self.qovluq, ignore_errors=True)
        self.sex = self.teze_sex()

    def teze_sex(self):
        sex = sex_ac(self.qovluq)
        self.addCleanup(sex.bagla)
        return sex

    def stok_vur(self, **miqdarlar):
        for kod, miqdar in (miqdarlar or STOK).items():
            self.sex.anbar.medaxil(kod, miqdar, tarix=GUN)

    def sifaris(self, mehsul="masa", say=1, son=date(2026, 12, 25), **elave):
        return self.sex.axin.yeni(mehsul, say, son, gun=elave.pop("gun", GUN), **elave)

    def apar(self, kod, *veziyyetler, gun=GUN):
        for v in veziyyetler:
            s = self.sex.axin.kec(kod, v, gun)
        return s

    def fayl(self, ad, metn, kodlama="utf-8"):
        yol = self.qovluq / ad
        yol.write_text(metn, encoding=kodlama)
        return yol
