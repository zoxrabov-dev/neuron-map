import unittest

from jurnal.baza.sagirdler import Tapilmadi
from ortaq import JurnalTest


class Sagirdler(JurnalTest):
    def test_elave_duzeldir(self):
        s = self.t.sagirdler.tap(self.sagird("aysel", "QULİYEVA", "9a"))
        self.assertEqual((s.tam_ad, s.sinif), ("Quliyeva Aysel", "9-A"))

    def test_bos_ad_olmaz(self):
        with self.assertRaises(ValueError):
            self.sagird(" ", "Quliyeva")

    def test_olmayan(self):
        with self.assertRaises(Tapilmadi):
            self.t.sagirdler.tap(404)

    def test_axtaris_boyuk_kicik_herf(self):
        self.sagird("İlqar", "Şirinov")
        self.sagird("Nigar", "Abbasova")
        for soz in ("ilqar", "ŞİRİN"):
            self.assertEqual([s.soyad for s in self.t.sagirdler.axtar(soz)], ["Şirinov"])

    def test_siniflar_reqem_sirasi_ile(self):
        for sinif in ("10-B", "9-A", "2-C", "10-A"):
            self.sagird(sinif=sinif)
        self.assertEqual(self.t.sagirdler.siniflar(), ["2-C", "9-A", "10-A", "10-B"])

    def test_deyis(self):
        nomre = self.sagird()
        s = self.t.sagirdler.deyis(nomre, sinif="10b", elaqe="+994 50 000 00 00")
        self.assertEqual((s.sinif, s.elaqe), ("10-B", "+994 50 000 00 00"))

    def test_deyismeyen_sahe(self):
        with self.assertRaises(ValueError):
            self.t.sagirdler.deyis(self.sagird(), id=5)

    def test_cixan_siyahida_gorunmur(self):
        nomre = self.sagird()
        self.sagird("Tural", "Həsənov")
        self.t.sagirdler.cixar(nomre)
        self.assertEqual([s.ad for s in self.t.sagirdler.hamisi()], ["Tural"])
        self.assertFalse(self.t.sagirdler.tap(nomre).aktiv)


if __name__ == "__main__":
    unittest.main()
