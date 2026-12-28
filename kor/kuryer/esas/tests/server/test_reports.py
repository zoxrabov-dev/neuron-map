import csv
import re
import tempfile
import unittest
from html import unescape
from pathlib import Path

from helpers import BAKIXANOV, AppCase
from server import cli, exports, receipt, stats

DAY = "2026-03-05"


class ReceiptTests(AppCase):
    def test_lines_add_up(self):
        order = self.order(dropoff=BAKIXANOV, weight=3000, express=True)
        self.assertEqual(sum(amount for _, amount in receipt.lines(order)), order["price"])

    def test_html(self):
        order = self.order(customer="A & B <MMC>", cod="25,50")
        text = unescape(re.sub(r"<[^>]+>", "", receipt.render(order)))
        for piece in ("K-260305-0001", "05.03.2026 14:00", "A & B <MMC>", "Mal üçün: 25.50 ₼",
                      "Cəmi: 29.74 ₼", "Kuryer: Elvin", "Çağırış 2.50 ₼", "2 km pulsuz"):
            self.assertIn(piece, text)


class StatsTests(AppCase):
    couriers = (
        ("Elvin", "+994501112233", "bike", (40.3800, 49.8450)),
        ("Nigar", "+994553334455", "car", (40.4200, 49.9000)),
    )

    def report(self):
        return stats.day_report(self.app.orders, DAY)

    def test_counts_and_revenue(self):
        done = self.order()
        self.deliver(done["id"])
        self.app.orders.change_status(self.order()["id"], "cancelled")
        self.order()
        data = self.report()
        self.assertEqual(data["total"], 3)
        self.assertEqual(data["by_status"], {"delivered": 1, "cancelled": 1, "assigned": 1})
        self.assertEqual(data["revenue"], done["price"])
        self.assertEqual(data["hours"][14], 3)

    def test_average_delivery_time(self):
        first, second = self.order(), self.order()
        self.at("2026-03-05T14:30:00")
        self.deliver(first["id"])
        self.at("2026-03-05T14:50:00")
        self.deliver(second["id"])
        self.assertEqual(self.report()["average_minutes"], 40)

    def test_nothing_delivered(self):
        data = self.report()
        self.assertEqual((data["total"], data["average_minutes"], data["late"]), (0, None, 0))

    def test_late_orders(self):
        self.order()
        self.at("2026-03-05T15:00:00")
        self.order()
        self.at("2026-03-05T15:31:00")
        self.assertEqual(self.report()["late"], 1)

    def test_courier_table_includes_finished_shift(self):
        self.deliver(self.order()["id"])
        self.app.couriers.set_shift(self.ids["Elvin"], False)
        self.deliver(self.order()["id"])
        self.deliver(self.order(dropoff=BAKIXANOV)["id"])
        table = [(row["name"], row["delivered"]) for row in self.report()["by_courier"]]
        self.assertEqual(table, [("Nigar", 2), ("Elvin", 1)])


class ExportTests(AppCase):
    def setUp(self):
        super().setUp()
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = temp.name

    def read(self):
        path = exports.write_day(self.app.orders, DAY, self.folder)
        with path.open(encoding="utf-8", newline="") as handle:
            return list(csv.DictReader(handle))

    def due(self):
        rows = self.app.db.all("SELECT courier, amount FROM cash_days WHERE day = ?", DAY)
        return {row["courier"]: row["amount"] for row in rows}

    def test_rows_oldest_first(self):
        self.deliver(self.order(cod="12,30")["id"])
        self.order(customer="Orxan")
        rows = self.read()
        self.assertEqual([row["code"] for row in rows], ["K-260305-0001", "K-260305-0002"])
        self.assertEqual((rows[0]["price"], rows[0]["cod"], rows[0]["courier"]), ("4.24", "12.30", "Elvin"))
        self.assertEqual(rows[1]["paid_at"], "")

    def test_address_with_comma(self):
        self.order()
        self.assertEqual(self.read()[0]["address"], "Təbriz 20, mənzil 4")

    def test_every_order_of_the_day_is_written(self):
        for _ in range(60):
            self.order()
        self.assertEqual(len(self.read()), 60)

    def test_nightly_steps(self):
        order = self.order(cod="1250")
        self.deliver(order["id"])
        self.at("2026-04-20T03:00:00")
        script = (Path(cli.__file__).parents[1] / "scripts" / "nightly.sh").read_text(encoding="utf-8")
        steps = re.findall(r"^run (.+)$", script, re.M)
        self.assertGreaterEqual(len(steps), 4)
        for step in steps:
            args = step.replace('"$DAY"', DAY).split()
            if args[0] in ("export-day", "reconcile"):
                args.append(self.folder)
            self.assertEqual(cli.main(args, self.app), 0, step)
        self.assertEqual(self.due(), {"Elvin": 125000 + order["price"]})
        self.assertEqual(self.messages(), [])

    def test_reconcile_counts_only_delivered(self):
        self.deliver(self.order(cod="10")["id"])
        self.order(cod="99")
        cli.main(["export-day", DAY, self.folder], self.app)
        cli.main(["reconcile", DAY, self.folder], self.app)
        self.assertEqual(self.due(), {"Elvin": 1424})

    def test_unknown_command(self):
        self.assertEqual(cli.main(["dance"], self.app), 2)


if __name__ == "__main__":
    unittest.main()
