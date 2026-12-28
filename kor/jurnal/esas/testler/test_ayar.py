import os
import tempfile
import unittest

from jurnal import ayar
from jurnal.hadise import Sin
from ortaq import JurnalTest


class Ayar(unittest.TestCase):
    def yaz(self, metn):
        qovluq = tempfile.TemporaryDirectory()
        self.addCleanup(qovluq.cleanup)
        yol = os.path.join(qovluq.name, "a.toml")
        with open(yol, "w", encoding="utf-8") as f:
            f.write(metn)
        return yol

    def test_fayl_ilkin_deyeri_ortur(self):
        a = ayar.yukle(self.yaz('[bildiris]\nkanal = "sms"\n'))
        self.assertEqual(a.al("bildiris.kanal"), "sms")
        self.assertEqual(a.al("ixrac.qovluq"), "ixrac")
        self.assertEqual(a.al("yoxdur.bele", 5), 5)

    def test_deyisen_ustundur(self):
        a = ayar.yukle(self.yaz("[orta]\nela = 80\n"), {"orta.ela": 85, "yeni.acar": 1})
        self.assertEqual((a.al("orta.ela"), a.al("yeni.acar")), (85, 1))

    def test_sehv_fayl(self):
        for yol in ("yoxdur.toml", self.yaz("a = ")):
            with self.assertRaises(ayar.AyarXetasi):
                ayar.yukle(yol)


class Hadise(unittest.TestCase):
    def test_numune_ve_sira(self):
        sin, izler = Sin(), []
        sin.qos("a.*", lambda m: izler.append("bölmə"))
        sin.qos("a.b", lambda m: izler.append(m["x"]))
        sin.qos("*", lambda m: izler.append("hamısı"))
        sin.yay("a.b", x=1)
        sin.yay("ab.c")
        self.assertEqual(izler, ["bölmə", 1, "hamısı", "hamısı"])

    def test_ayir(self):
        sin, izler = Sin(), []
        f = sin.qos("a", izler.append)
        sin.ayir(f)
        sin.yay("a")
        self.assertEqual(izler, [])


class Qaydalar(JurnalTest):
    deyisen = {"qaydalar.aktiv": ["ust_bal"]}

    def test_sondurulmus_qayda_islemir(self):
        s = self.sagird()
        self.emr("davamiyyet", "--sagird", s, "--hal", "q", "--tarix", "2026-10-26")
        self.assertEqual(self.t.maliyye.qaliq(s), 0)
        self.qiymet(s, 99, nov="ksq")
        self.assertEqual(self.t.maliyye.qaliq(s), 300)
