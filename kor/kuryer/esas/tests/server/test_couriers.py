import unittest

from helpers import BAKIXANOV, AppCase
from server import status
from server.router import Problem

START = (40.3770, 49.8450)


class CourierTests(AppCase):
    couriers = (
        ("Elvin", "+994501112233", "bike", (40.3800, 49.8450)),
        ("Rauf", "+994703334455", "foot", (40.3775, 49.8455)),
        ("Nigar", "+994553334455", "car", (40.4200, 49.9000)),
    )

    def pick(self, weight=0):
        courier = self.app.couriers.pick(START, weight)
        return courier and courier["name"]

    def test_nearest_wins(self):
        self.assertEqual(self.pick(), "Rauf")

    def test_heavy_load_needs_vehicle(self):
        self.assertEqual(self.pick(weight=6000), "Elvin")
        self.assertEqual(self.pick(weight=15000), "Nigar")

    def test_off_shift_is_skipped(self):
        self.app.couriers.set_shift(self.ids["Rauf"], False)
        self.assertEqual(self.pick(), "Elvin")

    def test_full_courier_is_skipped(self):
        for _ in range(3):
            self.assertEqual(self.order()["courier_name"], "Rauf")
        self.assertEqual(self.order()["courier_name"], "Elvin")

    def test_courier_on_the_way_still_counts_as_loaded(self):
        for _ in range(3):
            order = self.order()
            self.app.orders.change_status(order["id"], status.PICKED_UP)
            self.app.orders.change_status(order["id"], status.ON_WAY)
        self.assertEqual(self.order()["courier_name"], "Elvin")

    def test_too_far(self):
        self.assertIsNone(self.app.couriers.pick((40.50, 50.04), 0))

    def test_move_changes_choice(self):
        self.app.couriers.move(self.ids["Nigar"], START)
        self.assertEqual(self.pick(), "Nigar")

    def test_busy_courier_cannot_end_shift(self):
        self.order()
        with self.assertRaises(Problem) as caught:
            self.app.couriers.set_shift(self.ids["Rauf"], False)
        self.assertEqual(caught.exception.code, "courier_busy")

    def test_cash_is_handed_over_once(self):
        order = self.order(cod="20")
        self.deliver(order["id"])
        expected = 2000 + order["price"]
        self.assertEqual(self.app.couriers.hand_over(self.ids["Rauf"]), expected)
        self.assertEqual(self.app.couriers.hand_over(self.ids["Rauf"]), 0)

    def test_unknown_vehicle(self):
        with self.assertRaises(Problem):
            self.app.couriers.add("X", "+994500000000", "rocket")

    def test_delivered_order_frees_courier(self):
        first = self.order(dropoff=BAKIXANOV)
        self.order()
        self.order()
        self.deliver(first["id"])
        self.assertEqual(self.order()["courier_name"], "Rauf")


if __name__ == "__main__":
    unittest.main()
