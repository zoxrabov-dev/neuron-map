"""Dolayı xərclər və satış üçün mənfəət."""
from ..ortaq.pul import faiz, pul_oxu
from . import qayda


@qayda("enerji", "Enerji")
def enerji(h):
    saat = h.sex.resept.emek_deq(h.sifaris.mehsul_kod) * h.sifaris.say / 60
    return round(saat * pul_oxu(h.sex.ayar.al("maya.enerji_saat")))


@qayda("umumi_xerc", "Qaimə xərci")
def umumi_xerc(h):
    """İcarə, idarə, nəqliyyat: birbaşa xərclərdən faiz."""
    return faiz(h.cemi, h.sex.ayar.al("maya.qaime_faizi"))


@qayda("zay_payi", "Zayın payı")
def zay_payi(h):
    """Zay çıxan ədədlərin xərci qalanların üstünə düşür."""
    return round(h.cemi * h.sifaris.qeyd.get("zay", 0) / h.sifaris.say)


@qayda("menfeet", "Mənfəət")
def menfeet(h):
    return faiz(h.cemi, h.sex.ayar.al("maya.menfeet_faizi"))
