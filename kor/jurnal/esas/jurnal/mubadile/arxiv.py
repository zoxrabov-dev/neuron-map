"""İxrac qovluğundakı aylıq fayllar."""

import re

from jurnal.komekci.metn import sinif_duzelt
from jurnal.komekci.tarix import ay_evvel, ayi

_AD = re.compile(r"(?P<nov>[a-z]+)_(?P<reqem>\d{1,2})-(?P<herf>[a-z])_(?P<ay>\d{4}-\d{2})\.csv")


def _fayllar(t):
    for yol in sorted(t.ixrac_qovlugu().iterdir()):
        uygun = _AD.fullmatch(yol.name)
        if uygun:
            yield {"fayl": yol.name, "nov": uygun["nov"], "ay": uygun["ay"],
                   "sinif": f"{uygun['reqem']}-{uygun['herf'].upper()}"}


def siyahi(t, sinif=None, nov=None):
    """Ən təzə ay birinci."""
    sinif = sinif_duzelt(sinif) if sinif else None
    uygun = [f for f in _fayllar(t)
             if (sinif is None or f["sinif"] == sinif) and (nov is None or f["nov"] == nov)]
    return sorted(uygun, key=lambda f: f["ay"], reverse=True)


def kohneler(t):
    """Saxlama müddəti (ixrac.saxla_ay) keçmiş fayllar."""
    hedd = ay_evvel(ayi(t.bu_gun()), t.ayar.al("ixrac.saxla_ay"))
    return [f for f in siyahi(t) if f["ay"] < hedd]


def temizle(t):
    adlar = [f["fayl"] for f in kohneler(t)]
    for ad in adlar:
        (t.ixrac_qovlugu() / ad).unlink()
    return adlar
