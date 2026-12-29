"""Tətbiqin yığılması: baza, ayar, şin və xidmətlər bir obyektdə."""

import importlib
import json
from datetime import date
from pathlib import Path

from jurnal import ayar as ayar_modulu
from jurnal.baza import baglanti
from jurnal.baza.qeydler import QiymetAnbari
from jurnal.baza.sagirdler import SagirdAnbari
from jurnal.hadise import Sin
from jurnal.komekci.tarix import tarix_yaz

KOK = Path(__file__).resolve().parent.parent
HISSELER = ("orta", "qiymet", "maliyye", "bildiris")


class Tetbiq:
    def __init__(self, ayar, conn, qovluq, saat=None):
        self.ayar = ayar
        self.conn = conn
        self.qovluq = Path(qovluq)
        self.sin = Sin()
        self._saat = saat or date.today
        self.sagirdler = SagirdAnbari(conn)
        self.qiymet_anbari = QiymetAnbari(conn)
        for ad in HISSELER:
            importlib.import_module(f"jurnal.xidmet.{ad}").qos(self)
        self.sin.qos("*", self._iz_yaz)

    def bu_gun(self):
        return self._saat()

    def ixrac_qovlugu(self):
        yol = self.qovluq / self.ayar.al("ixrac.qovluq")
        yol.mkdir(parents=True, exist_ok=True)
        return yol

    def _iz_yaz(self, melumat):
        self.conn.execute(
            "INSERT INTO iz (hadise, tarix, melumat) VALUES (?, ?, ?)",
            (melumat["hadise"], tarix_yaz(self.bu_gun()),
             json.dumps(melumat, ensure_ascii=False, default=str)),
        )

    def bagla(self):
        self.conn.commit()
        self.conn.close()


def qur(ayar_yolu=None, baza=":memory:", qovluq=None, saat=None, deyisen=None):
    """Hazır tətbiq qaytarır. ayar_yolu verilməsə, layihənin öz ayarı oxunur."""
    ayar = ayar_modulu.yukle(ayar_yolu or KOK / "ayar.toml", deyisen)
    conn = baglanti.ac(baza)
    return Tetbiq(ayar, conn, qovluq or KOK, saat)
