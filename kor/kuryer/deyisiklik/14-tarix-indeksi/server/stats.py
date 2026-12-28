"""Günün yekunu."""
from collections import Counter

from . import config, formats, status


def average_minutes(db, day):
    """Təyinatdan çatdırılmaya qədər orta vaxt."""
    rows = db.all(
        """SELECT e.order_id, e.status, e.at
             FROM order_events e JOIN orders o ON o.id = e.order_id
            WHERE e.kind = 'order.status'
              AND e.status IN ('assigned', 'delivered')
              AND o.status = 'delivered'
              AND o.created_at BETWEEN ? AND ?
            ORDER BY e.id""",
        f"{day}T00:00:00", f"{day}T23:59:59",
    )
    started, spent = {}, []
    for row in rows:
        moment = formats.from_iso(row["at"])
        if row["status"] == status.ASSIGNED:
            started[row["order_id"]] = moment
        elif row["order_id"] in started:
            spent.append((moment - started[row["order_id"]]).total_seconds() / 60)
    return round(sum(spent) / len(spent)) if spent else None


def by_courier(orders, couriers):
    result = []
    for courier in couriers.all():
        mine = [o for o in orders if o["courier_id"] == courier["id"] and o["status"] == status.DELIVERED]
        if mine:
            result.append({
                "id": courier["id"],
                "name": courier["name"],
                "delivered": len(mine),
                "earned": sum(o["price"] for o in mine),
            })
    return sorted(result, key=lambda row: (-row["earned"], row["name"]))


def is_late(order):
    if status.is_final(order["status"]):
        end = formats.from_iso(order["updated_at"])
    else:
        end = formats.now()
    age = (end - formats.from_iso(order["created_at"])).total_seconds() / 60
    return order["status"] != status.CANCELLED and age > config.get("orders.late_after_minutes")


def day_report(service, day):
    orders = service.list_orders(day=day)
    counts = Counter(order["status"] for order in orders)
    hours = [0] * 24
    for order in orders:
        hours[int(order["created_at"][11:13])] += 1
    revenue = sum(o["price"] for o in orders if o["status"] == status.DELIVERED)
    return {
        "day": day,
        "total": len(orders),
        "by_status": dict(counts),
        "revenue": revenue,
        "average_minutes": average_minutes(service.db, day),
        "late": sum(1 for order in orders if is_late(order)),
        "by_courier": by_courier(orders, service.couriers),
        "hours": hours,
    }
