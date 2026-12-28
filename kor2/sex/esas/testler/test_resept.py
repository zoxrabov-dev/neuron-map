import unittest

from istehsal.model import SexXetasi, Tapilmadi
from istehsal.resept import metnden
from testler.komek import SexTesti


class ReseptMetni(unittest.TestCase):
    def test_miqdar_ve_say(self):
        self.assertEqual(metnden("ayaq x4 + ust_lovhe + lak 0,4"), {"ayaq": 4, "ust_lovhe": 1, "lak": 0.4})

    def test_tekrar_hisse_toplanir(self):
        self.assertEqual(metnden("vint x8 + lak 0.1 + vint x4"), {"vint": 12, "lak": 0.1})

    def test_qarisiq_yazi_xeta_verir(self):
        for metn in ("ayaq x4 +", "üst lövhə 2 ədəd", ""):
            with self.subTest(metn), self.assertRaises(ValueError):
                metnden(metn)


class Kitab(SexTesti):
    def test_yarimfabrikatlar_acilir(self):
        cem = self.sex.resept.ac("masa")
        self.assertEqual(set(cem), {"taxta", "lak", "yapisqan", "vint"})
        self.assertAlmostEqual(cem["taxta"], 4 * 0.12 + 1.2)
        self.assertAlmostEqual(cem["lak"], 4 * 0.02 + 0.4)
        self.assertEqual(cem["vint"], 16)

    def test_say_ile_vurulur(self):
        self.assertAlmostEqual(self.sex.resept.ac("stul", 10)["taxta"], 8.3)

    def test_oxu_resepti_acmir(self):
        self.assertEqual(self.sex.resept.oxu("masa"), {"ayaq": 4, "lak": 0.4, "ust_lovhe": 1, "vint": 16})

    def test_yazanda_kohne_resept_evez_olunur(self):
        self.sex.resept.ac("masa")
        self.sex.resept.yaz("ayaq", {"taxta": 0.2})
        self.assertEqual(self.sex.resept.oxu("ayaq"), {"taxta": 0.2})
        self.assertAlmostEqual(self.sex.resept.ac("masa")["taxta"], 4 * 0.2 + 1.2)

    def test_namelum_hisse_yazilmir(self):
        with self.assertRaises(Tapilmadi):
            self.sex.resept.yaz("stul", {"mərmər": 1})
        self.assertIn("parca", self.sex.resept.oxu("stul"))

    def test_ozune_qayidan_resept(self):
        self.sex.resept.yaz("ayaq", {"ust_lovhe": 1})
        self.sex.resept.yaz("ust_lovhe", {"ayaq": 1})
        with self.assertRaisesRegex(SexXetasi, "özünə qayıdır"):
            self.sex.resept.ac("masa")

    def test_emek_yarimfabrikatla_birlikde(self):
        self.assertEqual(self.sex.resept.emek_deq("masa"), 90 + 4 * 10 + 25)
        self.assertEqual(self.sex.resept.emek_deq("ayaq"), 10)


if __name__ == "__main__":
    unittest.main()
