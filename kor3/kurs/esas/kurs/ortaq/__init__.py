"""Mətn və siyahı üzərində kiçik köməkçilər."""
import re
from functools import reduce

_LATIN = str.maketrans("əıöüçşğ", "eioucsg")


def kicilt(metn):
    """Azərbaycan qaydası ilə kiçik hərf: İ → i, I → ı."""
    return metn.replace("İ", "i").replace("I", "ı").lower()


def sadele(metn):
    """Axtarış forması: kiçik hərf, işarəsiz latın, tək boşluq."""
    return " ".join(kicilt(metn or "").translate(_LATIN).split())


def acar(metn):
    """Kod və fayl adı üçün: «Şəki filialı» → «seki-filiali»."""
    return re.sub(r"[^a-z0-9]+", "-", sadele(metn)).strip("-")


def ad_duzelt(metn):
    """«əLİ  vəliyev» → «Əli Vəliyev»."""
    def soz(s):
        s = kicilt(s)
        return {"i": "İ", "ı": "I"}.get(s[0], s[0].upper()) + s[1:]
    return " ".join(soz(s) for s in metn.split())


def qisalt(metn, uzunluq):
    """Uzun mətni söz ortasından bölmədən kəsir, sonuna «…» qoyur."""
    if len(metn) <= uzunluq:
        return metn
    kesik = metn[:uzunluq - 1]
    return kesik.rsplit(" ", 1)[0].rstrip(",.") + "…"


def zencir(*fnlar):
    """Funksiyaları soldan sağa bir-birinə qoşur."""
    return lambda deyer: reduce(lambda d, fn: fn(d), fnlar, deyer)


def qrupla(siyahi, acar_fn):
    """{açar: [elementlər]} — həm açarların, həm elementlərin sırası qalır."""
    qruplar = {}
    for element in siyahi:
        qruplar.setdefault(acar_fn(element), []).append(element)
    return qruplar
