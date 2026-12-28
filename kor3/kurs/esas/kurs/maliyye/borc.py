"""Vaxtı keçmiş borc və cərimə."""
from .. import ayar
from ..baza import hamisi, tek
from ..ortaq.pul import faiz
from ..ortaq.tarix import bu_gun, oxu


def qaliq(con, telebe_id, gun=None):
    """Son tarixi keçmiş, ödənilməmiş məbləğ (cəriməsiz)."""
    return tek(con, "SELECT COALESCE(SUM(qaliq), 0) FROM v_qaliq WHERE telebe_id = ? AND son_tarix < ?",
               telebe_id, gun or bu_gun())


def cerime(mebleg, gecikme):
    """Güzəşt günlərindən sonra başlanan hər həftəyə faiz; ümumi hədd var."""
    artiq = gecikme - ayar.eded("odenis.guzest_gun")
    if artiq <= 0:
        return 0
    heftelik = ayar.eded("odenis.cerime_faiz")
    hefte = (artiq + 6) // 7
    return faiz(mebleg, min(hefte * heftelik, ayar.eded("odenis.cerime_hedd", 100)))


def borclular(con, gun=None):
    """Borcu olanlar, çox borclu əvvəldə: id, ad, telefon, qrup, borc, gecikme, cerime."""
    gun = gun or bu_gun()
    siyahi = []
    for telebe in hamisi(con, """
            SELECT t.id, t.ad, t.telefon, q.kod AS qrup
            FROM telebe t JOIN qrup q ON q.id = t.qrup_id"""):
        borc = qaliq(con, telebe["id"], gun)
        if not borc:
            continue
        ilk = tek(con, "SELECT MIN(son_tarix) FROM v_qaliq WHERE telebe_id = ?", telebe["id"])
        gecikme = (gun - oxu(ilk)).days
        siyahi.append({**telebe, "borc": borc, "gecikme": gecikme, "cerime": cerime(borc, gecikme)})
    return sorted(siyahi, key=lambda b: (-b["borc"], b["ad"]))
