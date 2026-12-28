"""Tarix. Bazada ISO («2026-09-05»), ekranda «05.09.2026»."""
import re
from calendar import monthrange
from contextlib import contextmanager
from datetime import date, datetime, timedelta

from ..tercume import _

AYLAR = (
    "yanvar", "fevral", "mart", "aprel", "may", "iyun",
    "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr",
)
GUNLER = ("B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B")

_donmus = []


def indi():
    return _donmus[-1] if _donmus else datetime.now().replace(microsecond=0)


def bu_gun():
    return indi().date()


@contextmanager
def dondur(vaxt):
    """Blokun içində saat dayanır: keçmiş günün hesabatı və sınaq üçün."""
    if not isinstance(vaxt, datetime):
        vaxt = datetime(vaxt.year, vaxt.month, vaxt.day, 12)
    _donmus.append(vaxt)
    try:
        yield vaxt
    finally:
        _donmus.pop()


def oxu(deyer):
    """date, «2026-09-05», «05.09.2026», «5/9/2026» → date."""
    if isinstance(deyer, datetime):
        return deyer.date()
    if isinstance(deyer, date):
        return deyer
    metn = str(deyer).strip()
    if metn[:4].isdigit() and metn[4:5] == "-":
        return date.fromisoformat(metn)
    m = re.fullmatch(r"(\d{1,2})([./-])(\d{1,2})\2(\d{4})", metn)
    if not m:
        raise ValueError(f"tarix anlaşılmadı: {metn!r}")
    return date(int(m[4]), int(m[3]), int(m[1]))


def yaz(deyer):
    return oxu(deyer).strftime("%d.%m.%Y")


def uzun(deyer):
    """«5 sentyabr 2026», seçilmiş dildə."""
    gun = oxu(deyer)
    return f"{gun.day} {_(AYLAR[gun.month - 1])} {gun.year}"


def ay_acari(deyer):
    return oxu(deyer).strftime("%Y-%m")


def ay_yaz(ay):
    """«2026-09» → «sentyabr 2026»."""
    il, nomre = ay.split("-")
    return f"{_(AYLAR[int(nomre) - 1])} {il}"


def ay_elave(gun, say):
    """Tarixi `say` ay irəli (mənfidirsə, geri) çəkir."""
    il, ay = divmod(gun.year * 12 + gun.month - 1 + say, 12)
    return date(il, ay + 1, min(gun.day, monthrange(il, ay + 1)[1]))


def aylar(bas, son):
    """`bas`-dan `son`-a qədər hər ayın ilk günü."""
    ay = bas.replace(day=1)
    while ay <= son:
        yield ay
        ay = ay_elave(ay, 1)


def gunler(bas, son):
    for n in range((son - bas).days + 1):
        yield bas + timedelta(days=n)


def deqiqe(saat):
    """«18:30» → 1110."""
    s, _ayir, d = saat.partition(":")
    return int(s) * 60 + int(d)
