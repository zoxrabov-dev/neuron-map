import csv
import unittest
from datetime import date

from istehsal import csv_is
from istehsal.baza import sifaris as sifaris_baza
from istehsal.model import SexXetasi
from testler.komek import GUN, SexTesti


class Idxal(SexTesti):
    def test_qiymet_siyahisi_excelden(self):
        yol = self.fayl(
            "qiymet.csv",
            "Ad;Vahid;Qiymət;Minimum;İtki faizi\nMəxmər parça;m;1 018,50 ₼;2,5;4\n;;;;\nVint 4x40;ədəd;0,06;;\n",
            kodlama="utf-8-sig",
        )
        self.assertEqual(csv_is.idxal(self.sex, "xammal", yol), 2)
        x = self.sex.anbar.xammal("mexmer_parca")
        self.assertEqual((x.ad, x.qiymet, x.minimum, x.itki_faizi), ("Məxmər parça", 101850, 2.5, 4))

    def test_medaxil_tarix_ve_qiymetle(self):
        yol = self.fayl("mal.csv", "Kod;Miqdar;Qiymət;Tarix\nlak;4;10,20;12.12.2026\nlak;2,5;;\n")
        csv_is.idxal(self.sex, "medaxil", yol)
        self.assertEqual(self.sex.anbar.qaliq("lak"), 6.5)
        self.assertEqual(round(self.sex.anbar.orta_qiymet("lak") * 6.5), 4 * 1020 + 2.5 * 980)

    def test_resept_butov_evez_olunur(self):
        yol = self.fayl("resept.csv", "Məhsul;Hissə;Miqdar\nÜst lövhə;Taxta;1,1\nÜst lövhə;Lak;0,1\n")
        self.assertEqual(csv_is.idxal(self.sex, "resept", yol), 2)
        self.assertEqual(self.sex.resept.oxu("ust_lovhe"), {"lak": 0.1, "taxta": 1.1})
        self.assertIn("ayaq", self.sex.resept.oxu("masa"))

    def test_reseptde_namelum_hisse(self):
        yol = self.fayl("resept.csv", "Məhsul;Hissə;Miqdar\nAyaq;Taxta;0,2\nStul;Mərmər;1\n")
        with self.assertRaisesRegex(SexXetasi, "mermer"):
            csv_is.idxal(self.sex, "resept", yol)
        self.assertEqual(self.sex.resept.oxu("ayaq"), {"lak": 0.02, "taxta": 0.12})

    def test_sifarisler(self):
        yol = self.fayl(
            "sifaris.csv",
            "Məhsul;Say;Son tarix;Müştəri;Öncəlik;Yaradılıb\n"
            "Masa;4;25.12.2026;Orxan;1;14.12.2026\n"
            "Stul;8;2026-12-30;;;14.12.2026\n",
        )
        csv_is.idxal(self.sex, "sifaris", yol)
        masa, stul = (sifaris_baza.tap(self.sex.conn, kod) for kod in ("S-2026-0001", "S-2026-0002"))
        self.assertEqual((masa.mehsul_kod, masa.say, masa.musteri, masa.tecili), ("masa", 4, "Orxan", True))
        self.assertEqual((stul.son_tarix, stul.oncelik), (date(2026, 12, 30), 3))

    def test_bir_setir_sehvdirse_hec_ne_yazilmir(self):
        yol = self.fayl("mal.csv", "Kod;Miqdar\nlak;4\nqızıl;1\n")
        with self.assertRaises(SexXetasi):
            csv_is.idxal(self.sex, "medaxil", yol)
        self.assertEqual(self.sex.anbar.qaliq("lak"), 0)

    def test_catmayan_xana_setir_nomresi_ile_deyilir(self):
        yol = self.fayl("mal.csv", "Kod;Miqdar\nlak;4\nvint;\n")
        with self.assertRaisesRegex(SexXetasi, r"mal\.csv, 3-ci sətir: miqdar"):
            csv_is.idxal(self.sex, "medaxil", yol)

    def test_namelum_nov(self):
        with self.assertRaises(SexXetasi):
            csv_is.idxal(self.sex, "müştəri", "yox.csv")


class Ixrac(SexTesti):
    def oxu(self, yol):
        with open(yol, encoding="utf-8-sig", newline="") as f:
            return list(csv.reader(f, delimiter=";"))

    def test_sifaris_sutunlari_ayardan(self):
        self.sifaris("masa", 2, date(2026, 12, 25), musteri="Aygün")
        yol = csv_is.ixrac(self.sex, "sifaris", self.qovluq / "s.csv")
        self.assertEqual(
            self.oxu(yol),
            [
                ["Kod", "Müştəri", "Məhsul", "Say", "Son tarix", "Vəziyyət"],
                ["S-2026-0001", "Aygün", "masa", "2", "25.12.2026", "qaralama"],
            ],
        )
        self.sex.ayar.qoy("csv.sifaris_sutunlari", ["kod", "oncelik"])
        self.assertEqual(self.oxu(csv_is.ixrac(self.sex, "sifaris", yol))[1], ["S-2026-0001", "3"])

    def test_anbar_basqa_bazaya_eyni_qaliqla_kocur(self):
        self.stok_vur(taxta=42.656, vint=840, lak=7.056)
        self.sex.anbar.medaxil("lak", 4, 1200, GUN)
        self.sex.anbar.ayir("S-1", {"vint": 160})  # ayrılan mal hələ rəfdədir
        yol = csv_is.ixrac(self.sex, "anbar", self.qovluq / "alt" / "anbar.csv")
        # boş xammalın sətri qəbul edilmir
        dolu = self.fayl("dolu.csv", "\n".join(";".join(s) for s in self.oxu(yol) if s[3] != "0"))
        basqa = self.teze_sex()
        csv_is.idxal(basqa, "medaxil", dolu)
        qaliq = {kod: basqa.anbar.qaliq(kod) for kod in ("taxta", "vint", "lak", "parca")}
        self.assertEqual(qaliq, {"taxta": 42.656, "vint": 840, "lak": 11.056, "parca": 0})
        self.assertAlmostEqual(basqa.anbar.orta_qiymet("lak"), self.sex.anbar.orta_qiymet("lak"), delta=1)


if __name__ == "__main__":
    unittest.main()
