"""Hesabat növləri öz adı ilə qeydiyyatdan keçir."""

import importlib
import pkgutil
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path

from jurnal.komekci.tarix import tarix_yaz

_NOVLER = {}


class HesabatXetasi(ValueError):
    pass


@dataclass
class Nov:
    ad: str
    basliq: str
    sutunlar: dict | None
    qurucu: object
    lazim: tuple = ()


@dataclass
class Hesabat:
    ad: str
    basliq: str
    sutunlar: dict
    setirler: list = field(default_factory=list)
    tarix: str = ""
    parametrler: dict = field(default_factory=dict)

    def xanalar(self):
        """Sütunların sırası ilə sətirlər."""
        return [[s.get(k, "") for k in self.sutunlar] for s in self.setirler]


def hesabat(ad, basliq, sutunlar=None, lazim=()):
    """Qurucu sətirlərin siyahısını, ya da (sütunlar, sətirlər) cütünü qaytarır."""
    def bezek(funksiya):
        if ad in _NOVLER:
            raise HesabatXetasi(f"hesabat iki dəfə yazılıb: {ad}")
        _NOVLER[ad] = Nov(ad, basliq, sutunlar, funksiya, tuple(lazim))
        return funksiya
    return bezek


@cache
def yukle():
    """Bu qovluqdakı bütün hesabat modullarını oxuyur."""
    for modul in pkgutil.iter_modules([str(Path(__file__).parent)]):
        importlib.import_module(f"jurnal.hesabat.{modul.name}")


def siyahi():
    yukle()
    return sorted(_NOVLER.values(), key=lambda n: n.ad)


def qur(t, ad, **parametrler):
    yukle()
    nov = _NOVLER.get(ad)
    if nov is None:
        raise HesabatXetasi(f"belə hesabat yoxdur: {ad}")
    parametrler = {k: v for k, v in parametrler.items() if v}
    for p in nov.lazim:
        if p not in parametrler:
            raise HesabatXetasi(f"{ad}: «{p}» göstərilməlidir")
    netice = nov.qurucu(t, **parametrler)
    sutunlar = nov.sutunlar
    if sutunlar is None:
        sutunlar, netice = netice
    return Hesabat(ad, nov.basliq, sutunlar, netice, tarix_yaz(t.bu_gun()), parametrler)
