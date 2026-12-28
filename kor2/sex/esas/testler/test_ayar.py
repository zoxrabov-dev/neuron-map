import tempfile
import unittest
from pathlib import Path

from istehsal.ayar import Ayar, yukle


class AyarTesti(unittest.TestCase):
    def test_noqteli_acar(self):
        ayar = Ayar({"novbe": {"seher": {"isci": 4}}})
        self.assertEqual(ayar.al("novbe.seher.isci"), 4)
        self.assertIsNone(ayar.al("novbe.axsam.isci"))
        self.assertEqual(ayar.al("novbe.axsam.isci", 2), 2)

    def test_yazilmayan_acar_susmayadan_gelir(self):
        ayar = Ayar({"maya": {"emek_saat": "9,00"}})
        self.assertEqual(ayar.al("maya.emek_saat"), "9,00")
        self.assertEqual(ayar.al("maya.qaime_faizi"), 10)

    def test_bolme_ayrica_nusxedir(self):
        ayar = Ayar({"novbe": {"seher": {"isci": 4}}})
        ayar.bolme("novbe")["seher"]["isci"] = 99
        self.assertEqual(ayar.al("novbe.seher.isci"), 4)

    def test_qoy_basqa_ayara_kecmir(self):
        biri, digeri = Ayar(), Ayar()
        biri.qoy("keyfiyyet.zay_hedd", 20)
        self.assertEqual(biri.al("keyfiyyet.zay_hedd"), 20)
        self.assertEqual(digeri.al("keyfiyyet.zay_hedd"), 5)


class AyarFayli(unittest.TestCase):
    def setUp(self):
        qovluq = tempfile.TemporaryDirectory()
        self.addCleanup(qovluq.cleanup)
        self.qovluq = Path(qovluq.name)

    def test_nisbi_yol_faylin_yanindan_sayilir(self):
        fayl = self.qovluq / "basqa.toml"
        fayl.write_text('[baza]\nfayl = "melumat/sex.db"\n', encoding="utf-8")
        self.assertEqual(yukle(fayl).yol("baza.fayl"), self.qovluq / "melumat" / "sex.db")

    def test_fayl_yoxdursa_susmaya_isleyir(self):
        ayar = yukle(self.qovluq / "yoxdur.toml")
        self.assertEqual(ayar.al("csv.ayirici"), ";")
        self.assertEqual(ayar.yol("hesabat.qovluq"), self.qovluq / "hesabatlar")


if __name__ == "__main__":
    unittest.main()
