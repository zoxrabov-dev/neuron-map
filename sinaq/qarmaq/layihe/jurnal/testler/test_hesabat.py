from jurnal.hesabat import reyestr
from jurnal.hesabat.cap import cap_metni
from jurnal.hesabat.html import sehife
from jurnal.hesabat.reyestr import HesabatXetasi
from jurnal.xidmet import davamiyyet
from ortaq import JurnalTest


class Qiymet(JurnalTest):
    def test_sinif_cedveli(self):
        a = self.sagird()
        b = self.sagird("Tural", "Həsənov")
        self.qiymet(a, 80, "riy")
        self.qiymet(a, 60, "az")
        self.qiymet(b, 70, "riy")
        h = reyestr.qur(self.t, "sinif-cedveli", sinif="9-A")
        self.assertEqual(list(h.sutunlar.values()),
                         ["Şagird", "Riyaziyyat", "Azərbaycan dili", "Orta"])
        self.assertEqual(h.xanalar(), [["Həsənov Tural", 70.0, "—", 70.0],
                                       ["Quliyeva Aysel", 80.0, 60.0, 70.0]])

    def test_cedvelden_sonra_ortalar_eynidir(self):
        a = self.sagird()
        b = self.sagird("Tural", "Həsənov")
        self.qiymet(a, 60, "az")
        self.qiymet(b, 70, "riy")
        reyestr.qur(self.t, "sinif-cedveli", sinif="9-A")
        self.assertEqual((self.t.orta.umumi(a), self.t.orta.umumi(b)), (60.0, 70.0))

    def test_reytinq_beraber_yerler(self):
        for ad, soyad, bal in (("Zaur", "Vəliyev", 90), ("Aysel", "Quliyeva", 90),
                               ("Tural", "Həsənov", 95), ("Leyla", "Abbasova", 50)):
            self.qiymet(self.sagird(ad, soyad), bal)
        h = reyestr.qur(self.t, "reytinq", sinif="9-A")
        self.assertEqual([(s["yer"], s["sagird"]) for s in h.setirler],
                         [(1, "Həsənov Tural"), (2, "Quliyeva Aysel"),
                          (2, "Vəliyev Zaur"), (4, "Abbasova Leyla")])

    def test_reytinqde_qiymetsiz_sagird_sonda(self):
        self.sagird("Yeni", "Abbasov")
        self.qiymet(self.sagird(), 55)
        h = reyestr.qur(self.t, "reytinq")
        self.assertEqual([s["sagird"] for s in h.setirler],
                         ["Quliyeva Aysel", "Abbasov Yeni"])

    def test_fenn_xulase(self):
        a, b = self.sagird(), self.sagird("Tural", "Həsənov", "10-B")
        self.qiymet(a, 80)
        self.qiymet(a, 60)
        self.qiymet(b, 50)
        self.assertEqual(reyestr.qur(self.t, "fenn-xulase").setirler, [])
        self.t.orta.xulase_yaz()
        s, = reyestr.qur(self.t, "fenn-xulase").setirler
        self.assertEqual((s["fenn"], s["sagird_sayi"], s["say"], s["orta"], s["en_asagi"]),
                         ("Riyaziyyat", 2, 3, 60.0, 50.0))
        self.assertEqual(s["tarix"], "30.10.2026")

    def test_lazim_parametr(self):
        with self.assertRaises(HesabatXetasi):
            reyestr.qur(self.t, "sinif-cedveli")

    def test_namelum_hesabat(self):
        with self.assertRaises(HesabatXetasi):
            reyestr.qur(self.t, "yoxdur")


class Davamiyyet(JurnalTest):
    def test_aylig(self):
        s = self.sagird()
        for gun, hal, deqiqe in (("01", "i", 0), ("02", "g", 10), ("05", "q", 0),
                                 ("06", "u", 0)):
            davamiyyet.qeyd_et(self.t, s, hal, f"2026-10-{gun}", deqiqe)
        davamiyyet.qeyd_et(self.t, s, "q", "2026-09-30")
        h = reyestr.qur(self.t, "davamiyyet", sinif="9-A", ay="2026-10")
        self.assertEqual(h.xanalar(), [["Quliyeva Aysel", 1, 1, 1, 1, 10, "75%"]])

    def test_ay_sonrasi_dusmur(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "i", "2026-09-30")
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-01")
        h = reyestr.qur(self.t, "davamiyyet", sinif="9-A", ay="2026-09")
        self.assertEqual((h.setirler[0]["qayib"], h.setirler[0]["istirak"]), (0, 1))

    def test_ardicil(self):
        s = self.sagird(elaqe="055")
        for gun in (26, 27, 28):
            davamiyyet.qeyd_et(self.t, s, "q", f"2026-10-{gun}")
        self.sagird("Tural", "Həsənov")
        self.assertEqual(reyestr.qur(self.t, "ardicil-qayib").xanalar(),
                         [["Quliyeva Aysel", "9-A", 3, "055"]])


class Maliyye(JurnalTest):
    def test_borclar_en_boyuk_birinci(self):
        a, b = self.sagird(), self.sagird("Tural", "Həsənov")
        self.sagird("Leyla", "Abbasova")
        self.t.maliyye.yaz(a, -200, "qayib")
        self.t.maliyye.yaz(b, -350, "qayib")
        h = reyestr.qur(self.t, "borclar")
        self.assertEqual([(s["sagird"], s["qaliq"]) for s in h.setirler],
                         [("Həsənov Tural", "-3,50 ₼"), ("Quliyeva Aysel", "-2,00 ₼")])

    def test_hereket(self):
        s = self.sagird()
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-26")
        self.t.maliyye.odenis(s, "1")
        h = reyestr.qur(self.t, "hereket", ay="2026-10")
        self.assertEqual(h.xanalar(), [["Ödəniş", 1, "1,00 ₼"], ["Qayıb", 1, "-2,00 ₼"],
                                       ["Cəmi", 2, "-1,00 ₼"]])

    def test_muellim_fealligi(self):
        s = self.sagird()
        q = self.qiymet(s, 60, muellim="Nailə")
        self.qiymet(s, 70, muellim="Nailə")
        self.qiymet(s, 70, muellim="Kamran")
        self.qiymet(s, 70)
        self.t.qiymet.duzelt(q, 65, "səhv", muellim="Kamran")
        self.assertEqual(reyestr.qur(self.t, "muellim-fealligi").xanalar(),
                         [["Nailə", 2, 0, 0], ["Kamran", 1, 1, 0]])


class Sehife(JurnalTest):
    def setUp(self):
        super().setUp()
        for ad, soyad, bal in (("Aysel", "Quliyeva", 95), ("Tural", "Həsənov", 44),
                               ("Leyla", "Abbasova", 48)):
            self.qiymet(self.sagird(ad, soyad), bal)
        self.html = sehife(self.t, reyestr.qur(self.t, "reytinq", sinif="9-A"))

    def test_basliq(self):
        self.assertIn("<h1>Reytinq, 9-A</h1>", self.html)
        self.assertIn("132 nömrəli tam orta məktəb, 30.10.2026", self.html)

    def test_ad_ekranlanir(self):
        self.sagird("<b>", "Xx")
        self.assertIn("Xx &lt;b&gt;", sehife(self.t, reyestr.qur(self.t, "reytinq")))

    def test_cap_zeifleri_isareleyir(self):
        setirler = cap_metni(self.html).splitlines()
        isareli = [s for s in setirler if s.startswith("!")]
        self.assertEqual(len(isareli), 1)
        self.assertIn("Həsənov Tural", isareli[0])

    def test_capda_menyu_ve_suzgec_yoxdur(self):
        metn = cap_metni(self.html)
        self.assertIn("Reytinq, 9-A", metn)
        for artiq in ("Borc siyahısı", "Göstər", "Elektron jurnal"):
            self.assertNotIn(artiq, metn)
