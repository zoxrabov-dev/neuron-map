import unittest

from jurnal.komekci import metn, pul, tarix


class Metn(unittest.TestCase):
    def test_ad_azerbaycan_herfleri(self):
        self.assertEqual(metn.ad_duzelt("  İLQAR  ıSMAYILOVA "), "İlqar Ismayılova")
        self.assertEqual(metn.ad_duzelt("əliyev-məmmədli"), "Əliyev-Məmmədli")

    def test_sinif_yazilislari(self):
        for yazi in ("9a", "9 A", "9-a", " 09-A "):
            self.assertEqual(metn.sinif_duzelt(yazi), "9-A")

    def test_sinif_sehv(self):
        for yazi in ("", "A", "12-A", "9-AB"):
            with self.assertRaises(ValueError):
                metn.sinif_duzelt(yazi)

    def test_kes(self):
        self.assertEqual(metn.kes("qısa", 10), "qısa")
        self.assertEqual(len(metn.kes("x" * 200, 160)), 160)

    def test_cedvel_sutunlari_duzulur(self):
        setirler = metn.cedvel(["Ad", "Bal"], [["Uzun ad", 5], ["A", 100]]).split("\n")
        self.assertEqual(setirler[0].index("Bal"), setirler[2].index("5"))
        self.assertEqual(setirler[0].index("Bal"), setirler[3].index("100"))
        self.assertEqual(set(setirler[1]), {"-", " "})


class Tarix(unittest.TestCase):
    def test_iki_yazilis(self):
        self.assertEqual(tarix.tarix_oxu("05.10.2026"), tarix.tarix_oxu("2026-10-05"))

    def test_sehv_tarix(self):
        with self.assertRaises(ValueError):
            tarix.tarix_oxu("31.02.2026")

    def test_ay_evvel_ili_kecir(self):
        self.assertEqual(tarix.ay_evvel("2026-02", 3), "2025-11")

    def test_tedris_ili(self):
        self.assertEqual(tarix.tedris_ili("2026-08-31"), "2025/2026")
        self.assertEqual(tarix.tedris_ili("2026-09-15"), "2026/2027")


class Pul(unittest.TestCase):
    def test_yaz(self):
        self.assertEqual(pul.pul_yaz(-1250), "-12,50 ₼")
        self.assertEqual(pul.pul_yaz(7), "0,07 ₼")

    def test_oxu(self):
        self.assertEqual(pul.pul_oxu("12,50 ₼"), 1250)
        self.assertEqual(pul.pul_oxu("7 AZN"), 700)

    def test_oxu_qepiyi_itirmir(self):
        for yazi, qepik in (("19,99", 1999), ("0,29", 29), ("1,15", 115)):
            self.assertEqual(pul.pul_oxu(yazi), qepik)

    def test_oxu_sehv(self):
        with self.assertRaises(ValueError):
            pul.pul_oxu("on manat")
