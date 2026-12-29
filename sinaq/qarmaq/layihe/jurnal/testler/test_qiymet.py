from jurnal.xidmet.orta import cekili_orta, yuvarla
from jurnal.xidmet.qiymet import QiymetXetasi
from ortaq import JurnalTest


class Qiymetler(JurnalTest):
    def test_bal_heddi(self):
        s = self.sagird()
        for bal in (-1, 101, "beş"):
            with self.assertRaises(QiymetXetasi):
                self.qiymet(s, bal)

    def test_fenn_adi_ile_de_yazilir(self):
        s = self.sagird()
        self.qiymet(s, 80, "Riyaziyyat")
        self.assertEqual(self.t.orta.fennler(s), {"riy": 80.0})

    def test_gelecek_tarix_olmaz(self):
        with self.assertRaises(QiymetXetasi):
            self.qiymet(self.sagird(), 80, tarix="2026-11-02")

    def test_toplu_ya_hamisi_ya_hec_biri(self):
        s = self.sagird()
        with self.assertRaises(QiymetXetasi):
            self.t.qiymet.toplu([{"sagird_id": s, "fenn": "riy", "bal": 70},
                                 {"sagird_id": s, "fenn": "riy", "bal": 170}])
        self.assertEqual(self.t.orta.fennler(s), {})

    def test_duzelis_sebeb_isteyir(self):
        q = self.qiymet(self.sagird(), 60)
        with self.assertRaises(QiymetXetasi):
            self.t.qiymet.duzelt(q, 70, " ")

    def test_duzelis_ortani_deyisir(self):
        s = self.sagird()
        q = self.qiymet(s, 60)
        self.assertEqual(self.t.orta.umumi(s), 60.0)
        self.t.qiymet.duzelt(q, 90, "səhv yazılıb")
        self.assertEqual(self.t.orta.umumi(s), 90.0)

    def test_legv_ortadan_cixir(self):
        s = self.sagird()
        self.qiymet(s, 60)
        q = self.qiymet(s, 100)
        self.assertEqual(self.t.orta.umumi(s), 80.0)
        self.t.qiymet.legv_et(q)
        self.assertEqual(self.t.orta.umumi(s), 60.0)


class Orta(JurnalTest):
    def test_cekiler(self):
        qiymetler = [{"bal": 60, "nov": "cari"}, {"bal": 90, "nov": "ksq"},
                     {"bal": 80, "nov": "bsq"}]
        self.assertEqual(cekili_orta(qiymetler), 80.0)

    def test_yarim_yuxari(self):
        self.assertEqual(yuvarla(72.25), 72.3)
        self.assertEqual(yuvarla(72.5, 0), 73)

    def test_umumi_fennlerin_ortasidir(self):
        s = self.sagird()
        for bal in (70, 70, 70):
            self.qiymet(s, bal, "riy")
        self.qiymet(s, 90, "az")
        self.assertEqual(self.t.orta.umumi(s), 80.0)

    def test_kecid_bali(self):
        s = self.sagird()
        self.assertFalse(self.t.orta.kecir(s))
        self.qiymet(s, 45, "riy")
        self.assertTrue(self.t.orta.kecir(s))
        self.qiymet(s, 44, "az")
        self.assertFalse(self.t.orta.kecir(s))

    def test_ay_uzre(self):
        s = self.sagird()
        self.qiymet(s, 50, tarix="2026-09-10")
        self.qiymet(s, 70, tarix="2026-10-10")
        self.assertEqual(self.t.orta.ay_uzre(s, ("2026-10-01", "2026-10-31")), 70.0)
