"""Sifariş sətirləri. Burada yalnız oxumaq və yazmaq var; keçidi axin.py yoxlayır."""
import json
from datetime import date

from ..model import Sifaris, Tapilmadi
from ..ortaq import kod_ver


def yarat(conn, mehsul_kod, say, son_tarix, musteri="", oncelik=3, gun=None):
    if say <= 0:
        raise ValueError("say müsbət olmalıdır")
    gun = gun or date.today()
    kod = _novbeti_kod(conn, gun.year)
    conn.execute(
        """INSERT INTO sifaris (kod, mehsul_kod, say, musteri, oncelik, son_tarix, yaradildi)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (kod, mehsul_kod, say, musteri, oncelik, son_tarix.isoformat(), gun.isoformat()),
    )
    return tap(conn, kod)


def _novbeti_kod(conn, il):
    son = conn.execute("SELECT MAX(kod) FROM sifaris WHERE kod LIKE ?", (f"S-{il}-%",)).fetchone()[0]
    return kod_ver("S", il, int(son.rsplit("-", 1)[1]) + 1 if son else 1)


def tap(conn, kod):
    setir = conn.execute("SELECT * FROM sifaris WHERE kod = ?", (kod,)).fetchone()
    if setir is None:
        raise Tapilmadi(f"sifariş yoxdur: {kod}")
    return Sifaris.setirden(setir)


def siyahi(conn, veziyyet=(), musteri=None):
    """Ən yenisi üstdə. Süzgəc boşdursa, hamısı; vəziyyət bir və ya bir neçə söz ola bilər."""
    sertler, deyerler = [], []
    if isinstance(veziyyet, str):
        veziyyet = (veziyyet,)
    if veziyyet:
        sertler.append(f"veziyyet IN ({', '.join('?' * len(veziyyet))})")
        deyerler.extend(veziyyet)
    if musteri:
        sertler.append("musteri = ?")
        deyerler.append(musteri)
    harada = "WHERE " + " AND ".join(sertler) if sertler else ""
    emr = f"SELECT * FROM sifaris {harada} ORDER BY yaradildi DESC, kod DESC"
    return [Sifaris.setirden(s) for s in conn.execute(emr, deyerler)]


def veziyyet_yaz(conn, kod, veziyyet):
    conn.execute("UPDATE sifaris SET veziyyet = ? WHERE kod = ?", (veziyyet, kod))


def qeyd_yaz(conn, kod, **saheler):
    """Sifarişin əlavə məlumatı (JSON): verilən sahələr üstünə yazılır, qalanı durur."""
    qeyd = tap(conn, kod).qeyd
    qeyd.update(saheler)
    conn.execute(
        "UPDATE sifaris SET qeyd = ? WHERE kod = ?", (json.dumps(qeyd, ensure_ascii=False), kod)
    )
