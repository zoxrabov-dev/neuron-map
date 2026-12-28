from jurnal.xidmet import davamiyyet
from ortaq import JurnalTest


class Hesab(JurnalTest):
    def test_guzest_daxilinde_gecikme(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "g", "2026-10-26", 5)
        self.assertEqual(self.t.maliyye.qaliq(s), 0)
        davamiyyet.qeyd_et(self.t, s, "g", "2026-10-27", 6)
        self.assertEqual(self.t.maliyye.qaliq(s), 0 - 50)

    def test_yuksek_bsq_bonus(self):
        s = self.sagird()
        self.qiymet(s, 97, nov="cari")
        self.assertEqual(self.t.maliyye.qaliq(s), 0)
        self.qiymet(s, 95, nov="bsq")
        self.assertEqual(self.t.maliyye.qaliq(s), 300)

    def test_ay_limiti(self):
        s = self.sagird()
        for gun in range(5, 10):
            davamiyyet.qeyd_et(self.t, s, "q", f"2026-10-{gun:02d}")
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-12")
        self.assertEqual(self.t.maliyye.qaliq(s), -1000)

    def test_ay_limiti_yeni_ayda_sifirlanir(self):
        s = self.sagird()
        self.t.ayar.qoy("qaydalar.ay_limiti", 300)
        for gun in ("09-29", "09-30", "10-01"):
            davamiyyet.qeyd_et(self.t, s, "q", f"2026-{gun}")
        self.assertEqual(self.t.maliyye.qaliq(s), -500)

    def test_odenis(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-26")
        self.t.maliyye.odenis(s, "1,50")
        self.assertEqual(self.t.maliyye.qaliq(s), -50)
        self.t.maliyye.odenis(s, "tam")
        self.assertEqual(self.t.maliyye.qaliq(s), 0)

    def test_borcsuza_tam_odenis_olmaz(self):
        with self.assertRaises(ValueError):
            self.t.maliyye.odenis(self.sagird(), "tam")

    def test_cixaris_qaliqla(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "q", "2026-09-28")
        davamiyyet.qeyd_et(self.t, s, "g", "2026-10-26", 20)
        setirler = self.t.maliyye.cixaris(s, "2026-10")
        self.assertEqual([(x["mebleg"], x["qaliq"]) for x in setirler],
                         [("-0,50 ₼", "-2,50 ₼")])
        self.assertIn("20 dəqiqə", setirler[0]["sebeb"])

    def test_cixarisda_boyuk_mebleg(self):
        s = self.sagird()
        self.t.maliyye.yaz(s, -125000, "teqaud", "", "2026-10-01")
        self.assertIn("250,00", self.t.maliyye.cixaris(s)[0]["mebleg"])


class AyBaglama(JurnalTest):
    def _ay(self, sagird, qayiblar=()):
        for gun in range(5, 10):
            hal = "q" if gun in qayiblar else "i"
            davamiyyet.qeyd_et(self.t, sagird, hal, f"2026-10-{gun:02d}")

    def test_ela_davamiyyete_bonus(self):
        a, b = self.sagird(), self.sagird("Tural", "Həsənov")
        self._ay(a)
        self._ay(b, qayiblar=(6,))
        self.assertEqual(self.t.maliyye.ay_bagla("2026-10"), {a: 500, b: 0})

    def test_novbeti_ayin_qayibi_tesir_etmir(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "i", "2026-09-30")
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-01")
        self.assertEqual(self.t.maliyye.ay_bagla("2026-09"), {s: 500})

    def test_iki_defe_baglanmir(self):
        self.sagird()
        self.t.maliyye.ay_bagla("2026-09")
        with self.assertRaises(ValueError):
            self.t.maliyye.ay_bagla("2026-09")
