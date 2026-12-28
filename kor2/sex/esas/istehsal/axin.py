"""Sifarişin yolu: qaralamadan təhvilə qədər vəziyyətlər və keçidlər."""
from datetime import date

from .baza import sifaris as sifaris_baza
from .baza import tranzaksiya
from .model import KecidOlmaz, SexXetasi

QARALAMA = "qaralama"
PLANLANDI = "planlandi"
ISTEHSALDA = "istehsalda"
YOXLAMADA = "yoxlamada"
DUZELISDE = "duzelisde"
HAZIR = "hazir"
TEHVIL = "tehvil"
LEGV = "legv"

KECIDLER = {
    QARALAMA: (PLANLANDI, LEGV),
    PLANLANDI: (ISTEHSALDA, LEGV),
    ISTEHSALDA: (YOXLAMADA,),
    YOXLAMADA: (HAZIR, DUZELISDE),
    DUZELISDE: (YOXLAMADA,),
    HAZIR: (TEHVIL,),
    TEHVIL: (),
    LEGV: (),
}


class Axin:
    """Sifariş açır və onu bir vəziyyətdən o birinə keçirir."""

    def __init__(self, sex):
        self.sex = sex

    def yeni(self, mehsul_kod, say, son_tarix, musteri="", oncelik=3, gun=None):
        if self.sex.resept.mehsul(mehsul_kod).yarimfabrikat:
            raise SexXetasi(f"yarımfabrikat ayrıca sifariş olunmur: {mehsul_kod}")
        s = sifaris_baza.yarat(self.sex.conn, mehsul_kod, say, son_tarix, musteri, oncelik, gun)
        self.sex.sin.yay("sifaris.yeni", sifaris=s)
        return s

    def kec(self, kod, yeni, gun=None):
        """Keçid və ona bağlı işlər birlikdə olur: biri alınmasa, sifariş yerində qalır."""
        conn = self.sex.conn
        s = sifaris_baza.tap(conn, kod)
        if yeni not in KECIDLER[s.veziyyet]:
            raise KecidOlmaz(kod, s.veziyyet, yeni)
        with tranzaksiya(conn):
            sifaris_baza.veziyyet_yaz(conn, kod, yeni)
            self.sex.sin.yay(f"sifaris.{yeni}", sifaris=s, gun=gun or date.today())
        self.sex.sin.yay("sifaris.deyisdi", sifaris=s)
        return sifaris_baza.tap(conn, kod)
