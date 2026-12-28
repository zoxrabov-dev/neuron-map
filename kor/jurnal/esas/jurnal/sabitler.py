"""Bütün modulların işlətdiyi sabitlər."""

ISTIRAK = "i"
GECIKME = "g"
QAYIB = "q"
UZRLU = "u"

HALLAR = {
    ISTIRAK: "iştirak",
    GECIKME: "gecikmə",
    QAYIB: "qayıb",
    UZRLU: "üzrlü",
}

# qiymətin növü -> orta baldakı çəkisi
QIYMET_NOVLERI = {"cari": 1, "ksq": 2, "bsq": 4}

FENNLER = {
    "riy": "Riyaziyyat",
    "az": "Azərbaycan dili",
    "eng": "İngilis dili",
    "fiz": "Fizika",
    "kim": "Kimya",
    "tar": "Tarix",
    "inf": "İnformatika",
}

MIN_BAL = 0
MAX_BAL = 100

SMS_UZUNLUQ = 160
BOS = "—"


def fenn_kodu(metn):
    """Fənnin həm kodunu, həm də tam adını qəbul edir."""
    metn = (metn or "").strip()
    if metn in FENNLER:
        return metn
    for kod, ad in FENNLER.items():
        if ad.casefold() == metn.casefold():
            return kod
    raise ValueError(f"naməlum fənn: {metn!r}")
