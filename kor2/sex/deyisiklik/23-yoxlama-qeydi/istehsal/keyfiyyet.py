"""Keyfiyyət yoxlaması: ölçülən nüsxələr, tapılan qüsurlar və qərar."""
import math
from collections import Counter
from datetime import date

from .axin import DUZELISDE, HAZIR, YOXLAMADA
from .baza import sifaris as sifaris_baza
from .baza import tranzaksiya
from .model import SexXetasi, YoxlamaNeticesi

MEYARLAR = {}


def meyar(nov):
    """Ayardakı `nov` adı ilə çağırılan yoxlama; True — nüsxə keçir."""

    def bezek(funk):
        MEYARLAR[nov] = funk
        return funk

    return bezek


@meyar("araliq")
def araliqda(deyer, az, cox):
    return az <= deyer <= cox


@meyar("en_az")
def en_az(deyer, hedd):
    return deyer >= hedd


@meyar("olmaz")
def siyahida_yox(deyer, siyahi):
    return not set(deyer) & set(siyahi)


def nusxe_sayi(say):
    """Ona qədər hamısı yoxlanır, sonra hər beşdən biri, amma ondan az yox."""
    return say if say <= 10 else max(10, math.ceil(say / 5))


def qusurlar(nusxe, hedler):
    """Nüsxənin keçmədiyi meyarların adları. Ölçülməyən meyar da qüsur sayılır."""
    tapilan = []
    for ad, hedd in hedler.items():
        sertler = {k: v for k, v in hedd.items() if k != "nov"}
        if ad not in nusxe or not MEYARLAR[hedd["nov"]](nusxe[ad], **sertler):
            tapilan.append(ad)
    return tapilan


def qerar(yoxlanan, zay, zay_hedd):
    """Zay faizi həddi aşmırsa «qebul», aşırsa «duzelis»."""
    return "qebul" if zay * 100 <= zay_hedd * yoxlanan else "duzelis"


def yoxla(sex, kod, nusxeler, gun=None):
    """Nüsxələri yoxlayır, nəticəni sifarişə yazır və sifarişi irəli və ya geri keçirir."""
    s = sifaris_baza.tap(sex.conn, kod)
    if s.veziyyet != YOXLAMADA:
        raise SexXetasi(f"{kod} yoxlamada deyil: {s.veziyyet}")
    lazim = nusxe_sayi(s.say)
    if len(nusxeler) < lazim:
        raise SexXetasi(f"{kod} üçün ən azı {lazim} nüsxə yoxlanmalıdır, verilən {len(nusxeler)}")

    gun = gun or date.today()
    hedler = sex.ayar.bolme("keyfiyyet").get(s.mehsul_kod, {})
    zay, sebebler = 0, Counter()
    for nusxe in nusxeler:
        tapilan = qusurlar(nusxe, hedler)
        zay += bool(tapilan)
        sebebler.update(tapilan)
    netice = qerar(len(nusxeler), zay, sex.ayar.al("keyfiyyet.zay_hedd"))

    with tranzaksiya(sex.conn):
        sex.conn.execute(
            "INSERT INTO yoxlama (sifaris_kod, tarix, yoxlanan, zay, qerar) VALUES (?, ?, ?, ?, ?)",
            (kod, gun.isoformat(), len(nusxeler), zay, netice),
        )
        yoxlama = {"gun": gun.isoformat(), "yoxlanan": len(nusxeler), "zay": zay, "sebebler": dict(sebebler)}
        sifaris_baza.qeyd_yaz(sex.conn, kod, yoxlama=yoxlama)
        sex.axin.kec(kod, HAZIR if netice == "qebul" else DUZELISDE, gun)
    return YoxlamaNeticesi(len(nusxeler), zay, dict(sebebler), netice)


def zay_faizi(sex, mehsul_kod):
    """Məhsulun bütün yoxlamaları üzrə zay faizi."""
    yoxlanan, zay = sex.conn.execute(
        """SELECT TOTAL(y.yoxlanan), TOTAL(y.zay)
             FROM yoxlama y JOIN sifaris s ON s.kod = y.sifaris_kod
            WHERE s.mehsul_kod = ?""",
        (mehsul_kod,),
    ).fetchone()
    return round(zay * 100 / yoxlanan, 1) if yoxlanan else 0.0
