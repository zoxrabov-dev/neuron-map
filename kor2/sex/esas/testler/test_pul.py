import unittest

from istehsal.ortaq.pul import faiz, pul_oxu, pul_yaz


class PulOxu(unittest.TestCase):
    def test_vergul_ve_noqte_eynidir(self):
        self.assertEqual(pul_oxu("12,50"), 1250)
        self.assertEqual(pul_oxu("12.5"), 1250)
        self.assertEqual(pul_oxu("7"), 700)

    def test_minlik_ayiricilari(self):
        for yazi in ("1 234,50 ₼", "1.234,50", "1\u00a0234,50 AZN"):
            with self.subTest(yazi):
                self.assertEqual(pul_oxu(yazi), 123450)

    def test_menfi_mebleg(self):
        self.assertEqual(pul_oxu("-3,05"), -305)

    def test_pul_olmayan_yazi_xeta_verir(self):
        with self.assertRaises(ValueError):
            pul_oxu("on manat")


class PulYaz(unittest.TestCase):
    def test_qepik_iki_reqemlidir(self):
        self.assertEqual(pul_yaz(5), "0,05 ₼")
        self.assertEqual(pul_yaz(1250), "12,50 ₼")

    def test_minlikler_boslugla_ayrilir(self):
        self.assertEqual(pul_yaz(123456789), "1 234 567,89 ₼")

    def test_menfi_ve_isaresiz(self):
        self.assertEqual(pul_yaz(-305, ""), "-3,05")

    def test_yazilan_geri_oxunur(self):
        for qepik in (0, 7, 99, 100, 123450, 98765432, -123456):
            with self.subTest(qepik):
                self.assertEqual(pul_oxu(pul_yaz(qepik)), qepik)


class Faiz(unittest.TestCase):
    def test_tam_faiz(self):
        self.assertEqual(faiz(1000, 15), 150)

    def test_yarim_qepik_yuxari_yuvarlanir(self):
        self.assertEqual(faiz(50, 5), 3)
        self.assertEqual(faiz(30, 15), 5)

    def test_kesr_faiz(self):
        self.assertEqual(faiz(1000, 12.5), 125)


if __name__ == "__main__":
    unittest.main()
