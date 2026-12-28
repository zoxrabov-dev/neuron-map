"""Hazır sənədlərin saxlandığı qovluq və fayl adları."""
from .. import ayar
from ..ortaq.tarix import bu_gun


def qovluq(ad="senedler"):
    """Ayardakı `qovluq.<ad>`; nisbi yol layihənin kökündəndir. Yoxdursa, yaradılır."""
    yol = ayar.KOK / ayar.al(f"qovluq.{ad}", ad)
    yol.mkdir(parents=True, exist_ok=True)
    return yol


def fayl_adi(nov, gun=None):
    """Gündəlik hesabatın adı: «2026-09-05-borc.html» — qovluqda günə görə düzülür."""
    return f"{(gun or bu_gun()).isoformat()}-{nov}.html"


def saxla(ad, metn):
    yol = qovluq() / ad
    yol.write_text(metn, encoding="utf-8", newline="\n")
    return yol


def son_hesabat(nov):
    """Həmin növdən ən təzə hesabatın yolu, yoxdursa None."""
    adlar = sorted(qovluq().glob(f"????-??-??-{nov}.html"))
    return adlar[-1] if adlar else None
