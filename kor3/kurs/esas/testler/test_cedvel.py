from kurs.baza import bir, tek
from kurs.tedris import cedvel

from .ortaq import KursTest, gun


class DersVaxti(KursTest):
    def test_oxunur_ve_eyni_cur_yazilir(self):
        aralik = cedvel.Aralik.oxu(" Ç.a 9:05 - 10:35 ")
        self.assertEqual((str(aralik), aralik.muddet), ("Ç.a 09:05-10:35", 90))

    def test_anlasilmayan_vaxt(self):
        for metn in ("Bazar 18:00-19:00", "B.e 18:00", "Ş 20:00-19:00"):
            with self.assertRaises(ValueError):
                cedvel.Aralik.oxu(metn)


class Toqqusma(KursTest):
    def setUp(self):
        super().setUp()
        self.nigar = self.qrup("ing-1", saatlar="B.e 18:30-20:00", otaq="1")

    def test_eyni_otaq_mesguldur(self):
        self.qrup("rus-1", saatlar=None, otaq="1")
        with self.assertRaises(cedvel.Toqqusma):
            cedvel.qur(self.con, "rus-1", "Ş 10:00-11:00, B.e 19:30-21:00")

    def test_muellim_basqa_otaqda_da_mesguldur(self):
        self.qrup("ing-2", saatlar=None, otaq="2", muellim_id=self.nigar)
        with self.assertRaises(cedvel.Toqqusma):
            cedvel.qur(self.con, "ing-2", "B.e 18:00-19:00")

    def test_basqa_otaq_basqa_muellim(self):
        self.qrup("rus-1", saatlar="B.e 18:30-20:00", otaq="2")
        self.assertTrue(self.dersler("rus-1"))

    def test_dalbadal_dersler_toqqusmur(self):
        self.qrup("rus-1", saatlar="B.e 17:00-18:30, B.e 20:00-21:30", otaq="1")
        self.assertTrue(self.dersler("rus-1"))

    def test_kursu_biten_qrup_mane_olmur(self):
        self.qrup("yaz-1", saatlar="B.e 18:30-20:00", otaq="1", bas="01.02.2027", son="30.05.2027")
        self.assertTrue(self.dersler("yaz-1"))


class Dersler(KursTest):
    def test_bayramda_ders_yoxdur(self):
        self.qrup(saatlar="B.e 18:30-20:00")
        self.assertEqual(tek(self.con, "SELECT COUNT(*) FROM ders WHERE gun = '2026-11-02'"), 1)
        self.assertEqual(tek(self.con, "SELECT COUNT(*) FROM ders WHERE gun = '2026-11-09'"), 0)

    def test_tekrar_yaradanda_kecirilen_ders_ikilesmir(self):
        self.qrup()
        evvelki = self.dersler()
        cedvel.ders_kecdi(self.con, evvelki[0])
        cedvel.dersler_yarat(self.con, "ing-1")
        self.assertEqual(len(self.dersler()), len(evvelki))

    def test_legv_olunan_dersin_evezi_sona_dusur(self):
        self.qrup(saatlar="B.e 18:30-20:00")
        evez = cedvel.ders_legv(self.con, self.dersler()[0])
        self.assertEqual(evez, gun("2026-12-28"))
        self.assertEqual(bir(self.con, "SELECT bas, otaq, hal FROM ders WHERE gun = ?", evez),
                         {"bas": "18:30", "otaq": "1", "hal": "plan"})

    def test_baglanmis_ders_legv_olunmur(self):
        self.qrup()
        cedvel.ders_kecdi(self.con, self.dersler()[0])
        with self.assertRaises(ValueError):
            cedvel.ders_legv(self.con, self.dersler()[0])

    def test_hefte_gunlere_bolunur(self):
        self.qrup()
        hefte = cedvel.hefte(self.con, gun("2026-09-10"))
        self.assertEqual([g["gun"].day for g in hefte], [7, 8, 9, 10, 11, 12, 13])
        self.assertEqual([len(g["dersler"]) for g in hefte], [1, 0, 1, 0, 0, 0, 0])
        self.assertEqual(hefte[0]["dersler"][0]["muellim"], "Nigar Həsənova")
