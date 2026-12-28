"""Pul, tarix, telefon və sifariş kodu formatları.

Pul hər yerdə qəpiklə (tam ədəd) saxlanır, tarix yerli vaxtla mətn kimidir.
"""
import re
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

from . import config

ISO = "%Y-%m-%dT%H:%M:%S"
_clock = datetime.now


def set_clock(fn=None):
    global _clock
    _clock = fn or datetime.now


def now():
    return _clock().replace(microsecond=0)


def to_iso(moment):
    return moment.strftime(ISO)


def from_iso(text):
    return datetime.strptime(text, ISO)


def day_of(iso):
    return iso[:10]


def human_date(iso):
    return from_iso(iso).strftime("%d.%m.%Y %H:%M")


def money(qepik):
    """1240 -> "12.40", 125000 -> "1 250.00" """
    sign = "-" if qepik < 0 else ""
    whole, rest = divmod(abs(qepik), 100)
    grouped = f"{whole:,}".replace(",", " ")
    return f"{sign}{grouped}.{rest:02d}"


def money_text(qepik):
    return f"{money(qepik)} {config.get('currency.symbol')}"


def parse_money(text):
    """"25,5" və "25.50" -> 2550"""
    try:
        amount = Decimal(str(text).strip().replace(",", "."))
    except InvalidOperation:
        raise ValueError(f"məbləğ oxunmadı: {text!r}") from None
    return int((amount * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def normalize_phone(text):
    digits = re.sub(r"\D", "", text or "")
    if digits.startswith("994"):
        digits = digits[3:]
    elif digits.startswith("0"):
        digits = digits[1:]
    if len(digits) != 9:
        raise ValueError(f"telefon oxunmadı: {text!r}")
    return "+994" + digits


def order_code(order_id, created_at):
    """7, "2026-03-05T…" -> "K-260305-0007" """
    stamp = day_of(created_at).replace("-", "")[2:]
    return f"K-{stamp}-{order_id:04d}"


def id_from_code(code):
    match = re.fullmatch(r"K-(\d{6})-(\d{4,})", code.strip().upper())
    if not match:
        raise ValueError(f"kod oxunmadı: {code!r}")
    return int(match.group(2))
