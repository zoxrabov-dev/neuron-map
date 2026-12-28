from kurs import maliyye
from kurs.baza import hamisi
from kurs.maliyye import borc, odenis
from kurs.tedris import DONDURULUB
from kurs.tedris import qrup as qrup_isi

from .ortaq import KursTest, gun


class Plan(KursTest):
    def plan(self, nomre):
        return [(p["ay"], p["mebleg"]) for p in hamisi(
            self.con, "SELECT ay, mebleg FROM plan WHERE telebe_id = ? ORDER BY ay", nomre)]

    def test_her_ay_ucun_bir_setir(self):
        self.qrup()
        nomre = self.telebe()
        self.assertEqual(self.plan(nomre), [("2026-09", 12000), ("2026-10", 12000), ("2026-11", 12000), ("2026-12", 12000)])
        tarixler = hamisi(self.con, "SELECT son_tarix FROM plan ORDER BY ay")
        self.assertEqual([t["son_tarix"] for t in tarixler], ["2026-09-07", "2026-10-05", "2026-11-05", "2026-12-05"])

    def test_ayin_ikinci_yarisinda_gelen(self):
        self.qrup(ayliq=12001)
        self.saat("20.10.2026")
        self.assertEqual(self.plan(self.telebe()), [("2026-10", 6001), ("2026-11", 12001), ("2026-12", 12001)])

    def test_endirimler_toplanir(self):
        self.qrup(bas="21.09.2026")
        self.telebe("Lalə Rzayeva", telefon="0502223344")
        nomre = self.telebe("Emin Rzayev", telefon="0502223344", endirim="aile, erken")
        self.assertEqual(self.plan(nomre)[1], ("2026-10", 10200))

    def test_serti_odenmeyen_endirim_sayilmir(self):
        self.qrup()
        nomre = self.telebe(endirim="aile,erken")
        self.assertEqual(self.plan(nomre)[1], ("2026-10", 12000))

    def test_endirim_heddi(self):
        self.qrup(bas="21.09.2026")
        self.con.execute("INSERT INTO sertifikat VALUES ('BTM-2025-0009', 0, 'Əli Vəliyev', 'Rus dili', '95.0', '2025-06-20')")
        self.telebe("Lalə Vəliyeva", telefon="0502223344")
        nomre = self.telebe(telefon="0502223344", endirim="aile,erken,elaci")
        self.assertEqual(self.plan(nomre)[1], ("2026-10", 9000))

    def test_kocende_qalan_aylar_yeni_qiymetle(self):
        self.qrup()
        self.qrup("it-1", fenn="Proqramlaşdırma", otaq="2", ayliq=20000, saatlar=None)
        nomre = self.telebe()
        self.saat("20.09.2026")
        odenis.qebul_et(self.con, nomre, 12000)
        qrup_isi.telebe_kocur(self.con, nomre, "it-1")
        self.assertEqual(self.plan(nomre), [("2026-09", 12000), ("2026-10", 20000), ("2026-11", 20000), ("2026-12", 20000)])

    def test_donduranda_gelecek_aylar_silinir(self):
        self.qrup()
        nomre = self.telebe()
        self.saat("20.10.2026")
        qrup_isi.hal_deyis(self.con, nomre, DONDURULUB)
        self.assertEqual([ay for ay, _mebleg in self.plan(nomre)], ["2026-09", "2026-10"])


class Qebul(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()
        self.nomre = self.telebe()

    def odenilib(self):
        return [p["odenilib"] for p in hamisi(self.con, "SELECT odenilib FROM plan ORDER BY ay")]

    def test_evvelce_kohne_ay_baglanir(self):
        odenis.qebul_et(self.con, self.nomre, 10000)
        odenis.qebul_et(self.con, self.nomre, 5000, "kart")
        self.assertEqual(self.odenilib(), [12000, 3000, 0, 0])

    def test_qebz_nomresi_her_il_birden_baslayir(self):
        nomreler = [odenis.qebul_et(self.con, self.nomre, 100, gun=g)
                    for g in (gun("2026-12-30"), gun("2026-12-31"), gun("2027-01-02"))]
        self.assertEqual(nomreler, ["QB-2026-00001", "QB-2026-00002", "QB-2027-00001"])

    def test_yanlis_mebleg_ve_usul(self):
        for mebleg, usul in ((0, "negd"), (-100, "negd"), (100, "çek")):
            with self.assertRaises(ValueError):
                odenis.qebul_et(self.con, self.nomre, mebleg, usul)

    def test_bagli_aya_yazilmir(self):
        odenis.qebul_et(self.con, self.nomre, 5000, gun=gun("2026-09-10"))
        self.saat("03.10.2026")
        maliyye.dovr_bagla(self.con, "2026-09")
        with self.assertRaises(ValueError):
            odenis.qebul_et(self.con, self.nomre, 7000, gun=gun("2026-09-29"))
        self.assertEqual(odenis.ay_geliri(self.con, "2026-09")["cemi"], 5000)
        self.assertEqual(self.odenilib(), [5000, 0, 0, 0])

    def test_bitmeyen_ay_baglanmir(self):
        with self.assertRaises(ValueError):
            maliyye.dovr_bagla(self.con, "2026-09")

    def test_geri_qaytarma(self):
        odenis.qebul_et(self.con, self.nomre, 12000)
        qebz = odenis.qebul_et(self.con, self.nomre, 8000)
        odenis.geri_qaytar(self.con, qebz)
        self.assertEqual(self.odenilib(), [12000, 0, 0, 0])
        self.assertEqual(odenis.ay_geliri(self.con, "2026-09")["cemi"], 12000)

    def test_eyni_qebz_iki_defe_qaytarilmir(self):
        qebz = odenis.qebul_et(self.con, self.nomre, 8000)
        odenis.geri_qaytar(self.con, qebz)
        with self.assertRaises(ValueError):
            odenis.geri_qaytar(self.con, qebz)

    def test_ay_geliri_usullara_gore(self):
        odenis.qebul_et(self.con, self.nomre, 5000)
        odenis.qebul_et(self.con, self.nomre, 3000, "kart")
        odenis.qebul_et(self.con, self.nomre, 2000, "kart", gun("2026-10-01"))
        self.assertEqual(odenis.ay_geliri(self.con, "2026-09"), {"kart": 3000, "negd": 5000, "cemi": 8000})


class Borc(KursTest):
    def test_vaxti_kecmeyen_borc_sayilmir(self):
        self.qrup()
        nomre = self.telebe()
        self.assertEqual(borc.qaliq(self.con, nomre, gun("2026-09-07")), 0)
        self.assertEqual(borc.qaliq(self.con, nomre, gun("2026-09-08")), 12000)
        self.assertEqual(borc.qaliq(self.con, nomre, gun("2026-10-06")), 24000)

    def test_cerime_guzestden_sonra_heftelik(self):
        self.assertEqual([borc.cerime(10000, g) for g in (0, 3, 4, 10, 11)], [0, 0, 200, 200, 400])

    def test_cerimenin_heddi_var(self):
        self.assertEqual(borc.cerime(10000, 300), 2000)

    def test_borclular_coxdan_aza(self):
        self.qrup()
        self.qrup("it-1", fenn="Proqramlaşdırma", otaq="2", ayliq=20000, saatlar=None)
        self.telebe("Rauf Quliyev")
        self.telebe("Lalə Rzayeva", "it-1")
        odenis.qebul_et(self.con, self.telebe("Emin Səfərov"), 12000)
        siyahi = [(b["ad"], b["qrup"], b["borc"], b["gecikme"], b["cerime"])
                  for b in borc.borclular(self.con, gun("2026-09-15"))]
        self.assertEqual(siyahi, [("Lalə Rzayeva", "it-1", 20000, 8, 400), ("Rauf Quliyev", "ing-1", 12000, 8, 240)])
