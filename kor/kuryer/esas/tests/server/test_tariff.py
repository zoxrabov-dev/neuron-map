import unittest
from datetime import datetime

from server import config, tariff

DAY = datetime(2026, 3, 5, 14, 0)


class TariffTests(unittest.TestCase):
    def setUp(self):
        config.reset()

    def total(self, km=1, weight=0, zone="center", moment=DAY, **extra):
        return tariff.quote(km, weight, zone, moment, **extra).total

    def test_short_trip_costs_base(self):
        self.assertEqual(self.total(km=1.9), 250)

    def test_distance_after_free_km(self):
        self.assertEqual(self.total(km=7), 550)

    def test_weight_steps(self):
        self.assertEqual([self.total(weight=w) for w in (0, 1000, 1001, 5000, 5001, 20000)],
                         [250, 250, 400, 400, 670, 670])

    def test_too_heavy(self):
        with self.assertRaises(ValueError):
            self.total(weight=20001)

    def test_zone_add(self):
        self.assertEqual(self.total(zone="suburb"), 370)
        self.assertEqual(self.total(zone="island"), 850)

    def test_unknown_zone(self):
        with self.assertRaises(ValueError):
            self.total(zone="mars")

    def test_night_hours_wrap_midnight(self):
        found = [h for h in range(24) if tariff.is_night(datetime(2026, 3, 5, h, 30))]
        self.assertEqual(found, [0, 1, 2, 3, 4, 5, 6, 22, 23])

    def test_night_price(self):
        self.assertEqual(self.total(moment=datetime(2026, 3, 5, 23, 0)), 375)

    def test_express_and_discount(self):
        self.assertEqual(self.total(express=True), 350)
        self.assertEqual(self.total(km=5, discount_percent=10), 387)

    def test_parts_are_named(self):
        parts = tariff.quote(7, 2000, "suburb", DAY, express=True).parts
        self.assertEqual([code for code, _ in parts], ["base", "distance", "weight", "zone", "express"])


if __name__ == "__main__":
    unittest.main()
