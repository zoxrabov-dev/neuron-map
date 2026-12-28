"""CSV idxalı və ixracı. Başlıqlar insan dilindədir, içəridə koda çevrilir."""
import csv
from pathlib import Path

from .baza import sifaris as sifaris_baza
from .baza import tranzaksiya
from .model import SexXetasi
from .ortaq import miqdar_oxu, miqdar_yaz, sade
from .ortaq.pul import pul_oxu, pul_yaz
from .ortaq.vaxt import tarix_oxu, tarix_yaz

LAZIM = {
    "xammal": ("ad", "vahid", "qiymet"),
    "medaxil": ("kod", "miqdar"),
    "resept": ("mehsul", "hisse", "miqdar"),
    "sifaris": ("mehsul", "say", "son_tarix"),
}

SIFARIS_BASLIQLARI = {
    "kod": "Kod",
    "musteri": "Müştəri",
    "mehsul_kod": "Məhsul",
    "say": "Say",
    "oncelik": "Öncəlik",
    "son_tarix": "Son tarix",
    "yaradildi": "Yaradılıb",
    "veziyyet": "Vəziyyət",
}


def _oxu(yol, ayirici):
    """Sətirlər lüğət kimi; başlıqlar sadələşir, boş sətirlər atılır."""
    with open(yol, encoding="utf-8-sig", newline="") as f:
        for setir in csv.DictReader(f, delimiter=ayirici):
            temiz = {sade(ad): (deyer or "").strip() for ad, deyer in setir.items() if ad}
            if any(temiz.values()):
                yield temiz


def _xammal(sex, setirler):
    for s in setirler:
        sex.anbar.xammal_yaz(
            s.get("kod") or sade(s["ad"]),
            s["ad"],
            s["vahid"],
            pul_oxu(s["qiymet"]),
            miqdar_oxu(s.get("minimum") or 0),
            miqdar_oxu(s.get("itki_faizi") or 0),
        )


def _medaxil(sex, setirler):
    for s in setirler:
        qiymet = pul_oxu(s["qiymet"]) if s.get("qiymet") else None
        tarix = tarix_oxu(s["tarix"]) if s.get("tarix") else None
        sex.anbar.medaxil(s["kod"], miqdar_oxu(s["miqdar"]), qiymet, tarix)


def _resept(sex, setirler):
    """Faylda adı olan məhsulların resepti bütöv əvəz olunur. Böyük fayl üçün toplu yazılır."""
    yeni = {(sade(s["mehsul"]), sade(s["hisse"])): miqdar_oxu(s["miqdar"]) for s in setirler}
    tanis = {s["kod"] for s in sex.conn.execute("SELECT kod FROM xammal UNION SELECT kod FROM mehsul")}
    namelum = sorted({kod for cut in yeni for kod in cut} - tanis)
    if namelum:
        raise SexXetasi(f"reseptdə naməlum kod: {', '.join(namelum)}")
    mehsullar = {mehsul for mehsul, _ in yeni}
    sex.conn.executemany("DELETE FROM resept WHERE mehsul_kod = ?", [(kod,) for kod in mehsullar])
    sex.conn.executemany(
        "INSERT INTO resept (mehsul_kod, hisse_kod, miqdar) VALUES (?, ?, ?)",
        [(mehsul, hisse, miqdar) for (mehsul, hisse), miqdar in yeni.items()],
    )


def _sifaris(sex, setirler):
    for s in setirler:
        sex.axin.yeni(
            sade(s["mehsul"]),
            int(s["say"]),
            tarix_oxu(s["son_tarix"]),
            musteri=s.get("musteri", ""),
            oncelik=int(s.get("oncelik") or 3),
            gun=tarix_oxu(s["yaradilib"]) if s.get("yaradilib") else None,
        )


IDXAL = {"xammal": _xammal, "medaxil": _medaxil, "resept": _resept, "sifaris": _sifaris}


def idxal(sex, nov, yol):
    """Faylı bütöv yükləyir, sətir sayını qaytarır. Bir sətir səhvdirsə, heç nə yazılmır."""
    if nov not in IDXAL:
        raise SexXetasi(f"belə idxal yoxdur: {nov} (var: {', '.join(IDXAL)})")
    setirler = list(_oxu(yol, sex.ayar.al("csv.ayirici")))
    for sira, s in enumerate(setirler, start=2):
        catmayan = [ad for ad in LAZIM[nov] if not s.get(ad)]
        if catmayan:
            raise SexXetasi(f"{Path(yol).name}, {sira}-ci sətir: {', '.join(catmayan)} yoxdur")
    with tranzaksiya(sex.conn):
        IDXAL[nov](sex, setirler)
    return len(setirler)


def _anbar_setirleri(sex):
    yield ["Kod", "Ad", "Vahid", "Miqdar", "Qiymət"]
    for kod, miqdar in sex.anbar.qaliqlar().items():
        x = sex.anbar.xammal(kod)
        yield [kod, x.ad, x.vahid, miqdar_yaz(miqdar), pul_yaz(round(sex.anbar.orta_qiymet(kod)), "")]


def _sifaris_setirleri(sex):
    sutunlar = sex.ayar.al("csv.sifaris_sutunlari")
    yield [SIFARIS_BASLIQLARI[ad] for ad in sutunlar]
    for s in sifaris_baza.siyahi(sex.conn):
        deyerler = [getattr(s, ad) for ad in sutunlar]
        yield [tarix_yaz(d) if hasattr(d, "year") else d for d in deyerler]


IXRAC = {"anbar": _anbar_setirleri, "sifaris": _sifaris_setirleri}


def ixrac(sex, nov, yol):
    """Excel düz açsın deyə fayl BOM ilə yazılır."""
    if nov not in IXRAC:
        raise SexXetasi(f"belə ixrac yoxdur: {nov} (var: {', '.join(IXRAC)})")
    yol = Path(yol)
    yol.parent.mkdir(parents=True, exist_ok=True)
    with yol.open("w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f, delimiter=sex.ayar.al("csv.ayirici")).writerows(IXRAC[nov](sex))
    return yol
