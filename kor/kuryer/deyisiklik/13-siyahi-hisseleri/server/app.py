"""WSGI proqramı: JSON API və brauzer faylları."""
import json
import logging
from urllib.parse import parse_qs

from . import config, couriers, geo, listeners, orders, receipt, stats, status
from .couriers import CourierBook
from .db import Database
from .events import Bus
from .orders import OrderService
from .router import Problem, Router

WEB = config.ROOT / "web"
TYPES = {".html": "text/html", ".css": "text/css", ".js": "text/javascript"}
REASONS = {200: "OK", 201: "Created", 400: "Bad Request", 404: "Not Found",
           405: "Method Not Allowed", 409: "Conflict", 500: "Server Error"}

api = Router()
log = logging.getLogger("kuryer")


class Request:
    def __init__(self, environ):
        self.method = environ["REQUEST_METHOD"]
        # WSGI yolu latin-1 kimi verir
        self.path = environ.get("PATH_INFO", "/").encode("latin-1").decode("utf-8")
        self.query = {k: v[-1] for k, v in parse_qs(environ.get("QUERY_STRING", "")).items()}
        self.operator = environ.get("HTTP_X_OPERATOR", "")
        self._environ = environ

    def json(self):
        size = int(self._environ.get("CONTENT_LENGTH") or 0)
        raw = self._environ["wsgi.input"].read(size) if size else b"{}"
        try:
            data = json.loads(raw)
        except ValueError:
            raise Problem("bad_json") from None
        if not isinstance(data, dict):
            raise Problem("bad_json")
        return data


class App:
    def __init__(self, path=":memory:"):
        self.db = Database(path).migrate()
        self.bus = Bus()
        self.couriers = CourierBook(self.db)
        self.orders = OrderService(self.db, self.bus, self.couriers)
        listeners.install(self.bus, self.db, self.orders)

    def __call__(self, environ, start_response):
        request = Request(environ)
        try:
            code, kind, body = self.dispatch(request)
        except Problem as problem:
            code, kind = problem.status, "application/json"
            body = json.dumps({"error": problem.code, "field": problem.field})
        except Exception:
            log.exception("%s %s", request.method, request.path)
            code, kind, body = 500, "application/json", json.dumps({"error": "server", "field": None})
        payload = body.encode("utf-8")
        start_response(f"{code} {REASONS.get(code, '')}", [
            ("Content-Type", f"{kind}; charset=utf-8"),
            ("Content-Length", str(len(payload))),
        ])
        return [payload]

    def dispatch(self, request):
        if not request.path.startswith("/api/"):
            return self.static(request.path)
        handler, params = api.find(request.method, request.path)
        result = handler(self, request, **params)
        code = 200
        if isinstance(result, tuple):
            code, result = result
        if isinstance(result, str):
            return code, "text/html", result
        return code, "application/json", json.dumps(result, ensure_ascii=False)

    def static(self, path):
        target = (WEB / path.lstrip("/")).resolve()
        if path == "/":
            target = WEB / "index.html"
        if WEB not in target.parents or target.suffix not in TYPES or not target.is_file():
            raise Problem("not_found", 404)
        return 200, TYPES[target.suffix], target.read_text(encoding="utf-8")


def number(text):
    try:
        return int(text)
    except ValueError:
        raise Problem("bad_id") from None


@api.route("GET", "/api/config")
def get_config(app, request):
    return config.public()


@api.route("GET", "/api/orders")
def list_orders(app, request):
    found = app.orders.list_orders(
        state=request.query.get("status"),
        day=request.query.get("day"),
        search=request.query.get("q"),
        offset=number(request.query.get("offset", "0")),
    )
    return {"orders": [orders.to_json(order) for order in found]}


@api.route("POST", "/api/orders")
def create_order(app, request):
    return 201, orders.to_json(app.orders.create(request.json(), request.operator))


@api.route("POST", "/api/quote")
def quote(app, request):
    info = app.orders.estimate(request.json())
    return {
        "total": info["quote"].total,
        "parts": [{"code": code, "amount": amount} for code, amount in info["quote"].parts],
        "km": round(info["km"], 2),
        "zone": info["zone"],
    }


@api.route("GET", "/api/orders/{id}")
def get_order(app, request, id):
    return orders.to_json(app.orders.get(number(id)))


@api.route("POST", "/api/orders/{id}/status")
def set_status(app, request, id):
    wanted = request.json().get("status")
    return orders.to_json(app.orders.change_status(number(id), wanted, request.operator))


@api.route("POST", "/api/orders/{id}/assign")
def assign(app, request, id):
    courier_id = request.json().get("courier_id")
    return orders.to_json(app.orders.assign(number(id), courier_id, request.operator))


@api.route("GET", "/api/orders/{id}/receipt")
def get_receipt(app, request, id):
    return receipt.render(app.orders.get(number(id)))


@api.route("GET", "/api/orders/{id}/history")
def get_history(app, request, id):
    order = app.orders.get(number(id))
    return {"steps": app.orders.history(order["id"])}


@api.route("GET", "/api/track/{code}")
def track(app, request, code):
    return app.orders.track(code)


@api.route("GET", "/api/couriers")
def list_couriers(app, request):
    return {"couriers": [couriers.to_json(courier) for courier in app.couriers.all()]}


@api.route("POST", "/api/couriers/{id}/position")
def set_position(app, request, id):
    try:
        point = geo.parse_point(request.json().get("point"))
    except ValueError:
        raise Problem("bad_point", field="point") from None
    app.couriers.move(number(id), point)
    return couriers.to_json(app.couriers.get(number(id)))


@api.route("POST", "/api/couriers/{id}/shift")
def set_shift(app, request, id):
    on = bool(request.json().get("on"))
    app.couriers.set_shift(number(id), on)
    handed_over = 0 if on else app.couriers.hand_over(number(id))
    return {**couriers.to_json(app.couriers.get(number(id))), "handed_over": handed_over}


@api.route("GET", "/api/map")
def map_points(app, request):
    """Xəritədə görünən nöqtələr: növbədəki kuryerlər və açıq sifarişlər."""
    points = []
    for courier in app.couriers.all():
        if courier["on_shift"] and courier["lat"] is not None:
            points.append({
                "kind": "courier",
                "id": courier["id"],
                "label": courier["name"],
                "point": geo.point_text(courier["lat"], courier["lng"]),
            })
    for order in app.orders.list_orders(state="active"):
        kind = "pickup" if order["status"] in (status.NEW, status.ASSIGNED) else "dropoff"
        points.append({
            "kind": kind,
            "id": order["id"],
            "label": order[f"{kind}_address"],
            "point": geo.point_text(order[f"{kind}_lat"], order[f"{kind}_lng"]),
        })
    return {"points": points}


@api.route("GET", "/api/stats/{day}")
def day_stats(app, request, day):
    return stats.day_report(app.orders, day)
