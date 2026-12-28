"""Pul həmişə tam qəpiklə saxlanır."""

from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

ISARE = "₼"


def pul_yaz(qepik):
    """-125000 -> '-1.250,00 ₼'"""
    isare = "-" if qepik < 0 else ""
    manat, qaliq = divmod(abs(int(qepik)), 100)
    minlik = f"{manat:,}".replace(",", ".")
    return f"{isare}{minlik},{qaliq:02d} {ISARE}"


def pul_oxu(metn):
    """'12,50 ₼', '12.5', '7 AZN' -> qəpik"""
    s = str(metn).replace(ISARE, "").replace("AZN", "")
    s = s.replace(" ", "").replace(",", ".")
    try:
        manat = Decimal(s)
    except InvalidOperation:
        raise ValueError(f"məbləğ düz deyil: {metn!r}") from None
    return int((manat * 100).quantize(Decimal(1), ROUND_HALF_UP))
