import unittest
from datetime import date

from istehsal import keyfiyyet
from istehsal.baza import sifaris as sifaris_baza
from istehsal.dinleyici import hazir_mal
from istehsal.model import AnbarCatmir, KecidOlmaz, SexXetasi, Tapilmadi
from testler.komek import EYRI_MASA, GUN, YAXSI_MASA, SexTesti


class SifarisYolu(SexTesti):
    def test_qaralamadan_tehvile(self):
        self.stok_vur()
        s = self.sifaris(say=2)
        self.assertEqual(s.veziyyet, "qaralama")
        s = self.apar(s.kod, "planlandi", "istehsalda", "yoxlamada", "hazir", "tehvil")
        self.assertEqual(s.veziyyet, "tehvil")

    def test_veziyyet_atlamaq_olmaz(self):
        s = self.sifaris()
        with self.assertRaises(KecidOlmaz):
            self.sex.axin.kec(s.kod, "istehsalda", GUN)
        self.assertEqual(sifaris_baza.tap(self.sex.conn, s.kod).veziyyet, "qaralama")

    def test_plana_girende_xammal_ayrilir(self):
        self.stok_vur()
        s = self.sifaris()
        self.apar(s.kod, "planlandi")
        self.assertEqual(self.sex.anbar.ayrilanlar()["taxta"], 1.8144)
        self.assertEqual(self.sex.anbar.qaliq("taxta"), 60)

    def test_xammal_catmayanda_planlanmir(self):
        self.stok_vur(taxta=60, vint=15, lak=12, yapisqan=5)
        s = self.sifaris()
        with self.assertRaises(AnbarCatmir):
            self.sex.axin.kec(s.kod, "planlandi", GUN)
        self.assertEqual(sifaris_baza.tap(self.sex.conn, s.kod).veziyyet, "qaralama")

    def test_istehsala_kecende_xammal_cixir(self):
        self.stok_vur()
        s = self.sifaris(say=10)
        self.apar(s.kod, "planlandi", "istehsalda")
        self.assertEqual(self.sex.anbar.qaliq("taxta"), 41.856)
        self.assertEqual(self.sex.anbar.ayrilanlar(), {})

    def test_istehsal_yarimciq_baslamir(self):
        self.stok_vur()
        s = self.sifaris()
        self.apar(s.kod, "planlandi")
        self.sex.anbar.mexaric("vint", 990, tarix=GUN)
        with self.assertRaises(AnbarCatmir):
            self.sex.axin.kec(s.kod, "istehsalda", GUN)
        self.assertEqual(sifaris_baza.tap(self.sex.conn, s.kod).veziyyet, "planlandi")
        self.assertEqual(self.sex.anbar.qaliq("taxta"), 60)
        self.assertEqual(self.sex.anbar.ayrilanlar()["taxta"], 1.8144)

    def test_legv_ayrilani_burax(self):
        self.stok_vur()
        s = self.sifaris()
        self.apar(s.kod, "planlandi", "legv")
        self.assertEqual(self.sex.anbar.ayrilanlar(), {})

    def test_hazir_mala_yalniz_yararli_dusur(self):
        self.stok_vur()
        s = self.sifaris(say=20)
        self.apar(s.kod, "planlandi", "istehsalda", "yoxlamada")
        keyfiyyet.yoxla(self.sex, s.kod, [YAXSI_MASA] * 19 + [EYRI_MASA], GUN)
        self.assertEqual(hazir_mal(self.sex), {"masa": 19})
        self.apar(s.kod, "tehvil")
        self.assertEqual(hazir_mal(self.sex), {})


class YeniSifaris(SexTesti):
    def test_kod_ile_gore_artir(self):
        kodlar = [self.sifaris(gun=date(2026, 12, 30)).kod for _ in range(2)]
        kodlar.append(self.sifaris(gun=date(2027, 1, 4)).kod)
        self.assertEqual(kodlar, ["S-2026-0001", "S-2026-0002", "S-2027-0001"])

    def test_yarimfabrikat_sifaris_olunmur(self):
        with self.assertRaises(SexXetasi):
            self.sifaris("ayaq")

    def test_olmayan_mehsul(self):
        with self.assertRaises(Tapilmadi):
            self.sifaris("şkaf")

    def test_siyahi_suzulur(self):
        self.stok_vur()
        a = self.sifaris(musteri="Aygün")
        b = self.sifaris(musteri="Orxan")
        self.apar(b.kod, "planlandi")
        conn = self.sex.conn
        self.assertEqual({s.kod for s in sifaris_baza.siyahi(conn)}, {a.kod, b.kod})
        self.assertEqual([s.kod for s in sifaris_baza.siyahi(conn, "planlandi")], [b.kod])
        self.assertEqual([s.kod for s in sifaris_baza.siyahi(conn, musteri="Aygün")], [a.kod])
        self.assertEqual(sifaris_baza.siyahi(conn, ("hazir", "tehvil")), [])


if __name__ == "__main__":
    unittest.main()
