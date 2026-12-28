"""Gündəlik davamiyyət."""

from jurnal.baza import qeydler
from jurnal.baza.baglanti import emeliyyat
from jurnal.komekci.tarix import ders_gunudur, tarix_oxu, tarix_yaz
from jurnal.sabitler import GECIKME, HALLAR, ISTIRAK, QAYIB


def qeyd_et(t, sagird_id, hal, tarix=None, deqiqe=0, muellim=""):
    """Bir şagirdin bir günlük halını yazır; dəyişmədisə, hadisə yayılmır."""
    if hal not in HALLAR:
        raise ValueError(f"davamiyyət halı naməlumdur: {hal!r}")
    gun = tarix_oxu(tarix) if tarix else t.bu_gun()
    if not ders_gunudur(gun):
        raise ValueError(f"{tarix_yaz(gun)} dərs günü deyil")
    t.sagirdler.tap(sagird_id)
    deqiqe = int(deqiqe) if hal == GECIKME else 0
    with emeliyyat(t.conn):
        evvel = qeydler.hal_yaz(t.conn, sagird_id, tarix_yaz(gun), hal, deqiqe)
        if evvel == hal:
            return None
        return t.sin.yay(
            "davamiyyet.qeyd", sagird_id=sagird_id, hal=hal, evvel=evvel,
            deqiqe=deqiqe, tarix=tarix_yaz(gun), muellim=muellim)


def sinif_gunu(t, sinif, tarix, gelmeyenler=None, muellim=""):
    """Bütün sinfi yazır: siyahıda olmayan şagird iştirak edib."""
    gelmeyenler = gelmeyenler or {}
    say = dict.fromkeys(HALLAR, 0)
    with emeliyyat(t.conn):
        for s in t.sagirdler.sinif_uzre(sinif):
            hal = gelmeyenler.get(s.id, ISTIRAK)
            deqiqe = 0
            if isinstance(hal, tuple):
                hal, deqiqe = hal
            qeyd_et(t, s.id, hal, tarix, deqiqe, muellim)
            say[hal] += 1
    return say


def istirak_faizi(t, sagird_id, aralig=None):
    """Dərsdə olduğu günlərin faizi (0–100); qeyd yoxdursa, 100."""
    gunler = qeydler.hallar(t.conn, sagird_id, aralig)
    if not gunler:
        return 100.0
    var = sum(1 for g in gunler if g["hal"] != QAYIB)
    return round(100 * var / len(gunler), 1)


def ardicil_qayib(t, sagird_id):
    """Son dərs günündən geriyə fasiləsiz qayıbların sayı."""
    say = 0
    for gun in reversed(qeydler.hallar(t.conn, sagird_id)):
        if gun["hal"] != QAYIB:
            break
        say += 1
    return say
