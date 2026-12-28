import re

from kurs import tercume
from kurs.cixis import fayl_adi, saxla, sehifeler, son_hesabat
from kurs.maliyye import odenis
from kurs.tedris import GEC, cedvel, davamiyyet, imtahan

from .ortaq import KursTest, gun


def setirler(sehife):
    """Cədvəlin sətirləri, xanaların mətni ilə."""
    return [re.findall(r"<td[^>]*>(.*?)</td>", s) for s in re.findall(r"<tr>(.*?)</tr>", sehife, re.S)][1:]


class Sehifeler(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()

    def test_borc_sehifesi(self):
        self.telebe("Rauf Quliyev", telefon="0501112233")
        self.telebe("Lalə <Rzayeva>", telefon="0554445566")
        sehife = sehifeler.borc_sehifesi(self.con, gun("2026-09-15"))
        self.assertEqual(setirler(sehife), [
            ["1", "Lalə &lt;rzayeva&gt;", "ing-1", "+994554445566", "8", "120,00 ₼", "2,40 ₼"],
            ["2", "Rauf Quliyev", "ing-1", "+994501112233", "8", "120,00 ₼", "2,40 ₼"],
        ])
        self.assertIn("Cəmi: 244,80 ₼", sehife)

    def test_borclu_olmayanda(self):
        self.telebe()
        self.assertIn("Borclu yoxdur", sehifeler.borc_sehifesi(self.con))

    def test_kassada_gunun_odenisleri(self):
        nomre = self.telebe()
        odenis.qebul_et(self.con, nomre, 5000)
        odenis.qebul_et(self.con, nomre, 3000, "kart")
        odenis.qebul_et(self.con, nomre, 9000, gun=gun("2026-08-31"))
        sehife = sehifeler.kassa_sehifesi(self.con)
        self.assertEqual([s[2:] for s in setirler(sehife)], [["negd", "50,00 ₼"], ["kart", "30,00 ₼"]])
        self.assertIn("Cəmi: 80,00 ₼", sehife)
        self.assertIn("1 sentyabr 2026", sehife)

    def test_cedvelde_bos_gun_de_gorunur(self):
        sehife = sehifeler.cedvel_sehifesi(self.con, gun("2026-09-07"))
        self.assertIn("B.e, 07.09.2026", sehife)
        self.assertIn("18:30–20:00 İngilis dili (ing-1), otaq 1, Nigar Həsənova", sehife)
        self.assertEqual(sehife.count("dərs yoxdur"), 5)

    def test_jurnal_vereqi(self):
        nomre = self.telebe()
        davamiyyet.qeyd_et(self.con, self.dersler()[0], nomre, GEC)
        [setir] = setirler(sehifeler.jurnal_sehifesi(self.con, "ing-1", "2026-09"))
        self.assertEqual(setir, ["1", "Əli Vəliyev", "g", *[""] * 7, "100"])

    def test_maas_vereqi(self):
        cedvel.ders_kecdi(self.con, self.dersler()[0])
        sehife = sehifeler.maas_sehifesi(self.con, "2026-09")
        self.assertEqual(setirler(sehife), [
            ["Nigar Həsənova", "1,5", "22,50 ₼", "1,35 ₼", "0,00 ₼", "3,34 ₼", "20,51 ₼"]])
        self.assertIn("sentyabr 2026", sehife)

    def test_sehife_secilmis_dilde(self):
        with tercume.dilde("ru"):
            sehife = sehifeler.borc_sehifesi(self.con)
        self.assertIn('<html lang="ru">', sehife)
        self.assertIn("<h1>Должники</h1>", sehife)


class Mektub(KursTest):
    def setUp(self):
        super().setUp()
        self.qrup()

    def test_borc_qirmizi_yazilir(self):
        nomre = self.telebe()
        self.saat("15.09.2026")
        self.assertRegex(sehifeler.mektub(self.con, nomre), r'<p style="[^"]*color: #b00020[^"]*">Borc: 120,00 ₼</p>')

    def test_borcsuz_valideyne(self):
        self.assertIn("<p>Borc yoxdur</p>", sehifeler.mektub(self.con, self.telebe()))

    def test_netice_telebenin_dilinde(self):
        nomre = self.telebe("Иван Петров", dil="ru")
        imtahan.bal_yaz(self.con, nomre, "yekun", 40)
        self.assertIn("Средний балл: 40.0 — Не сдал", sehifeler.mektub(self.con, nomre))


class Fayllar(KursTest):
    def test_son_hesabat_tarixe_gore(self):
        for tarix in ("2026-08-31", "2026-09-02", "2026-09-01"):
            saxla(fayl_adi("borc", gun(tarix)), tarix)
        saxla(fayl_adi("kassa", gun("2026-09-05")), "kassa")
        self.assertEqual(son_hesabat("borc").read_text(encoding="utf-8"), "2026-09-02")
        self.assertIsNone(son_hesabat("maas"))
