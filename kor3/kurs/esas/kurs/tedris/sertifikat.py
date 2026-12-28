"""Sertifikat: şərtlər, nömrə, HTML sənədi, yoxlanma."""
from .. import ayar
from ..baza import bir, elave, emeliyyat, nomreleyici
from ..cixis import saxla
from ..cixis.sablon import goster, stil
from ..maliyye import borc
from ..ortaq.pul import pul_yaz
from ..ortaq.tarix import bu_gun, yaz
from ..siqnal import yay
from ..tercume import _
from . import MEZUN, davamiyyet, imtahan
from .qrup import hal_deyis, telebe_tap

nomre_ver = nomreleyici("sertifikat", "BTM-{il}-{n:04d}")


def maneeler(con, telebe_id):
    """Nəyə görə vermək olmaz; boş siyahı — olar."""
    sebebler = []
    istirak = davamiyyet.faiz(con, telebe_id)
    if istirak < ayar.eded("davamiyyet.sertifikat_faizi", 75):
        sebebler.append(_("davamiyyət {faiz}%", faiz=istirak))
    netice = imtahan.netice(con, telebe_id)
    if not netice["kecdi"]:
        sebebler.append(_("imtahan: {soz}", soz=_(netice["soz"])))
    qaliq = borc.qaliq(con, telebe_id)
    if qaliq:
        sebebler.append(_("borc {mebleg}", mebleg=pul_yaz(qaliq)))
    return sebebler


def ver(con, telebe_id):
    """Şərtlər ödənirsə sənədi yazır, tələbəni məzun edir, nömrəni qaytarır."""
    sebebler = maneeler(con, telebe_id)
    if sebebler:
        raise ValueError("sertifikat verilmir: " + ", ".join(sebebler))
    telebe, netice, gun = telebe_tap(con, telebe_id), imtahan.netice(con, telebe_id), bu_gun()
    with emeliyyat(con):
        nomre = nomre_ver(con, gun)
        elave(con, "sertifikat", nomre=nomre, telebe_id=telebe_id, ad=telebe["ad"],
              fenn=telebe["fenn"], orta=netice["orta"], gun=gun)
        hal_deyis(con, telebe_id, MEZUN)
        yay("sertifikat.verildi", con, telebe_id=telebe_id, nomre=nomre)
        metn = goster("sertifikat.html", nomre=nomre, telebe=telebe, netice=netice, gun=gun, stil=stil())
        saxla(f"sertifikat-{nomre.lower()}.html", metn)
    return nomre


def yoxla_nomre(con, nomre):
    """İşəgötürən soruşanda: sənəd bizdədirsə bir sətir, yoxdursa None."""
    s = bir(con, "SELECT * FROM sertifikat WHERE nomre = ?", nomre.strip().upper())
    return s and f"{s['ad']}, {s['fenn']}, {s['orta']} bal, {yaz(s['gun'])}"
