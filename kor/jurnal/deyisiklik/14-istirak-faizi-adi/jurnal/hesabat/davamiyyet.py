"""Davamiyyət hesabatları."""

from jurnal.hesabat.reyestr import hesabat
from jurnal.komekci.metn import sinif_duzelt
from jurnal.komekci.tarix import ay_araligi, ayi
from jurnal.xidmet.davamiyyet import ardicil_qayib, istirak_faizi


@hesabat("davamiyyet", "Aylıq davamiyyət",
         {"sagird": "Şagird", "istirak": "İştirak", "gecikme": "Gecikmə",
          "qayib": "Qayıb", "uzrlu": "Üzrlü", "deqiqe": "Gecikmə, dəq", "faiz": "Faiz"},
         lazim=("sinif",))
def aylig(t, sinif, ay=None):
    aralig = ay_araligi(ay or ayi(t.bu_gun()))
    setirler = t.conn.execute(
        """
        SELECT s.id, s.soyad || ' ' || s.ad AS sagird,
               COALESCE(SUM(d.hal = 'i'), 0) AS istirak,
               COALESCE(SUM(d.hal = 'g'), 0) AS gecikme,
               COALESCE(SUM(d.hal = 'q'), 0) AS qayib,
               COALESCE(SUM(d.hal = 'u'), 0) AS uzrlu,
               COALESCE(SUM(d.deqiqe), 0) AS deqiqe
        FROM sagird s
        LEFT JOIN davamiyyet d ON d.sagird_id = s.id AND d.tarix BETWEEN ? AND ?
        WHERE s.sinif = ? AND s.aktiv = 1
        GROUP BY s.id ORDER BY s.soyad, s.ad
        """, (*aralig, sinif_duzelt(sinif))).fetchall()
    netice = []
    for s in setirler:
        setir = dict(s)
        setir["faiz"] = f"{istirak_faizi(t, s['id'], aralig):g}%"
        netice.append(setir)
    return netice


@hesabat("ardicil-qayib", "Ardıcıl gəlməyənlər",
         {"sagird": "Şagird", "sinif": "Sinif", "gun": "Gün", "elaqe": "Əlaqə"})
def ardicil(t, sinif=None, ay=None, gun=3):
    """Son günlərdə ən azı `gun` gün dalbadal gəlməyən şagirdlər."""
    sagirdler = t.sagirdler.sinif_uzre(sinif) if sinif else t.sagirdler.hamisi()
    netice = []
    for s in sagirdler:
        say = ardicil_qayib(t, s.id)
        if say >= int(gun):
            netice.append({"sagird": s.tam_ad, "sinif": s.sinif, "gun": say,
                           "elaqe": s.elaqe})
    netice.sort(key=lambda x: -x["gun"])
    return netice
