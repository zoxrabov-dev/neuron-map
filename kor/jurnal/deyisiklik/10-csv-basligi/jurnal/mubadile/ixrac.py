"""CSV ixrac: Excel-də açılsın deyə «;» və BOM ilə."""

import csv
import io

from jurnal.komekci.metn import acar, sinif_duzelt
from jurnal.komekci.tarix import ay_araligi, tarix_goster
from jurnal.sabitler import FENNLER

AYIRAN = ";"
KODLASMA = "utf-8-sig"

BASLIQLAR = {
    "qiymet": ["Soyad, ad", "Sinif", "Fənn", "Bal", "Növ", "Tarix", "Müəllim"],
    "sagird": ["Soyad", "Ad", "Sinif", "Valideyn", "Əlaqə"],
}


def _yaz(basliqlar, setirler):
    axin = io.StringIO()
    yazan = csv.writer(axin, delimiter=AYIRAN, lineterminator="\n")
    yazan.writerow(basliqlar)
    yazan.writerows(setirler)
    return axin.getvalue()


def qiymetler(t, sinif, ay=None):
    setirler = t.qiymet_anbari.sinif_uzre(
        sinif_duzelt(sinif), ay_araligi(ay) if ay else None)
    return _yaz(BASLIQLAR["qiymet"], (
        [q["tam_ad"], q["sinif"], FENNLER[q["fenn"]], q["bal"], q["nov"],
         tarix_goster(q["tarix"]), q["muellim"]] for q in setirler))


def sagirdler(t, sinif, ay=None):
    return _yaz(BASLIQLAR["sagird"], (
        [s.soyad, s.ad, s.sinif, s.valideyn, s.elaqe]
        for s in t.sagirdler.sinif_uzre(sinif)))


def hesabat_csv(h):
    return _yaz(h.sutunlar.values(), h.xanalar())


NOVLER = {"qiymet": qiymetler, "sagird": sagirdler}


def fayl_adi(nov, sinif, ay):
    return f"{nov}_{acar(sinif)}_{ay}.csv"


def fayla(t, nov, sinif, ay):
    """İxrac qovluğuna yazır, faylın yolunu qaytarır."""
    if nov not in NOVLER:
        raise ValueError(f"ixrac növü naməlumdur: {nov}")
    ay_araligi(ay)
    sinif = sinif_duzelt(sinif)
    metn = NOVLER[nov](t, sinif, ay)
    yol = t.ixrac_qovlugu() / fayl_adi(nov, sinif, ay)
    yol.write_text(metn, encoding=KODLASMA, newline="")
    return yol
