import io
import os

from jurnal.emr.esas import basla
from ortaq import JurnalTest


class Emrler(JurnalTest):
    def test_gunluk_is(self):
        self.assertIn("Quliyeva Aysel", self.emr(
            "sagird-elave", "--ad", "aysel", "--soyad", "quliyeva", "--sinif", "9a"))
        self.assertEqual(self.emr("qiymet", "--sagird", 1, "--fenn", "riy", "--bal", 72),
                         "yazıldı, ümumi orta 72.0")
        self.assertEqual(self.emr("davamiyyet", "--sagird", 1, "--hal", "q",
                                  "--tarix", "26.10.2026"), "26.10.2026: qayıb, -2,00 ₼")
        self.assertEqual(self.emr("odenis", "--sagird", 1, "--mebleg", "0,50"),
                         "0,50 ₼ qəbul olundu, qalıq -1,50 ₼")
        self.assertEqual(self.emr("qaliq", "--sagird", 1), "-1,50 ₼")

    def test_sagird_siyahisi(self):
        self.sagird()
        setirler = self.emr("sagirdler", "--sinif", "9-A").splitlines()
        self.assertEqual(len(setirler), 3)
        self.assertIn("Quliyeva Aysel", setirler[2])

    def test_hesabat_formatlari(self):
        self.qiymet(self.sagird(), 20)
        self.assertIn("Quliyeva Aysel", self.emr("hesabat", "--nov", "reytinq"))
        self.assertEqual(
            self.emr("hesabat", "--nov", "reytinq", "--format", "csv").splitlines()[1],
            "1;Quliyeva Aysel;9-A;20.0")
        self.assertIn("<table", self.emr("hesabat", "--nov", "reytinq", "--format", "html"))
        self.assertIn("\n!", self.emr("hesabat", "--nov", "reytinq", "--format", "cap"))

    def test_bos_hesabat(self):
        self.assertIn("məlumat yoxdur", self.emr("hesabat", "--nov", "borclar"))

    def test_heftelik(self):
        s = self.sagird()
        self.qiymet(s, 80)
        self.t.maliyye.yaz(s, -300, "qayib")
        metn = self.emr("heftelik")
        self.assertIn("Reytinq", metn)
        self.assertIn("-3,00 ₼", metn)

    def test_gece_isleri(self):
        s = self.sagird()
        self.qiymet(s, 30)
        self.t.maliyye.yaz(s, -700, "qayib")
        cavab = self.emr("gece")
        self.assertNotIn("XƏTA", cavab)
        self.assertEqual(len(self.gonderilen()), 2)
        self.assertIn("Riyaziyyat", self.emr("hesabat", "--nov", "fenn-xulase"))

    def test_ay_bagla(self):
        s = self.sagird()
        self.emr("davamiyyet", "--sagird", s, "--hal", "i", "--tarix", "2026-10-26")
        self.assertEqual(self.emr("ay-bagla", "2026-10"),
                         "oktyabr 2026 bağlandı: 1 şagird, bonus 1")
        self.assertIn("Əla davamiyyət", self.emr("hesabat", "--nov", "hereket"))

    def test_idxal_fayldan(self):
        self.sagird()
        yol = os.path.join(self.t.qovluq, "a.csv")
        with open(yol, "w", encoding="utf-8-sig") as f:
            f.write("Şagird;Sinif;Fənn;Bal\nQuliyeva Aysel;9-A;riy;80\nBaşqa Biri;9-A;riy;1\n")
        cavab = self.emr("idxal", yol, "--muellim", "Nailə").splitlines()
        self.assertEqual(cavab[0], "1 sətir yazıldı")
        self.assertIn("sətir 3", cavab[1])
        self.assertIn("Nailə", self.emr("hesabat", "--nov", "muellim-fealligi"))

    def test_ixrac_ve_arxiv(self):
        self.sagird()
        self.assertEqual(self.emr("arxiv"), "arxiv boşdur")
        self.emr("ixrac", "--sinif", "9-A", "--ay", "2026-10")
        self.assertIn("oktyabr 2026", self.emr("arxiv", "--sinif", "9-A"))


class Basla(JurnalTest):
    def basla(self, *argv):
        cixis = io.StringIO()
        baza = os.path.join(self.t.qovluq, "m.db")
        return basla(["--baza", baza, *argv], cixis), cixis.getvalue()

    def test_baza_faylda_qalir(self):
        kod, _ = self.basla("sagird-elave", "--ad", "Aysel", "--soyad", "Quliyeva",
                            "--sinif", "9-A")
        self.assertEqual(kod, 0)
        self.assertIn("Quliyeva Aysel", self.basla("sagirdler")[1])

    def test_xeta_kodlari(self):
        self.assertEqual(self.basla("uydurma")[0], 2)
        kod, metn = self.basla("qaliq", "--sagird", "x")
        self.assertEqual(kod, 2)
        self.assertEqual(self.basla("odenis", "--sagird", "9", "--mebleg", "1")[0], 1)
