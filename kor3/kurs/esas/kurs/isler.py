"""Gündəlik işlər: vaxtı kurs.ini-də, sonuncu icrası bazada saxlanır."""
import re
import shutil
from datetime import timedelta

from . import ayar, bildiris
from .baza import hamisi, tek
from .cixis import qovluq
from .emr import icra
from .jurnal import gunun_yekunu
from .maliyye.borc import borclular
from .ortaq.pul import pul_yaz
from .ortaq.tarix import indi, oxu, yaz

ISLER = {}

_HESABAT = re.compile(r"[a-z]+-(\d{4}-\d{2}-\d{2})\.html")


def planli(fn):
    """Funksiyanı gündəlik iş kimi qeyd edir."""
    ISLER[fn.__name__] = fn
    return fn


def islet(con, vaxt=None):
    """Vaxtı çatmış və bu gün hələ görülməmiş işləri icra edir: {ad: nəticə}."""
    vaxt = vaxt or indi()
    saatlar, neticeler = ayar.bolme("isler"), {}
    for ad, fn in ISLER.items():
        saat = saatlar.get(ad)
        if not saat or f"{vaxt:%H:%M}" < saat:
            continue
        gun = vaxt.date()
        if tek(con, "SELECT son FROM is_qeydi WHERE ad = ?", ad) == gun.isoformat():
            continue
        neticeler[ad] = fn(con, gun)
        con.execute("INSERT OR REPLACE INTO is_qeydi (ad, son) VALUES (?, ?)", (ad, gun.isoformat()))
    return neticeler


@planli
def borc_xatirlat(con, gun):
    """Borclulara SMS; güzəşt günləri bitməyənə yazılmır."""
    siyahi = [b for b in borclular(con, gun) if b["gecikme"] > ayar.eded("odenis.guzest_gun")]
    for borclu in siyahi:
        bildiris.borc_sms(con, borclu)
    return len(siyahi)


@planli
def sabah_dersi(con, gun):
    """Sabah dərsi olan tələbələrə xatırlatma."""
    setirler = hamisi(con, """
        SELECT t.id, d.bas FROM ders d JOIN telebe t ON t.qrup_id = d.qrup_id
        WHERE d.gun = ? AND d.hal = 'plan' AND t.hal = 'aktiv' ORDER BY d.bas, t.id""", gun + timedelta(days=1))
    for s in setirler:
        bildiris.ders_sms(con, s["id"], s["bas"])
    return len(setirler)


@planli
def davamiyyet_yoxla(con, gun):
    """Son 30 gündə çox dərs buraxanlar — menecerin zəng siyahısı."""
    return hamisi(con, """
        SELECT t.ad, t.telefon, COUNT(*) AS say
        FROM davamiyyet v JOIN ders d ON d.id = v.ders_id JOIN telebe t ON t.id = v.telebe_id
        WHERE v.hal = 'yox' AND t.hal = 'aktiv' AND d.gun > ?
        GROUP BY t.id HAVING COUNT(*) >= ? ORDER BY say DESC, t.ad""",
        gun - timedelta(days=30), ayar.eded("davamiyyet.xeberdarliq", 3))


@planli
def gunun_sonu(con, gun):
    """Axşam səhifələrini hazırlayır, bir sətirlik yekun qaytarır."""
    for setir in filter(None, map(str.strip, ayar.al("axsam.emrler").split(";"))):
        icra(con, setir)
    y = gunun_yekunu(con, gun)
    return (f"{yaz(gun)}: yeni tələbə {y['telebe']}, dərs {y['ders']}, "
            f"ödəniş {y['odenis']} ({pul_yaz(y['mebleg'])})")


@planli
def sened_arxiv(con, gun):
    """Köhnə hesabatları arxivin ay qovluğuna yığır; sertifikatlara toxunmur."""
    hedd, kocen = gun - timedelta(days=ayar.eded("qovluq.arxiv_gun", 30)), 0
    for yol in sorted(qovluq().glob("*.html")):
        m = _HESABAT.fullmatch(yol.name)
        if m and oxu(m[1]) < hedd:
            hedef = qovluq("arxiv") / m[1][:7]
            hedef.mkdir(exist_ok=True)
            shutil.move(yol, hedef / yol.name)
            kocen += 1
    return kocen
