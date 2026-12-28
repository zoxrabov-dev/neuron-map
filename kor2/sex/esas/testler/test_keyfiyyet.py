import unittest
from datetime import date

from istehsal import keyfiyyet, qirinti
from istehsal.baza import sifaris as sifaris_baza
from istehsal.model import SexXetasi
from testler.komek import EYRI_MASA, GUN, YAXSI_MASA, SexTesti


class Qaydalar(unittest.TestCase):
    def test_nusxe_sayi(self):
        self.assertEqual([keyfiyyet.nusxe_sayi(n) for n in (1, 10, 11, 50, 51)], [1, 10, 10, 10, 11])

    def test_zay_hedde_beraberdirse_qebul_olunur(self):
        self.assertEqual(keyfiyyet.qerar(20, 1, 5), "qebul")
        self.assertEqual(keyfiyyet.qerar(20, 2, 5), "duzelis")

    def test_hedden_bir_az_cox_duzelise_qayidir(self):
        self.assertEqual(keyfiyyet.qerar(17, 1, 5), "duzelis")  # 5,9 %

    def test_qusurlar_meyar_adi_ile(self):
        hedler = {
            "hundurluk": {"nov": "araliq", "az": 440, "cox": 460},
            "yuk": {"nov": "en_az", "hedd": 110},
            "sethi": {"nov": "olmaz", "siyahi": ["çat"]},
        }
        self.assertEqual(keyfiyyet.qusurlar({"hundurluk": 460, "yuk": 110, "sethi": ["toz"]}, hedler), [])
        self.assertEqual(
            keyfiyyet.qusurlar({"hundurluk": 461, "yuk": 90, "sethi": ["toz", "çat"]}, hedler),
            ["hundurluk", "yuk", "sethi"],
        )
        self.assertEqual(keyfiyyet.qusurlar({"hundurluk": 450, "sethi": []}, hedler), ["yuk"])


class Yoxlama(SexTesti):
    def yoxlamada(self, say):
        self.stok_vur()
        s = self.sifaris(say=say)
        self.apar(s.kod, "planlandi", "istehsalda", "yoxlamada")
        return s.kod

    def veziyyet(self, kod):
        return sifaris_baza.tap(self.sex.conn, kod).veziyyet

    def test_yaxsi_mehsul_hazir_olur(self):
        kod = self.yoxlamada(3)
        netice = keyfiyyet.yoxla(self.sex, kod, [YAXSI_MASA] * 3, GUN)
        self.assertEqual((netice.zay, netice.qerar), (0, "qebul"))
        self.assertEqual(self.veziyyet(kod), "hazir")

    def test_zay_cox_olanda_duzelise_qayidir(self):
        kod = self.yoxlamada(3)
        netice = keyfiyyet.yoxla(self.sex, kod, [YAXSI_MASA, EYRI_MASA, YAXSI_MASA], GUN)
        self.assertEqual((netice.zay, netice.sebebler), (1, {"hundurluk": 1}))
        self.assertEqual(self.veziyyet(kod), "duzelisde")

    def test_duzelisden_sonra_tezeden_yoxlanir(self):
        kod = self.yoxlamada(2)
        keyfiyyet.yoxla(self.sex, kod, [EYRI_MASA] * 2, GUN)
        self.apar(kod, "yoxlamada")
        keyfiyyet.yoxla(self.sex, kod, [YAXSI_MASA] * 2, GUN)
        self.assertEqual(self.veziyyet(kod), "hazir")
        self.assertEqual(keyfiyyet.zay_faizi(self.sex, "masa"), 50.0)

    def test_nusxe_azdirsa_yoxlama_bas_tutmur(self):
        kod = self.yoxlamada(12)
        with self.assertRaisesRegex(SexXetasi, "ən azı 10"):
            keyfiyyet.yoxla(self.sex, kod, [YAXSI_MASA] * 9, GUN)
        self.assertEqual(self.veziyyet(kod), "yoxlamada")
        self.assertEqual(keyfiyyet.zay_faizi(self.sex, "masa"), 0)

    def test_istehsalda_olan_yoxlanmir(self):
        self.stok_vur()
        s = self.sifaris()
        self.apar(s.kod, "planlandi", "istehsalda")
        with self.assertRaises(SexXetasi):
            keyfiyyet.yoxla(self.sex, s.kod, [YAXSI_MASA], GUN)


class Qirinti(SexTesti):
    def setUp(self):
        super().setUp()
        self.stok_vur()
        self.kod = self.sifaris(say=10).kod
        self.apar(self.kod, "planlandi", "istehsalda")

    def test_yararsiz_qirinti_butov_itkidir(self):
        self.assertEqual(qirinti.yaz(self.sex, self.kod, "taxta", 1.5, GUN), 3600)
        self.assertEqual(self.sex.anbar.qaliq("taxta"), 41.856)

    def test_yararli_qirinti_anbara_yari_qiymete_qayidir(self):
        self.assertEqual(qirinti.yaz(self.sex, self.kod, "taxta", 1.5, GUN, yararli=True), 1800)
        self.assertEqual(self.sex.anbar.qaliq("taxta"), 43.356)

    def test_ayliq_hesab(self):
        qirinti.yaz(self.sex, self.kod, "lak", 0.1, GUN)
        qirinti.yaz(self.sex, self.kod, "taxta", 1.0, GUN)
        qirinti.yaz(self.sex, self.kod, "taxta", 0.5, date(2026, 12, 30))
        qirinti.yaz(self.sex, self.kod, "taxta", 4.0, date(2027, 1, 2))
        self.assertEqual(
            qirinti.ayliq(self.sex, 2026, 12),
            [
                {"kod": "taxta", "miqdar": 1.5, "itki": 3600, "faiz": 8.3},
                {"kod": "lak", "miqdar": 0.1, "itki": 98, "faiz": 2.0},
            ],
        )

    def test_normadan_artiq_itki(self):
        qirinti.yaz(self.sex, self.kod, "lak", 0.1, GUN)  # 2 %, norma 3 %
        qirinti.yaz(self.sex, self.kod, "taxta", 1.6, GUN)  # 8,8 %, norma 8 %
        self.assertEqual(qirinti.normadan_artiq(self.sex, 2026, 12), ["taxta"])


if __name__ == "__main__":
    unittest.main()
