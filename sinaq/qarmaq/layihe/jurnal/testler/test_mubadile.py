from jurnal.hesabat import reyestr
from jurnal.mubadile import arxiv, idxal, ixrac
from ortaq import JurnalTest


class Csv(JurnalTest):
    def test_qiymet_gedib_qayidir(self):
        a = self.sagird()
        self.qiymet(a, 80, tarix="2026-10-05", nov="ksq", muellim="Nailə")
        self.qiymet(a, 50, "az", tarix="2026-10-06")
        metn = ixrac.qiymetler(self.t, "9-A", "2026-10")
        evvel = self.t.qiymet_anbari.sagird_uzre(a)
        for q in evvel:
            self.t.qiymet.legv_et(q["id"])
        netice = idxal.qiymetler(self.t, metn)
        self.assertEqual((netice.ugurlu, netice.xetalar), (2, []))
        sonra = self.t.qiymet_anbari.sagird_uzre(a)
        for q in evvel + sonra:
            q.pop("id")
        self.assertEqual(sonra, evvel)

    def test_ixrac_ay_siniri(self):
        s = self.sagird()
        self.qiymet(s, 80, tarix="2026-09-30")
        self.qiymet(s, 81, tarix="2026-10-01")
        metn = ixrac.qiymetler(self.t, "9-A", "2026-09")
        self.assertIn(";80;", metn)
        self.assertNotIn(";81;", metn)

    def test_ixrac_soyad_sirasi(self):
        for ad, soyad in (("Tural", "Vəliyev"), ("Aysel", "Quliyeva"), ("Leyla", "Abbasova")):
            self.sagird(ad, soyad)
        setirler = ixrac.sagirdler(self.t, "9-A").splitlines()[1:]
        self.assertEqual([s.split(";")[0] for s in setirler],
                         ["Abbasova", "Quliyeva", "Vəliyev"])

    def test_sehv_setir_nomresi(self):
        self.sagird()
        metn = ("Şagird;Sinif;Fənn;Bal\nQuliyeva Aysel;9-A;riy;80\n;;;\n"
                "Yox Kimsə;9-A;riy;80\nquliyeva aysel;9a;Fizika;180\n")
        netice = idxal.qiymetler(self.t, metn)
        self.assertEqual(netice.ugurlu, 1)
        self.assertEqual([n for n, _ in netice.xetalar], [4, 5])

    def test_catmayan_sutun(self):
        with self.assertRaises(idxal.IdxalXetasi):
            idxal.qiymetler(self.t, "Şagird;Bal\nA;5\n")

    def test_idxal_qiymetleri_ortani_bonusu_bildirisi_isledir(self):
        s = self.sagird()
        self.qiymet(s, 60)
        self.assertEqual(self.t.orta.umumi(s), 60.0)
        idxal.qiymetler(self.t, "Şagird;Sinif;Fənn;Bal;Növ\n"
                                "Quliyeva Aysel;9-A;riy;96;ksq\nQuliyeva Aysel;9-A;fiz;20;\n")
        self.assertEqual(self.t.orta.fennler(s), {"riy": 84.0, "fiz": 20.0})
        self.assertEqual(self.t.maliyye.qaliq(s), 300)
        self.assertEqual(len(self.metnler()), 1)

    def test_sagird_idxali(self):
        netice = idxal.sagirdler(
            self.t, "Soyad;Ad;Sinif;Valideyn\nHəsənov;tural;9b;Kamil Həsənov\nX;;9b;\n")
        self.assertEqual((netice.ugurlu, len(netice.xetalar)), (1, 1))
        self.assertEqual(self.t.sagirdler.hamisi()[0].tam_ad, "Həsənov Tural")

    def test_muhasibin_doldurdugu_siyahi(self):
        a, b = self.sagird(), self.sagird("Tural", "Həsənov")
        self.t.maliyye.yaz(a, -125050, "qayib")
        self.t.maliyye.yaz(b, -800, "qayib")
        metn = ixrac.hesabat_csv(reyestr.qur(self.t, "borclar"))
        basliq, birinci, ikinci = metn.splitlines()
        dolu = "\n".join([basliq, birinci + "tam", ikinci + "3,50"])
        netice = idxal.odenisler(self.t, dolu)
        self.assertEqual((netice.ugurlu, netice.xetalar), (2, []))
        self.assertEqual((self.t.maliyye.qaliq(a), self.t.maliyye.qaliq(b)), (0, -450))


class Arxiv(JurnalTest):
    def test_yazilan_fayl_arxivde_gorunur(self):
        self.qiymet(self.sagird(), 70, tarix="2026-09-10")
        ixrac.fayla(self.t, "qiymet", "9a", "2026-09")
        ixrac.fayla(self.t, "sagird", "9a", "2026-10")
        ixrac.fayla(self.t, "qiymet", "10b", "2026-10")
        self.assertEqual([(f["nov"], f["ay"]) for f in arxiv.siyahi(self.t, "9-A")],
                         [("sagird", "2026-10"), ("qiymet", "2026-09")])

    def test_kohneler_temizlenir_yad_fayl_qalir(self):
        for ay in ("2025-09", "2025-10", "2026-10"):
            ixrac.fayla(self.t, "qiymet", "9-A", ay)
        (self.t.ixrac_qovlugu() / "qeyd.csv").write_text("x", encoding="utf-8")
        self.assertEqual(len(arxiv.temizle(self.t)), 1)
        self.assertEqual([f["ay"] for f in arxiv.siyahi(self.t)], ["2026-10", "2025-10"])
        self.assertTrue((self.t.ixrac_qovlugu() / "qeyd.csv").exists())

    def test_namelum_nov(self):
        with self.assertRaises(ValueError):
            ixrac.fayla(self.t, "hamisi", "9-A", "2026-10")
