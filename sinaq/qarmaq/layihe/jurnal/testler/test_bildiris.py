from jurnal.xidmet import davamiyyet
from ortaq import JurnalTest


class Bildirisler(JurnalTest):
    def test_asagi_bal(self):
        s = self.sagird(valideyn="Rəna Quliyeva")
        self.qiymet(s, 41)
        self.assertEqual(self.metnler(), [])
        self.qiymet(s, 30)
        metn, = self.metnler()
        self.assertIn("Hörmətli Rəna Quliyeva", metn)
        self.assertIn("30.10.2026", metn)
        self.assertIn("Riyaziyyat fənnindən 30 bal", metn)

    def test_asagi_balda_teze_orta(self):
        s = self.sagird()
        self.qiymet(s, 60)
        self.t.orta.umumi(s)
        self.qiymet(s, 30)
        self.assertIn("orta balı indi 45.0", self.metnler()[0])

    def test_qayibda_cerime_yazilir(self):
        davamiyyet.qeyd_et(self.t, self.sagird(), "q", "2026-10-26")
        metn, = self.metnler()
        self.assertIn("26.10.2026 tarixində dərsdə olmayıb (qayıb)", metn)
        self.assertIn("cərimə: 2,00 ₼", metn)

    def test_gecikme(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "g", "2026-10-26", 3)
        self.assertEqual(self.metnler(), [])
        davamiyyet.qeyd_et(self.t, s, "g", "2026-10-27", 15)
        self.assertIn("15 dəqiqə gecikib", self.metnler()[0])

    def test_metnde_doldurulmamis_yer_qalmir(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-26")
        davamiyyet.qeyd_et(self.t, s, "g", "2026-10-27", 15)
        self.qiymet(s, 10)
        self.t.maliyye.yaz(s, -900, "teqaud")
        self.t.bildiris.borc_xatirlat()
        self.assertEqual(len(self.metnler()), 4)
        for b in self.t.bildiris.gozleyenler():
            self.assertNotIn("$", b["basliq"] + b["metn"])

    def test_borc_xatirlatmasi_hedden_sonra(self):
        s = self.sagird()
        self.t.maliyye.yaz(s, -499, "qayib")
        self.assertEqual(self.t.bildiris.borc_xatirlat(), 0)
        self.t.maliyye.yaz(s, -1, "qayib")
        self.assertEqual(self.t.bildiris.borc_xatirlat(), 1)
        self.assertIn("5,00 ₼", self.metnler()[0])

    def test_qovluga_gonderilir(self):
        self.qiymet(self.sagird("Şəhla", "Çobanova"), 20)
        self.assertEqual(self.t.bildiris.gonder(), 1)
        self.assertEqual(self.metnler(), [])
        fayl, = (self.t.qovluq / "gonderilen").iterdir()
        self.assertIn("cobanova", fayl.name)
        self.assertIn("Çobanova Şəhla", self.gonderilen()[0])

    def test_sms_latin_ve_qisa(self):
        s = self.sagird(kanal="sms", elaqe="+994500000000")
        self.qiymet(s, 20)
        self.t.bildiris.gonder()
        elaqe, metn = self.gonderilen()[0].rstrip("\n").split("\t")
        self.assertEqual(elaqe, "+994500000000")
        self.assertLessEqual(len(metn), 160)
        self.assertNotIn("ə", metn)

    def test_kanalsiz_sagirde_fayl_yazilmir(self):
        self.qiymet(self.sagird(kanal="yox"), 20)
        self.assertEqual(self.t.bildiris.gonder(), 1)
        self.assertEqual(self.gonderilen(), [])
