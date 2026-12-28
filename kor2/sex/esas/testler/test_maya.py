import unittest

from istehsal import keyfiyyet, maya, qirinti
from testler.komek import EYRI_MASA, GUN, YAXSI_MASA, SexTesti


class MayaHesabi(SexTesti):
    def xercler(self, kod):
        """Başlıq → məbləğ (qəpik)."""
        return {s.basliq: s.mebleg for s in maya.hesabla(self.sex, kod).setirler}

    def test_proqnoz_kart_qiymeti_ile(self):
        kod = self.sifaris("masa", 10).kod
        x = self.xercler(kod)
        self.assertEqual(x["Xammal"], 43546 + 800 + 4845 + 960)
        self.assertEqual(x["Enerji"], 3100)  # 1550 dəqiqə, saatı 1,20

    def test_gece_isi_bahadir(self):
        kod = self.sifaris("masa", 10).kod
        self.assertEqual(self.xercler(kod)["Əmək haqqı"], 16792 + 1599)
        self.sex.ayar.qoy("novbe.gece.isci", 0)
        self.assertEqual(self.xercler(kod)["Əmək haqqı"], 16792)

    def test_qaime_birbasa_xerclerden_goturulur(self):
        x = self.xercler(self.sifaris("masa", 10).kod)
        birbasa = x["Xammal"] + x["Əmək haqqı"] + x["Enerji"]
        self.assertEqual(birbasa, 71642)
        self.assertEqual(x["Qaimə xərci"], 10746)

    def test_satis_qiymeti(self):
        hesab = maya.hesabla(self.sex, self.sifaris("masa", 10).kod)
        self.assertEqual(hesab.cemi, 102985)
        self.assertEqual(hesab.bir_ededi, 10298)

    def test_ise_cixandan_sonra_faktiki_xammal(self):
        self.stok_vur()
        kod = self.sifaris("stul", 4).kod
        evvel = self.xercler(kod)["Xammal"]
        self.apar(kod, "planlandi", "istehsalda")
        self.sex.anbar.medaxil("parca", 100, 5000, GUN)  # sonrakı bahalı alış bu işə dəymir
        self.assertEqual(self.xercler(kod)["Xammal"], evvel)

    def test_teze_alis_proqnozu_deyisir(self):
        self.stok_vur()
        kod = self.sifaris("stul", 4).kod
        evvel = self.xercler(kod)["Xammal"]
        self.sex.anbar.medaxil("parca", 20, 2150, GUN)  # orta qiymət 11,50-dən 16,50-yə qalxır
        self.assertEqual(self.xercler(kod)["Xammal"], evvel + 1050)

    def test_sonulu_qayda_hesaba_girmir(self):
        kod = self.sifaris("masa", 10).kod
        self.sex.ayar.qoy("maya.sonulu", ["enerji"])
        x = self.xercler(kod)
        self.assertNotIn("Enerji", x)
        self.assertEqual(x["Qaimə xərci"], 10281)

    def test_qayidan_qirinti_xerci_azaldir(self):
        self.stok_vur()
        kod = self.sifaris("masa", 10).kod
        self.apar(kod, "planlandi", "istehsalda")
        evvel = maya.hesabla(self.sex, kod).cemi
        qirinti.yaz(self.sex, kod, "taxta", 1.5, GUN, yararli=True)
        self.assertEqual(self.xercler(kod)["Qayıdan qırıntı"], -1800)
        self.assertLess(maya.hesabla(self.sex, kod).cemi, evvel)

    def test_zayin_xerci_qalanlarin_ustune_dusur(self):
        self.stok_vur()
        kod = self.sifaris("masa", 30).kod
        self.sex.anbar.medaxil("lak", 10, tarix=GUN)
        self.apar(kod, "planlandi", "istehsalda", "yoxlamada")
        self.assertEqual(self.xercler(kod)["Zayın payı"], 0)
        keyfiyyet.yoxla(self.sex, kod, [YAXSI_MASA] * 29 + [EYRI_MASA], GUN)
        x = self.xercler(kod)
        evvelkiler = sum(m for ad, m in x.items() if ad not in ("Zayın payı", "Mənfəət"))
        self.assertEqual(x["Zayın payı"], round(evvelkiler / 30))


if __name__ == "__main__":
    unittest.main()
