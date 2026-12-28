"""Maya hesabı. Hər xərc ayrıca qaydadır və adı ilə qeydiyyatdan keçir."""
from collections import namedtuple

from ..baza import sifaris as sifaris_baza

Setir = namedtuple("Setir", "ad basliq mebleg")

_QAYDALAR = {}


def qayda(ad, basliq):
    """Funksiya Hesab alır, qəpiklə məbləğ qaytarır; mənfi məbləğ xərci azaldır."""

    def bezek(funk):
        _QAYDALAR[ad] = (basliq, funk)
        return funk

    return bezek


class Hesab:
    """Bir sifarişin hesabı: qaydalar bir-bir sətir əlavə edir."""

    def __init__(self, sex, sifaris):
        self.sex = sex
        self.sifaris = sifaris
        self.setirler = []

    @property
    def cemi(self):
        return sum(s.mebleg for s in self.setirler)

    @property
    def bir_ededi(self):
        return round(self.cemi / self.sifaris.say)


def adlar():
    return list(_QAYDALAR)


def hesabla(sex, kod):
    hesab = Hesab(sex, sifaris_baza.tap(sex.conn, kod))
    sonulu = sex.ayar.al("maya.sonulu")
    for ad, (basliq, funk) in _QAYDALAR.items():
        if ad not in sonulu:
            hesab.setirler.append(Setir(ad, basliq, funk(hesab)))
    return hesab


from . import elave, material  # noqa: E402,F401
