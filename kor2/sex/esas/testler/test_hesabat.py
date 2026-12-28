import re
import unittest
from datetime import date

from istehsal import keyfiyyet
from testler.komek import EYRI_MASA, GUN, YAXSI_MASA, SexTesti


class Gunluk(SexTesti):
    def setir(self, metn, ad):
        """«mədaxil:  12,00 ₼» → «12,00 ₼»"""
        return re.search(rf"^\s*{ad}:\s+(.+)$", metn, re.M).group(1)

    def test_sifaris_saylari(self):
        self.stok_vur()
        self.sifaris("masa", son=date(2026, 12, 10))
        self.sifaris("stul")
        hazir = self.sifaris("stul")
        self.apar(hazir.kod, "planlandi", "istehsalda", "yoxlamada", "hazir")
        metn = self.sex.hesabat.gunluk(GUN)
        self.assertIn("Nar Mebel — gündəlik hesabat, 14.12.2026", metn)
        self.assertEqual([self.setir(metn, ad) for ad in ("açıq", "hazır", "gecikən")], ["2", "1", "1"])
        self.assertIn("HAZIR MAL\n  Stul «Qoz»: 1 ədəd\n", metn)

    def test_yalniz_hemin_gunun_hereketi(self):
        self.sex.anbar.medaxil("lak", 10, tarix=date(2026, 12, 13))
        self.sex.anbar.medaxil("lak", 5, tarix=GUN)
        self.sex.anbar.mexaric("lak", 1, tarix=GUN)
        metn = self.sex.hesabat.gunluk(GUN)
        self.assertEqual(self.setir(metn, "mədaxil"), "49,00 ₼")
        self.assertEqual(self.setir(metn, "məxaric"), "9,80 ₼")
        self.assertEqual(self.setir(metn, "qırıntı"), "0,00 ₼")

    def test_novbeler_ve_az_qalan_xammal(self):
        self.stok_vur(taxta=60, vint=1000, lak=1.5, yapisqan=5, parca=20)
        metn = self.sex.hesabat.gunluk(GUN)
        self.assertIn("08:00–16:30", metn)
        self.assertIn("Lak: 1,5 l", metn)
        self.assertNotIn("Vint", metn)

    def test_istirahet_gunu(self):
        self.assertIn("iş günü deyil", self.sex.hesabat.gunluk(date(2026, 12, 20)))


class SifarisVereqi(SexTesti):
    def vereq(self, **kw):
        self.stok_vur()
        return self.sex.hesabat.sifaris_vereqi(self.sifaris("masa", 10, **kw).kod)

    def test_butun_yerler_dolur(self):
        html = self.vereq()
        self.assertEqual(re.findall(r"\$\w+", html), [])

    def test_xercler_ve_cemi(self):
        html = self.vereq()
        puller = re.findall(r'<td class="pul">([^<]+)</td>', html)
        self.assertEqual(
            puller,
            ["501,51 ₼", "0,00 ₼", "183,91 ₼", "31,00 ₼", "107,46 ₼", "0,00 ₼", "205,97 ₼", "1 029,85 ₼", "102,98 ₼"],
        )

    def test_sondurulen_qaydanin_yeri_cizgidir(self):
        self.sex.ayar.qoy("maya.sonulu", ["enerji"])
        self.assertIn('<tr><td>Enerji</td><td class="pul">—</td></tr>', self.vereq())

    def test_musteri_adi_html_kimi_oxunmur(self):
        html = self.vereq(musteri="<b>Əli & oğulları</b>")
        self.assertIn("&lt;b&gt;Əli &amp; oğulları&lt;/b&gt;", html)

    def test_isledilen_her_sinif_uslubda_var(self):
        self.stok_vur()
        s = self.sifaris("masa")
        for v in ("planlandi", "istehsalda", "yoxlamada", "hazir", "tehvil"):
            self.apar(s.kod, v)
            html = self.sex.hesabat.sifaris_vereqi(s.kod)
            uslub, govde = html.split("</style>")
            for sinif in set(" ".join(re.findall(r'class="([^"]+)"', govde)).split()):
                with self.subTest(veziyyet=v, sinif=sinif):
                    self.assertRegex(uslub, rf"\.{re.escape(sinif)}\b")

    def test_yoxlamada_tapilan_qusurlar(self):
        self.stok_vur()
        s = self.sifaris("masa", 3)
        self.apar(s.kod, "planlandi", "istehsalda", "yoxlamada")
        keyfiyyet.yoxla(self.sex, s.kod, [YAXSI_MASA, EYRI_MASA, EYRI_MASA], GUN)
        self.assertIn("hundurluk × 2", self.sex.hesabat.sifaris_vereqi(s.kod))


class HesabatFayli(SexTesti):
    def test_ayardaki_qovluga_yazilir(self):
        self.sex.ayar.qoy("hesabat.qovluq", str(self.qovluq / "yeni" / "qovluq"))
        yol = self.sex.hesabat.yaz("gunluk", GUN, "salam\n")
        self.assertEqual(yol.parent, self.qovluq / "yeni" / "qovluq")
        self.assertEqual(yol.read_text(encoding="utf-8"), "salam\n")

    def test_basqa_gun_basqa_fayldir(self):
        birinci = self.sex.hesabat.yaz("gunluk", GUN, "bir")
        ikinci = self.sex.hesabat.yaz("gunluk", date(2026, 12, 15), "iki")
        self.assertNotEqual(birinci, ikinci)
        self.assertEqual(birinci.read_text(encoding="utf-8"), "bir")


if __name__ == "__main__":
    unittest.main()
