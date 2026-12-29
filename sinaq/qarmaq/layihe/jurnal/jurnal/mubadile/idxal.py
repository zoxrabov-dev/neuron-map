"""CSV idxal: səhv sətir qalanını dayandırmır, nömrəsi ilə göstərilir."""

import csv
import io
from dataclasses import dataclass, field

from jurnal.baza.baglanti import emeliyyat
from jurnal.komekci.pul import pul_oxu

LAZIM = {
    "qiymet": ("Şagird", "Sinif", "Fənn", "Bal"),
    "sagird": ("Soyad", "Ad", "Sinif"),
    "odenis": ("Nömrə", "Qalıq", "Ödəniş"),
}


class IdxalXetasi(ValueError):
    pass


@dataclass
class Netice:
    ugurlu: int = 0
    xetalar: list = field(default_factory=list)

    def xeta(self, setir, sebeb):
        self.xetalar.append((setir, str(sebeb)))


def _setirler(metn, nov):
    """(fayldakı sətir nömrəsi, sətir) cütləri; boş sətirlər buraxılır."""
    oxuyan = csv.DictReader(io.StringIO(metn.lstrip("\ufeff")), delimiter=";")
    olmayan = [s for s in LAZIM[nov] if s not in (oxuyan.fieldnames or [])]
    if olmayan:
        raise IdxalXetasi(f"sütun çatmır: {', '.join(olmayan)}")
    for n, setir in enumerate(oxuyan, 2):
        if any((x or "").strip() for x in setir.values() if isinstance(x, str)):
            yield n, setir


def qiymetler(t, metn, muellim=""):
    netice, hazir = Netice(), []
    for n, s in _setirler(metn, "qiymet"):
        try:
            sagird = t.sagirdler.ad_ile(s["Şagird"], s["Sinif"])
            q = {"sagird_id": sagird.id, "fenn": s["Fənn"], "bal": s["Bal"],
                 "nov": s.get("Növ") or "cari", "tarix": s.get("Tarix") or None,
                 "muellim": s.get("Müəllim") or muellim}
            t.qiymet.hazirla(**q)
        except (ValueError, LookupError) as x:
            netice.xeta(n, x)
        else:
            hazir.append(q)
    netice.ugurlu = len(t.qiymet.toplu(hazir))
    return netice


def sagirdler(t, metn, muellim=""):
    netice = Netice()
    for n, s in _setirler(metn, "sagird"):
        try:
            t.sagirdler.elave(s["Ad"], s["Soyad"], s["Sinif"],
                              s.get("Valideyn") or "", s.get("Əlaqə") or "")
        except ValueError as x:
            netice.xeta(n, x)
        else:
            netice.ugurlu += 1
    return netice


def odenisler(t, metn, muellim=""):
    """Borc siyahısının doldurulmuş faylı: «tam» yazılıbsa, bütün qalıq ödənib."""
    netice = Netice()
    for n, s in _setirler(metn, "odenis"):
        yazi = s["Ödəniş"].strip()
        if not yazi:
            continue
        try:
            mebleg = -pul_oxu(s["Qalıq"]) if yazi.lower() == "tam" else pul_oxu(yazi)
            if mebleg <= 0:
                raise ValueError(f"ödəniş düz deyil: {yazi}")
            with emeliyyat(t.conn):
                sagird = t.sagirdler.tap(int(s["Nömrə"]))
                t.maliyye.yaz(sagird.id, mebleg, "odenis", "ödəniş (siyahı)")
        except (ValueError, LookupError) as x:
            netice.xeta(n, x)
        else:
            netice.ugurlu += 1
    return netice


NOVLER = {"qiymet": qiymetler, "sagird": sagirdler, "odenis": odenisler}


def fayldan(t, nov, yol, muellim=""):
    if nov not in NOVLER:
        raise IdxalXetasi(f"idxal növü naməlumdur: {nov}")
    with open(yol, encoding="utf-8-sig", newline="") as f:
        return NOVLER[nov](t, f.read(), muellim)
