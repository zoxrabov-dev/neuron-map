"""Kuryerlər: siyahı, növbə, mövqe və sifarişə uyğun olanın seçilməsi."""
from . import config, geo
from .router import Problem

VEHICLES = ("foot", "bike", "car")


class CourierBook:
    def __init__(self, db):
        self.db = db

    def all(self):
        """Növbədə olan kuryerlər, ad sırası ilə."""
        return self.db.all(
            """SELECT c.*, COALESCE(l.active, 0) AS active
                 FROM couriers c LEFT JOIN courier_load l ON l.courier_id = c.id
                WHERE c.on_shift = 1
                ORDER BY c.name, c.id"""
        )

    def get(self, courier_id):
        for courier in self.all():
            if courier["id"] == courier_id:
                return courier
        raise Problem("courier_not_found", 404)

    def add(self, name, phone, vehicle="bike", point=None, on_shift=True):
        if vehicle not in VEHICLES:
            raise Problem("bad_vehicle", field="vehicle")
        lat, lng = point or (None, None)
        return self.db.insert(
            "couriers", name=name, phone=phone, vehicle=vehicle,
            on_shift=int(on_shift), lat=lat, lng=lng,
        )

    def move(self, courier_id, point):
        self.get(courier_id)
        lat, lng = point
        self.db.update("couriers", courier_id, lat=lat, lng=lng)

    def set_shift(self, courier_id, on):
        courier = self.get(courier_id)
        if not on and courier["active"]:
            raise Problem("courier_busy", 409)
        self.db.update("couriers", courier_id, on_shift=int(on))

    def suits(self, courier, weight):
        """Növbədədir, yeri bəlli, əli boş və yükü apara bilir."""
        return bool(
            courier["on_shift"]
            and courier["lat"] is not None
            and courier["active"] < config.get("couriers.max_active")
            and weight <= config.get(f"couriers.capacity.{courier['vehicle']}")
        )

    def pick(self, start, weight):
        """Ən yaxın uyğun kuryer; heç kim yoxdursa None."""
        limit = config.get("couriers.max_distance_km")
        best = None
        for courier in self.all():
            if not self.suits(courier, weight):
                continue
            km = geo.distance_km(start, (courier["lat"], courier["lng"]))
            if km > limit:
                continue
            rank = (km, courier["active"], courier["id"])
            if best is None or rank < best[0]:
                best = (rank, courier)
        return best[1] if best else None

    def add_cash(self, courier_id, amount):
        self.db.run("UPDATE couriers SET cash = cash + ? WHERE id = ?", amount, courier_id)

    def hand_over(self, courier_id):
        """Növbənin sonunda kassaya verilən nağd pul."""
        amount = self.get(courier_id)["cash"]
        self.db.update("couriers", courier_id, cash=0)
        return amount


def to_json(courier):
    point = None
    if courier["lat"] is not None:
        point = geo.point_text(courier["lat"], courier["lng"])
    return {
        "id": courier["id"],
        "name": courier["name"],
        "phone": courier["phone"],
        "vehicle": courier["vehicle"],
        "on_shift": bool(courier["on_shift"]),
        "load": courier["active"],
        "limit": config.get("couriers.max_active"),
        "cash": courier["cash"],
        "point": point,
    }
