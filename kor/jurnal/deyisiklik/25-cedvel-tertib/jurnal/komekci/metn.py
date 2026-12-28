"""Mətn köməkçiləri: Azərbaycan hərfləri, fayl adı üçün açar, cədvəl."""

import re

_KICIK = str.maketrans({"I": "ı", "İ": "i"})
_BOYUK = str.maketrans({"i": "İ", "ı": "I"})
_LATIN = str.maketrans("əöüğışçƏÖÜĞIİŞÇ", "eougiscEOUGIISC")


def kicilt(s):
    return (s or "").translate(_KICIK).lower()


def boyut(s):
    return (s or "").translate(_BOYUK).upper()


def ad_duzelt(s):
    """'  əLİyev-məmmədli ' -> 'Əliyev-Məmmədli'"""
    s = " ".join((s or "").split())
    hisseler = re.split(r"([ \-])", s)
    return "".join(boyut(h[:1]) + kicilt(h[1:]) for h in hisseler)


def sinif_duzelt(s):
    """'9 a', '9A', '9-a' -> '9-A'"""
    uygun = re.fullmatch(r"\s*(\d{1,2})\s*-?\s*(\w)\s*", s or "")
    if not uygun or not 1 <= int(uygun[1]) <= 11:
        raise ValueError(f"sinif düz yazılmayıb: {s!r}")
    return f"{int(uygun[1])}-{boyut(uygun[2])}"


def latin(s):
    return (s or "").translate(_LATIN)


def acar(s):
    """Fayl adı və ünvan üçün yalnız kiçik latın hərfi, rəqəm və tire."""
    s = latin(kicilt(s))
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def kes(s, uzunluq):
    if len(s) <= uzunluq:
        return s
    return s[:uzunluq - 1].rstrip() + "…"


def cedvel(basliqlar, setirler):
    """Sadə mətn cədvəli: sütunlar ən uzun xanaya görə düzülür."""
    hamisi = [[str(x) for x in setir] for setir in (basliqlar, *setirler)]
    enler = [max(map(len, sutun)) for sutun in zip(*hamisi)]

    def duz(setir):
        return "  ".join(x.ljust(en) for x, en in zip(setir, enler)).rstrip()

    basliq, *qalan = map(duz, hamisi)
    return "\n".join([basliq, "  ".join("-" * en for en in enler), *qalan])
