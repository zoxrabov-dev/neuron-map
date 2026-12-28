"""Pul hər yerdə qəpiklə (tam ədəd) saxlanır; manat yalnız girişdə və çıxışda."""
import re
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

VALYUTA = "₼"


class Pul(int):
    """Əmr parametrinin növü: «120,50» → 12050."""


def qepik(deyer):
    """«12,50», «12.5 AZN», 12.5 → 1250."""
    if isinstance(deyer, str):
        deyer = re.sub(r"[^\d,.\-]", "", deyer).replace(",", ".")
    try:
        manat = Decimal(str(deyer))
    except InvalidOperation:
        raise ValueError(f"məbləğ anlaşılmadı: {deyer!r}") from None
    return Pul((manat * 100).quantize(Decimal(1), ROUND_HALF_UP))


def pul_yaz(q, isare=True):
    """12345 → «123,45 ₼», 125000 → «1 250,00 ₼»."""
    manat, qalan = divmod(abs(q), 100)
    minlikle = f"{manat:,}".replace(",", " ")
    metn = f"{'-' if q < 0 else ''}{minlikle},{qalan:02d}"
    return f"{metn} {VALYUTA}" if isare else metn


def faiz(mebleg, nece):
    """Məbləğin faizi, qəpiyə qədər yuvarlaq."""
    return int((Decimal(mebleg) * Decimal(str(nece)) / 100).quantize(Decimal(1), ROUND_HALF_UP))


def bol(mebleg, hisse):
    """Bərabər bölür; artıq qalan qəpiklər ilk hissələrə düşür."""
    esas, qalan = divmod(mebleg, hisse)
    return [esas + (1 if i < qalan else 0) for i in range(hisse)]


def nisbetle_bol(mebleg, cekiler):
    """Çəkilərə görə bölür; yuvarlamadan qalan ən böyük hissəyə əlavə olunur."""
    cemi = sum(cekiler)
    if not cemi:
        return [0] * len(cekiler)
    hisseler = [mebleg * ceki // cemi for ceki in cekiler]
    hisseler[hisseler.index(max(hisseler))] += mebleg - sum(hisseler)
    return hisseler
