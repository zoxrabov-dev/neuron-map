"""Əmr sətri: python -m server.cli <əmr> [arqument …]"""
import csv
import os
import sys
from collections import defaultdict
from datetime import timedelta
from wsgiref.simple_server import make_server

from . import config, exports, formats, stats
from .app import App

COMMANDS = {}
SEED_COURIERS = (
    ("Elvin Quliyev", "+994501112233", "bike", (40.4093, 49.8671)),
    ("Səbinə Həsənli", "+994552223344", "car", (40.3950, 49.8500)),
    ("Rauf Əliyev", "+994703334455", "foot", (40.3777, 49.8920)),
)


def command(name):
    def register(fn):
        COMMANDS[name] = fn
        return fn
    return register


@command("seed")
def seed(app, args):
    for name, phone, vehicle, point in SEED_COURIERS:
        app.couriers.add(name, phone, vehicle, point)
    return f"{len(SEED_COURIERS)} kuryer əlavə olundu"


@command("export-day")
def export_day(app, args):
    day, target = args[0], (args[1] if len(args) > 1 else None)
    return str(exports.write_day(app.orders, day, target))


@command("reconcile")
def reconcile(app, args):
    """Günün faylından hər kuryerin kassaya verməli olduğu məbləğ."""
    day, source = args[0], (args[1] if len(args) > 1 else None)
    path = exports.folder(source) / f"kuryer-{day}.csv"
    due = defaultdict(int)
    with path.open(encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            if row["status"] == "delivered":
                due[row["courier"]] += formats.parse_money(row["price"]) + formats.parse_money(row["cod"])
    app.db.run("DELETE FROM cash_days WHERE day = ?", day)
    for courier, amount in due.items():
        app.db.insert("cash_days", day=day, courier=courier, amount=amount)
    return "\n".join(f"{name}: {formats.money_text(due[name])}" for name in sorted(due))


@command("purge-messages")
def purge_messages(app, args):
    edge = formats.to_iso(formats.now() - timedelta(days=int(args[0])))
    return f"{app.db.run('DELETE FROM messages WHERE created_at < ?', edge)} mesaj silindi"


@command("report")
def report(app, args):
    data = stats.day_report(app.orders, args[0])
    return f"{data['day']}: {data['total']} sifariş, gəlir {formats.money_text(data['revenue'])}, gecikən {data['late']}"


@command("serve")
def serve(app, args):
    port = int(args[0]) if args else 8080
    with make_server("127.0.0.1", port, app) as server:
        print(f"http://127.0.0.1:{port}")
        server.serve_forever()


def main(argv=None, app=None):
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv[0] not in COMMANDS:
        print("əmrlər: " + ", ".join(sorted(COMMANDS)), file=sys.stderr)
        return 2
    app = app or App(os.environ.get("KURYER_DB") or str(config.ROOT / "kuryer.db"))
    result = COMMANDS[argv[0]](app, argv[1:])
    if result:
        print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
