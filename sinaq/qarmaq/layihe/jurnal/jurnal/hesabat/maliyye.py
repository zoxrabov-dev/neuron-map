"""Maliyyə və müəllim fəallığı hesabatları."""

from jurnal.hesabat.reyestr import hesabat
from jurnal.komekci.metn import sinif_duzelt
from jurnal.komekci.pul import pul_yaz
from jurnal.komekci.tarix import ay_araligi, ayi

MENBELER = {
    "gecikme": "Gecikmə",
    "qayib": "Qayıb",
    "ust_bal": "Yüksək bal",
    "ela_davamiyyet": "Əla davamiyyət",
    "odenis": "Ödəniş",
}


@hesabat("borclar", "Borc siyahısı",
         {"nomre": "Nömrə", "sagird": "Şagird", "sinif": "Sinif",
          "qaliq": "Qalıq", "odenis": "Ödəniş"})
def borclar(t, sinif=None, ay=None):
    """Mühasib bu faylı CSV kimi götürür, «Ödəniş» sütununu doldurub qaytarır."""
    sql = ("SELECT s.id AS nomre, s.soyad || ' ' || s.ad AS sagird, s.sinif, q.qaliq "
           "FROM qaliqlar q JOIN sagird s ON s.id = q.sagird_id "
           "WHERE q.qaliq < 0 AND s.aktiv = 1")
    deyerler = ()
    if sinif:
        sql += " AND s.sinif = ?"
        deyerler = (sinif_duzelt(sinif),)
    setirler = []
    for s in t.conn.execute(sql + " ORDER BY q.qaliq, s.soyad", deyerler):
        setirler.append({**dict(s), "qaliq": pul_yaz(s["qaliq"]), "odenis": ""})
    return setirler


@hesabat("hereket", "Hesab hərəkəti",
         {"menbe": "Mənbə", "say": "Say", "mebleg": "Məbləğ"})
def hereket(t, sinif=None, ay=None):
    """Ay ərzində hansı səbəbdən nə qədər yazılıb."""
    sql = ("SELECT h.menbe, COUNT(*) AS say, SUM(h.mebleg) AS mebleg "
           "FROM hesab h JOIN sagird s ON s.id = h.sagird_id "
           "WHERE h.tarix BETWEEN ? AND ?")
    deyerler = [*ay_araligi(ay or ayi(t.bu_gun()))]
    if sinif:
        sql += " AND s.sinif = ?"
        deyerler.append(sinif_duzelt(sinif))
    setirler, cem = [], 0
    for s in t.conn.execute(sql + " GROUP BY h.menbe ORDER BY h.menbe", deyerler):
        cem += s["mebleg"]
        setirler.append({"menbe": MENBELER.get(s["menbe"], s["menbe"]),
                         "say": s["say"], "mebleg": pul_yaz(s["mebleg"])})
    if setirler:
        setirler.append({"menbe": "Cəmi", "say": sum(x["say"] for x in setirler),
                         "mebleg": pul_yaz(cem)})
    return setirler


@hesabat("muellim-fealligi", "Müəllim fəallığı",
         {"muellim": "Müəllim", "yazilan": "Yazılan", "duzelen": "Düzələn",
          "legv": "Ləğv"})
def muellim_fealligi(t, sinif=None, ay=None):
    """Hadisə izindən: kim neçə qiymət yazıb, düzəldib, ləğv edib."""
    bas, son = ay_araligi(ay or ayi(t.bu_gun()))
    setirler = t.conn.execute(
        """
        SELECT json_extract(melumat, '$.muellim') AS muellim,
               SUM(hadise = 'qiymet.yazildi') AS yazilan,
               SUM(hadise = 'qiymet.duzeldi') AS duzelen,
               SUM(hadise = 'qiymet.legv') AS legv
        FROM iz
        WHERE hadise LIKE 'qiymet.%' AND tarix BETWEEN ? AND ?
        GROUP BY muellim HAVING COALESCE(muellim, '') <> ''
        ORDER BY yazilan DESC, muellim
        """, (bas, son))
    return [dict(s) for s in setirler]
