import unittest

from helpers import NIZAMI, OUTSIDE, TEBRIZ, AppCase

ORDER = {"customer": "Aytən", "phone": "0501234567", "pickup": NIZAMI, "dropoff": TEBRIZ, "cod": "25,50"}


class ApiTests(AppCase):
    def create(self, **extra):
        status, order = self.call("POST", "/api/orders", {**ORDER, **extra}, {"X-Operator": "Leyla"})
        self.assertEqual(status, 201)
        return order

    def test_create_and_read(self):
        order = self.create()
        self.assertEqual(self.call("GET", f"/api/orders/{order['id']}"), (200, order))
        self.assertEqual((order["cod"], order["code"]), (2550, "K-260305-0001"))

    def test_errors_have_code_and_field(self):
        status, body = self.call("POST", "/api/orders", {**ORDER, "dropoff": OUTSIDE})
        self.assertEqual((status, body), (400, {"error": "out_of_area", "field": "dropoff"}))
        self.assertEqual(self.call("GET", "/api/orders/99")[0], 404)
        self.assertEqual(self.call("DELETE", "/api/orders")[0], 405)

    def test_broken_json(self):
        self.assertEqual(self.call("POST", "/api/quote", [1])[1]["error"], "bad_json")

    def test_unexpected_failure_is_500(self):
        self.app.db.run("DROP TABLE messages")
        with self.assertLogs("kuryer"):
            status, body = self.call("POST", "/api/orders", ORDER)
        self.assertEqual((status, body["error"]), (500, "server"))
        self.assertEqual(self.call("GET", "/api/orders")[1], {"orders": []})

    def test_quote_equals_order_price(self):
        body = {**ORDER, "weight": 2500, "express": True}
        _, quote = self.call("POST", "/api/quote", body)
        self.assertEqual(self.create(weight=2500, express=True)["price"], quote["total"])
        self.assertEqual(sum(part["amount"] for part in quote["parts"]), quote["total"])

    def test_tracking_by_code(self):
        order = self.create()
        self.call("POST", f"/api/orders/{order['id']}/status", {"status": "picked_up"})
        status, body = self.call("GET", "/api/track/" + order["code"])
        self.assertEqual((status, body["status"], body["courier"]), (200, "picked_up", "Elvin"))
        self.assertEqual({step["status"] for step in body["steps"]}, {"new", "assigned", "picked_up"})
        self.assertNotIn("phone", body)
        self.assertEqual(self.call("GET", "/api/track/salam")[1]["error"], "bad_code")

    def test_operator_is_recorded(self):
        order = self.create()
        _, body = self.call("GET", f"/api/orders/{order['id']}/history")
        found = {step["status"]: step["operator"] for step in body["steps"]}
        self.assertEqual(found, {"new": "Leyla", "assigned": "auto"})

    def test_settings_stay_the_same_during_the_week(self):
        before = self.call("GET", "/api/config")[1]
        prices = []
        for day in ("06", "07", "08", "09"):
            self.at(f"2026-03-{day}T12:00:00")
            prices.append(self.create(phone=f"05012345{day}", express=day == "07")["price"])
        self.assertEqual(prices[0], prices[3])
        self.assertEqual(self.call("GET", "/api/config")[1], before)

    def test_receipt_is_html(self):
        order = self.create()
        status, body = self.call("GET", f"/api/orders/{order['id']}/receipt")
        self.assertEqual(status, 200)
        self.assertIn(order["code"], body)

    def test_shift_end_reports_cash(self):
        order = self.create()
        self.deliver(order["id"])
        status, body = self.call("POST", f"/api/couriers/{self.ids['Elvin']}/shift", {"on": False})
        self.assertEqual((status, body["on_shift"], body["cash"]), (200, False, 0))
        self.assertEqual(body["handed_over"], order["price"] + 2550)

    def test_map_points_follow_order(self):
        order = self.create()

        def kinds():
            return [point["kind"] for point in self.call("GET", "/api/map")[1]["points"]]

        self.assertEqual(kinds(), ["courier", "pickup"])
        self.app.orders.change_status(order["id"], "picked_up")
        self.assertEqual(kinds(), ["courier", "dropoff"])
        self.app.orders.change_status(order["id"], "returned")
        self.assertEqual(kinds(), ["courier"])

    def test_day_stats(self):
        self.create()
        status, body = self.call("GET", "/api/stats/2026-03-05")
        self.assertEqual((status, body["total"]), (200, 1))

    def test_static_files(self):
        self.assertIn("<title>", self.call("GET", "/")[1])
        self.assertEqual(self.call("GET", "/style.css")[0], 200)
        self.assertEqual(self.call("GET", "/js/main.js")[0], 200)
        self.assertEqual(self.call("GET", "/../server/app.py")[0], 404)


if __name__ == "__main__":
    unittest.main()
