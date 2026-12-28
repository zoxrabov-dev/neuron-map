"""Hadisələrə reaksiyalar: tarixçə, avtomatik təyinat, müştəriyə mesaj, nağd pul."""
from . import formats, status
from .router import Problem

STATUS_TEXT = {
    status.ON_WAY: "Kuryer yoldadır",
    status.DELIVERED: "Sifariş çatdırıldı. Təşəkkür edirik!",
    status.RETURNED: "Sifariş göndərənə qaytarıldı",
    status.CANCELLED: "Sifariş ləğv olundu",
}


def install(bus, db, service):
    def journal(name, data):
        db.insert(
            "order_events",
            order_id=data["order_id"],
            kind=name,
            status=data["status"],
            operator=data.get("operator", ""),
            at=formats.to_iso(formats.now()),
        )

    def auto_assign(name, data):
        try:
            service.assign(data["order_id"], operator="auto")
        except Problem as problem:
            if problem.code != "no_courier":
                raise

    def greet(name, data):
        order = service.get(data["order_id"])
        who = order["courier_name"] or "axtarılır"
        code = formats.order_code(order["id"], order["created_at"])
        send(order, f"{code} qəbul olundu. Məbləğ: {formats.money_text(order['price'])}. Kuryer: {who}")

    def announce(name, data):
        text = STATUS_TEXT.get(data["status"])
        if text:
            send(service.get(data["order_id"]), text)

    def collect_cash(name, data):
        if data["status"] != status.DELIVERED:
            return
        order = service.get(data["order_id"])
        service.couriers.add_cash(order["courier_id"], order["cod"] + order["price"])

    def send(order, body):
        db.insert("messages", phone=order["phone"], body=body, created_at=formats.to_iso(formats.now()))

    bus.on("order.*", journal)

    # müştəriyə mesajlar
    bus.on("order.created", greet)
    bus.on("order.status", announce)

    # daxili işlər
    bus.on("order.created", auto_assign)
    bus.on("order.status", collect_cash)
