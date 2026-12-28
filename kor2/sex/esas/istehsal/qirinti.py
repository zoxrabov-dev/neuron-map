"""Qırıntı: işdən qalan hissələr, yararlısının anbara qayıtması, aylıq hesab."""
from datetime import date

from .baza import sifaris as sifaris_baza
from .baza import tranzaksiya
from .ortaq.pul import faiz

YARARLI_PAYI = 50  # yararlı qırıntı öz qiymətinin bu faizi ilə qayıdır


def yaz(sex, sifaris_kod, xammal_kod, miqdar, gun=None, yararli=False):
    """Qırıntını jurnala salır, itən dəyəri qaytarır. Yararlısı ayrıca partiya olur."""
    gun = gun or date.today()
    s = sifaris_baza.tap(sex.conn, sifaris_kod)
    deyer = round(miqdar * sex.anbar.orta_qiymet(xammal_kod))
    with tranzaksiya(sex.conn):
        if yararli:
            qiymet = faiz(round(sex.anbar.orta_qiymet(xammal_kod)), YARARLI_PAYI)
            geri = round(miqdar * qiymet)
            sex.anbar.medaxil(xammal_kod, miqdar, qiymet, gun, menbe="qirinti")
            evvelki = s.qeyd.get("qirinti_geri", 0)
            sifaris_baza.qeyd_yaz(sex.conn, sifaris_kod, qirinti_geri=evvelki + geri)
            deyer -= geri
        sex.anbar.qirinti_yaz(xammal_kod, miqdar, deyer, sifaris_kod, gun)
    return deyer


def ayliq(sex, il, ay):
    """Ayın qırıntısı, ən çox itirən əvvəldə: kod, miqdar, itki (qəpik), çıxan malın faizi."""
    setirler = sex.conn.execute(
        """SELECT kod,
                  TOTAL(CASE WHEN nov = 'qirinti' THEN miqdar END) AS miqdar,
                  SUM(CASE WHEN nov = 'qirinti' THEN mebleg ELSE 0 END) AS itki,
                  TOTAL(CASE WHEN nov = 'mexaric' THEN miqdar END) AS cixan
             FROM hereket
            WHERE tarix LIKE ?
            GROUP BY kod
           HAVING TOTAL(CASE WHEN nov = 'qirinti' THEN 1 END) > 0
            ORDER BY itki DESC""",
        (f"{il}-{ay:02d}-%",),
    )
    return [
        {
            "kod": s["kod"],
            "miqdar": round(s["miqdar"], 3),
            "itki": s["itki"],
            "faiz": round(s["miqdar"] * 100 / s["cixan"], 1) if s["cixan"] else None,
        }
        for s in setirler
    ]


def normadan_artiq(sex, il, ay):
    """Qırıntısı kartdakı normal itkidən çox olan xammal."""
    return [
        s["kod"]
        for s in ayliq(sex, il, ay)
        if s["faiz"] is not None and s["faiz"] > sex.anbar.xammal(s["kod"]).itki_faizi
    ]
