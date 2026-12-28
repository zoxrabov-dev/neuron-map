"""Qiymət hesabatları: sinif cədvəli, reytinq, fənn xülasəsi."""

from jurnal.hesabat.reyestr import hesabat
from jurnal.komekci.metn import sinif_duzelt
from jurnal.komekci.tarix import ay_araligi, ayi, tarix_goster
from jurnal.sabitler import BOS, FENNLER


@hesabat("sinif-cedveli", "Sinif cədvəli", lazim=("sinif",))
def sinif_cedveli(t, sinif, ay=None):
    """Hər şagirdin bütün fənlər üzrə ortası; qiyməti olmayan fənn boş görünür."""
    sagirdler = t.sagirdler.sinif_uzre(sinif)
    var = {f for s in sagirdler for f in t.orta.fennler(s.id)}
    fennler = [kod for kod in FENNLER if kod in var]
    setirler = []
    for s in sagirdler:
        ballar = t.orta.fennler(s.id)
        for fenn in fennler:
            ballar.setdefault(fenn, 0)
        setir = {fenn: bal or BOS for fenn, bal in ballar.items()}
        setir["sagird"] = s.tam_ad
        setir["orta"] = t.orta.umumi(s.id)
        setirler.append(setir)
    sutunlar = {"sagird": "Şagird"}
    sutunlar.update((f, FENNLER[f]) for f in fennler)
    sutunlar["orta"] = "Orta"
    return sutunlar, setirler


@hesabat("reytinq", "Reytinq",
         {"yer": "Yer", "sagird": "Şagird", "sinif": "Sinif", "orta": "Orta"})
def reytinq(t, sinif=None, ay=None):
    """Bərabər bal eyni yeri tutur, növbəti yer atlanır: 1, 1, 3."""
    sagirdler = t.sagirdler.sinif_uzre(sinif) if sinif else t.sagirdler.hamisi()
    ballar = [(t.orta.umumi(s.id), s) for s in sagirdler]
    ballar.sort(key=lambda cut: -cut[0])
    setirler, yer, evvelki = [], 0, None
    for n, (bal, s) in enumerate(ballar, 1):
        if bal != evvelki:
            yer, evvelki = n, bal
        setirler.append({"yer": yer, "sagird": s.tam_ad, "sinif": s.sinif, "orta": bal})
    return setirler


@hesabat("asagi-ballar", "Aşağı ballar",
         {"tarix": "Tarix", "sagird": "Şagird", "fenn": "Fənn", "bal": "Bal"},
         lazim=("sinif",))
def asagi_ballar(t, sinif, ay=None):
    """Ay ərzində keçid balından aşağı yazılan qiymətlər, tarix sırası ilə."""
    hedd = t.ayar.al("orta.kecid", 51)
    aralig = ay_araligi(ay or ayi(t.bu_gun()))
    return [
        {"tarix": tarix_goster(q["tarix"]), "sagird": q["tam_ad"],
         "fenn": FENNLER[q["fenn"]], "bal": q["bal"]}
        for q in t.qiymet_anbari.sinif_uzre(sinif_duzelt(sinif), aralig)
        if q["bal"] < hedd
    ]


@hesabat("fenn-xulase", "Fənn xülasəsi",
         {"fenn": "Fənn", "sagird_sayi": "Şagird", "say": "Qiymət",
          "orta": "Orta", "en_asagi": "Ən aşağı", "tarix": "Hesablanıb"})
def fenn_xulase(t, sinif=None, ay=None):
    """Gecə hazırlanan xülasədən oxuyur, ona görə böyük məktəbdə də tezdir."""
    sql = ("SELECT x.fenn, COUNT(*) AS sagird_sayi, SUM(x.say) AS say, "
           "ROUND(AVG(x.orta), 1) AS orta, MIN(x.orta) AS en_asagi, "
           "MAX(x.tarix) AS tarix "
           "FROM xulase x JOIN sagird s ON s.id = x.sagird_id WHERE s.aktiv = 1")
    deyerler = ()
    if sinif:
        sql += " AND s.sinif = ?"
        deyerler = (sinif_duzelt(sinif),)
    setirler = []
    for s in t.conn.execute(sql + " GROUP BY x.fenn ORDER BY orta DESC", deyerler):
        setir = dict(s)
        setir["fenn"] = FENNLER[setir["fenn"]]
        setir["tarix"] = tarix_goster(setir["tarix"])
        setirler.append(setir)
    return setirler
