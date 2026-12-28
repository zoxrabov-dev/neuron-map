"""Növbə cədvəli: iş günləri, növbələr, briqadalar və günün tutumu."""
from dataclasses import dataclass
from datetime import datetime

from .ortaq.vaxt import deqiqe, gunler, hefte_basi

BRIQADALAR = ("A", "B", "C")
GECE_BASI = 22 * 60
GECE_SONU = 6 * 60


@dataclass(frozen=True)
class Novbe:
    ad: str
    baslama: str
    bitme: str
    isci: int
    fasile: int = 0

    @property
    def adam_deqiqe(self):
        return (uzunluq(self.baslama, self.bitme) - self.fasile) * self.isci

    @property
    def gecedir(self):
        bas = deqiqe(self.baslama)
        return bas >= GECE_BASI or bas < GECE_SONU


def uzunluq(baslama, bitme):
    """İki saat arasındakı dəqiqə; gecə yarısını keçən növbə də düz çıxır."""
    ferq = datetime.strptime(bitme, "%H:%M") - datetime.strptime(baslama, "%H:%M")
    return int(ferq.total_seconds()) // 60


def novbeler(ayar):
    """Ayardakı növbələr, başlama saatı ilə düzülmüş."""
    bolme = ayar.bolme("novbe")
    fasile = bolme.pop("fasile_deq")
    for ad in ("is_gunleri", "bayramlar"):
        bolme.pop(ad)
    siyahi = [Novbe(ad, n["baslama"], n["bitme"], n["isci"], fasile) for ad, n in bolme.items()]
    return sorted(siyahi, key=lambda n: deqiqe(n.baslama))


def is_gunu(gun, ayar):
    if f"{gun:%d.%m}" in ayar.al("novbe.bayramlar"):
        return False
    return gun.isoweekday() in ayar.al("novbe.is_gunleri")


def tutum(gun, ayar):
    """Həmin gün cəmi neçə adam-dəqiqə iş görülə bilər."""
    if not is_gunu(gun, ayar):
        return 0
    return sum(n.adam_deqiqe for n in novbeler(ayar))


def gece_payi(ayar):
    """İşin hansı hissəsi gecə növbəsinə düşür (0–1)."""
    siyahi = novbeler(ayar)
    cem = sum(n.adam_deqiqe for n in siyahi)
    return sum(n.adam_deqiqe for n in siyahi if n.gecedir) / cem if cem else 0


def briqada(gun, sira):
    """Briqadalar hər həftə bir növbə sürüşür."""
    hefte = hefte_basi(gun).toordinal() // 7
    return BRIQADALAR[(hefte + sira) % len(BRIQADALAR)]


def hefte_cedveli(gun, ayar):
    """Həftənin iş günləri üçün: (gün, növbə, saat, briqada)."""
    setirler = []
    for g in gunler(hefte_basi(gun), 7):
        if not is_gunu(g, ayar):
            continue
        for sira, n in enumerate(novbeler(ayar)):
            setirler.append((g, n.ad, f"{n.baslama}–{n.bitme}", briqada(g, sira)))
    return setirler
