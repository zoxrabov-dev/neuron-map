"""Əmrlər: adla qeydiyyat, sətrin oxunması, parametrlərin növə çevrilməsi."""
import inspect
import shlex
from datetime import date
from difflib import get_close_matches

from .ortaq.pul import Pul, qepik
from .ortaq.tarix import oxu

EMRLER = {}

_CEVIREN = {int: int, date: oxu, Pul: qepik}


def emr(ad):
    """`@emr("borc-hesabat")`. İzahı — funksiyanın docstring-i."""
    def qeyd(fn):
        if ad in EMRLER:
            raise RuntimeError(f"əmr iki dəfə yazılıb: {ad}")
        EMRLER[ad] = fn
        return fn
    return qeyd


def _paramlar(fn):
    return list(inspect.signature(fn).parameters.values())[1:]


def _arqumentler(fn, parcalar):
    """Sırası ilə və ya `--ad=dəyər` kimi verilənləri parametrlərə bağlayır."""
    paramlar = {p.name: p for p in _paramlar(fn)}
    adli = dict(p[2:].partition("=")[::2] for p in parcalar if p.startswith("--"))
    sirali = [p for p in parcalar if not p.startswith("--")]
    if len(sirali) > len(paramlar):
        raise ValueError(f"artıq parametr: {sirali[len(paramlar)]}")
    metnler = {**dict(zip(paramlar, sirali)), **adli}
    for ad in metnler:
        if ad not in paramlar:
            raise ValueError(f"belə parametr yoxdur: {ad}")
    catmayan = [ad for ad, p in paramlar.items() if p.default is p.empty and ad not in metnler]
    if catmayan:
        raise ValueError(f"çatmayan parametr: {', '.join(catmayan)}")
    return {ad: _CEVIREN.get(paramlar[ad].annotation, str)(metn) for ad, metn in metnler.items()}


def icra(con, setir):
    """Bir sətir əmr: `telebe-elave ing-1 "Əli Vəliyev" 0501234567 --dil=ru`."""
    ad, *parcalar = shlex.split(setir)
    fn = EMRLER.get(ad)
    if fn is None:
        oxsar = get_close_matches(ad, EMRLER, 1)
        raise LookupError(f"belə əmr yoxdur: {ad}" + (f"; bəlkə «{oxsar[0]}»?" if oxsar else ""))
    netice = fn(con, **_arqumentler(fn, parcalar))
    return "" if netice is None else str(netice)


def komek():
    """Bütün əmrlər: adı, parametrləri, izahı."""
    setirler = []
    for ad, fn in sorted(EMRLER.items()):
        paramlar = " ".join(p.name if p.default is p.empty else f"[{p.name}]" for p in _paramlar(fn))
        setirler.append(f"{ad} {paramlar}".rstrip() + f" — {inspect.getdoc(fn)}")
    return "\n".join(setirler)
