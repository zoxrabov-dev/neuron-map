"""Cərimə və bonus qaydaları. Hansı qaydanın işlədiyi ayar.toml-da yazılır."""

from dataclasses import dataclass
from typing import Callable

from jurnal.komekci.tarix import ay_adi, ay_araligi
from jurnal.sabitler import GECIKME, QAYIB
from jurnal.xidmet.davamiyyet import istirak_faizi

QAYDALAR = {}


@dataclass(frozen=True)
class Qayda:
    ad: str
    hadise: str
    hesabla: Callable


def qayda(ad, hadise):
    def bezek(funksiya):
        QAYDALAR[ad] = Qayda(ad, hadise, funksiya)
        return funksiya
    return bezek


@qayda("gecikme", "davamiyyet.qeyd")
def _gecikme(t, m, ayar):
    if m["hal"] != GECIKME or m["deqiqe"] <= ayar.get("guzest", 0):
        return None
    return -ayar["qepik"], f"{m['deqiqe']} dəqiqə gecikmə"


@qayda("qayib", "davamiyyet.qeyd")
def _qayib(t, m, ayar):
    if m["hal"] != QAYIB:
        return None
    return -ayar["qepik"], "üzrsüz qayıb"


@qayda("ust_bal", "qiymet.yazildi")
def _ust_bal(t, m, ayar):
    if m["nov"] == "cari" or m["bal"] < ayar["hedd"]:
        return None
    return ayar["qepik"], f"{m['nov'].upper()}: {m['bal']} bal"


@qayda("ela_davamiyyet", "ay.baglandi")
def _ela_davamiyyet(t, m, ayar):
    if istirak_faizi(t, m["sagird_id"], ay_araligi(m["ay"])) < ayar["faiz"]:
        return None
    return ayar["qepik"], f"əla davamiyyət, {ay_adi(m['ay'])}"


def uygun_qaydalar(t, hadise):
    """Ayarda açıq olan və bu hadisəyə baxan qaydalar, ayardakı sıra ilə."""
    for ad in t.ayar.al("qaydalar.aktiv"):
        if ad not in QAYDALAR:
            raise ValueError(f"ayarda naməlum qayda: {ad}")
        if QAYDALAR[ad].hadise == hadise:
            yield QAYDALAR[ad], t.ayar.bolme(f"qaydalar.{ad}")
