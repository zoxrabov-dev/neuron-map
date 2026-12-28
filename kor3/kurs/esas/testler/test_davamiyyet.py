from kurs.tedris import GEC, UZRLU, VAR, YOX, davamiyyet

from .ortaq import KursTest


class Vereq(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()
        for ad in ("Rauf Quliyev", "Əli Vəliyev", "Lalə Rzayeva"):
            self.telebe(ad)

    def test_isareler_cap_olunan_sira_ile_dusur(self):
        capda = [s["ad"] for s in davamiyyet.vereq(self.con, "ing-1", "2026-09")["setirler"]]
        qeyd = dict(zip(capda, "+-g"))
        davamiyyet.vereq_doldur(self.con, self.dersler()[0], "+-g")
        setirler = davamiyyet.vereq(self.con, "ing-1", "2026-09")["setirler"]
        self.assertEqual({s["ad"]: s["isareler"][0] for s in setirler}, qeyd)

    def test_isare_sayi_dusmeyende(self):
        with self.assertRaises(ValueError):
            davamiyyet.vereq_doldur(self.con, self.dersler()[0], "++")

    def test_vereqde_ayin_dersleri(self):
        vereq = davamiyyet.vereq(self.con, "ing-1", "2026-09")
        self.assertEqual(vereq["gunler"][:3], ["2026-09-07", "2026-09-09", "2026-09-14"])
        self.assertEqual(len(vereq["gunler"]), 8)


class Faiz(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()
        self.nomre = self.telebe()

    def qeyd(self, *hallar):
        for ders, hal in zip(self.dersler(), hallar):
            davamiyyet.qeyd_et(self.con, ders, self.nomre, hal)

    def test_ders_olmayanda_yuz(self):
        self.assertEqual(davamiyyet.faiz(self.con, self.nomre), 100)

    def test_geciken_gelmis_sayilir(self):
        self.qeyd(VAR, GEC, YOX, VAR)
        self.assertEqual(davamiyyet.faiz(self.con, self.nomre), 75)

    def test_uzrlu_hesaba_girmir(self):
        self.qeyd(VAR, UZRLU, YOX, UZRLU)
        self.assertEqual(davamiyyet.faiz(self.con, self.nomre), 50)

    def test_tekrar_qeyd_evvelkini_evez_edir(self):
        self.qeyd(YOX)
        self.qeyd(VAR)
        self.assertEqual(davamiyyet.faiz(self.con, self.nomre), 100)

    def test_ardicil_qayib_sondan_sayilir(self):
        self.qeyd(YOX, VAR, YOX, YOX)
        self.assertEqual(davamiyyet.ardicil_qayib(self.con, self.nomre), 2)

    def test_yanlis_hal(self):
        with self.assertRaises(ValueError):
            self.qeyd("bəlkə")
