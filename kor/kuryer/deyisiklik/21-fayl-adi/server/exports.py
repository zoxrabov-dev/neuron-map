"""Mühasibat üçün günün CSV faylı."""
import csv
from pathlib import Path

from . import config, formats

COLUMNS = ("code", "status", "courier", "price", "cod", "paid_at", "address")


def folder(custom=None):
    path = Path(custom) if custom else config.ROOT / config.get("exports.folder")
    path.mkdir(parents=True, exist_ok=True)
    return path


def rows(orders):
    for order in reversed(orders):
        yield {
            "code": formats.order_code(order["id"], order["created_at"]),
            "status": order["status"],
            "courier": order["courier_name"] or "",
            "price": formats.money(order["price"]),
            "cod": formats.money(order["cod"]),
            "paid_at": order["updated_at"] if order["status"] == "delivered" else "",
            "address": order["dropoff_address"],
        }


def write_day(service, day, target=None):
    """Faylın yolunu qaytarır; köhnəsi əvəz olunur."""
    path = folder(target) / f"hesabat-{day}.csv"
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, COLUMNS)
        writer.writeheader()
        writer.writerows(rows(service.list_orders(day=day)))
    return path
