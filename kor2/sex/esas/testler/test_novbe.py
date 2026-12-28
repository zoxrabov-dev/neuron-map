import unittest
from datetime import date

from istehsal import novbe
from istehsal.ayar import KOK, yukle

BAZAR_ERTESI = date(2026, 12, 14)
BAZAR = date(2026, 12, 20)
BAYRAM = date(2026, 12, 31)


class NovbeTesti(unittest.TestCase):
    def setUp(self):
        self.ayar = yukle(KOK / "ayar.toml")

    def test_gunduz_novbesinin_uzunlugu(self):
        self.assertEqual(novbe.uzunluq("08:00", "16:30"), 510)

    def test_gece_yarisini_kecen_novbe(self):
        self.assertEqual(novbe.uzunluq("22:00", "06:00"), 480)

    def test_novbeler_saatla_duzulur(self):
        self.ayar.qoy("novbe.axsam", {"baslama": "16:30", "bitme": "21:00", "isci": 2})
        self.assertEqual([n.ad for n in novbe.novbeler(self.ayar)], ["seher", "axsam", "gece"])

    def test_is_gunu_tutumu_fasilesiz_sayilir(self):
        self.assertEqual(novbe.tutum(BAZAR_ERTESI, self.ayar), 3 * 480 + 1 * 450)

    def test_istirahet_ve_bayramda_tutum_yoxdur(self):
        self.assertEqual(novbe.tutum(BAZAR, self.ayar), 0)
        self.assertEqual(novbe.tutum(BAYRAM, self.ayar), 0)

    def test_gece_payi(self):
        self.assertAlmostEqual(novbe.gece_payi(self.ayar), 450 / 1890)
        self.ayar.qoy("novbe.gece.isci", 0)
        self.assertEqual(novbe.gece_payi(self.ayar), 0)

    def test_briqadalar_her_hefte_surusur(self):
        bu_hefte = [novbe.briqada(BAZAR_ERTESI, i) for i in range(3)]
        self.assertEqual(sorted(bu_hefte), ["A", "B", "C"])
        self.assertEqual([novbe.briqada(BAZAR, i) for i in range(3)], bu_hefte)
        gelen_hefte = [novbe.briqada(date(2026, 12, 21), i) for i in range(3)]
        self.assertEqual(gelen_hefte, bu_hefte[1:] + bu_hefte[:1])

    def test_hefte_cedveli(self):
        setirler = novbe.hefte_cedveli(date(2026, 12, 16), self.ayar)
        self.assertEqual(len(setirler), 6 * 2)
        self.assertEqual(setirler[0][:3], (BAZAR_ERTESI, "seher", "08:00–16:30"))

    def test_bayram_hefte_cedveline_dusmur(self):
        gunler = {s[0] for s in novbe.hefte_cedveli(BAYRAM, self.ayar)}
        self.assertNotIn(BAYRAM, gunler)
        self.assertEqual(len(gunler), 4)  # 31.12 və 01.01 bayram, 03.01 bazar


if __name__ == "__main__":
    unittest.main()
