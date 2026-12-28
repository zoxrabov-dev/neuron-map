"""Tarix: bazada ISO, insanlara gün.ay.il."""

import re
from datetime import date, datetime, timedelta

AYLAR = ("yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul",
         "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr")


def tarix_yaz(d):
    if isinstance(d, datetime):
        d = d.date()
    return d.isoformat()


def tarix_goster(d):
    if isinstance(d, str):
        d = tarix_oxu(d)
    return d.strftime("%d.%m.%Y")


def tarix_oxu(s):
    """'2026-10-05', '05.10.2026' və '05/10/2026' yazılışlarını oxuyur."""
    if isinstance(s, date):
        return s
    s = (s or "").strip()
    for qelib in ("%Y-%m-%d", "%d.%m.%Y", "%d/%m/%Y"):
        try:
            return datetime.strptime(s, qelib).date()
        except ValueError:
            continue
    raise ValueError(f"tarix düz deyil: {s!r}")


def ay_araligi(ay):
    """'2026-10' -> (2026-10-01, 2026-10-31), hər ikisi ISO mətn."""
    if not re.fullmatch(r"\d{4}-\d{2}", ay or ""):
        raise ValueError(f"ay düz deyil: {ay!r}")
    il, n = int(ay[:4]), int(ay[5:])
    bas = date(il, n, 1)
    novbeti = date(il + n // 12, n % 12 + 1, 1)
    return tarix_yaz(bas), tarix_yaz(novbeti - timedelta(days=1))


def ay_adi(ay):
    return f"{AYLAR[int(ay[5:7]) - 1]} {ay[:4]}"


def ayi(d):
    return tarix_yaz(tarix_oxu(d))[:7]


def ay_evvel(ay, say):
    """Verilən aydan `say` ay əvvəl."""
    cem = int(ay[:4]) * 12 + int(ay[5:7]) - 1 - say
    return f"{cem // 12:04d}-{cem % 12 + 1:02d}"


def tedris_ili(d):
    d = tarix_oxu(d)
    bas = d.year if d.month >= 9 else d.year - 1
    return f"{bas}/{bas + 1}"


def ders_gunudur(d):
    return tarix_oxu(d).weekday() < 5
