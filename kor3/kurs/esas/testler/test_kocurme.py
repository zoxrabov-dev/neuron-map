from kurs import baza
from kurs.baza import hamisi
from kurs.cixis import kocurme
from kurs.maliyye import odenis
from kurs.tedris import imtahan
from kurs.tedris import qrup as qrup_isi

from .ortaq import KursTest


class Kocurme(KursTest):
    def setUp(self):
        super().setUp()
        self.fayl = self.qovluq / "melumat.csv"

    def yaz(self, *setirler):
        self.fayl.write_text("\n".join(setirler), encoding="utf-8-sig")

    def ofis(self):
        """Eyni qrupu olan başqa baza (baş ofis)."""
        filial, self.con = self.con, baza.ac()
        self.addCleanup(self.con.close)
        self.qrup()
        return filial

    def test_telebeler_basqa_bazaya_kecir(self):
        self.qrup()
        self.telebe("Lalə Rzayeva", telefon="0554445566", dogum="03.04.2007", dil="ru")
        self.telebe("Rauf Quliyev", telefon="0501112233")
        kocurme.telebe_ixrac(self.con, self.fayl, "ing-1")
        self.ofis()
        self.assertEqual(kocurme.telebe_idxal(self.con, self.fayl), {"yazildi": 2, "xetalar": []})
        lale = qrup_isi.telebeler(self.con, "ing-1")[0]
        self.assertEqual((lale["ad"], lale["telefon"], lale["dogum"], lale["dil"]),
                         ("Lalə Rzayeva", "+994554445566", "2007-04-03", "ru"))

    def test_sehv_setir_qalanina_mane_olmur(self):
        self.qrup()
        self.yaz("Ad;Telefon;Qrup", "Lalə Rzayeva;055 444 55 66;ing-1", "Rauf;123;ing-1",
                 "Emin Səfərov;0501112233;fiz-9", "Əli Vəliyev;0502223344;ing-1")
        netice = kocurme.telebe_idxal(self.con, self.fayl)
        self.assertEqual(netice["yazildi"], 2)
        self.assertEqual([nomre for nomre, _sebeb in netice["xetalar"]], [3, 4])

    def test_dolu_qrupdan_sonraki_setirler_de_yazilir(self):
        self.qrup()
        self.qrup("lab-1", otaq="lab", saatlar=None)
        adlar = ["Lalə Rzayeva", "Emin Səfərov", "Rauf Quliyev", "Nərmin Babayeva"]
        self.yaz("Ad;Telefon;Qrup", *(f"{ad};050300000{n};lab-1" for n, ad in enumerate(adlar)),
                 "Əli Vəliyev;0502223344;ing-1")
        netice = kocurme.telebe_idxal(self.con, self.fayl)
        self.assertEqual(netice["yazildi"], 4)
        self.assertEqual([nomre for nomre, _sebeb in netice["xetalar"]], [5])
        self.assertEqual([t["ad"] for t in qrup_isi.telebeler(self.con, "ing-1")], ["Əli Vəliyev"])

    def test_filialin_odenisleri_ofise_kecir(self):
        self.qrup()
        nomre = self.telebe(telefon="0502223344")
        odenis.qebul_et(self.con, nomre, 4550, "kart")
        odenis.qebul_et(self.con, nomre, 125000)
        self.assertEqual(kocurme.odenis_ixrac(self.con, self.fayl, "2026-09"), 2)
        self.ofis()
        self.telebe(telefon="0502223344")
        self.assertEqual(kocurme.odenis_idxal(self.con, self.fayl), {"yazildi": 2, "xetalar": []})
        self.assertEqual(odenis.ay_geliri(self.con, "2026-09"), {"kart": 4550, "negd": 125000, "cemi": 129550})

    def test_bank_cixarisi(self):
        self.qrup()
        self.telebe(telefon="0502223344")
        self.yaz("Tarix;Telefon;Məbləğ", "03.09.2026;994502223344;120.5 AZN", "04.09.2026;994700000000;50 AZN")
        netice = kocurme.odenis_idxal(self.con, self.fayl)
        self.assertEqual([nomre for nomre, _sebeb in netice["xetalar"]], [3])
        self.assertEqual(hamisi(self.con, "SELECT gun, mebleg, usul FROM odenis"),
                         [{"gun": "2026-09-03", "mebleg": 12050, "usul": "kocurme"}])

    def test_ballar_ya_hamisi_ya_hec_biri(self):
        self.qrup()
        nomre = self.telebe(telefon="0502223344")
        self.telebe("Lalə Rzayeva", telefon="0554445566")
        self.yaz("Telefon;Bal", "0502223344;80", "0554445566;180")
        with self.assertRaisesRegex(ValueError, "3-ci sətir"):
            kocurme.bal_idxal(self.con, self.fayl, "yekun")
        self.assertIsNone(imtahan.orta(self.con, nomre))
        self.yaz("Telefon;Bal", "0502223344;80", "0554445566;90")
        kocurme.bal_idxal(self.con, self.fayl, "yekun")
        kocurme.netice_ixrac(self.con, self.fayl, "ing-1")
        self.assertEqual(self.fayl.read_text(encoding="utf-8-sig").splitlines(),
                         ["Yer;Ad;Orta;Qiymət", "1;Lalə Rzayeva;90,0;B", "2;Əli Vəliyev;80,0;C"])


class Yedek(KursTest):
    def test_nusxeden_berpa(self):
        self.qrup()
        nomre = self.telebe()
        odenis.qebul_et(self.con, nomre, 5000)
        say = baza.yedek(self.con, self.qovluq / "nusxe.json")
        yeni = baza.ac()
        self.addCleanup(yeni.close)
        self.assertEqual(baza.berpa(yeni, self.qovluq / "nusxe.json"), say)
        self.assertEqual(qrup_isi.telebe_tap(yeni, nomre), qrup_isi.telebe_tap(self.con, nomre))
        self.assertEqual(odenis.qebul_et(yeni, nomre, 100), "QB-2026-00002")

    def test_basqa_versiya_bazaya_toxunmur(self):
        self.qrup()
        (self.qovluq / "nusxe.json").write_text('{"versiya": 3, "cedveller": {}}', encoding="utf-8")
        with self.assertRaises(ValueError):
            baza.berpa(self.con, self.qovluq / "nusxe.json")
        self.assertEqual(qrup_isi.qrup_tap(self.con, "ing-1")["fenn"], "İngilis dili")
