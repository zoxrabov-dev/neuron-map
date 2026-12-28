"""Testlərin ortaq əsası: təmiz baza, dayanmış saat, müvəqqəti sənəd qovluğu."""
import itertools
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path

from kurs import ayar, baza, bildiris, tercume
from kurs.ortaq import tarix
from kurs.tedris import cedvel
from kurs.tedris import qrup as qrup_isi


class KursTest(unittest.TestCase):
    """Hər test 1 sentyabr 2026, saat 12:00-da başlayır."""

    def setUp(self):
        self.con = baza.ac()
        self.addCleanup(self.con.close)
        self.qovluq = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(ayar.ustun({
            "qovluq.senedler": self.qovluq / "senedler",
            "qovluq.arxiv": self.qovluq / "arxiv",
        }))
        tercume.dil_sec("az")
        self.addCleanup(tercume.dil_sec, "az")
        self.saat("01.09.2026")
        self._nomreler = itertools.count(2000001)

    def saat(self, gun, vaxt="12:00"):
        """Saatı testin sonuna qədər bu anda saxlayır."""
        self.enterContext(tarix.dondur(datetime.combine(tarix.oxu(gun), datetime.strptime(vaxt, "%H:%M").time())))

    def muellim(self, ad="Nigar Həsənova", saat_qiymeti=1500, ise_baslama="01.09.2023"):
        return qrup_isi.muellim_elave(self.con, ad, saat_qiymeti, ise_baslama)

    def qrup(self, kod="ing-1", saatlar="B.e 18:30-20:00, Ç 18:30-20:00", **ferq):
        """Standart qrup: 7 sentyabr – 25 dekabr, ayda 120 manat."""
        melumat = {"fenn": "İngilis dili", "otaq": "1", "ayliq": 12000,
                   "bas": "07.09.2026", "son": "25.12.2026", **ferq}
        if "muellim_id" not in melumat:
            melumat["muellim_id"] = self.muellim()
        qrup_isi.qrup_yarat(self.con, kod, **melumat)
        if saatlar:
            cedvel.qur(self.con, kod, saatlar)
            cedvel.dersler_yarat(self.con, kod)
        return melumat["muellim_id"]

    def telebe(self, ad="Əli Vəliyev", kod="ing-1", **melumat):
        melumat.setdefault("telefon", f"050{next(self._nomreler)}")
        return qrup_isi.telebe_elave(self.con, kod, ad=ad, **melumat)

    def dersler(self, kod="ing-1"):
        """Qrupun dərslərinin nömrələri, tarix sırası ilə."""
        return [d["id"] for d in baza.hamisi(self.con, """
            SELECT d.id FROM ders d JOIN qrup q ON q.id = d.qrup_id
            WHERE q.kod = ? AND d.hal != 'legv' ORDER BY d.gun, d.bas""", kod)]

    def smsler(self, nov):
        return [s["metn"] for s in bildiris.novbe(self.con, nov)]


def gun(metn):
    return date.fromisoformat(metn)
