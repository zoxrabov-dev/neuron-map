from kurs.maliyye import odenis
from kurs.tedris import CIXIB, MEZUN
from kurs.tedris import qrup as qrup_isi
from kurs.yoxlama import YoxlamaXetasi

from .ortaq import KursTest


class Telebe(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()

    def test_melumat_temizlenib_yazilir(self):
        nomre = self.telebe("aytən  MƏMMƏDOVA", telefon="+994 (55) 123-45-67", dogum="14.02.2008")
        telebe = qrup_isi.telebe_tap(self.con, nomre)
        self.assertEqual(telebe["ad"], "Aytən Məmmədova")
        self.assertEqual(telebe["telefon"], "+994551234567")
        self.assertEqual(telebe["dogum"], "2008-02-14")
        self.assertEqual((telebe["qrup"], telebe["dil"], telebe["hal"]), ("ing-1", "az", "aktiv"))

    def test_butun_sehvler_birden_deyilir(self):
        with self.assertRaises(YoxlamaXetasi) as xeta:
            self.telebe("Əli", telefon="12-34", dogum="31.02.2008", endirim="dost")
        self.assertEqual(sorted(xeta.exception.xetalar), ["ad", "dogum", "endirim", "telefon"])

    def test_yas_heddi(self):
        with self.assertRaises(YoxlamaXetasi):
            self.telebe(dogum="01.01.2024")

    def test_axtaris_herf_ferqine_baxmir(self):
        self.telebe("Şəbnəm Əliyeva")
        self.telebe("Rauf Quliyev")
        self.assertEqual([t["ad"] for t in qrup_isi.axtar(self.con, "SEBNEM")], ["Şəbnəm Əliyeva"])

    def test_axtaris_telefonla(self):
        self.telebe("Rauf Quliyev", telefon="0701112233")
        self.telebe("Lalə Rzayeva", telefon="0554445566")
        self.assertEqual([t["ad"] for t in qrup_isi.axtar(self.con, "111-22-33")], ["Rauf Quliyev"])

    def test_siyahida_yalniz_aktivler(self):
        self.telebe("Rauf Quliyev")
        qrup_isi.hal_deyis(self.con, self.telebe("Lalə Rzayeva"), CIXIB)
        qrup_isi.hal_deyis(self.con, self.telebe("Emin Səfərov"), MEZUN)
        self.assertEqual([t["ad"] for t in qrup_isi.telebeler(self.con, "ing-1")], ["Rauf Quliyev"])

    def test_silinenin_odenisi_kassada_qalir(self):
        nomre = self.telebe()
        odenis.qebul_et(self.con, nomre, 5000)
        qrup_isi.telebe_sil(self.con, nomre)
        self.assertEqual(qrup_isi.axtar(self.con, "Əli"), [])
        self.assertEqual(odenis.ay_geliri(self.con, "2026-09")["cemi"], 5000)


class QrupTest(KursTest):
    def test_kod_herf_ferqine_baxmir(self):
        self.qrup("Rus 2")
        self.assertEqual(qrup_isi.qrup_tap(self.con, "RUS-2")["kod"], "rus-2")
        with self.assertRaises(LookupError):
            qrup_isi.qrup_tap(self.con, "rus-3")

    def test_olmayan_otaq_ve_ters_tarix(self):
        with self.assertRaises(ValueError):
            self.qrup(otaq="9")
        with self.assertRaises(ValueError):
            self.qrup(son="01.09.2026")

    def test_otaq_dolanda_yazilmir(self):
        self.qrup(otaq="lab")
        for ad in ("Əli Vəliyev", "Lalə Rzayeva", "Emin Səfərov"):
            self.telebe(ad)
        with self.assertRaises(qrup_isi.QrupDolu):
            self.telebe("Rauf Quliyev")

    def test_cixanin_yeri_bosalir(self):
        self.qrup(otaq="lab")
        nomreler = [self.telebe(ad) for ad in ("Əli Vəliyev", "Lalə Rzayeva", "Emin Səfərov")]
        qrup_isi.hal_deyis(self.con, nomreler[0], CIXIB)
        self.telebe("Rauf Quliyev")
        self.assertEqual(qrup_isi.bos_yer(self.con, qrup_isi.qrup_tap(self.con, "ing-1")), 0)

    def test_dolu_qrupa_kocurulmur(self):
        self.qrup()
        self.qrup("lab-1", otaq="lab", saatlar=None)
        for ad in ("Lalə Rzayeva", "Emin Səfərov", "Rauf Quliyev"):
            self.telebe(ad, "lab-1")
        nomre = self.telebe()
        with self.assertRaises(qrup_isi.QrupDolu):
            qrup_isi.telebe_kocur(self.con, nomre, "lab-1")
        self.assertEqual(qrup_isi.telebe_tap(self.con, nomre)["qrup"], "ing-1")
