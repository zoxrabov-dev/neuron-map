"""Qəbz: saxlanmış qiymət hissələrindən HTML."""
import json
from html import escape
from pathlib import Path
from string import Template

from . import config, formats

TEMPLATE = Path(__file__).with_name("templates") / "receipt.html"

LABELS = {
    "base": "Çağırış",
    "distance": "Məsafə",
    "weight": "Çəki",
    "zone": "Zona",
    "night": "Gecə əlavəsi",
    "express": "Təcili",
    "discount": "Endirim",
}


def lines(order):
    """[(ad, məbləğ)] — cəmi order["price"]-ə bərabərdir"""
    result = []
    for code, amount in json.loads(order["quote"]):
        label = LABELS.get(code, code)
        if code == "distance":
            label += f" ({order['km']} km, {config.get('tariff.included_km')} km pulsuz)"
        result.append((label, amount))
    return result


def render(order):
    items = "\n".join(
        f"    <li><span>{escape(label)}</span> <b>{formats.money_text(amount)}</b></li>"
        for label, amount in lines(order)
    )
    template = Template(TEMPLATE.read_text(encoding="utf-8"))
    return template.substitute(
        code=formats.order_code(order["id"], order["created_at"]),
        date=formats.human_date(order["created_at"]),
        customer=escape(order["customer"]),
        address=escape(order["dropoff_address"]),
        lines=items,
        price=formats.money_text(order["price"]),
        cod=formats.money_text(order["cod"]),
        total=formats.money_text(order["price"] + order["cod"]),
        courier=escape(order["courier_name"] or "—"),
    )
