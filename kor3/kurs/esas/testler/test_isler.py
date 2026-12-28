from kurs import isler
from kurs.cixis import fayl_adi, saxla, son_hesabat
from kurs.maliyye import odenis
from kurs.tedris import cedvel, davamiyyet

from .ortaq import KursTest


class GundelikIsler(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()

    def test_borc_xatirlatmasi_seher_gedir(self):
        self.telebe("Lalə Rzayeva")
        odenis.qebul_et(self.con, self.telebe(), 12000)
        self.saat("15.09.2026", "09:55")
        isler.islet(self.con)
        self.assertEqual(self.smsler("borc"), [])
        self.saat("15.09.2026", "10:05")
        isler.islet(self.con)
        [metn] = self.smsler("borc")
        self.assertIn("Lalə Rzayeva", metn)

    def test_is_gunde_bir_defe_gorulur(self):
        self.telebe()
        for vaxt in ("18:01", "18:30"):
            self.saat("06.09.2026", vaxt)
            isler.islet(self.con)
        self.assertEqual(len(self.smsler("ders")), 1)
        self.saat("08.09.2026", "18:05")
        isler.islet(self.con)
        self.assertEqual(len(self.smsler("ders")), 2)

    def test_sabahki_dersin_saati(self):
        self.telebe()
        self.saat("06.09.2026", "18:10")
        isler.islet(self.con)
        self.assertEqual(self.smsler("ders"), ["Sabah saat 18:30 dərsiniz var: İngilis dili."])

    def test_cox_ders_buraxanlar(self):
        for ad in ("Əli Vəliyev", "Lalə Rzayeva"):
            self.telebe(ad, telefon="0502223344")
        for ders in self.dersler()[:3]:
            davamiyyet.vereq_doldur(self.con, ders, "-+")
        self.saat("16.09.2026", "19:45")
        siyahi = isler.islet(self.con)["davamiyyet_yoxla"]
        self.assertEqual(siyahi, [{"ad": "Əli Vəliyev", "telefon": "+994502223344", "say": 3}])

    def test_gunun_yekunu(self):
        self.saat("09.09.2026", "21:10")
        nomre = self.telebe()
        odenis.qebul_et(self.con, nomre, 5000)
        odenis.qebul_et(self.con, nomre, 2550, "kart")
        cedvel.ders_kecdi(self.con, self.dersler()[0])
        self.assertEqual(isler.islet(self.con)["gunun_sonu"],
                         "09.09.2026: yeni tələbə 1, dərs 1, ödəniş 2 (75,50 ₼)")

    def test_axsam_sehifeleri_merkezin_dilinde(self):
        self.telebe("Иван Петров", dil="ru")
        self.saat("15.09.2026", "21:30")
        isler.islet(self.con)
        self.assertIn("долг", self.smsler("borc")[0])
        self.assertIn("<h1>Borclular</h1>", son_hesabat("borc").read_text(encoding="utf-8"))
        self.assertIn("<h1>Kassa</h1>", son_hesabat("kassa").read_text(encoding="utf-8"))

    def test_kohne_hesabat_arxive_kocur(self):
        kohne = saxla(fayl_adi("borc"), "köhnə")
        self.saat("20.10.2026", "23:15")
        teze = saxla(fayl_adi("borc"), "təzə")
        isler.islet(self.con)
        self.assertFalse(kohne.exists())
        self.assertTrue(teze.exists())
        self.assertEqual([y.read_text(encoding="utf-8") for y in (self.qovluq / "arxiv" / "2026-09").iterdir()], ["köhnə"])
