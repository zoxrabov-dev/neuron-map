from kurs.maliyye import maas
from kurs.tedris import cedvel, davamiyyet

from .ortaq import KursTest


class Maas(KursTest):
    def kecir(self, say, kod="ing-1", **secim):
        for ders in self.dersler(kod)[:say]:
            cedvel.ders_kecdi(self.con, ders, **secim)

    def test_saat_ve_vergi(self):
        nigar = self.qrup(muellim_id=self.muellim(ise_baslama="01.09.2026"))
        self.kecir(4)
        hesab = maas.hesabla(self.con, nigar, "2026-09")
        self.assertEqual((hesab["deqiqe"], hesab["esas"], hesab["vergi"], hesab["net"]), (360, 9000, 1260, 7740))

    def staj(self, ise_baslama):
        """Əsas haqqı 90 manat olan müəllimin staj əlavəsi."""
        nomre = self.qrup(muellim_id=self.muellim(ise_baslama=ise_baslama))
        self.kecir(4)
        return maas.hesabla(self.con, nomre, "2026-09")["staj"]

    def test_staj_her_tam_il_ucun(self):
        self.assertEqual(self.staj("01.09.2023"), 540)

    def test_stajda_yarimciq_il_sayilmir(self):
        self.assertEqual(self.staj("01.10.2023"), 360)

    def test_stajin_heddi_var(self):
        self.assertEqual(self.staj("01.09.2010"), 900)

    def test_davamiyyet_yuksekdirse_mukafat(self):
        nigar = self.qrup()
        for ad in ("Əli Vəliyev", "Lalə Rzayeva"):
            self.telebe(ad)
        ilk, ikinci = self.dersler()[:2]
        davamiyyet.vereq_doldur(self.con, ilk, "+g")
        self.kecir(1)
        self.assertEqual(maas.hesabla(self.con, nigar, "2026-09")["mukafat"], 113)
        davamiyyet.vereq_doldur(self.con, ikinci, "--")
        self.assertEqual(maas.hesabla(self.con, nigar, "2026-09")["mukafat"], 0)

    def test_evez_eden_muellime_yazilir(self):
        nigar = self.qrup()
        samir = self.muellim("Samir Əhmədov", 2000, "01.09.2026")
        self.kecir(2, muellim_id=samir)
        self.assertEqual(maas.hesabla(self.con, nigar, "2026-09")["esas"], 0)
        self.assertEqual(maas.hesabla(self.con, samir, "2026-09")["esas"], 6000)

    def test_vereqde_ders_kecenler_ad_sirasi_ile(self):
        self.qrup()
        self.muellim("Aygün Əlizadə")
        self.qrup("rus-1", otaq="2", muellim_id=self.muellim("Elçin Bağırov"))
        self.kecir(1)
        self.kecir(1, "rus-1")
        self.assertEqual([s["ad"] for s in maas.vereq(self.con, "2026-09")], ["Elçin Bağırov", "Nigar Həsənova"])

    def test_fond_saatlara_gore_bolunur(self):
        self.qrup()
        self.qrup("rus-1", otaq="2", muellim_id=self.muellim("Elçin Bağırov"))
        self.kecir(4)
        self.kecir(2, "rus-1")
        self.assertEqual(maas.fond_bol(self.con, "2026-09", 10000), {"Elçin Bağırov": 3333, "Nigar Həsənova": 6667})
