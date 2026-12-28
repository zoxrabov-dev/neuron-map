"""Tarix və saat. Ekranda 27.12.2026, bazada 2026-12-27."""
from datetime import date, datetime, timedelta

GUN_YAZILISI = "%d.%m.%Y"
GUN_DEQ = 24 * 60


def tarix_oxu(metn):
    """Hər iki yazılışı qəbul edir."""
    if isinstance(metn, date):
        return metn
    for yazilis in (GUN_YAZILISI, "%Y-%m-%d"):
        try:
            return datetime.strptime(metn.strip(), yazilis).date()
        except ValueError:
            continue
    raise ValueError(f"tarix deyil: {metn!r} (gün.ay.il gözlənir)")


def tarix_yaz(gun):
    return gun.strftime(GUN_YAZILISI)


def hefte_basi(gun):
    """Həmin həftənin bazar ertəsi."""
    return gun - timedelta(days=gun.weekday())


def gunler(bas, say):
    for i in range(say):
        yield bas + timedelta(days=i)


def deqiqe(saat):
    """«08:30» → 510."""
    s, d = saat.split(":")
    return int(s) * 60 + int(d)


def muddet_yaz(deq):
    """450 → «7 saat 30 dəq»."""
    saat, qalan = divmod(int(deq), 60)
    hisseler = []
    if saat:
        hisseler.append(f"{saat} saat")
    if qalan or not saat:
        hisseler.append(f"{qalan} dəq")
    return " ".join(hisseler)
