from kurs import emr
from kurs.__main__ import tetbiq

from .ortaq import KursTest


class Emrler(KursTest):
    def isle(self, setir):
        return emr.icra(self.con, setir)

    def ac(self):
        self.isle('muellim-elave "nigar həsənova" 15,00 --ise_baslama=01.09.2023')
        self.isle('qrup-yarat ing-1 "İngilis dili" 1 1 120,00 07.09.2026 2026-12-25')
        self.isle('cedvel-qur ing-1 "B.e 18:30-20:00"')

    def test_qrupdan_odenise_qeder(self):
        self.ac()
        self.assertEqual(self.isle('telebe-elave ing-1 "əli vəliyev" 0502223344 --dil=ru'), "№1 Əli Vəliyev, +994502223344")
        self.saat("20.10.2026")
        self.assertEqual(self.isle("odenis 1 150,50 kart"), "QB-2026-00001, qalan borc 89,50 ₼")

    def test_borclar_bos_ve_dolu(self):
        self.ac()
        self.isle('telebe-elave ing-1 "Əli Vəliyev" 0502223344')
        self.assertEqual(self.isle("borclar"), "Borclu yoxdur")
        self.assertEqual(self.isle("borclar 15.09.2026"), "Əli Vəliyev (ing-1): 120,00 ₼, 8 gün")

    def test_ders_baglananda_davamiyyet_de_yazilir(self):
        self.ac()
        self.isle('telebe-elave ing-1 "Əli Vəliyev" 0502223344')
        self.isle('telebe-elave ing-1 "Lalə Rzayeva" 0502223345')
        self.isle("ders-kecdi 1 +-")
        self.assertIn("ders.kecdi ders_id=1", self.isle("jurnal 1"))
        self.assertIn("davamiyyet.qayib telebe_id=2", self.isle("jurnal 2"))

    def test_el_ile_xatirlatma(self):
        self.ac()
        self.isle('telebe-elave ing-1 "Əli Vəliyev" 0502223344')
        self.saat("15.09.2026")
        self.assertEqual(self.isle("xatirlat"), "1 SMS növbədədir")
        self.assertEqual(len(self.smsler("borc")), 1)

    def test_idxal_neticesi_metnle(self):
        self.ac()
        fayl = self.qovluq / "telebe.csv"
        fayl.write_text("Ad;Telefon;Qrup\nƏli Vəliyev;0502223344;ing-1\nLalə;0502223345;ing-1\n", encoding="utf-8")
        cavab = self.isle(f"idxal telebe {fayl.as_posix()}").splitlines()
        self.assertEqual((cavab[0], cavab[1][:11]), ("Yazıldı: 1", "3-ci sətir:"))

    def test_ixrac_ve_idxal_emrleri(self):
        self.ac()
        self.isle('telebe-elave ing-1 "Əli Vəliyev" 0502223344')
        fayl = (self.qovluq / "bal.csv").as_posix()
        self.assertEqual(self.isle(f"ixrac telebe ing-1 {fayl}"), "1 sətir")
        with open(fayl, "w", encoding="utf-8") as f:
            f.write("Telefon;Bal\n0502223344;75\n")
        self.isle(f"bal-idxal yekun {fayl}")
        self.assertEqual(self.isle("bal 1 araliq 95"), "Orta: 82.5")
        with self.assertRaises(ValueError):
            self.isle(f"ixrac muellim ing-1 {fayl}")

    def test_sms_novbesi(self):
        self.ac()
        self.assertEqual(self.isle("sms-novbesi"), "Növbə boşdur")
        self.isle('telebe-elave ing-1 "Əli Vəliyev" 0502223344')
        self.assertTrue(self.isle("sms-novbesi").startswith("+994502223344: Xoş gəldiniz"))

    def test_veziyyet(self):
        self.ac()
        self.isle('telebe-elave ing-1 "Əli Vəliyev" 0502223344')
        self.isle("odenis 1 60")
        self.isle("borc-hesabat")
        metn = self.isle("veziyyet")
        self.assertIn("Aktiv tələbə: 1", metn)
        self.assertIn("Bu ayın gəliri: 60,00 ₼", metn)
        self.assertNotIn("yoxdur", metn)

    def test_oxsar_emr_teklif_olunur(self):
        with self.assertRaisesRegex(LookupError, "borc-hesabat"):
            self.isle("borc-hesabad")

    def test_parametr_sehvleri(self):
        for setir in ("odenis 1", "odenis 1 50 kart artiq", "odenis 1 50 --valyuta=USD", "odenis bir 50"):
            with self.assertRaises(ValueError):
                self.isle(setir)

    def test_komekde_izah_ve_parametrler(self):
        self.assertIn("odenis telebe mebleg [usul] — Ödəniş qəbul edir.", self.isle("komek").splitlines())

    def test_tetbiq_xetani_metnle_qaytarir(self):
        proqram = tetbiq(":memory:")
        self.addCleanup(proqram.bagla)
        self.assertEqual(proqram.isle("borclar"), ("Borclu yoxdur", 0))
        metn, kod = proqram.isle("telebe-elave yox-1 'Əli Vəliyev' 0502223344")
        self.assertEqual((metn, kod), ("Xəta: qrup tapılmadı: yox-1", 1))
