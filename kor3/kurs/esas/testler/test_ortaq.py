import unittest
from datetime import date

from kurs.ortaq import acar, ad_duzelt, pul, qisalt, qrupla, sadele, tarix, zencir
from kurs.tercume import dilde


class Metn(unittest.TestCase):
    def test_axtaris_formasinda_herf_ferqi_qalmir(self):
        self.assertEqual(sadele("  ƏLİ   Işıqov "), "eli isiqov")

    def test_acar_fayl_adina_yarayir(self):
        self.assertEqual(acar("Şəki / Qəbələ 2"), "seki-qebele-2")

    def test_ad_bas_herflerle(self):
        self.assertEqual(ad_duzelt("ismayıl  QIŞIYEV"), "İsmayıl Qışıyev")

    def test_uzun_metn_sozun_sonunda_kesilir(self):
        self.assertEqual(qisalt("Sabah dərsiniz var", 12), "Sabah…")
        self.assertEqual(qisalt("Sabah", 12), "Sabah")

    def test_qruplasdirma_sirani_saxlayir(self):
        self.assertEqual(qrupla(["b1", "a1", "b2"], lambda s: s[0]), {"b": ["b1", "b2"], "a": ["a1"]})

    def test_zencir_soldan_saga(self):
        self.assertEqual(zencir(str.strip, str.upper, len)("  ab "), 2)


class PulTest(unittest.TestCase):
    def test_yazilis(self):
        self.assertEqual(pul.pul_yaz(12345), "123,45 ₼")
        self.assertEqual(pul.pul_yaz(-5), "-0,05 ₼")
        self.assertEqual(pul.pul_yaz(700, isare=False), "7,00")

    def test_muxtelif_yazilislar_oxunur(self):
        for metn in ("1250", "1250,00 ₼", "1 250.00 AZN", 1250):
            self.assertEqual(pul.qepik(metn), 125000)

    def test_anlasilmayan_mebleg(self):
        with self.assertRaises(ValueError):
            pul.qepik("yüz manat")

    def test_faiz_yarimi_yuxari_yuvarlayir(self):
        self.assertEqual(pul.faiz(250, 5), 13)

    def test_bolende_qepik_itmir(self):
        hisseler = pul.bol(10000, 3)
        self.assertEqual(sum(hisseler), 10000)
        self.assertLessEqual(max(hisseler) - min(hisseler), 1)

    def test_nisbetle_bolende_cem_qalir(self):
        self.assertEqual(pul.nisbetle_bol(1000, [1, 1, 4]), [166, 166, 668])
        self.assertEqual(pul.nisbetle_bol(1000, [0, 0]), [0, 0])


class TarixTest(unittest.TestCase):
    def test_iki_cur_yazilis_oxunur(self):
        self.assertEqual(tarix.oxu("05.09.2026"), date(2026, 9, 5))
        self.assertEqual(tarix.oxu("2026-09-05"), date(2026, 9, 5))

    def test_ekranda_yazilis(self):
        self.assertEqual(tarix.yaz("2026-09-05"), "05.09.2026")

    def test_ay_elave_ayin_sonunda(self):
        self.assertEqual(tarix.ay_elave(date(2027, 1, 31), 1), date(2027, 2, 28))
        self.assertEqual(tarix.ay_elave(date(2026, 11, 30), 3), date(2027, 2, 28))

    def test_aylar_yeni_ile_kecir(self):
        aylar = [tarix.ay_acari(a) for a in tarix.aylar(date(2026, 11, 20), date(2027, 1, 3))]
        self.assertEqual(aylar, ["2026-11", "2026-12", "2027-01"])

    def test_uzun_yazilis_dile_gore(self):
        self.assertEqual(tarix.uzun("2026-09-05"), "5 sentyabr 2026")
        with dilde("ru"):
            self.assertEqual(tarix.uzun("2026-09-05"), "5 сентября 2026")
