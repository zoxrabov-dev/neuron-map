"""Sadə şablon mühərriki.

    {{ telebe.ad }}, {{ borc|pul }}, {{ orta|bosdursa:"-" }}
    {% for s in siyahi %} … {{ nomre }} … {% bos %} … {% endfor %}
    {% if borc %} … {% elif avans %} … {% else %} … {% endif %}, {% if not borc %}
    {% t "Borclular" %} — tərcümə, {% daxil "imza.html" %} — başqa şablon

Dəyərlər HTML üçün qorunur; hazır HTML `|xam` ilə qoyulur.
"""
import html
import re
from pathlib import Path

from .. import ayar
from ..ortaq import tarix
from ..ortaq.pul import pul_yaz
from ..tercume import _

QOVLUQ = Path(__file__).resolve().parent.parent.parent / "sablonlar"

_TEQ = re.compile(r"(\{\{.*?\}\}|\{%.*?%\})", re.S)
_IFADE = re.compile(r'\s*("[^"]*"|[\w.]+)\s*')
_FILTR = re.compile(r'\|\s*(\w+)(?::"([^"]*)")?\s*')


class SablonXetasi(ValueError):
    pass


class Xam(str):
    """Qorunmadan yazılan hazır HTML."""


FILTRLER = {
    "xam": Xam,
    "pul": pul_yaz,
    "tarix": tarix.yaz,
    "uzun": tarix.uzun,
    "ay": tarix.ay_yaz,
    "ayar": ayar.al,
}


def filtr(fn):
    FILTRLER[fn.__name__.strip("_")] = fn
    return fn


@filtr
def t(metn):
    return _(metn)


@filtr
def bosdursa(deyer, evez="-"):
    return evez if deyer in (None, "") else deyer


@filtr
def saat(deqiqe):
    """90 → «1,5»."""
    return f"{deqiqe / 60:g}".replace(".", ",")


def _tap(mezmun, yol):
    """«telebe.ad» — lüğətdə açar, yoxdursa atribut; tapılmayan boşdur."""
    deyer = mezmun
    for ad in yol.split("."):
        deyer = deyer.get(ad, "") if isinstance(deyer, dict) else getattr(deyer, ad, "")
    return deyer


def _ifade(metn):
    """«borc|pul» → məzmundan dəyəri hesablayan funksiya."""
    m = _IFADE.match(metn)
    if not m:
        raise SablonXetasi(f"ifadə anlaşılmadı: {metn!r}")
    esas, filtrler = m[1], []
    for ad, arqument in _FILTR.findall(metn, m.end()):
        if ad not in FILTRLER:
            raise SablonXetasi(f"belə filtr yoxdur: {ad}")
        filtrler.append((FILTRLER[ad], [arqument] if arqument else []))

    def hesabla(mezmun):
        deyer = esas[1:-1] if esas[0] == '"' else _tap(mezmun, esas)
        for fn, arqumentler in filtrler:
            deyer = fn(deyer, *arqumentler)
        return deyer
    return hesabla


def _yig(dugunler, mezmun):
    return "".join(dugun(mezmun) for dugun in dugunler)


class Sablon:
    """Mətni bir dəfə oxuyur, `goster` ilə istənilən qədər doldurulur."""

    def __init__(self, metn, ad="mətn"):
        self.ad = ad
        self._qalan = iter(_TEQ.split(metn))
        self._dugunler, _teq, _qalan = self._oxu(())

    def goster(self, **mezmun):
        return _yig(self._dugunler, mezmun)

    def _oxu(self, sonlar):
        """Verilən bağlayıcı teqlərdən birinə qədər oxuyur: (düyünlər, teq, teqin qalanı)."""
        dugunler = []
        for parca in self._qalan:
            if parca.startswith("{{"):
                dugunler.append(self._cixis(parca[2:-2]))
            elif parca.startswith("{%"):
                teq, _ayir, qalan = parca[2:-2].strip().partition(" ")
                if teq in sonlar:
                    return dugunler, teq, qalan
                qur = getattr(self, f"_teq_{teq}", None)
                if qur is None:
                    raise SablonXetasi(f"{self.ad}: naməlum teq «{teq}»")
                dugunler.append(qur(qalan.strip()))
            elif parca:
                dugunler.append(lambda mezmun, parca=parca: parca)
        if sonlar:
            raise SablonXetasi(f"{self.ad}: «{sonlar[-1]}» çatmır")
        return dugunler, None, ""

    @staticmethod
    def _cixis(metn):
        hesabla = _ifade(metn)

        def yaz(mezmun):
            deyer = hesabla(mezmun)
            if isinstance(deyer, Xam):
                return deyer
            return "" if deyer is None else html.escape(str(deyer))
        return yaz

    def _teq_for(self, metn):
        ad, _ayir, ifade = metn.partition(" in ")
        hesabla = _ifade(ifade)
        govde, son, _qalan = self._oxu(("bos", "endfor"))
        bos = self._oxu(("endfor",))[0] if son == "bos" else []

        def yaz(mezmun):
            hisseler = [
                _yig(govde, {**mezmun, ad: element, "nomre": n})
                for n, element in enumerate(hesabla(mezmun) or (), 1)
            ]
            return "".join(hisseler) if hisseler else _yig(bos, mezmun)
        return yaz

    def _teq_if(self, metn):
        budaqlar, son = [], "elif"
        while son == "elif":
            hesabla = _ifade(metn)
            dugunler, son, metn = self._oxu(("elif", "else", "endif"))
            budaqlar.append((hesabla, dugunler))
        yalan = self._oxu(("endif",))[0] if son == "else" else []

        def yaz(mezmun):
            for hesabla, dugunler in budaqlar:
                if hesabla(mezmun):
                    return _yig(dugunler, mezmun)
            return _yig(yalan, mezmun)
        return yaz

    def _teq_t(self, metn):
        acar = metn.strip('"')
        return lambda mezmun: html.escape(_(acar))

    def _teq_daxil(self, metn):
        ad = metn.strip('"')
        return lambda mezmun: yukle(ad).goster(**mezmun)


def yukle(ad):
    """`sablonlar` qovluğundan şablon."""
    return Sablon((QOVLUQ / ad).read_text(encoding="utf-8"), ad)


def goster(ad, **mezmun):
    return yukle(ad).goster(**mezmun)


def stil():
    return (QOVLUQ / "stil.css").read_text(encoding="utf-8")
