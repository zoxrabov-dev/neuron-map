"""İstifadəçi və rol icazələri. Rolların siyahısı ayar.toml-dadır."""

import hashlib
import secrets
from dataclasses import dataclass

from jurnal.baza.baglanti import emeliyyat


class IcazeYoxdur(PermissionError):
    pass


@dataclass(frozen=True)
class Istifadeci:
    ad: str
    rol: str
    sagird_id: int | None = None


def _iz(acar):
    return hashlib.sha256(acar.encode("utf-8")).hexdigest()


def istifadeci_yarat(t, ad, rol, sagird_id=None, acar=None):
    """Açarı yalnız bir dəfə qaytarır; bazada onun izi qalır."""
    if rol not in t.ayar.bolme("roller"):
        raise ValueError(f"belə rol yoxdur: {rol}")
    if rol == "valideyn" and sagird_id is None:
        raise ValueError("valideyn üçün şagird göstərilməlidir")
    acar = acar or secrets.token_urlsafe(18)
    with emeliyyat(t.conn):
        t.conn.execute(
            "INSERT INTO istifadeci (ad, rol, acar, sagird_id) VALUES (?, ?, ?, ?)",
            (ad, rol, _iz(acar), sagird_id))
    return acar


def acar_ile(t, acar):
    setir = t.conn.execute(
        "SELECT ad, rol, sagird_id FROM istifadeci WHERE acar = ?",
        (_iz(acar or ""),)).fetchone()
    return Istifadeci(**dict(setir)) if setir else None


def _uygun(icaze, emeliyyat_adi):
    if icaze == "*" or icaze == emeliyyat_adi:
        return True
    bolme, _, is_ = icaze.partition(":")
    return is_ == "*" and emeliyyat_adi.startswith(bolme + ":")


def icazeli(t, kim, emeliyyat_adi, sagird_id=None):
    if kim is None:
        return False
    icazeler = t.ayar.al(f"roller.{kim.rol}", [])
    if any(_uygun(i, emeliyyat_adi) for i in icazeler):
        return True
    # valideyn yalnız öz uşağının məlumatını oxuyur
    return ("oz:oxu" in icazeler and emeliyyat_adi.endswith(":oxu")
            and sagird_id is not None and kim.sagird_id == sagird_id)


def teleb_et(t, kim, emeliyyat_adi, sagird_id=None):
    if not icazeli(t, kim, emeliyyat_adi, sagird_id):
        raise IcazeYoxdur(f"icazə yoxdur: {emeliyyat_adi}")
