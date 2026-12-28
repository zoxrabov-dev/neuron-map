"""Orta bal: növə görə çəkili, fənn üzrə yadda saxlanır."""

from decimal import ROUND_HALF_UP, Decimal

from jurnal.baza.baglanti import emeliyyat
from jurnal.komekci.tarix import tarix_yaz
from jurnal.sabitler import QIYMET_NOVLERI


def yuvarla(eded, reqem=1):
    """Məktəb qaydası: yarım həmişə yuxarı (72.25 -> 72.3)."""
    addim = Decimal(1).scaleb(-reqem)
    return float(Decimal(str(eded)).quantize(addim, ROUND_HALF_UP))


def cekili_orta(qiymetler, reqem=1):
    cem = ceki_cemi = 0
    for q in qiymetler:
        ceki = QIYMET_NOVLERI[q["nov"]]
        cem += q["bal"] * ceki
        ceki_cemi += ceki
    if not ceki_cemi:
        return 0.0
    return yuvarla(Decimal(cem) / ceki_cemi, reqem)


class Orta:
    def __init__(self, t):
        self.t = t
        self.reqem = t.ayar.al("orta.yuvarlaq")
        self._yaddas = {}

    def fennler(self, sagird_id):
        """{fənn kodu: orta bal}"""
        if sagird_id not in self._yaddas:
            qruplar = {}
            for q in self.t.qiymet_anbari.sagird_uzre(sagird_id):
                qruplar.setdefault(q["fenn"], []).append(q)
            self._yaddas[sagird_id] = {
                fenn: cekili_orta(qiymetler, self.reqem)
                for fenn, qiymetler in qruplar.items()
            }
        return dict(self._yaddas[sagird_id])

    def umumi(self, sagird_id):
        ortalar = self.fennler(sagird_id)
        if not ortalar:
            return 0.0
        return yuvarla(sum(ortalar.values()) / len(ortalar), self.reqem)

    def ay_uzre(self, sagird_id, aralig):
        return cekili_orta(
            self.t.qiymet_anbari.sagird_uzre(sagird_id, aralig=aralig), self.reqem)

    def kecir(self, sagird_id):
        """Bütün fənlərdən keçid balı varmı."""
        hedd = self.t.ayar.al("orta.kecid", 51)
        ortalar = self.fennler(sagird_id)
        return bool(ortalar) and min(ortalar.values()) >= hedd

    def xulase_yaz(self):
        """Hesabatlar üçün hazır orta balları cədvələ köçürür."""
        bu_gun = tarix_yaz(self.t.bu_gun())
        say = {(q["sagird_id"], q["fenn"]): q["say"] for q in self.t.conn.execute(
            "SELECT sagird_id, fenn, COUNT(*) AS say FROM qiymet GROUP BY sagird_id, fenn")}
        setirler = [
            (s.id, fenn, orta, say[s.id, fenn], bu_gun)
            for s in self.t.sagirdler.hamisi()
            for fenn, orta in self.fennler(s.id).items()
        ]
        with emeliyyat(self.t.conn) as conn:
            conn.execute("DELETE FROM xulase")
            conn.executemany(
                "INSERT INTO xulase (sagird_id, fenn, orta, say, tarix) "
                "VALUES (?, ?, ?, ?, ?)", setirler)
        return len(setirler)

    def _unut(self, melumat):
        self._yaddas.pop(melumat["sagird_id"], None)


def qos(t):
    t.orta = Orta(t)
    t.sin.qos("qiymet.*", t.orta._unut)
