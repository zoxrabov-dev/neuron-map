"""SMS növbəsi. Mətn tələbənin dilində hazırlanır, növbəni göndərən xidmət oxuyur."""
from . import ayar
from .baza import bir, deyis, elave, hamisi
from .ortaq import qisalt
from .ortaq.pul import pul_yaz
from .ortaq.tarix import bu_gun, yaz
from .siqnal import dinle
from .tercume import _, dilde, nece

UZUNLUQ = 160


def _telebe(con, telebe_id):
    return bir(con, """
        SELECT t.id, t.ad, t.telefon, t.dil, q.kod AS qrup, q.fenn
        FROM telebe t JOIN qrup q ON q.id = t.qrup_id WHERE t.id = ?""", telebe_id)


def gonder(con, telebe, nov, hazirla):
    """Növbəyə qoyur; `hazirla` tələbənin dilində çağırılır və mətni qaytarır."""
    with dilde(telebe["dil"]):
        metn = hazirla()
    return elave(con, "bildiris", telebe_id=telebe["id"], telefon=telebe["telefon"], nov=nov,
                 metn=qisalt(metn, UZUNLUQ), gun=bu_gun())


def novbe(con, nov=None):
    """Göndərilməyi gözləyənlər."""
    return hamisi(con, """
        SELECT * FROM bildiris WHERE hal = 'gozleyir' AND (? IS NULL OR nov = ?)
        ORDER BY id""", nov, nov)


def gonderildi(con, bildiris_id):
    deyis(con, "bildiris", bildiris_id, hal="gonderilib")


@dinle("telebe.elave")
def xos_geldin(con, h):
    telebe = _telebe(con, h["telebe_id"])
    ilk = bir(con, "SELECT son_tarix, mebleg FROM plan WHERE telebe_id = ? ORDER BY ay", telebe["id"])

    def metn():
        salam = _("Xoş gəldiniz, {ad}! Qrupunuz: {qrup}.", ad=telebe["ad"], qrup=telebe["qrup"])
        if not ilk:
            return salam
        return salam + " " + _("İlk ödəniş {tarix} tarixinə qədər: {mebleg}.",
                               tarix=yaz(ilk["son_tarix"]), mebleg=pul_yaz(ilk["mebleg"]))
    gonder(con, telebe, "salam", metn)


@dinle("odenis.qebul")
def odenis_sms(con, h):
    gonder(con, _telebe(con, h["telebe_id"]), "odenis", lambda: _(
        "{mebleg} ödənişinizi aldıq, təşəkkür edirik! Qəbz: {qebz}.",
        mebleg=pul_yaz(h["mebleg"]), qebz=h["qebz"]))


@dinle("davamiyyet.qayib")
def qayib_sms(con, h):
    """Hər qayıba yox, ardıcıl hədd dolanda bir dəfə."""
    if h["ardicil"] == ayar.eded("davamiyyet.xeberdarliq", 3):
        gonder(con, _telebe(con, h["telebe_id"]), "qayib",
               lambda: nece("Ardıcıl {say} dərs buraxmısınız, bizimlə əlaqə saxlayın.", h["ardicil"]))


@dinle("ders.legv")
def legv_sms(con, h):
    for telebe in hamisi(con, "SELECT id FROM telebe WHERE qrup_id = ? AND hal = 'aktiv'", h["qrup_id"]):
        gonder(con, _telebe(con, telebe["id"]), "legv", lambda: _(
            "{gun} dərsi olmayacaq, əvəzi {evez}.", gun=yaz(h["gun"]), evez=yaz(h["evez"])))


@dinle("sertifikat.verildi")
def sertifikat_sms(con, h):
    gonder(con, _telebe(con, h["telebe_id"]), "sertifikat",
           lambda: _("Təbrik edirik! Sertifikatınız hazırdır: {nomre}.", nomre=h["nomre"]))


def borc_sms(con, borclu):
    """`borclu` — borclular siyahısının bir sətri."""
    faiz = ayar.eded("odenis.cerime_faiz")
    return gonder(con, _telebe(con, borclu["id"]), "borc", lambda: _(
        "Hörmətli {ad}, borcunuz {mebleg}. Hər gecikən həftə üçün {faiz}% cərimə hesablanır.",
        ad=borclu["ad"], mebleg=pul_yaz(borclu["borc"] + borclu["cerime"]), faiz=faiz))


def ders_sms(con, telebe_id, saat):
    telebe = _telebe(con, telebe_id)
    return gonder(con, telebe, "ders", lambda: _(
        "Sabah saat {saat} dərsiniz var: {fenn}.", saat=saat, fenn=telebe["fenn"]))
