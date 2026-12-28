import sqlite3
import unittest
from contextlib import closing
from datetime import date
from pathlib import Path

from istehsal import baza
from istehsal.baza import sifaris as sifaris_baza
from istehsal.baza.anbar import Anbar
from istehsal.dinleyici import aciq_xeberler
from istehsal.model import AnbarCatmir, Tapilmadi
from istehsal.ortaq.hadise import Sin
from testler.komek import GUN, SexTesti


class Qaliq(SexTesti):
    def test_medaxil_qaligi_artirir(self):
        self.sex.anbar.medaxil("lak", 3.5, tarix=GUN)
        self.sex.anbar.medaxil("lak", 1.25, tarix=GUN)
        self.assertEqual(self.sex.anbar.qaliq("lak"), 4.75)

    def test_kohne_partiya_evvel_cixir(self):
        self.sex.anbar.medaxil("taxta", 10, 2400, date(2026, 12, 10))
        self.sex.anbar.medaxil("taxta", 10, 3000, date(2026, 12, 5))
        self.assertEqual(self.sex.anbar.mexaric("taxta", 12, tarix=GUN), 10 * 3000 + 2 * 2400)
        self.assertEqual(self.sex.anbar.qaliq("taxta"), 8)

    def test_catmayanda_hec_ne_cixmir(self):
        self.stok_vur(lak=2)
        with self.assertRaises(AnbarCatmir) as xeta:
            self.sex.anbar.mexaric("lak", 2.5, tarix=GUN)
        self.assertEqual((xeta.exception.lazim, xeta.exception.var), (2.5, 2))
        self.assertEqual(self.sex.anbar.qaliq("lak"), 2)

    def test_menfi_medaxil_olmaz(self):
        with self.assertRaises(ValueError):
            self.sex.anbar.medaxil("lak", -1)

    def test_taninmayan_xammal(self):
        with self.assertRaises(Tapilmadi):
            self.sex.anbar.medaxil("qızıl", 1)

    def test_orta_qiymet_cekilidir(self):
        self.assertEqual(self.sex.anbar.orta_qiymet("taxta"), 2400)  # anbar boşdur, kart qiyməti
        self.sex.anbar.medaxil("taxta", 30, 2000, GUN)
        self.sex.anbar.medaxil("taxta", 10, 2800, GUN)
        self.assertEqual(self.sex.anbar.orta_qiymet("taxta"), 2200)

    def test_qaliqlar_bos_xammali_da_gosterir(self):
        self.stok_vur(vint=40, lak=1.5)
        self.assertEqual(
            self.sex.anbar.qaliqlar(), {"lak": 1.5, "parca": 0, "taxta": 0, "vint": 40, "yapisqan": 0}
        )

    def test_hereketler_axirincidan_basilayir(self):
        self.stok_vur(vint=200)
        self.sex.anbar.mexaric("vint", 60, tarix=GUN)
        self.assertEqual([s["nov"] for s in self.sex.anbar.hereketler("vint")], ["mexaric", "medaxil"])


class AzQalan(SexTesti):
    def test_minimumdan_asagi_olanlar(self):
        self.stok_vur(taxta=60, lak=1.5, yapisqan=1, parca=4.9)
        az = {x.kod: q for x, q in self.sex.anbar.az_qalanlar()}
        self.assertEqual(az, {"lak": 1.5, "parca": 4.9, "vint": 0})

    def test_eyni_xammal_ucun_bir_xeber(self):
        self.stok_vur(lak=3)
        self.sex.anbar.mexaric("lak", 1.5, tarix=GUN)
        self.sex.anbar.mexaric("lak", 0.5, tarix=GUN)
        self.assertEqual(aciq_xeberler(self.sex), ["Lak: 1,5 l qalıb, minimum 2"])

    def test_mal_gelende_xeber_baglanir(self):
        self.stok_vur(lak=3)
        self.sex.anbar.mexaric("lak", 1.5, tarix=GUN)
        self.stok_vur(lak=0.2)
        self.assertEqual(len(aciq_xeberler(self.sex)), 1)
        self.stok_vur(lak=5)
        self.assertEqual(aciq_xeberler(self.sex), [])


class Ayrilma(SexTesti):
    def test_ayrilan_mal_basqasina_verilmir(self):
        self.stok_vur(lak=5)
        self.sex.anbar.ayir("S-1", {"lak": 4})
        with self.assertRaises(AnbarCatmir):
            self.sex.anbar.ayir("S-2", {"lak": 2})
        self.sex.anbar.ayrilmani_sil("S-1")
        self.sex.anbar.ayir("S-2", {"lak": 2})
        self.assertEqual(self.sex.anbar.ayrilanlar(), {"lak": 2})

    def test_biri_catmasa_hec_ne_ayrilmir(self):
        self.stok_vur(lak=5, vint=10)
        with self.assertRaises(AnbarCatmir):
            self.sex.anbar.ayir("S-1", {"lak": 4, "vint": 16})
        self.assertEqual(self.sex.anbar.ayrilanlar(), {})


class BazaFayli(SexTesti):
    def test_kohne_baza_teze_sxeme_kecir(self):
        yol = self.qovluq / "kohne.db"
        with closing(sqlite3.connect(yol)) as kohne:
            kohne.executescript((Path(__file__).with_name("kohne_sxem_v1.sql")).read_text(encoding="utf-8"))
        with closing(baza.ac(yol)) as conn:
            self.assertEqual(sifaris_baza.tap(conn, "S-2026-0041").oncelik, 3)
            anbar = Anbar(conn, Sin())
            self.assertEqual(anbar.xammal("taxta").itki_faizi, 0)
            anbar.medaxil("taxta", 2, tarix=GUN)
            self.assertEqual(anbar.qaliq("taxta"), 14.5)

    def test_melumat_faylda_qalir(self):
        yol = self.qovluq / "sex.db"
        with closing(baza.ac(yol)) as conn:
            Anbar(conn, Sin()).xammal_yaz("mix", "Mismar", "kg", 350)
        with closing(baza.ac(yol)) as conn:
            self.assertEqual(Anbar(conn, Sin()).xammal("mix").ad, "Mismar")

    def test_tranzaksiya_yarimciq_qalmir(self):
        with self.assertRaises(RuntimeError):
            with baza.tranzaksiya(self.sex.conn):
                self.sex.anbar.medaxil("lak", 3, tarix=GUN)
                raise RuntimeError("işıq söndü")
        self.assertEqual(self.sex.anbar.qaliq("lak"), 0)


if __name__ == "__main__":
    unittest.main()
