import io
import unittest
from contextlib import redirect_stderr
from datetime import date

from istehsal import emrler, keyfiyyet
from istehsal.baza import sifaris as sifaris_baza
from testler.komek import EYRI_MASA, YAXSI_MASA, SexTesti


class EmrSetri(SexTesti):
    def emr(self, *argv, kod=0):
        """Əmri işlədir, ekrana çıxanı bir mətn kimi qaytarır."""
        setirler = []
        netice = emrler.main(["--gun", "14.12.2026", *argv], sex=self.sex, cixis=setirler.append)
        self.assertEqual(netice, kod, setirler)
        return "\n".join(setirler)

    def test_medaxil_ve_anbar(self):
        self.assertEqual(self.emr("medaxil", "lak", "2,5", "--qiymet", "10,40"), "Lak: qalıq 2,5 l")
        self.assertEqual(self.sex.anbar.orta_qiymet("lak"), 1040)
        self.assertRegex(self.emr("anbar"), r"lak\s+2,5\s+0")

    def test_hereket_siyahisi(self):
        self.emr("medaxil", "lak", "5")
        s = self.sifaris("stul", 10)
        self.sex.anbar.mexaric("lak", 0.75, s.kod, date(2026, 12, 14))
        cixan, giren = self.emr("hereket", "lak").splitlines()[2:]
        self.assertRegex(cixan, r"^14\.12\.2026\b.*\bmexaric\s+0,75 l\s+7,35 ₼\s+S-2026-0001")
        self.assertRegex(giren, r"^14\.12\.2026\b.*\bmedaxil\s+5 l\s+49,00 ₼")

    def test_resept_gosterilir_ve_deyisir(self):
        self.assertRegex(self.emr("resept", "masa"), r"vint\s+16")
        metn = self.emr("resept", "stul", "ayaq x4 + vint x10 + parca 0,6")
        self.assertRegex(metn, r"parca\s+0,6")
        self.assertIn("əmək: 1 saat 25 dəq", metn)
        self.assertEqual(self.sex.resept.oxu("stul"), {"ayaq": 4, "parca": 0.6, "vint": 10})
        self.assertIn("xəta: ", self.emr("resept", "stul", "ayaq 4 ədəd", kod=1))

    def test_sifaris_acilir_ve_siyahida_gorunur(self):
        cavab = self.emr("sifaris", "masa", "3", "25.12.2026", "--musteri", "Aygün", "--oncelik", "1")
        self.assertEqual(cavab, "açıldı: S-2026-0001")
        self.assertRegex(self.emr("sifarisler"), r"S-2026-0001\s+Aygün\s+masa\s+3\s+25\.12\.2026\s+qaralama")
        self.assertEqual(self.emr("sifarisler", "--veziyyet", "hazir"), "(boşdur)")

    def test_xeta_ekrana_cixir_ve_kod_birdir(self):
        s = self.sifaris("masa", 3)
        self.assertIn("xəta: ", self.emr("kec", s.kod, "planlandi", kod=1))
        self.assertIn("sifariş yoxdur", self.emr("maya", "S-2026-0099", kod=1))

    def test_kecid(self):
        self.stok_vur()
        s = self.sifaris("masa", 3)
        self.assertEqual(self.emr("kec", s.kod, "planlandi"), f"{s.kod}: planlandi")
        self.assertEqual(sifaris_baza.tap(self.sex.conn, s.kod).veziyyet, "planlandi")

    def test_plan_gecikeni_deyir(self):
        self.stok_vur()
        s = self.sifaris("masa", 20, date(2026, 12, 14))
        self.apar(s.kod, "planlandi")
        metn = self.emr("plan")
        self.assertRegex(metn, r"14\.12\.2026\s+seher\s+S-2026-0001\s+1440")
        self.assertIn("gecikir: S-2026-0001, bitir 15.12.2026", metn)

    def test_alis_siyahisi(self):
        self.stok_vur(taxta=60, vint=1000, lak=12)
        self.sifaris("masa", 20)
        metn = self.emr("alis")
        self.assertRegex(metn, r"Yapışqan\s+3,3 kg\s+21,12 ₼")
        self.assertIn("cəmi: 21,12 ₼", metn)

    def test_maya_cedveli(self):
        s = self.sifaris("masa", 10)
        metn = self.emr("maya", s.kod)
        self.assertRegex(metn, r"Mənfəət\s+205,97 ₼")
        self.assertIn("cəmi: 1 029,85 ₼, bir ədədi: 102,98 ₼", metn)

    def test_hesabat_ekrana(self):
        self.assertIn("gündəlik hesabat, 14.12.2026", self.emr("hesabat", "gunluk"))
        self.assertIn("--kod", self.emr("hesabat", "sifaris", kod=1))

    def test_idxal_ve_ixrac(self):
        yol = self.fayl("mal.csv", "Kod;Miqdar\nlak;4\nvint;200\n")
        self.assertEqual(self.emr("idxal", "medaxil", str(yol)), "yükləndi: 2 sətir")
        hedef = self.qovluq / "anbar.csv"
        self.emr("ixrac", "anbar", "--fayl", str(hedef))
        self.assertIn("lak;Lak;l;4;9,80", hedef.read_text(encoding="utf-8-sig"))

    def test_qirinti_ayliq_cedvelde(self):
        self.stok_vur()
        s = self.sifaris("masa", 10)
        self.apar(s.kod, "planlandi", "istehsalda")
        self.assertEqual(self.emr("qirinti", s.kod, "taxta", "1,5", "--yararli"), "itki: 18,00 ₼")
        metn = self.emr("qirinti-ay")
        self.assertRegex(metn, r"taxta\s+1,5\s+18,00 ₼\s+8\.3 %")
        self.assertIn("normadan çox: taxta", metn)

    def test_zay_faizi_mehsullar_uzre(self):
        self.stok_vur()
        s = self.sifaris("masa", 4)
        self.apar(s.kod, "planlandi", "istehsalda", "yoxlamada")
        keyfiyyet.yoxla(self.sex, s.kod, [YAXSI_MASA] * 3 + [EYRI_MASA])
        metn = self.emr("zay")
        self.assertRegex(metn, r"Masa «Nar»\s+25\.0 %")
        self.assertRegex(metn, r"Stul «Qoz»\s+0\.0 %")
        self.assertNotIn("Ayaq", metn)

    def test_novbe_cedveli(self):
        self.assertRegex(self.emr("novbe"), r"14\.12\.2026\s+gece\s+22:00–06:00\s+[ABC]")

    def test_gun_sonu_butun_isleri_gorur(self):
        self.stok_vur()
        metn = self.emr("gun-sonu")
        self.assertNotIn("alınmadı", metn)
        yazilan = sorted(yol.suffix for yol in self.qovluq.iterdir())
        self.assertEqual(yazilan, [".csv", ".txt"])

    def test_gun_sonu_alinmayani_deyir(self):
        self.sex.ayar.qoy("gun_sonu.emrler", ["hesabat sifaris", "anbar"])
        metn = self.emr("gun-sonu", kod=1)
        self.assertIn("alınmadı: hesabat sifaris", metn)
        self.assertRegex(metn, r"lak\s+0\s+0")

    def test_olmayan_emr(self):
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as cixis:
            emrler.main(["uçur"], sex=self.sex)
        self.assertEqual(cixis.exception.code, 2)


if __name__ == "__main__":
    unittest.main()
