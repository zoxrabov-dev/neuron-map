"""Maliyyə dövrü: mühasib ayı bağlayandan sonra həmin aya yazı düşmür."""
from ..baza import tek
from ..ortaq.tarix import ay_acari, ay_yaz, bu_gun
from ..siqnal import dinle


class DovrBagli(ValueError):
    """Ay artıq mühasibatda bağlanıb."""


def dovr_bagla(con, ay):
    if ay >= ay_acari(bu_gun()):
        raise ValueError(f"ay hələ bitməyib: {ay_yaz(ay)}")
    con.execute("INSERT OR IGNORE INTO dovr (ay, baglandi) VALUES (?, ?)", (ay, bu_gun().isoformat()))


def baglidir(con, ay):
    return bool(tek(con, "SELECT COUNT(*) FROM dovr WHERE ay = ?", ay))


@dinle("odenis.qebul", sira=1)
@dinle("odenis.geri", sira=1)
def dovru_qoru(con, h):
    ay = ay_acari(h["gun"])
    if baglidir(con, ay):
        raise DovrBagli(f"{ay_yaz(ay)} bağlanıb, yeni yazı olmaz")
