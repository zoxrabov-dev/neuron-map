"""Ayarlar: ayar.toml və burada yazılan susmaya dəyərləri."""
import copy
import os
import tomllib
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent

SUSMAYA = {
    "sex": {"ad": "Sex", "unvan": ""},
    "baza": {"fayl": "sex.db"},
    "novbe": {
        "is_gunleri": [1, 2, 3, 4, 5],
        "bayramlar": [],
        "fasile_deq": 0,
    },
    "anbar": {"ehtiyat_faizi": 0},
    "maya": {
        "sonulu": [],
        "emek_saat": "5,00",
        "gece_elave": 0,
        "enerji_saat": "0,00",
        "qaime_faizi": 10,
        "menfeet_faizi": 20,
    },
    "keyfiyyet": {"zay_hedd": 5},
    "csv": {
        "ayirici": ";",
        "sifaris_sutunlari": ["kod", "mehsul_kod", "say", "veziyyet"],
    },
    "hesabat": {"qovluq": "hesabatlar"},
    "gun_sonu": {"emrler": []},
    "server": {"unvan": "127.0.0.1", "port": 8040},
}


class Ayar:
    """Nöqtəli açarla oxunan ayar: ayar.al("maya.emek_saat")."""

    def __init__(self, melumat=None, kok=KOK):
        self._melumat = birlesdir(SUSMAYA, melumat or {})
        self.kok = Path(kok)

    def al(self, acar, yoxdursa=None):
        deyer = self._melumat
        for hisse in acar.split("."):
            if not isinstance(deyer, dict) or hisse not in deyer:
                return yoxdursa
            deyer = deyer[hisse]
        return deyer

    def bolme(self, ad):
        """Bölmənin öz nüsxəsi."""
        return copy.deepcopy(self.al(ad, {}))

    def qoy(self, acar, deyer):
        """İş vaxtı dəyişmək üçün; fayla yazılmır."""
        *yol, son = acar.split(".")
        yer = self._melumat
        for hisse in yol:
            yer = yer.setdefault(hisse, {})
        yer[son] = deyer

    def yol(self, acar):
        """Fayl və ya qovluq adı; nisbi yol ayar faylının yanından sayılır."""
        return self.kok / self.al(acar)


def birlesdir(alt, ust):
    """İç-içə lüğətlər: üstdəki dəyər qalır, çatmayanı altdan gəlir."""
    netice = copy.deepcopy(alt)
    for acar, deyer in ust.items():
        if isinstance(deyer, dict) and isinstance(netice.get(acar), dict):
            netice[acar] = birlesdir(netice[acar], deyer)
        else:
            netice[acar] = copy.deepcopy(deyer)
    return netice


def yukle(yol=None):
    """Yol verilməyibsə: SEX_AYAR mühit dəyişəni, o da yoxdursa kökdəki ayar.toml."""
    yol = Path(yol or os.environ.get("SEX_AYAR") or KOK / "ayar.toml")
    if not yol.exists():
        return Ayar(kok=yol.parent)
    with yol.open("rb") as f:
        return Ayar(tomllib.load(f), kok=yol.parent)
