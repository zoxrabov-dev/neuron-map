from jurnal.xidmet import davamiyyet
from ortaq import JurnalTest


class Davamiyyet(JurnalTest):
    def test_istirahet_gunu(self):
        with self.assertRaises(ValueError):
            davamiyyet.qeyd_et(self.t, self.sagird(), "i", "2026-10-25")

    def test_namelum_hal(self):
        with self.assertRaises(ValueError):
            davamiyyet.qeyd_et(self.t, self.sagird(), "z")

    def test_eyni_hal_tekrar_cerime_yazmir(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-26")
        self.assertIsNone(davamiyyet.qeyd_et(self.t, s, "q", "2026-10-26"))
        self.assertEqual(self.t.maliyye.qaliq(s), -200)

    def test_sinif_gunu(self):
        a = self.sagird("Aysel", "Quliyeva")
        b = self.sagird("Tural", "Həsənov")
        self.sagird("Leyla", "Məmmədova")
        say = davamiyyet.sinif_gunu(self.t, "9-A", "2026-10-26", {a: "q", b: ("g", 12)})
        self.assertEqual(say, {"i": 1, "g": 1, "q": 1, "u": 0})

    def test_ardicil_qayib(self):
        s = self.sagird()
        for gun, hal in (("19", "q"), ("20", "i"), ("21", "q"), ("22", "q")):
            davamiyyet.qeyd_et(self.t, s, hal, f"2026-10-{gun}")
        self.assertEqual(davamiyyet.ardicil_qayib(self.t, s), 2)

    def test_uzrlu_ucun_cerime_yoxdur(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "u", "2026-10-26")
        self.assertEqual(self.t.maliyye.qaliq(s), 0)
