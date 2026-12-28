"""Reseptlər: hansı məhsula nə qədər xammal və yarımfabrikat gedir."""
import re

from .baza import tranzaksiya
from .model import Mehsul, SexXetasi, Tapilmadi

HISSE = re.compile(r"\s*(?P<kod>\w+)(?:\s+x?(?P<miqdar>\d+(?:\.\d+)?))?\s*")


def metnden(metn):
    """«ayaq x4 + ust_lovhe + lak 0,4» → {"ayaq": 4, "ust_lovhe": 1, "lak": 0.4}."""
    hisseler = {}
    for parca in metn.split("+"):
        uygun = HISSE.fullmatch(parca)
        if uygun is None:
            raise ValueError(f"resept hissəsi başa düşülmür: {parca.strip()!r}")
        kod, miqdar = uygun["kod"], float(uygun["miqdar"] or 1)
        hisseler[kod] = hisseler.get(kod, 0) + miqdar
    return hisseler


class ReseptKitabi:
    """Məhsul kartları və reseptlər. Açılmış reseptlər yaddaşda qalır."""

    def __init__(self, conn, sin):
        self.conn = conn
        self.sin = sin
        self._acilmis = {}

    def mehsul_yaz(self, kod, ad, emek_deq=0, yarimfabrikat=False):
        self.conn.execute(
            """INSERT INTO mehsul (kod, ad, emek_deq, yarimfabrikat) VALUES (?, ?, ?, ?)
               ON CONFLICT (kod) DO UPDATE SET ad = excluded.ad, emek_deq = excluded.emek_deq,
                 yarimfabrikat = excluded.yarimfabrikat""",
            (kod, ad, emek_deq, int(yarimfabrikat)),
        )

    def mehsul(self, kod):
        setir = self.conn.execute("SELECT * FROM mehsul WHERE kod = ?", (kod,)).fetchone()
        if setir is None:
            raise Tapilmadi(f"məhsul yoxdur: {kod}")
        return Mehsul(setir["kod"], setir["ad"], setir["emek_deq"], bool(setir["yarimfabrikat"]))

    def mehsullar(self):
        """Satılan məhsullar, yarımfabrikatsız."""
        setirler = self.conn.execute("SELECT kod FROM mehsul WHERE NOT yarimfabrikat ORDER BY ad")
        return [self.mehsul(s["kod"]) for s in setirler]

    def yaz(self, mehsul_kod, hisseler):
        """Məhsulun reseptini bütöv əvəz edir."""
        self.mehsul(mehsul_kod)
        for hisse in hisseler:
            if not self._taninir(hisse):
                raise Tapilmadi(f"«{mehsul_kod}» reseptində naməlum hissə: {hisse}")
        with tranzaksiya(self.conn):
            self.conn.execute("DELETE FROM resept WHERE mehsul_kod = ?", (mehsul_kod,))
            self.conn.executemany(
                "INSERT INTO resept (mehsul_kod, hisse_kod, miqdar) VALUES (?, ?, ?)",
                [(mehsul_kod, hisse, miqdar) for hisse, miqdar in hisseler.items()],
            )
        self._acilmis.clear()
        self.sin.yay("resept.deyisdi", mehsul_kod=mehsul_kod)

    def _taninir(self, kod):
        emr = "SELECT 1 FROM xammal WHERE kod = ? UNION SELECT 1 FROM mehsul WHERE kod = ?"
        return self.conn.execute(emr, (kod, kod)).fetchone() is not None

    def oxu(self, mehsul_kod):
        """Reseptin öz sətirləri, yarımfabrikatlar açılmamış."""
        setirler = self.conn.execute(
            "SELECT hisse_kod, miqdar FROM resept WHERE mehsul_kod = ? ORDER BY hisse_kod", (mehsul_kod,)
        )
        return {s["hisse_kod"]: s["miqdar"] for s in setirler}

    def ac(self, mehsul_kod, say=1):
        """Yarımfabrikatları açıb təmiz xammal qaytarır: {kod: miqdar}."""
        if mehsul_kod not in self._acilmis:
            self._acilmis[mehsul_kod] = self._ac(mehsul_kod, ())
        return {kod: miqdar * say for kod, miqdar in self._acilmis[mehsul_kod].items()}

    def _ac(self, mehsul_kod, yol):
        if mehsul_kod in yol:
            raise SexXetasi("resept özünə qayıdır: " + " → ".join([*yol, mehsul_kod]))
        cem = {}
        for hisse, miqdar in self.oxu(mehsul_kod).items():
            ic = self._ac(hisse, (*yol, mehsul_kod)) or {hisse: 1}
            for kod, ic_miqdar in ic.items():
                cem[kod] = cem.get(kod, 0) + ic_miqdar * miqdar
        return cem

    def emek_deq(self, mehsul_kod):
        """Bir ədədin əməyi, yarımfabrikatların əməyi də içində."""
        cem = self.mehsul(mehsul_kod).emek_deq
        for hisse, miqdar in self.oxu(mehsul_kod).items():
            if self.oxu(hisse):
                cem += self.emek_deq(hisse) * miqdar
        return cem
