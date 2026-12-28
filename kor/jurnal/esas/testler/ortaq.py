"""Testlərin ortaq hazırlığı: yaddaşda baza, sabit gün, müvəqqəti qovluq."""

import io
import json
import tempfile
import unittest
from datetime import date

from jurnal import tetbiq
from jurnal.api.islemler import wsgi
from jurnal.emr.esas import icra
from jurnal.xidmet import icaze

BU_GUN = date(2026, 10, 30)  # cümə


class JurnalTest(unittest.TestCase):
    deyisen = {}

    def setUp(self):
        qovluq = tempfile.TemporaryDirectory()
        self.addCleanup(qovluq.cleanup)
        self.gun = BU_GUN
        self.t = tetbiq.qur(qovluq=qovluq.name, saat=lambda: self.gun,
                            deyisen=self.deyisen)
        self.addCleanup(self.t.bagla)

    def sagird(self, ad="Aysel", soyad="Quliyeva", sinif="9-A", **qalan):
        return self.t.sagirdler.elave(ad, soyad, sinif, **qalan)

    def qiymet(self, sagird, bal, fenn="riy", **qalan):
        return self.t.qiymet.yaz(sagird, fenn, bal, **qalan)

    def emr(self, *argv):
        return icra(self.t, [str(a) for a in argv])

    def metnler(self):
        """Növbədəki bildirişlərin mətnləri."""
        return [b["metn"] for b in self.t.bildiris.gozleyenler()]

    def gonderilen(self):
        """Göndərilmiş faylların mətnləri."""
        return [f.read_text(encoding="utf-8")
                for f in sorted((self.t.qovluq / "gonderilen").glob("*.txt"))]


class ApiTest(JurnalTest):
    def setUp(self):
        super().setUp()
        self.acarlar = {}
        self.tetbiq = wsgi(self.t)

    def giris(self, rol, sagird_id=None):
        ad = f"{rol}{sagird_id or ''}"
        if ad not in self.acarlar:
            self.acarlar[ad] = icaze.istifadeci_yarat(self.t, ad, rol, sagird_id)
        return self.acarlar[ad]

    def sorgu(self, metod, yol, govde=None, acar=None):
        yol, _, sual = yol.partition("?")
        bayt = json.dumps(govde).encode("utf-8") if govde is not None else b""
        muhit = {
            "REQUEST_METHOD": metod, "PATH_INFO": yol.encode("utf-8").decode("latin-1"),
            "QUERY_STRING": sual, "CONTENT_LENGTH": str(len(bayt)),
            "wsgi.input": io.BytesIO(bayt),
        }
        if acar:
            muhit["HTTP_X_ACAR"] = acar
        cavab = {}

        def basla(hal, basliqlar):
            cavab["kod"] = int(hal.split()[0])
            cavab["nov"] = dict(basliqlar)["Content-Type"]

        metn = b"".join(self.tetbiq(muhit, basla)).decode("utf-8")
        if cavab["nov"] == "application/json":
            metn = json.loads(metn)
        return cavab["kod"], metn
