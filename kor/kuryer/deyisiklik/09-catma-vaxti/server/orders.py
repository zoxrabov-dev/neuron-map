"""Sifarişlər: qəbul, təyinat, hal keçidi, siyahı."""
import json

from . import config, formats, geo, status, tariff
from .router import Problem

ORDER_FIELDS = ("customer", "phone", "pickup", "dropoff")


class OrderService:
    def __init__(self, db, bus, couriers):
        self.db = db
        self.bus = bus
        self.couriers = couriers

    # --- qiymət ---

    def discount_for(self, phone):
        """Hər N-ci sifariş endirimlidir; ləğv olunan sayılmır."""
        done = self.db.value(
            "SELECT COUNT(*) FROM orders WHERE phone = ? AND status <> 'cancelled'", phone
        )
        if (done + 1) % config.get("loyalty.every"):
            return 0
        return config.get("loyalty.percent")

    def estimate(self, payload):
        pickup = self._place(payload, "pickup")
        dropoff = self._place(payload, "dropoff")
        zone = geo.zone_of(*dropoff["point"])
        if zone is None or geo.zone_of(*pickup["point"]) is None:
            raise Problem("out_of_area", field="dropoff" if zone is None else "pickup")
        weight = self._weight(payload)
        discount = 0
        if payload.get("phone"):
            discount = self.discount_for(self._phone(payload["phone"]))
        km = geo.road_km(pickup["point"], dropoff["point"])
        quote = tariff.quote(
            km, weight, zone, formats.now(),
            express=bool(payload.get("express")), discount_percent=discount,
        )
        return {"pickup": pickup, "dropoff": dropoff, "zone": zone, "km": km, "weight": weight, "quote": quote}

    # --- yazan əməliyyatlar ---

    def create(self, payload, operator=""):
        for name in ORDER_FIELDS:
            if not payload.get(name):
                raise Problem("required", field=name)
        info = self.estimate(payload)
        moment = formats.to_iso(formats.now())
        pickup, dropoff = info["pickup"], info["dropoff"]
        with self.db.transaction():
            order_id = self.db.insert(
                "orders",
                customer=payload["customer"].strip(),
                phone=self._phone(payload["phone"]),
                pickup_address=pickup["address"],
                pickup_lat=pickup["point"][0],
                pickup_lng=pickup["point"][1],
                dropoff_address=dropoff["address"],
                dropoff_lat=dropoff["point"][0],
                dropoff_lng=dropoff["point"][1],
                zone=info["zone"],
                km=round(info["km"], 2),
                weight=info["weight"],
                express=int(bool(payload.get("express"))),
                price=info["quote"].total,
                cod=self._cod(payload),
                quote=json.dumps(info["quote"].parts),
                note=payload.get("note", ""),
                created_at=moment,
                updated_at=moment,
            )
            self.bus.emit("order.created", order_id=order_id, status=status.NEW, operator=operator)
        return self.get(order_id)

    def assign(self, order_id, courier_id=None, operator=""):
        order = self.get(order_id)
        if courier_id is None:
            courier = self.couriers.pick((order["pickup_lat"], order["pickup_lng"]), order["weight"])
            if courier is None:
                raise Problem("no_courier", 409)
        else:
            courier = self.couriers.get(courier_id)
            if not self.couriers.suits(courier, order["weight"]):
                raise Problem("courier_busy", 409)
        return self.change_status(order_id, status.ASSIGNED, operator, courier_id=courier["id"])

    def change_status(self, order_id, wanted, operator="", **extra):
        order = self.get(order_id)
        if wanted not in status.ALL:
            raise Problem("bad_status", field="status")
        if wanted == status.ASSIGNED and "courier_id" not in extra:
            return self.assign(order_id, operator=operator)
        try:
            status.check_move(order["status"], wanted)
        except status.InvalidMove:
            raise Problem("bad_move", 409) from None
        if wanted == status.NEW:
            extra["courier_id"] = None
        with self.db.transaction():
            self.db.update(
                "orders", order_id, status=wanted,
                updated_at=formats.to_iso(formats.now()), **extra,
            )
            self.bus.emit("order.status", order_id=order_id, status=wanted, operator=operator)
        return self.get(order_id)

    # --- oxuyan əməliyyatlar ---

    def get(self, order_id):
        order = self.db.one(
            """SELECT o.*, c.name AS courier_name, c.phone AS courier_phone, c.vehicle AS courier_vehicle
                 FROM orders o LEFT JOIN couriers c ON c.id = o.courier_id
                WHERE o.id = ?""",
            order_id,
        )
        if order is None:
            raise Problem("order_not_found", 404)
        return order

    def list_orders(self, state=None, day=None, search=None):
        """Yenisi yuxarıda. state: hal adı və ya "active"."""
        where, params = ["1 = 1"], []
        if state == "active":
            where.append("o.status IN (%s)" % ", ".join("?" for _ in status.ACTIVE))
            params.extend(status.ACTIVE)
        elif state:
            where.append("o.status = ?")
            params.append(state)
        if day:
            where.append("substr(o.created_at, 1, 10) = ?")
            params.append(day)
        if search:
            where.append("(o.customer LIKE ? OR o.phone LIKE ? OR o.dropoff_address LIKE ?)")
            params.extend([f"%{search}%"] * 3)
        return self.db.all(
            f"""SELECT o.*, c.name AS courier_name, c.phone AS courier_phone, c.vehicle AS courier_vehicle
                  FROM orders o LEFT JOIN couriers c ON c.id = o.courier_id
                 WHERE {' AND '.join(where)}
                 ORDER BY o.created_at DESC, o.id DESC""",
            *params,
        )

    def track(self, code):
        """Müştərinin izləmə səhifəsi üçün: şəxsi məlumatsız."""
        try:
            order = self.get(formats.id_from_code(code))
        except ValueError:
            raise Problem("bad_code") from None
        return {
            "code": formats.order_code(order["id"], order["created_at"]),
            "status": order["status"],
            "courier": order["courier_name"],
            "steps": [{"status": step["status"], "at": step["at"]} for step in self.history(order["id"])],
        }

    def history(self, order_id):
        return self.db.all(
            "SELECT status, operator, at FROM order_events WHERE order_id = ? ORDER BY id", order_id
        )

    # --- gələn məlumatın yoxlanması ---

    def _place(self, payload, name):
        place = payload.get(name) or {}
        try:
            point = geo.parse_point(place.get("point"))
        except ValueError:
            raise Problem("bad_point", field=name) from None
        return {"address": (place.get("address") or "").strip(), "point": point}

    def _phone(self, text):
        try:
            return formats.normalize_phone(text)
        except ValueError:
            raise Problem("bad_phone", field="phone") from None

    def _weight(self, payload):
        weight = int(payload.get("weight") or 0)
        if not 0 <= weight <= config.get("orders.max_weight"):
            raise Problem("bad_weight", field="weight")
        return weight

    def _cod(self, payload):
        try:
            return formats.parse_money(payload.get("cod") or 0)
        except ValueError:
            raise Problem("bad_money", field="cod") from None


def to_json(order):
    courier = None
    if order["courier_id"]:
        courier = {
            "id": order["courier_id"],
            "name": order["courier_name"],
            "phone": order["courier_phone"],
        }
    pickup = (order["pickup_lat"], order["pickup_lng"])
    dropoff = (order["dropoff_lat"], order["dropoff_lng"])
    return {
        "id": order["id"],
        "code": formats.order_code(order["id"], order["created_at"]),
        "status": order["status"],
        "customer": order["customer"],
        "phone": order["phone"],
        "pickup": {"address": order["pickup_address"], "point": geo.point_text(*pickup)},
        "dropoff": {"address": order["dropoff_address"], "point": geo.point_text(*dropoff)},
        "route": geo.route_text(pickup, dropoff),
        "km": order["km"],
        "eta_min": geo.travel_minutes(order["km"], order["courier_vehicle"] or "bike"),
        "weight": order["weight"],
        "express": bool(order["express"]),
        "price": order["price"],
        "cod": order["cod"],
        "courier": courier,
        "note": order["note"],
        "created_at": order["created_at"],
        "updated_at": order["updated_at"],
    }
