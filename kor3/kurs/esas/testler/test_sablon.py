import unittest

from kurs import tercume
from kurs.cixis.sablon import Sablon, SablonXetasi, goster


def doldur(metn, **mezmun):
    return Sablon(metn).goster(**mezmun)


class Ifadeler(unittest.TestCase):
    def test_yol_ve_filtr(self):
        self.assertEqual(doldur("{{ t.ad }}: {{ t.borc|pul }}", t={"ad": "Əli", "borc": 1250}), "Əli: 12,50 ₼")

    def test_arqumentli_filtr(self):
        self.assertEqual(doldur('{{ orta|bosdursa:"yoxdur" }}', orta=None), "yoxdur")
        self.assertEqual(doldur('{{ orta|bosdursa:"yoxdur" }}', orta=71), "71")

    def test_html_qorunur_xam_yox(self):
        self.assertEqual(doldur("{{ a }} {{ a|xam }}", a="<b>"), "&lt;b&gt; <b>")

    def test_olmayan_filtr(self):
        with self.assertRaises(SablonXetasi):
            Sablon("{{ a|kvadrat }}")


class Teqler(unittest.TestCase):
    def test_dongu_nomre_ve_bos_siyahi(self):
        metn = "{% for a in adlar %}{{ nomre }}.{{ a }} {% bos %}heç kim{% endfor %}"
        self.assertEqual(doldur(metn, adlar=["Əli", "Aytən"]), "1.Əli 2.Aytən ")
        self.assertEqual(doldur(metn, adlar=[]), "heç kim")

    def test_ic_ice_dongu(self):
        metn = "{% for q in qruplar %}{{ q.kod }}({% for t in q.adlar %}{{ t }};{% endfor %}){% endfor %}"
        self.assertEqual(doldur(metn, qruplar=[{"kod": "a", "adlar": [1, 2]}, {"kod": "b", "adlar": []}]), "a(1;2;)b()")

    def test_sert_ve_eksi(self):
        metn = "{% if borc %}var{% else %}yox{% endif %}"
        self.assertEqual([doldur(metn, borc=5), doldur(metn, borc=0)], ["var", "yox"])

    def test_inkar(self):
        metn = "{% if not borc %}təmiz{% else %}borclu{% endif %}"
        self.assertEqual([doldur(metn, borc=0), doldur(metn, borc=5)], ["təmiz", "borclu"])

    def test_sert_dongunun_icinde(self):
        metn = "{% for n in say %}{% if n %}+{% else %}-{% endif %}{% endfor %}"
        self.assertEqual(doldur(metn, say=[1, 0, 2]), "+-+")

    def test_tercume_teqi(self):
        with tercume.dilde("ru"):
            self.assertEqual(doldur('{% t "Borclular" %}'), "Должники")

    def test_basqa_sablon_daxil_edilir(self):
        self.assertIn("Bilik Tədris Mərkəzi, Sumqayıt", goster("imza.html"))

    def test_baglanmayan_ve_namelum_teq(self):
        for metn in ("{% for a in b %}x", "{% if a %}x{% endfor %}", "{% dayan %}"):
            with self.assertRaises(SablonXetasi):
                Sablon(metn)
