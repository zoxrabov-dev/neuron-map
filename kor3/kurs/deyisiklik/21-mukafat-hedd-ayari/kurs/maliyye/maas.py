"""Müəllim maaşı: keçirilən saatlar, staj, davamiyyət mükafatı, vergi."""
from operator import itemgetter

from .. import ayar
from ..baza import bir, hamisi, tek
from ..ortaq.pul import faiz, nisbetle_bol
from ..ortaq.tarix import ay_acari, oxu
from ..siqnal import dinle


@dinle("ders.kecdi")
def saat_yaz(con, h):
    con.execute("INSERT OR REPLACE INTO ders_saat (ders_id, muellim_id, ay, deqiqe) VALUES (?, ?, ?, ?)",
                (h["ders_id"], h["muellim_id"], ay_acari(h["gun"]), h["muddet"]))


def _staj(ise_baslama, ay):
    """Tam işlənmiş hər il üçün faiz, həddə qədər."""
    bas, il, nomre = oxu(ise_baslama), *map(int, ay.split("-"))
    tam_il = il - bas.year - (nomre < bas.month)
    return min(max(tam_il, 0) * ayar.eded("maas.staj_faizi"), ayar.eded("maas.staj_hedd"))


def _mukafat(con, muellim_id, ay):
    """Qruplarında davamiyyət yüksək olanda əlavə faiz."""
    istirak = tek(con, """
        SELECT 100.0 * SUM(v.hal IN ('var', 'gec')) / COUNT(*)
        FROM davamiyyet v JOIN ders d ON d.id = v.ders_id
        WHERE d.muellim_id = ? AND substr(d.gun, 1, 7) = ?""", muellim_id, ay)
    if istirak is None or istirak < ayar.eded("maas.davamiyyet_hedd"):
        return 0
    return ayar.eded("maas.mukafat_faizi")


def hesabla(con, muellim_id, ay):
    """Bir müəllimin aylıq hesabı, məbləğlər qəpiklə."""
    muellim = bir(con, "SELECT * FROM muellim WHERE id = ?", muellim_id)
    if muellim is None:
        raise LookupError(f"müəllim tapılmadı: {muellim_id}")
    deqiqe = tek(con, "SELECT COALESCE(SUM(deqiqe), 0) FROM ders_saat WHERE muellim_id = ? AND ay = ?",
                 muellim_id, ay)
    esas = round(muellim["saat_qiymeti"] * deqiqe / 60)
    staj = faiz(esas, _staj(muellim["ise_baslama"], ay))
    mukafat = faiz(esas, _mukafat(con, muellim_id, ay))
    vergi = faiz(esas + staj + mukafat, ayar.eded("maas.vergi"))
    return {
        "id": muellim_id, "ad": muellim["ad"], "deqiqe": deqiqe, "esas": esas, "staj": staj,
        "mukafat": mukafat, "vergi": vergi, "net": esas + staj + mukafat - vergi,
    }


def vereq(con, ay):
    """Ay ərzində dərs keçən bütün müəllimlər, ad sırası ilə."""
    idler = [s["muellim_id"] for s in hamisi(con, "SELECT DISTINCT muellim_id FROM ders_saat WHERE ay = ?", ay)]
    return sorted((hesabla(con, i, ay) for i in idler), key=itemgetter("ad"))


def fond_bol(con, ay, mebleg):
    """Rəhbərin ayırdığı fondu müəllimlər arasında saatlarına görə bölür: {ad: məbləğ}."""
    setirler = vereq(con, ay)
    return dict(zip((s["ad"] for s in setirler), nisbetle_bol(mebleg, [s["deqiqe"] for s in setirler])))
