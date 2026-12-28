"""HTML səhifələr: məlumatı yığır, şablona verir."""
import re
from operator import itemgetter

from .. import ayar, tercume
from ..baza import hamisi
from ..maliyye import maas
from ..maliyye.borc import borclular, qaliq
from ..ortaq import qrupla
from ..ortaq.tarix import ay_yaz, bu_gun, indi
from ..tedris import cedvel, davamiyyet, imtahan
from ..tedris.qrup import qrup_tap, telebe_tap
from ..tercume import _
from .sablon import goster, stil


def _sehife(sablon_adi, basliq, **mezmun):
    """Şablonu ümumi çərçivəyə qoyur."""
    govde = goster(sablon_adi, **mezmun)
    return goster("esas.html", basliq=basliq, govde=govde, stil=stil(), dil=tercume.dil(),
                  vaxt=f"{indi():%d.%m.%Y %H:%M}")


def borc_sehifesi(con, gun=None):
    siyahi = borclular(con, gun)
    cemi = sum(b["borc"] + b["cerime"] for b in siyahi)
    return _sehife("borc.html", _("Borclular"), siyahi=siyahi, cemi=cemi)


def kassa_sehifesi(con, gun=None):
    """Bir günün ödənişləri və üsullara görə cəmi."""
    gun = gun or bu_gun()
    setirler = hamisi(con, """
        SELECT o.qebz, o.mebleg, o.usul, t.ad FROM odenis o LEFT JOIN telebe t ON t.id = o.telebe_id
        WHERE o.gun = ? ORDER BY o.id""", gun)
    usullar = [
        {"ad": usul, "cem": sum(s["mebleg"] for s in hisse)}
        for usul, hisse in sorted(qrupla(setirler, itemgetter("usul")).items())
    ]
    return _sehife("kassa.html", _("Kassa"), gun=gun, setirler=setirler, usullar=usullar,
                   cemi=sum(u["cem"] for u in usullar))


def cedvel_sehifesi(con, gun=None):
    return _sehife("cedvel.html", _("Dərs cədvəli"), hefte=cedvel.hefte(con, gun or bu_gun()))


def jurnal_sehifesi(con, qrup_kod, ay):
    """Çap üçün davamiyyət vərəqi."""
    qrup = qrup_tap(con, qrup_kod)
    return _sehife("jurnal.html", f"{qrup['fenn']}, {ay_yaz(ay)}",
                   qrup=qrup, vereq=davamiyyet.vereq(con, qrup["kod"], ay))


def maas_sehifesi(con, ay):
    setirler = maas.vereq(con, ay)
    return _sehife("maas.html", _("Maaş vərəqi"), ay=ay, setirler=setirler,
                   cemi=sum(s["net"] for s in setirler))


_QAYDA = re.compile(r"\.([\w-]+)\s*\{([^}]*)\}")


def stil_yerlesdir(metn):
    """E-poçt üçün: sinfin üslubu birbaşa elementə yazılır (poçt proqramları <style> oxumur)."""
    uslublar = {ad: " ".join(govde.split()) for ad, govde in _QAYDA.findall(stil())}

    def deyisdir(m):
        uslub = " ".join(uslublar[ad] for ad in m[1].split() if ad in uslublar)
        return f'style="{uslub}"' if uslub else m[0]
    return re.sub(r'class="([^"]*)"', deyisdir, metn)


def mektub(con, telebe_id):
    """Valideynə aylıq məktub, tələbənin dilində."""
    telebe = telebe_tap(con, telebe_id)
    with tercume.dilde(telebe["dil"]):
        return stil_yerlesdir(goster(
            "mektub.html", telebe=telebe, istirak=davamiyyet.faiz(con, telebe_id),
            netice=imtahan.netice(con, telebe_id), borc=qaliq(con, telebe_id),
            merkez=ayar.bolme("merkez")))
