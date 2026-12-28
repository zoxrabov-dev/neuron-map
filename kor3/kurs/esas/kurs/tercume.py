"""Tərcümə: açar Azərbaycanca mətnin özüdür, qarşılığı diller/<dil>.json-dadır."""
import json
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path

QOVLUQ = Path(__file__).resolve().parent.parent / "diller"
DILLER = ("az", "ru", "en")

_secilen = ["az"]


def _rus_cem(n):
    if n % 10 == 1 and n % 100 != 11:
        return 0
    return 1 if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else 2


CEM_QAYDASI = {
    "az": lambda n: 0,
    "en": lambda n: 0 if n == 1 else 1,
    "ru": _rus_cem,
}


@lru_cache(maxsize=None)
def luget(ad):
    yol = QOVLUQ / f"{ad}.json"
    return json.loads(yol.read_text(encoding="utf-8")) if yol.exists() else {}


def dil():
    return _secilen[-1]


def dil_sec(ad):
    """Bütün proqram üçün dili dəyişir."""
    if ad not in DILLER:
        raise ValueError(f"belə dil yoxdur: {ad}")
    _secilen[-1] = ad


@contextmanager
def dilde(ad):
    """Yalnız blokun içində başqa dil."""
    _secilen.append(ad)
    try:
        yield
    finally:
        _secilen.pop()


def _(metn, **deyerler):
    qarsiliq = luget(dil()).get(metn, metn)
    return qarsiliq.format(**deyerler) if deyerler else qarsiliq


def nece(metn, say, **deyerler):
    """Saya görə forma: «{say} dərs» rusca üç cür yazılır."""
    formalar = luget(dil()).get(metn, metn)
    if isinstance(formalar, str):
        formalar = [formalar]
    sira = CEM_QAYDASI[dil()](say)
    return formalar[min(sira, len(formalar) - 1)].format(say=say, **deyerler)
