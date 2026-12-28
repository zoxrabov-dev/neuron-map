import unittest

from kurs import ayar, baza, siqnal, tercume


class Ayar(unittest.TestCase):
    def test_metn_eded_ve_cedvel(self):
        self.assertEqual(ayar.al("merkez.seher"), "Sumqayıt")
        self.assertEqual(ayar.eded("imtahan.kecid_bali"), 61)
        self.assertEqual(ayar.cedvel("otaqlar")["2"], 8)

    def test_olmayan_acar_standart_verir(self):
        self.assertEqual(ayar.al("merkez.faks", "yoxdur"), "yoxdur")
        self.assertEqual(ayar.eded("merkez.filial", 1), 1)

    def test_ustun_deyer_yalniz_blokda(self):
        with ayar.ustun({"odenis.son_gun": 10, "odenis.yeni": "ə"}):
            self.assertEqual(ayar.eded("odenis.son_gun"), 10)
            self.assertEqual(ayar.bolme("odenis")["yeni"], "ə")
        self.assertEqual(ayar.eded("odenis.son_gun"), 5)
        self.assertNotIn("yeni", ayar.bolme("odenis"))


class Tercume(unittest.TestCase):
    def test_tercumesi_olmayan_metn_oldugu_kimi(self):
        with tercume.dilde("ru"):
            self.assertEqual(tercume._("Belə açar yoxdur"), "Belə açar yoxdur")

    def test_rusca_say_formalari(self):
        metn = "Ardıcıl {say} dərs buraxmısınız, bizimlə əlaqə saxlayın."
        with tercume.dilde("ru"):
            sozler = [tercume.nece(metn, n).split()[3] for n in (1, 3, 5, 11, 21)]
        self.assertEqual(sozler, ["урок", "урока", "уроков", "уроков", "урок"])

    def test_dil_blokdan_sonra_qayidir(self):
        with tercume.dilde("en"):
            self.assertEqual(tercume._("Borclular"), "Debtors")
        self.assertEqual(tercume._("Borclular"), "Borclular")

    def test_tanis_olmayan_dil(self):
        with self.assertRaises(ValueError):
            tercume.dil_sec("fr")


class Siqnal(unittest.TestCase):
    def setUp(self):
        self.con = baza.ac()
        self.addCleanup(self.con.close)

    def qos(self, ad, fn, **secim):
        siqnal.dinle(ad, **secim)(fn)
        self.addCleanup(siqnal.ayir, ad, fn)

    def test_kicik_sira_evvel(self):
        izler = []
        self.qos("sinaq.a", lambda con, h: izler.append("son"), sira=90)
        self.qos("sinaq.a", lambda con, h: izler.append(h["reqem"]), sira=10)
        siqnal.yay("sinaq.a", self.con, reqem=7)
        self.assertEqual(izler, [7, "son"])

    def test_ayrilan_dinleyen_xeber_almir(self):
        izler = []
        fn = lambda con, h: izler.append(1)
        siqnal.dinle("sinaq.b")(fn)
        siqnal.ayir("sinaq.b", fn)
        siqnal.yay("sinaq.b", self.con)
        self.assertEqual(izler, [])
