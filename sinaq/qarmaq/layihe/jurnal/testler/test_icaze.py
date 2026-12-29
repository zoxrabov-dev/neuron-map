from jurnal.xidmet import icaze
from ortaq import JurnalTest


class Icazeler(JurnalTest):
    def kim(self, rol, sagird_id=None):
        return icaze.Istifadeci(rol, rol, sagird_id)

    def test_direktor_her_seyi_edir(self):
        self.assertTrue(icaze.icazeli(self.t, self.kim("direktor"), "maliyye:yaz"))

    def test_bolme_ulduzu(self):
        muellim = self.kim("muellim")
        self.assertTrue(icaze.icazeli(self.t, muellim, "qiymet:legv"))
        self.assertFalse(icaze.icazeli(self.t, muellim, "maliyye:oxu"))

    def test_deqiq_icaze(self):
        muhasib = self.kim("muhasib")
        self.assertTrue(icaze.icazeli(self.t, muhasib, "sagird:oxu"))
        self.assertFalse(icaze.icazeli(self.t, muhasib, "sagird:yaz"))

    def test_valideyn_yalniz_oz_usagi(self):
        ata = self.kim("valideyn", 7)
        self.assertTrue(icaze.icazeli(self.t, ata, "sagird:oxu", 7))
        self.assertFalse(icaze.icazeli(self.t, ata, "sagird:oxu", 8))
        self.assertFalse(icaze.icazeli(self.t, ata, "qiymet:yaz", 7))

    def test_acar_ile_tapilir(self):
        acar = icaze.istifadeci_yarat(self.t, "Nailə", "muellim")
        self.assertEqual(icaze.acar_ile(self.t, acar).ad, "Nailə")
        self.assertIsNone(icaze.acar_ile(self.t, acar + "x"))

    def test_namelum_rol(self):
        with self.assertRaises(ValueError):
            icaze.istifadeci_yarat(self.t, "X", "nazir")
