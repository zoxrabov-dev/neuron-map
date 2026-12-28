"""Hesabat səhifəsinin çap üçün mətn variantı (köhnə matris printerlər)."""

from html.parser import HTMLParser

from jurnal.komekci.metn import cedvel

_TEK = {"meta", "link", "input", "br", "img", "hr"}


class _Oxuyan(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.metnler = []
        self.setirler = []
        self._ot = 0
        self._xana = None
        self._teq = None

    def handle_starttag(self, teq, xasseler):
        if teq in _TEK:
            return
        sinifler = (dict(xasseler).get("class") or "").split()
        if self._ot or "yalniz-ekran" in sinifler or teq == "head":
            self._ot += 1
            return
        if teq == "tr":
            self.setirler.append(["!" if "zeif" in sinifler else ""])
        elif teq in ("td", "th"):
            self._xana = ""
        self._teq = teq

    def handle_endtag(self, teq):
        if teq in _TEK:
            return
        if self._ot:
            self._ot -= 1
            return
        if teq in ("td", "th"):
            self.setirler[-1].append(self._xana)
            self._xana = None
        self._teq = None

    def handle_data(self, metn):
        if self._ot:
            return
        if self._xana is not None:
            self._xana += metn
        elif metn.strip():
            self.metnler.append(" ".join(metn.split()))


def cap_metni(sehife):
    """HTML səhifədən düz mətn; keçid balından aşağı sətrin əvvəlində «!» olur."""
    oxuyan = _Oxuyan()
    oxuyan.feed(sehife)
    hisseler = list(oxuyan.metnler)
    if oxuyan.setirler:
        basliq, *setirler = oxuyan.setirler
        hisseler += ["", cedvel(basliq, setirler)]
    return "\n".join(hisseler) + "\n"
