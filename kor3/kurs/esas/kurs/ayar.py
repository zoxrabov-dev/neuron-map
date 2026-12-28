"""Ayarlar: sadə açarlar kurs.ini-dən, siyahı və cədvəllər ayar.json-dan."""
import configparser
import json
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent

_ustun = {}


@lru_cache(maxsize=None)
def _ini():
    oxuyan = configparser.ConfigParser(interpolation=None)
    oxuyan.read(KOK / "kurs.ini", encoding="utf-8")
    return oxuyan


@lru_cache(maxsize=None)
def _cedveller():
    return json.loads((KOK / "ayar.json").read_text(encoding="utf-8"))


def al(acar, standart=""):
    """`bölmə.açar` → mətn; yoxdursa `standart`."""
    if acar in _ustun:
        return _ustun[acar]
    bolme_adi, _, ad = acar.partition(".")
    return _ini().get(bolme_adi, ad, fallback=standart)


def eded(acar, standart=0):
    deyer = al(acar, None)
    return standart if deyer in (None, "") else int(deyer)


def bolme(ad):
    """Bölmənin bütün açarları, üstün dəyərlər daxil: {açar: mətn}."""
    acarlar = dict(_ini().items(ad)) if _ini().has_section(ad) else {}
    on = ad + "."
    acarlar.update({a[len(on):]: d for a, d in _ustun.items() if a.startswith(on)})
    return acarlar


def cedvel(ad):
    """ayar.json-dakı siyahı və ya lüğət."""
    return _cedveller()[ad]


@contextmanager
def ustun(deyerler):
    """Blokun içində açarları başqa dəyərlə işlədir: `ustun({"odenis.son_gun": 10})`."""
    evvelki = dict(_ustun)
    _ustun.update({acar: str(deyer) for acar, deyer in deyerler.items()})
    try:
        yield
    finally:
        _ustun.clear()
        _ustun.update(evvelki)
