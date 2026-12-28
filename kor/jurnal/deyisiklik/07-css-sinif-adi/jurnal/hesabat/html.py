"""Hesabatın brauzer səhifəsi."""

from html import escape
from pathlib import Path
from string import Template

from jurnal.hesabat import reyestr
from jurnal.komekci.tarix import ay_adi, tarix_goster

SABLON = Path(__file__).resolve().parent.parent / "sablon" / "sehife.html"


def setir_sinfi(t, setir):
    """Sətrin rəngi: aşağı orta, əla orta və ya borc."""
    orta = setir.get("orta")
    if isinstance(orta, (int, float)) and orta:
        if orta < t.ayar.al("orta.kecid", 51):
            return "asagi-orta"
        if orta >= t.ayar.al("orta.ela"):
            return "ela-orta"
    if str(setir.get("qaliq", "")).startswith("-"):
        return "borclu"
    return ""


def cedvel(t, h):
    if not h.setirler:
        return '<p class="bos">Məlumat yoxdur</p>'
    bas = "".join(f"<th>{escape(b)}</th>" for b in h.sutunlar.values())
    govde = []
    for setir, xanalar in zip(h.setirler, h.xanalar()):
        sinif = setir_sinfi(t, setir)
        teq = f'<tr class="{sinif}">' if sinif else "<tr>"
        govde.append(teq + "".join(f"<td>{escape(str(x))}</td>" for x in xanalar) + "</tr>")
    return (f'<table class="cedvel"><thead><tr>{bas}</tr></thead>'
            f"<tbody>{''.join(govde)}</tbody></table>")


def suzgec(h):
    sinif = escape(h.parametrler.get("sinif", ""))
    ay = escape(h.parametrler.get("ay", ""))
    return (f'<form class="suzgec yalniz-ekran" action="/hesabat/{h.ad}">'
            f'<input name="sinif" value="{sinif}" placeholder="9-A">'
            f'<input name="ay" value="{ay}" placeholder="2026-10">'
            "<button>Göstər</button></form>")


def menyu():
    return " ".join(f'<a href="/hesabat/{n.ad}">{escape(n.basliq)}</a>'
                    for n in reyestr.siyahi())


def sehife(t, h):
    basliq = h.basliq
    if h.parametrler.get("sinif"):
        basliq += f", {h.parametrler['sinif']}"
    if h.parametrler.get("ay"):
        basliq += f", {ay_adi(h.parametrler['ay'])}"
    return Template(SABLON.read_text(encoding="utf-8")).substitute(
        basliq=escape(basliq), menyu=menyu(), suzgec=suzgec(h), cedvel=cedvel(t, h),
        mekteb=escape(t.ayar.al("mekteb.ad")), tarix=tarix_goster(h.tarix))
