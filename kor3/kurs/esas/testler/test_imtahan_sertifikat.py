from decimal import Decimal

from kurs.maliyye import odenis
from kurs.tedris import YOX, davamiyyet, imtahan, sertifikat
from kurs.tedris import qrup as qrup_isi

from .ortaq import KursTest


class Bal(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()
        self.nomre = self.telebe()

    def test_cekili_orta(self):
        for nov, bal in (("serbest", 80), ("araliq", 70), ("yekun", 90)):
            imtahan.bal_yaz(self.con, self.nomre, nov, bal)
        self.assertEqual(imtahan.orta(self.con, self.nomre), Decimal("82.0"))

    def test_verilmeyen_nov_hesaba_girmir(self):
        imtahan.bal_yaz(self.con, self.nomre, "serbest", 60)
        imtahan.bal_yaz(self.con, self.nomre, "serbest", 70)
        imtahan.bal_yaz(self.con, self.nomre, "araliq", 80)
        self.assertEqual(imtahan.orta(self.con, self.nomre), Decimal("74.0"))

    def test_qiymet_hedleri(self):
        self.assertEqual([imtahan.qiymet(b) for b in (100, 91, 90, 61, 51, 50)], ["A", "A", "B", "D", "E", "F"])

    def test_yekun_netice(self):
        self.assertFalse(imtahan.netice(self.con, self.nomre)["kecdi"])
        imtahan.bal_yaz(self.con, self.nomre, "yekun", 61)
        self.assertEqual(imtahan.netice(self.con, self.nomre)["qiymet"], "D")
        self.assertTrue(imtahan.netice(self.con, self.nomre)["kecdi"])

    def test_yanlis_bal_ve_nov(self):
        for nov, bal in (("yekun", 101), ("yekun", "beş"), ("kollokvium", 50)):
            with self.assertRaises(ValueError):
                imtahan.bal_yaz(self.con, self.nomre, nov, bal)

    def test_beraber_bal_eyni_yer(self):
        for ad, bal in (("Lalə Rzayeva", 90), ("Emin Səfərov", 70), ("Rauf Quliyev", 90), ("Nərmin Babayeva", 95)):
            imtahan.bal_yaz(self.con, self.telebe(ad), "yekun", bal)
        siyahi = [(s["yer"], s["ad"]) for s in imtahan.siralama(self.con, "ing-1")]
        self.assertEqual(siyahi, [(1, "Nərmin Babayeva"), (2, "Lalə Rzayeva"), (2, "Rauf Quliyev"), (4, "Emin Səfərov")])


class SertifikatTest(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()
        self.nomre, self.borclu = self.telebe(), self.telebe("Lalə Rzayeva")
        odenis.qebul_et(self.con, self.nomre, 48000)
        imtahan.bal_yaz(self.con, self.nomre, "yekun", 93)
        self.saat("28.12.2026")

    def test_sened_yazilir_ve_yoxlanir(self):
        nomre = sertifikat.ver(self.con, self.nomre)
        self.assertEqual(nomre, "BTM-2026-0001")
        metn = (self.qovluq / "senedler" / "sertifikat-btm-2026-0001.html").read_text(encoding="utf-8")
        for soz in ("Əli Vəliyev", "93.0", "28 dekabr 2026", "Sumqayıt"):
            self.assertIn(soz, metn)
        self.assertEqual(sertifikat.yoxla_nomre(self.con, "btm-2026-0001"),
                         "Əli Vəliyev, İngilis dili, 93.0 bal, 28.12.2026")
        self.assertEqual(qrup_isi.telebe_tap(self.con, self.nomre)["hal"], "mezun")

    def test_nomreler_ardicildir(self):
        sertifikat.ver(self.con, self.nomre)
        odenis.qebul_et(self.con, self.borclu, 48000)
        imtahan.bal_yaz(self.con, self.borclu, "yekun", 70)
        self.assertEqual(sertifikat.ver(self.con, self.borclu), "BTM-2026-0002")

    def test_sened_merkezin_dilinde_yazilir(self):
        nomre = self.telebe("Иван Петров", dil="ru")
        imtahan.bal_yaz(self.con, nomre, "yekun", 90)
        sertifikat.ver(self.con, nomre)
        [sened] = (self.qovluq / "senedler").iterdir()
        self.assertIn("28 dekabr 2026", sened.read_text(encoding="utf-8"))

    def test_butun_maneeler_deyilir(self):
        for ders in self.dersler()[:2]:
            davamiyyet.qeyd_et(self.con, ders, self.borclu, YOX)
        imtahan.bal_yaz(self.con, self.borclu, "yekun", 5)
        with self.assertRaises(ValueError) as xeta:
            sertifikat.ver(self.con, self.borclu)
        for soz in ("davamiyyət 0%", "Kəsildi", "borc 480,00 ₼"):
            self.assertIn(soz, str(xeta.exception))
        self.assertFalse((self.qovluq / "senedler").exists())

    def test_olmayan_nomre(self):
        self.assertIsNone(sertifikat.yoxla_nomre(self.con, "BTM-2026-0077"))
