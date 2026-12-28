"""Endirimlər: hər birinin şərti bir funksiyadır, faizi ayar.json-dadır."""
from datetime import timedelta

from .. import ayar
from ..baza import tek
from ..ortaq.tarix import oxu
from ..tercume import _
from ..yoxlama import qayda

SERTLER = {}


def sert(fn):
    SERTLER[fn.__name__] = fn
    return fn


@sert
def aile(con, telebe):
    """Eyni telefonla başqa aktiv tələbə də oxuyur."""
    return tek(con, "SELECT COUNT(*) FROM telebe WHERE telefon = ? AND id != ? AND hal = 'aktiv'",
               telebe["telefon"], telebe["id"]) > 0


@sert
def erken(con, telebe):
    """Kurs başlamazdan ən azı iki həftə əvvəl yazılıb."""
    return oxu(telebe["qrup_bas"]) - oxu(telebe["qeydiyyat"]) >= timedelta(days=14)


@sert
def elaci(con, telebe):
    """Əvvəlki kursu 91 və yuxarı balla bitirib."""
    return tek(con, "SELECT COUNT(*) FROM sertifikat WHERE ad = ? AND CAST(orta AS REAL) >= 91",
               telebe["ad"]) > 0


@qayda("endirim")
def _adlar(deyer):
    adlar = [ad.strip() for ad in (deyer or "").split(",") if ad.strip()]
    for ad in adlar:
        if ad not in SERTLER:
            raise ValueError(_("belə endirim yoxdur"))
    return ",".join(adlar)


def faizi(con, telebe):
    """Tələbəyə yazılmış endirimlərin cəmi; şərti ödənməyən sayılmır, hədd keçilmir."""
    faizler = ayar.cedvel("endirimler")
    cem = sum(faizler[ad] for ad in telebe["endirim"].split(",") if ad and SERTLER[ad](con, telebe))
    return min(cem, ayar.eded("odenis.endirim_hedd", 100))
