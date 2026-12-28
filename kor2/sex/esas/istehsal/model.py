"""Verilənlərin formaları və sexin öz xətaları."""
import json
from dataclasses import dataclass, field
from datetime import date


class SexXetasi(Exception):
    """İşçiyə olduğu kimi göstərilə bilən xəta."""


class Tapilmadi(SexXetasi):
    pass


class KecidOlmaz(SexXetasi):
    def __init__(self, kod, indiki, yeni):
        super().__init__(f"{kod}: «{indiki}» → «{yeni}» keçidi yoxdur")
        self.kod = kod


class AnbarCatmir(SexXetasi):
    def __init__(self, kod, lazim, var):
        super().__init__(f"{kod} çatmır: lazım {lazim:g}, var {var:g}")
        self.kod = kod
        self.lazim = lazim
        self.var = var


@dataclass(frozen=True)
class Xammal:
    kod: str
    ad: str
    vahid: str
    qiymet: int
    minimum: float = 0
    itki_faizi: float = 0


@dataclass(frozen=True)
class Mehsul:
    kod: str
    ad: str
    emek_deq: float = 0
    yarimfabrikat: bool = False


@dataclass
class Sifaris:
    kod: str
    mehsul_kod: str
    say: int
    musteri: str
    oncelik: int
    son_tarix: date
    veziyyet: str
    yaradildi: date
    qeyd: dict = field(default_factory=dict)

    @classmethod
    def setirden(cls, setir):
        """Baza sətrindən: tarixlər date, qeyd lüğət olur."""
        saheler = dict(setir)
        for ad in ("son_tarix", "yaradildi"):
            saheler[ad] = date.fromisoformat(saheler[ad])
        saheler["qeyd"] = json.loads(saheler["qeyd"])
        return cls(**saheler)

    @property
    def tecili(self):
        return self.oncelik == 1


@dataclass(frozen=True)
class PlanSetri:
    sifaris_kod: str
    gun: date
    novbe: str
    deqiqe: int


@dataclass(frozen=True)
class AlisSetri:
    kod: str
    ad: str
    miqdar: float
    vahid: str
    mebleg: int


@dataclass(frozen=True)
class YoxlamaNeticesi:
    yoxlanan: int
    zay: int
    sebebler: dict
    qerar: str
