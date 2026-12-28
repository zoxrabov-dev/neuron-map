import unittest

from helpers import BAKIXANOV, NIZAMI, OUTSIDE, TEBRIZ, AppCase
from server import status
from server.router import Problem


class StatusTests(unittest.TestCase):
    def test_cannot_skip_steps(self):
        self.assertTrue(status.can_move(status.NEW, status.ASSIGNED))
        self.assertFalse(status.can_move(status.NEW, status.DELIVERED))
        self.assertFalse(status.can_move(status.ASSIGNED, status.DELIVERED))

    def test_return_only_after_pickup(self):
        self.assertFalse(status.can_move(status.ASSIGNED, status.RETURNED))
        self.assertTrue(status.can_move(status.ON_WAY, status.RETURNED))

    def test_final_states_are_closed(self):
        for name in (status.DELIVERED, status.RETURNED, status.CANCELLED):
            self.assertTrue(status.is_final(name))
            self.assertFalse(any(status.can_move(name, other) for other in status.ALL))


class OrderTests(AppCase):
    def problem(self, fn, *args, **kwargs):
        with self.assertRaises(Problem) as caught:
            fn(*args, **kwargs)
        return caught.exception.code

    def test_new_order_gets_nearest_courier(self):
        order = self.order()
        self.assertEqual((order["status"], order["courier_name"]), ("assigned", "Elvin"))
        self.assertEqual(order["phone"], "+994501234567")

    def test_order_waits_without_courier(self):
        self.app.couriers.set_shift(self.ids["Elvin"], False)
        order = self.order()
        self.assertEqual((order["status"], order["courier_name"]), ("new", None))

    def test_price_of_known_route(self):
        self.assertEqual(self.order()["price"], 424)
        self.assertEqual(self.order(dropoff=BAKIXANOV, weight=3000)["price"], 1232)

    def test_required_fields(self):
        self.assertEqual(self.problem(self.order, customer=""), "required")

    def test_bad_input(self):
        self.assertEqual(self.problem(self.order, phone="123"), "bad_phone")
        self.assertEqual(self.problem(self.order, weight=25000), "bad_weight")
        self.assertEqual(self.problem(self.order, cod="çox"), "bad_money")
        self.assertEqual(self.problem(self.order, dropoff=OUTSIDE), "out_of_area")
        self.assertEqual(self.problem(self.order, pickup={"address": "Nizami"}), "bad_point")
        self.assertEqual(self.app.orders.list_orders(), [])

    def test_every_fifth_order_is_cheaper(self):
        phones = ("0501234567", "+994501234567", "50 123 45 67", "0501234567", "050-123-45-67")
        self.app.couriers.set_shift(self.ids["Elvin"], False)
        prices = [self.order(phone=phone)["price"] for phone in phones]
        self.assertEqual(prices, [424, 424, 424, 424, 382])

    def test_cancelled_orders_do_not_count_for_discount(self):
        self.app.couriers.set_shift(self.ids["Elvin"], False)
        self.app.orders.change_status(self.order()["id"], "cancelled")
        prices = [self.order()["price"] for _ in range(4)]
        self.assertEqual(prices[-1], 424)

    def test_whole_way(self):
        order = self.deliver(self.order()["id"])
        self.assertEqual(order["status"], "delivered")
        self.assertEqual(self.problem(self.app.orders.change_status, order["id"], "cancelled"), "bad_move")

    def test_back_to_new_drops_courier(self):
        order = self.order()
        order = self.app.orders.change_status(order["id"], "new")
        self.assertIsNone(order["courier_name"])

    def test_customer_messages(self):
        self.deliver(self.order()["id"])
        self.assertEqual(self.messages(), [
            "K-260305-0001 qəbul olundu. Məbləğ: 4.24 ₼. Kuryer: Elvin",
            "Kuryer yoldadır",
            "Sifariş çatdırıldı. Təşəkkür edirik!",
        ])

    def test_message_when_nobody_is_free(self):
        self.app.couriers.set_shift(self.ids["Elvin"], False)
        self.order()
        self.assertIn("Kuryer: axtarılır", self.messages()[0])

    def test_list_newest_first_and_filters(self):
        first = self.order()
        self.at("2026-03-05T15:00:00")
        second = self.order(customer="Orxan", dropoff=BAKIXANOV)
        self.at("2026-03-06T09:00:00")
        third = self.order(pickup=TEBRIZ, dropoff=NIZAMI)
        self.deliver(first["id"])

        def ids(**filters):
            return [order["id"] for order in self.app.orders.list_orders(**filters)]

        self.assertEqual(ids(), [third["id"], second["id"], first["id"]])
        self.assertEqual(ids(state="active"), [third["id"], second["id"]])
        self.assertEqual(ids(state="delivered"), [first["id"]])
        self.assertEqual(ids(day="2026-03-05"), [second["id"], first["id"]])
        self.assertEqual(ids(search="Orx"), [second["id"]])


if __name__ == "__main__":
    unittest.main()
