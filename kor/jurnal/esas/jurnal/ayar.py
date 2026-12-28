"""ayar.toml oxunuşu: ilkin dəyərlər + fayl + işə salanda verilən dəyişikliklər."""

import copy
import tomllib
from pathlib import Path

ILKIN = {
    "mekteb": {"ad": "Məktəb", "seher": "", "telefon": ""},
    "orta": {"yuvarlaq": 2, "ela": 90},
    "qaydalar": {"aktiv": [], "ay_limiti": 0},
    "bildiris": {"kanal": "yox", "borc_hedd": 1000},
    "gece": {"isler": []},
    "direktor": {"heftelik": []},
    "ixrac": {"qovluq": "ixrac", "saxla_ay": 6},
    "roller": {"direktor": ["*"]},
}


class AyarXetasi(Exception):
    pass


def _birlesdir(esas, ustden):
    for acar, deyer in ustden.items():
        if isinstance(deyer, dict) and isinstance(esas.get(acar), dict):
            _birlesdir(esas[acar], deyer)
        else:
            esas[acar] = deyer
    return esas


class Ayar:
    def __init__(self, melumat):
        self._melumat = melumat

    def al(self, yol, ilkin=None):
        """Nöqtə ilə yazılmış yolu açır: al("qaydalar.gecikme.qepik")."""
        hal = self._melumat
        for hisse in yol.split("."):
            if not isinstance(hal, dict) or hisse not in hal:
                return ilkin
            hal = hal[hisse]
        return hal

    def bolme(self, ad):
        deyer = self.al(ad, {})
        if not isinstance(deyer, dict):
            raise AyarXetasi(f"{ad} bölmə deyil")
        return dict(deyer)

    def qoy(self, yol, deyer):
        *qabaq, son = yol.split(".")
        hal = self._melumat
        for hisse in qabaq:
            hal = hal.setdefault(hisse, {})
        hal[son] = deyer


def yukle(yol=None, deyisen=None):
    melumat = copy.deepcopy(ILKIN)
    if yol:
        yol = Path(yol)
        if not yol.exists():
            raise AyarXetasi(f"ayar faylı yoxdur: {yol}")
        try:
            with yol.open("rb") as f:
                _birlesdir(melumat, tomllib.load(f))
        except tomllib.TOMLDecodeError as x:
            raise AyarXetasi(f"{yol.name}: {x}") from x
    ayar = Ayar(melumat)
    for acar, deyer in (deyisen or {}).items():
        ayar.qoy(acar, deyer)
    return ayar
