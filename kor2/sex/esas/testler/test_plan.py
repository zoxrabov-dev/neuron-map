import unittest
from datetime import date

from istehsal import csv_is
from istehsal.model import SexXetasi
from testler.komek import GUN, SexTesti


class Teleb(SexTesti):
    def test_normal_itki_ustune_gelir(self):
        self.assertEqual(
            self.sex.plan.teleb("masa"), {"lak": 0.4944, "taxta": 1.8144, "vint": 16, "yapisqan": 0.15}
        )

    def test_yalniz_qaralama_sifarisler_toplanir(self):
        self.stok_vur()
        self.apar(self.sifaris("stul", 4).kod, "planlandi")
        self.sifaris("masa", 1)
        self.sifaris("stul", 2)
        self.assertEqual(self.sex.plan.umumi_teleb()["vint"], 16 + 2 * 8)

    def test_resept_idxalindan_sonra_teleb_tezelenir(self):
        self.sifaris("stul", 10)
        self.assertEqual(self.sex.plan.umumi_teleb()["vint"], 80)
        yol = self.fayl("resept.csv", "Məhsul;Hissə;Miqdar\nStul;Ayaq;4\nStul;Vint;12\nStul;Parça;0,5\n")
        csv_is.idxal(self.sex, "resept", yol)
        self.assertEqual(self.sex.plan.umumi_teleb()["vint"], 120)


class Catismayan(SexTesti):
    def test_anbarda_olan_cixilir(self):
        self.stok_vur(taxta=60, vint=100, lak=0.4)
        self.sifaris("masa", 10)
        self.assertEqual(self.sex.plan.catismayanlar(), {"lak": 4.544, "vint": 60, "yapisqan": 1.5})

    def test_mal_gelenden_sonra_siyahi_tezelenir(self):
        self.stok_vur(taxta=60, vint=1000, lak=12)
        self.sifaris("masa", 10)
        self.assertEqual(self.sex.plan.catismayanlar(), {"yapisqan": 1.5})
        self.sex.anbar.medaxil("yapisqan", 2, tarix=GUN)
        self.assertEqual(self.sex.plan.catismayanlar(), {})

    def test_resept_idxalindan_sonra_siyahi_tezelenir(self):
        self.stok_vur()
        self.sifaris("stul", 40)
        self.assertEqual(self.sex.plan.catismayanlar(), {"parca": 1})
        yol = self.fayl("resept.csv", "Məhsul;Hissə;Miqdar\nStul;Ayaq;4\nStul;Vint;8\nStul;Parça;0,4\n")
        csv_is.idxal(self.sex, "resept", yol)
        self.assertEqual(self.sex.plan.catismayanlar(), {})

    def test_basqa_sifarise_ayrilan_mal_sayilmir(self):
        self.stok_vur()
        self.apar(self.sifaris("masa", 20).kod, "planlandi")  # 36,288 m2 taxta ayrıldı
        self.sifaris("masa", 13)  # 23,5872 m2 lazımdır, 23,712 sərbəstdir
        self.assertNotIn("taxta", self.sex.plan.catismayanlar())
        self.assertEqual(self.sex.plan.catismayanlar()["lak"], 4.3152)

    def test_alis_siyahisi_ehtiyatla(self):
        self.stok_vur(taxta=60, vint=1000, lak=12)
        self.sifaris("masa", 20)
        (setir,) = self.sex.plan.alis_siyahisi()
        self.assertEqual((setir.kod, setir.miqdar, setir.vahid, setir.mebleg), ("yapisqan", 3.3, "kg", 2112))


class NovbelerUzrePlan(SexTesti):
    def planda(self, *args, **kw):
        s = self.sifaris(*args, **kw)
        self.apar(s.kod, "planlandi")
        return s.kod

    def test_tecili_ve_vaxti_yaxin_is_evvel_gelir(self):
        self.stok_vur()
        tecili = self.planda("stul", 2, date(2026, 12, 29), oncelik=1)
        sonraki = self.planda("stul", 2, date(2026, 12, 28))
        yaxin = self.planda("stul", 2, date(2026, 12, 18))
        siralama = list(dict.fromkeys(p.sifaris_kod for p in self.sex.plan.cedvel(GUN)))
        self.assertEqual(siralama, [tecili, yaxin, sonraki])

    def test_sigmayan_is_novbeti_novbeye_kecir(self):
        self.stok_vur()
        kod = self.planda("masa", 10)  # 1550 adam-dəqiqə, səhər növbəsi 1440
        setirler = [(p.sifaris_kod, p.gun, p.novbe, p.deqiqe) for p in self.sex.plan.cedvel(GUN)]
        self.assertEqual(setirler, [(kod, GUN, "seher", 1440), (kod, GUN, "gece", 110)])

    def test_istirahet_gunu_atlanir(self):
        self.stok_vur()
        self.planda("masa", 20)  # 3100 adam-dəqiqə, gündə 1890
        gunler = {p.gun for p in self.sex.plan.cedvel(date(2026, 12, 19))}
        self.assertEqual(gunler, {date(2026, 12, 19), date(2026, 12, 21)})

    def test_geciken_sifaris(self):
        self.stok_vur()
        kod = self.planda("masa", 20, son=date(2026, 12, 14))
        self.planda("stul", 1, son=date(2026, 12, 24))
        self.assertEqual(self.sex.plan.gecikenler(GUN), {kod: date(2026, 12, 15)})

    def test_isci_yoxdursa_xeta(self):
        self.stok_vur()
        self.planda("stul", 1)
        for ad in ("seher", "gece"):
            self.sex.ayar.qoy(f"novbe.{ad}.isci", 0)
        with self.assertRaises(SexXetasi):
            self.sex.plan.cedvel(GUN)


if __name__ == "__main__":
    unittest.main()
