"""Fəaliyyət jurnalı: hər hadisə bir sətir; günün yekunu da buradan sayılır."""
import json

from .baza import elave, hamisi, tek
from .ortaq.tarix import indi
from .siqnal import dinle


@dinle("*", sira=99)
def yaz(con, h):
    melumat = {acar: deyer for acar, deyer in h.items() if acar != "hadise"}
    elave(con, "jurnal", vaxt=indi(), hadise=h["hadise"],
          melumat=json.dumps(melumat, ensure_ascii=False, default=str))


def son(con, say=10):
    """Son yazılar, təzəsi əvvəldə: «2026-09-01 12:00 telebe.elave telebe_id=1 qrup=ing-1»."""
    setirler = []
    for s in hamisi(con, "SELECT * FROM jurnal ORDER BY id DESC LIMIT ?", say):
        saheler = " ".join(f"{acar}={deyer}" for acar, deyer in json.loads(s["melumat"]).items())
        setirler.append(f"{s['vaxt']} {s['hadise']} {saheler}")
    return setirler


def gunun_yekunu(con, gun):
    """Bir gündə nə olub: yeni tələbə, keçirilən dərs, ödəniş sayı və məbləği."""
    say = {
        s["hadise"]: s["say"]
        for s in hamisi(con, """
            SELECT hadise, COUNT(*) AS say FROM jurnal
            WHERE substr(vaxt, 1, 10) = ? GROUP BY hadise""", gun)
    }
    mebleg = tek(con, """
        SELECT COALESCE(SUM(json_extract(melumat, '$.mebleg')), 0) FROM jurnal
        WHERE hadise = 'odenis.qebul' AND substr(vaxt, 1, 10) = ?""", gun)
    return {
        "telebe": say.get("telebe.elave", 0),
        "ders": say.get("ders.kecdi", 0),
        "odenis": say.get("odenis.qebul", 0),
        "mebleg": mebleg,
    }
