"""Müəllim, qrup və tələbə."""
import re

from .. import ayar
from ..baza import bir, deyis, elave, emeliyyat, hamisi, tek
from ..ortaq import acar, sadele
from ..ortaq.tarix import bu_gun, oxu
from ..siqnal import yay
from ..yoxlama import yoxla
from . import AKTIV


class QrupDolu(ValueError):
    """Otaqda boş yer qalmayıb."""


def muellim_elave(con, ad, saat_qiymeti, ise_baslama=None):
    melumat = yoxla("muellim", {
        "ad": ad,
        "saat_qiymeti": saat_qiymeti,
        "ise_baslama": ise_baslama or bu_gun(),
    })
    return elave(con, "muellim", **melumat)


def qrup_yarat(con, kod, fenn, muellim_id, otaq, ayliq, bas, son):
    """Yeni qrup. `ayliq` — bir ayın haqqı, qəpiklə."""
    if otaq not in ayar.cedvel("otaqlar"):
        raise ValueError(f"belə otaq yoxdur: {otaq}")
    bas, son = oxu(bas), oxu(son)
    if son <= bas:
        raise ValueError("kursun sonu başlanğıcından əvvəldir")
    return elave(con, "qrup", kod=acar(kod), fenn=fenn, muellim_id=muellim_id,
                 otaq=otaq, ayliq=ayliq, bas=bas, son=son)


def qrup_tap(con, kod):
    qrup = bir(con, "SELECT * FROM qrup WHERE kod = ?", acar(kod))
    if qrup is None:
        raise LookupError(f"qrup tapılmadı: {kod}")
    return qrup


def telebe_tap(con, telebe_id):
    """Tələbə qrupunun məlumatı ilə birlikdə."""
    telebe = bir(con, """
        SELECT t.*, q.kod AS qrup, q.fenn, q.ayliq, q.bas AS qrup_bas, q.son AS qrup_son
        FROM telebe t JOIN qrup q ON q.id = t.qrup_id WHERE t.id = ?""", telebe_id)
    if telebe is None:
        raise LookupError(f"tələbə tapılmadı: {telebe_id}")
    return telebe


def bos_yer(con, qrup):
    dolu = tek(con, "SELECT COUNT(*) FROM telebe WHERE qrup_id = ? AND hal = ?", qrup["id"], AKTIV)
    return ayar.cedvel("otaqlar")[qrup["otaq"]] - dolu


def _yer_yoxla(con, qrup):
    if bos_yer(con, qrup) <= 0:
        raise QrupDolu(f"{qrup['kod']} qrupunda yer yoxdur")


def telebe_elave(con, qrup_kod, **melumat):
    """Məlumatı yoxlayıb tələbəni yazır, nömrəsini qaytarır."""
    qrup = qrup_tap(con, qrup_kod)
    temiz = yoxla("telebe", melumat)
    _yer_yoxla(con, qrup)
    with emeliyyat(con):
        telebe_id = elave(con, "telebe", qrup_id=qrup["id"], axtaris=sadele(temiz["ad"]),
                          qeydiyyat=bu_gun(), **temiz)
        yay("telebe.elave", con, telebe_id=telebe_id, qrup=qrup["kod"])
    return telebe_id


def telebeler(con, qrup_kod):
    """Qrupun aktiv tələbələri, əlifba sırası ilə."""
    return hamisi(con, """
        SELECT t.* FROM telebe t JOIN qrup q ON q.id = t.qrup_id
        WHERE q.kod = ? AND t.hal = ? ORDER BY t.axtaris, t.id""", acar(qrup_kod), AKTIV)


def telebe_kocur(con, telebe_id, yeni_kod):
    """Tələbəni başqa qrupa keçirir."""
    yeni = qrup_tap(con, yeni_kod)
    kohne = telebe_tap(con, telebe_id)["qrup"]
    _yer_yoxla(con, yeni)
    with emeliyyat(con):
        deyis(con, "telebe", telebe_id, qrup_id=yeni["id"])
        yay("telebe.kocdu", con, telebe_id=telebe_id, kohne=kohne, qrup=yeni["kod"])


def hal_deyis(con, telebe_id, hal):
    with emeliyyat(con):
        deyis(con, "telebe", telebe_id, hal=hal)
        yay("telebe.hal", con, telebe_id=telebe_id, hal=hal)


def telebe_sil(con, telebe_id):
    """Səhv yazılmış tələbəni siyahıdan çıxarır."""
    telebe_tap(con, telebe_id)
    con.execute("DELETE FROM telebe WHERE id = ?", (telebe_id,))


def axtar(con, soz, qrup_kod=None):
    """Ad (hərf fərqi olmadan) və ya telefonun bir hissəsi ilə; istəsən, yalnız bir qrupda."""
    reqemler = re.sub(r"\D", "", soz).lstrip("0")
    if len(reqemler) >= 4:
        sert, deyer = "t.telefon LIKE ?", f"%{reqemler}%"
    else:
        sert, deyer = "t.axtaris LIKE ?", f"%{sadele(soz)}%"
    deyerler = [deyer]
    if qrup_kod:
        sert += " AND q.kod = ?"
        deyerler.append(acar(qrup_kod))
    return hamisi(con, f"""
        SELECT t.id, t.ad, t.telefon, t.hal, q.kod AS qrup
        FROM telebe t JOIN qrup q ON q.id = t.qrup_id
        WHERE {sert} ORDER BY t.axtaris""", *deyerler)
