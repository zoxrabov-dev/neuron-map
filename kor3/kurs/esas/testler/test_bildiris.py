from kurs import bildiris
from kurs.maliyye import borc, odenis
from kurs.tedris import YOX, cedvel, davamiyyet

from .ortaq import KursTest, gun


class Sms(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()

    def test_xos_geldinde_ilk_odenis_yazilir(self):
        self.telebe()
        [metn] = self.smsler("salam")
        for soz in ("Əli Vəliyev", "ing-1", "07.09.2026", "120,00 ₼"):
            self.assertIn(soz, metn)

    def test_odenisde_mebleg_ve_qebz(self):
        qebz = odenis.qebul_et(self.con, self.telebe(), 4550)
        [metn] = self.smsler("odenis")
        self.assertIn("45,50 ₼", metn)
        self.assertIn(qebz, metn)

    def test_odenis_rusca(self):
        odenis.qebul_et(self.con, self.telebe("Иван Петров", dil="ru"), 4550)
        self.assertEqual(self.smsler("odenis"), ["Ваш платёж принят: 45,50 ₼. Квитанция: QB-2026-00001."])

    def test_borcda_cerime_faizi_deyilir(self):
        self.telebe()
        [borclu] = borc.borclular(self.con, gun("2026-09-15"))
        bildiris.borc_sms(self.con, borclu)
        [metn] = self.smsler("borc")
        self.assertIn("122,40 ₼", metn)
        self.assertIn("2%", metn)

    def test_qayib_xeberi_ucuncu_dersde(self):
        nomre = self.telebe("Иван Петров", dil="ru")
        for n, ders in enumerate(self.dersler()[:4], 1):
            davamiyyet.qeyd_et(self.con, ders, nomre, YOX)
            self.assertEqual(len(self.smsler("qayib")), int(n >= 3))
        self.assertIn("3 урока", self.smsler("qayib")[0])

    def test_legv_xeberi_butun_qrupa(self):
        self.telebe("Rauf Quliyev")
        self.telebe("Иван Петров", dil="ru")
        cedvel.ders_legv(self.con, self.dersler()[0])
        self.assertEqual(self.smsler("legv"), [
            "07.09.2026 dərsi olmayacaq, əvəzi 28.12.2026.", "Урок 07.09.2026 отменён, замена 28.12.2026."])

    def test_uzun_metn_bir_sms_e_sigir(self):
        self.telebe("Əbdülrəhman " + "Hacıməmmədov" * 12)
        [metn] = self.smsler("salam")
        self.assertLessEqual(len(metn), 160)

    def test_gonderilen_novbeden_cixir(self):
        self.telebe()
        self.telebe("Lalə Rzayeva")
        bildiris.gonderildi(self.con, bildiris.novbe(self.con)[0]["id"])
        self.assertEqual([s["telebe_id"] for s in bildiris.novbe(self.con)], [2])
