"""Komanda sətri: `python -m kurs borclar`; əmrsiz — dialoq rejimi."""
import sys
from types import SimpleNamespace

from . import ayar, baza, tercume
from .emr import icra
from .tedris import TedrisXetasi


def tetbiq(baza_yolu):
    """Açıq baza üzərində iki funksiya: `isle(sətir)` → (mətn, çıxış kodu), `bagla()`."""
    con = baza.ac(baza_yolu)

    def isle(setir):
        try:
            return icra(con, setir), 0
        except (TedrisXetasi, ValueError, LookupError) as xeta:
            return f"Xəta: {xeta}", 1

    return SimpleNamespace(con=con, isle=isle, bagla=con.close)


def _dialoq(proqram):
    while setir := input("kurs> ").strip():
        print(proqram.isle(setir)[0])


def main(arqv):
    tercume.dil_sec(ayar.al("merkez.dil", "az"))
    proqram = tetbiq(ayar.KOK / "kurs.db")
    try:
        if not arqv:
            _dialoq(proqram)
            return 0
        metn, kod = proqram.isle(" ".join(f'"{a}"' if " " in a else a for a in arqv))
        print(metn, file=sys.stderr if kod else sys.stdout)
        return kod
    finally:
        proqram.bagla()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
