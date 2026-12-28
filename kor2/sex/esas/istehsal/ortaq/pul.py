"""Pul içəridə tam qəpikdir; ekranda və faylda «1 234,50 ₼» yazılır."""
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

ISARE = "₼"


def pul_oxu(metn):
    """«1 234,50 ₼», «1.234,50», «12.5» → qəpik."""
    xam = "".join(str(metn).replace(ISARE, "").replace("AZN", "").split())
    if "," in xam:
        xam = xam.replace(".", "").replace(",", ".")
    try:
        manat = Decimal(xam)
    except InvalidOperation:
        raise ValueError(f"pul deyil: {metn!r}") from None
    return int((manat * 100).to_integral_value(ROUND_HALF_UP))


def pul_yaz(qepik, isare=ISARE):
    manat, qalan = divmod(abs(qepik), 100)
    metn = f"{manat:,}".replace(",", " ") + f",{qalan:02d}"
    if qepik < 0:
        metn = "-" + metn
    return f"{metn} {isare}" if isare else metn


def faiz(mebleg, nisbet):
    """Məbləğin faizi; yarım qəpik yuxarı yuvarlanır."""
    pay = Decimal(mebleg) * Decimal(str(nisbet)) / 100
    return int(pay.to_integral_value(ROUND_HALF_UP))
