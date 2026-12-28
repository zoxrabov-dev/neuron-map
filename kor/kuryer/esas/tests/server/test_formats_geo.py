import unittest

from server import config, formats, geo


class FormatTests(unittest.TestCase):
    def setUp(self):
        config.reset()

    def test_money(self):
        self.assertEqual([formats.money(q) for q in (0, 5, 1240, -350)], ["0.00", "0.05", "12.40", "-3.50"])

    def test_money_text_has_symbol(self):
        self.assertEqual(formats.money_text(1240), "12.40 ₼")

    def test_parse_money(self):
        self.assertEqual([formats.parse_money(t) for t in ("25.50", "25,5", " 3 ", 0)], [2550, 2550, 300, 0])
        with self.assertRaises(ValueError):
            formats.parse_money("beş")

    def test_phone_forms(self):
        for text in ("0501234567", "+994 50 123-45-67", "50 123 45 67"):
            self.assertEqual(formats.normalize_phone(text), "+994501234567")
        with self.assertRaises(ValueError):
            formats.normalize_phone("12345")

    def test_order_code_both_ways(self):
        code = formats.order_code(7, "2026-03-05T09:00:00")
        self.assertEqual(code, "K-260305-0007")
        self.assertEqual(formats.id_from_code(code.lower()), 7)
        self.assertEqual(formats.id_from_code(formats.order_code(12345, "2026-03-05T09:00:00")), 12345)

    def test_human_date(self):
        self.assertEqual(formats.human_date("2026-03-05T09:07:00"), "05.03.2026 09:07")


class GeoTests(unittest.TestCase):
    def setUp(self):
        config.reset()

    def test_distance(self):
        km = geo.distance_km((40.0, 49.0), (41.0, 49.0))
        self.assertAlmostEqual(km, 111.2, delta=0.1)
        self.assertEqual(geo.distance_km((40.4, 49.8), (40.4, 49.8)), 0)

    def test_parse_point(self):
        self.assertEqual(geo.parse_point("40.40, 49.86"), (40.40, 49.86))
        self.assertEqual(geo.parse_point([40.4, 49.8]), (40.4, 49.8))
        for bad in ("", "40.4", "a,b", None, "140,49"):
            with self.assertRaises(ValueError):
                geo.parse_point(bad)

    def test_zones(self):
        self.assertEqual(geo.zone_of(40.38, 49.85), "center")
        self.assertEqual(geo.zone_of(40.50, 49.95), "suburb")
        self.assertEqual(geo.zone_of(40.42, 50.30), "island")
        self.assertIsNone(geo.zone_of(41.0, 47.0))

    def test_travel_minutes(self):
        self.assertEqual(geo.travel_minutes(7, "bike"), 30)
        self.assertEqual(geo.travel_minutes(0.01, "car"), 1)


if __name__ == "__main__":
    unittest.main()
