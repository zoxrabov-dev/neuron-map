import unittest

from jurnal.api.marsrut import Marsrutlar
from jurnal.xidmet import davamiyyet
from ortaq import ApiTest


class Marsrut(unittest.TestCase):
    def setUp(self):
        self.m = Marsrutlar()
        self.m.yol("GET", "/s/<int:n>")(lambda: None)
        self.m.yol("GET", "/h/<ad>/csv")(lambda: None)
        self.m.yol("POST", "/s")(lambda: None)

    def test_parametrler(self):
        self.assertEqual(self.m.tap("GET", "/s/12")[2], {"n": 12})
        self.assertEqual(self.m.tap("GET", "/h/sinif-cedveli/csv/")[2],
                         {"ad": "sinif-cedveli"})

    def test_xeta_kodlari(self):
        for metod, yol, kod in (("GET", "/s/abc", 404), ("POST", "/s/1", 405)):
            with self.assertRaises(LookupError) as x:
                self.m.tap(metod, yol)
            self.assertEqual(x.exception.args[0], kod)


class Api(ApiTest):
    def test_acarsiz(self):
        self.assertEqual(self.sorgu("GET", "/api/sagirdler")[0], 401)

    def test_css_acarsiz_aciqdir(self):
        kod, metn = self.sorgu("GET", "/css/panel.css")
        self.assertEqual(kod, 200)
        self.assertIn(".cedvel", metn)

    def test_sagird_siyahisi_ve_axtaris(self):
        self.sagird()
        self.sagird("Tural", "Həsənov", "10-B")
        acar = self.giris("muellim")
        self.assertEqual(len(self.sorgu("GET", "/api/sagirdler", acar=acar)[1]), 2)
        kod, siyahi = self.sorgu("GET", "/api/sagirdler?axtar=tur", acar=acar)
        self.assertEqual([s["ad"] for s in siyahi], ["Həsənov Tural"])

    def test_sagird_karti(self):
        s = self.sagird()
        self.qiymet(s, 80)
        davamiyyet.qeyd_et(self.t, s, "q", "2026-10-26")
        davamiyyet.qeyd_et(self.t, s, "i", "2026-10-27")
        kod, kart = self.sorgu("GET", f"/api/sagird/{s}", acar=self.giris("muellim"))
        self.assertEqual(kod, 200)
        self.assertEqual((kart["orta"], kart["kecir"], kart["davamiyyet"], kart["qaliq"]),
                         (80.0, True, 50.0, "-2,00 ₼"))

    def test_qiymetsiz_sagirdin_karti(self):
        s = self.sagird()
        kart = self.sorgu("GET", f"/api/sagird/{s}", acar=self.giris("muellim"))[1]
        self.assertEqual((kart["fennler"], kart["kecir"]), ({}, False))

    def test_muellim_qiymet_yazir_ve_duzeldir(self):
        s, acar = self.sagird(), self.giris("muellim")
        kod, cavab = self.sorgu("POST", "/api/qiymet",
                                {"sagird": s, "fenn": "riy", "bal": 70}, acar)
        self.assertEqual((kod, cavab["orta"]), (201, 70.0))
        yol = f"/api/qiymet/{cavab['id']}"
        self.assertEqual(self.sorgu("PUT", yol, {"bal": 75, "sebeb": "səhv"}, acar)[0], 200)
        self.assertEqual(self.sorgu("DELETE", yol, acar=acar)[0], 200)
        self.assertEqual(self.t.orta.fennler(s), {})

    def test_sehv_sorgular(self):
        s, acar = self.sagird(), self.giris("muellim")
        for govde, kod in (({"sagird": s, "fenn": "riy"}, 400),
                           ({"sagird": s, "fenn": "riy", "bal": 500}, 400),
                           ({"sagird": 99, "fenn": "riy", "bal": 50}, 404)):
            self.assertEqual(self.sorgu("POST", "/api/qiymet", govde, acar)[0], kod)

    def test_davamiyyet_cerimeni_qaytarir(self):
        kod, cavab = self.sorgu(
            "POST", "/api/davamiyyet",
            {"sagird": self.sagird(), "hal": "g", "deqiqe": 20, "tarix": "2026-10-26"},
            self.giris("muellim"))
        self.assertEqual((kod, cavab), (201, {"yazildi": True, "mebleg": "-0,50 ₼"}))

    def test_valideyn_oz_usagini_gorur(self):
        a, b = self.sagird(), self.sagird("Tural", "Həsənov")
        acar = self.giris("valideyn", a)
        self.assertEqual(self.sorgu("GET", f"/api/sagird/{a}", acar=acar)[0], 200)
        self.assertEqual(self.sorgu("GET", f"/api/cixaris/{a}", acar=acar)[0], 200)
        self.assertEqual(self.sorgu("GET", f"/api/sagird/{b}", acar=acar)[0], 403)
        self.assertEqual(self.sorgu("GET", "/api/sagirdler", acar=acar)[0], 403)

    def test_hesabat_sehifesi_suzgecle(self):
        self.qiymet(self.sagird(), 70)
        self.qiymet(self.sagird("Tural", "Həsənov", "10-B"), 80)
        kod, html = self.sorgu("GET", "/hesabat/reytinq?sinif=9-A", acar=self.giris("muellim"))
        self.assertEqual(kod, 200)
        self.assertIn("Quliyeva Aysel", html)
        self.assertNotIn("Həsənov Tural", html)

    def test_hesabat_json(self):
        self.qiymet(self.sagird(), 70)
        kod, h = self.sorgu("GET", "/api/hesabat/reytinq", acar=self.giris("muhasib"))
        self.assertEqual(h["setirler"], [
            {"yer": 1, "sagird": "Quliyeva Aysel", "sinif": "9-A", "orta": 70.0}])

    def test_arxiv(self):
        self.sagird()
        self.emr("ixrac", "--sinif", "9a", "--ay", "2026-10")
        kod, fayllar = self.sorgu("GET", "/api/arxiv/9-A", acar=self.giris("muellim"))
        self.assertEqual([(f["sinif"], f["ay"]) for f in fayllar], [("9-A", "2026-10")])
