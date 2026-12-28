"""Pul həmişə tam qəpiklə saxlanır."""

ISARE = "₼"


def pul_yaz(qepik):
    """-1250 -> '-12,50 ₼'"""
    isare = "-" if qepik < 0 else ""
    manat, qaliq = divmod(abs(int(qepik)), 100)
    return f"{isare}{manat},{qaliq:02d} {ISARE}"


def pul_oxu(metn):
    """'12,50 ₼', '12.5', '7 AZN' -> qəpik"""
    s = str(metn).replace(ISARE, "").replace("AZN", "")
    s = s.replace(" ", "").replace(",", ".")
    try:
        return int(float(s) * 100)
    except ValueError:
        raise ValueError(f"məbləğ düz deyil: {metn!r}") from None
