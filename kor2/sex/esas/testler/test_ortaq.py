import unittest
from datetime import date

from istehsal.ortaq import cedvel, miqdar_oxu, miqdar_yaz, sade
from istehsal.ortaq.hadise import Sin
from istehsal.ortaq.vaxt import deqiqe, hefte_basi, muddet_yaz, tarix_oxu, tarix_yaz


class Metn(unittest.TestCase):
    def test_basliq_koda_cevrilir(self):
        self.assertEqual(sade("Üst lövhə"), "ust_lovhe")
        self.assertEqual(sade(" İtki faizi (%) "), "itki_faizi")
        self.assertEqual(sade("QIRINTI"), "qirinti")

    def test_miqdar_artiq_sifirsiz_yazilir(self):
        self.assertEqual(miqdar_yaz(0.4), "0,4")
        self.assertEqual(miqdar_yaz(12.0), "12")
        self.assertEqual(miqdar_yaz(7.25, "l"), "7,25 l")

    def test_miqdar_oxunur(self):
        self.assertEqual(miqdar_oxu("1 200,5"), 1200.5)
        self.assertEqual(miqdar_oxu("0.75"), 0.75)

    def test_cedvelde_reqem_saga_duzulur(self):
        metn = cedvel(["Ad", "Say"], [["masa", 5], ["stul", 120]])
        self.assertEqual(metn.splitlines(), ["Ad    Say", "----  ---", "masa    5", "stul  120"])

    def test_bos_cedvel(self):
        self.assertEqual(cedvel(["Ad"], []), "(boşdur)")


class Vaxt(unittest.TestCase):
    def test_iki_yazilis_da_oxunur(self):
        self.assertEqual(tarix_oxu("27.12.2026"), date(2026, 12, 27))
        self.assertEqual(tarix_oxu(" 2026-12-27 "), date(2026, 12, 27))

    def test_tarix_olmayan_yazi(self):
        with self.assertRaises(ValueError):
            tarix_oxu("31.02.2026")

    def test_tarix_gun_ay_il_yazilir(self):
        self.assertEqual(tarix_yaz(date(2026, 3, 8)), "08.03.2026")

    def test_hefte_bazar_ertesi_baslayir(self):
        self.assertEqual(hefte_basi(date(2026, 12, 20)), date(2026, 12, 14))
        self.assertEqual(hefte_basi(date(2026, 12, 14)), date(2026, 12, 14))

    def test_saat_ve_muddet(self):
        self.assertEqual(deqiqe("08:30"), 510)
        self.assertEqual(muddet_yaz(450), "7 saat 30 dəq")
        self.assertEqual(muddet_yaz(120), "2 saat")
        self.assertEqual(muddet_yaz(0), "0 dəq")


class HadiseSini(unittest.TestCase):
    def setUp(self):
        self.sin = Sin()
        self.gelen = []

    def test_dinleyiciler_qosulma_sirasi_ile_cagirilir(self):
        self.sin.abune("mal.geldi", lambda **_: self.gelen.append("birinci"))
        self.sin.abune("mal.geldi", lambda **_: self.gelen.append("ikinci"))
        self.assertEqual(self.sin.yay("mal.geldi"), 2)
        self.assertEqual(self.gelen, ["birinci", "ikinci"])

    def test_yuk_adla_catir(self):
        @self.sin.abune("mal.geldi")
        def yaz(kod, miqdar):
            self.gelen.append((kod, miqdar))

        self.sin.yay("mal.geldi", kod="lak", miqdar=3)
        self.assertEqual(self.gelen, [("lak", 3)])

    def test_dinleyicisiz_hadise(self):
        self.assertEqual(self.sin.yay("heç kim"), 0)


if __name__ == "__main__":
    unittest.main()
