import json
import re
import threading
import unittest
from datetime import date
from http.client import HTTPConnection

from istehsal import server
from testler.komek import EYRI_MASA, GUN, YAXSI_MASA, SexTesti


class Api(SexTesti):
    def sorgu(self, metod, unvan, govde=None):
        status, _, metn = server.cavabla(self.sex, metod, unvan, govde)
        return status, json.loads(metn)

    def test_sifarisler(self):
        self.sifaris("masa", 2, date(2026, 12, 25), musteri="Aygün", oncelik=1)
        self.sifaris("stul", 5)
        status, siyahi = self.sorgu("GET", "/api/sifarisler")
        self.assertEqual((status, len(siyahi)), (200, 2))
        self.assertEqual(
            next(s for s in siyahi if s["musteri"] == "Aygün"),
            {
                "kod": "S-2026-0001",
                "musteri": "Aygün",
                "mehsul": "Masa «Nar»",
                "say": 2,
                "son_tarix": "25.12.2026",
                "tecili": True,
                "veziyyet": "qaralama",
                "veziyyet_adi": "Qaralama",
                "novbeti": ["planlandi", "legv"],
            },
        )
        self.assertEqual(self.sorgu("GET", "/api/sifarisler?veziyyet=hazir"), (200, []))

    def test_yeni_sifaris(self):
        status, s = self.sorgu("POST", "/api/sifaris", {"mehsul": "stul", "say": 6, "son_tarix": "2027-01-15"})
        self.assertEqual((status, s["say"], s["son_tarix"]), (201, 6, "15.01.2027"))
        self.assertEqual(len(self.sorgu("GET", "/api/sifarisler")[1]), 1)

    def test_bir_sifaris_maya_ile(self):
        kod = self.sifaris("masa", 10).kod
        status, s = self.sorgu("GET", f"/api/sifaris/{kod}")
        self.assertEqual((status, s["kod"], s["cemi"]), (200, kod, 102985))
        self.assertEqual(sum(x["mebleg"] for x in s["maya"]), 102985)

    def test_kecid(self):
        self.stok_vur()
        kod = self.sifaris("masa").kod
        status, s = self.sorgu("POST", f"/api/sifaris/{kod}/kec", {"veziyyet": "planlandi"})
        self.assertEqual((status, s["veziyyet_adi"]), (200, "Planda"))

    def test_keyfiyyet_yoxlamasi(self):
        self.stok_vur()
        kod = self.sifaris("masa", 2).kod
        self.apar(kod, "planlandi", "istehsalda", "yoxlamada")
        status, netice = self.sorgu("POST", f"/api/sifaris/{kod}/yoxla", {"nusxeler": [YAXSI_MASA, EYRI_MASA]})
        self.assertEqual(status, 200)
        self.assertEqual(netice, {"yoxlanan": 2, "zay": 1, "sebebler": {"hundurluk": 1}, "qerar": "duzelis"})

    def test_xeta_kodlari(self):
        kod = self.sifaris("masa").kod
        kec = f"/api/sifaris/{kod}/kec"
        self.assertEqual(self.sorgu("GET", "/api/sifaris/S-2026-0099")[0], 404)
        self.assertEqual(self.sorgu("POST", kec, {"veziyyet": "hazir"})[0], 409)
        self.assertEqual(self.sorgu("POST", kec, {})[0], 400)
        self.assertEqual(self.sorgu("POST", "/api/sifaris", {"mehsul": "masa", "say": 0, "son_tarix": "x"})[0], 400)
        self.assertEqual(self.sorgu("GET", "/api/yoxdur")[0], 404)
        self.assertEqual(self.sorgu("DELETE", "/api/anbar")[0], 404)

    def test_xammal_catmayanda_409(self):
        kod = self.sifaris("masa").kod
        status, cavab = self.sorgu("POST", f"/api/sifaris/{kod}/kec", {"veziyyet": "planlandi"})
        self.assertEqual(status, 409)
        self.assertIn("çatmır", cavab["xeta"])

    def test_anbar_ayrilanla_birlikde(self):
        self.stok_vur()
        self.sex.anbar.ayir("S-1", {"lak": 4})
        lak = next(x for x in self.sorgu("GET", "/api/anbar")[1] if x["kod"] == "lak")
        self.assertEqual((lak["vahid"], lak["ayrilan"]), ("l", 4))

    def test_az_qalan(self):
        self.stok_vur(taxta=60, vint=1000, lak=1.5, yapisqan=5, parca=20)
        self.assertEqual(server.az_qalan(self.sex, {}, None), [{"kod": "lak", "ad": "Lak", "qaliq": 1.5, "minimum": 2}])

    def test_plan_gunden_baslayir(self):
        self.stok_vur()
        self.apar(self.sifaris("stul", 2).kod, "planlandi")
        status, setirler = self.sorgu("GET", "/api/plan?gun=20.12.2026")
        self.assertEqual(status, 200)
        self.assertEqual(
            setirler, [{"sifaris_kod": "S-2026-0001", "gun": "21.12.2026", "novbe": "seher", "deqiqe": 170}]
        )


class Panel(SexTesti):
    def al(self, unvan):
        return server.cavabla(self.sex, "GET", unvan)

    def test_paneldeki_her_unvan_cavab_verir(self):
        self.sex.hesabat.yaz("gunluk", GUN, "hesabat")
        status, nov, html = self.al("/")
        self.assertEqual((status, nov), (200, "text/html"))
        unvanlar = re.findall(r'href="([^"]+)"', html)
        unvanlar += ["/api/" + ad for ad in re.findall(r"al\('([^']+)'\)", html)]
        self.assertGreater(len(unvanlar), 4)
        for unvan in unvanlar:
            with self.subTest(unvan):
                self.assertEqual(self.al(unvan)[0], 200)

    def test_son_hesabat_en_tezesidir(self):
        self.assertEqual(self.al("/hesabat/son")[0], 404)
        for gun in (date(2026, 12, 2), date(2026, 11, 30), date(2026, 9, 15)):
            self.sex.hesabat.yaz("gunluk", gun, self.sex.hesabat.gunluk(gun))
        status, _, metn = self.al("/hesabat/son")
        self.assertEqual(status, 200)
        self.assertIn("02.12.2026", metn)

    def test_sifaris_vereqi(self):
        kod = self.sifaris("stul", musteri="Orxan").kod
        status, nov, html = self.al(f"/hesabat/sifaris/{kod}")
        self.assertEqual((status, nov), (200, "text/html"))
        self.assertIn("Orxan", html)


class Sebeke(SexTesti):
    def setUp(self):
        super().setUp()
        srv = server.server_qur(self.sex, port=0)
        is_axini = threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.02})
        is_axini.start()
        self.addCleanup(is_axini.join)
        self.addCleanup(srv.server_close)
        self.addCleanup(srv.shutdown)
        self.xett = HTTPConnection(*srv.server_address, timeout=15)
        self.addCleanup(self.xett.close)

    def sorgu(self, metod, unvan, govde=None):
        self.xett.request(metod, unvan, govde)
        cavab = self.xett.getresponse()
        return cavab.status, cavab.getheader("Content-Type"), cavab.read().decode("utf-8")

    def test_sifaris_verilir_ve_siyahiya_dusur(self):
        govde = json.dumps({"mehsul": "masa", "say": 2, "son_tarix": "25.12.2026", "musteri": "Günel"})
        self.assertEqual(self.sorgu("POST", "/api/sifaris", govde.encode("utf-8"))[0], 201)
        status, nov, metn = self.sorgu("GET", "/api/sifarisler")
        self.assertEqual((status, nov), (200, "application/json; charset=utf-8"))
        self.assertEqual(json.loads(metn)[0]["musteri"], "Günel")

    def test_pozuq_govde(self):
        self.assertEqual(self.sorgu("POST", "/api/sifaris", b"{mehsul")[0], 400)

    def test_uslub_css_kimi_gelir(self):
        status, nov, metn = self.sorgu("GET", "/uslub.css")
        self.assertEqual((status, nov), (200, "text/css; charset=utf-8"))
        self.assertIn(".nisan", metn)


if __name__ == "__main__":
    unittest.main()
