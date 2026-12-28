"""Davamiyyət: tək qeyd, kağız vərəqdən doldurma, faiz, ardıcıl qayıb."""
from ..baza import bir, emeliyyat, hamisi
from ..siqnal import yay
from . import GEC, UZRLU, VAR, YOX
from .qrup import telebeler

ISARELER = {"+": VAR, "-": YOX, "g": GEC, "u": UZRLU}


def qeyd_et(con, ders_id, telebe_id, hal):
    """Təkrar yazılanda əvvəlkini əvəz edir. Qayıbda «davamiyyet.qayib» hadisəsi gedir."""
    if hal not in ISARELER.values():
        raise ValueError(f"belə iştirak halı yoxdur: {hal}")
    with emeliyyat(con):
        con.execute(
            "INSERT INTO davamiyyet (ders_id, telebe_id, hal) VALUES (?, ?, ?) "
            "ON CONFLICT (ders_id, telebe_id) DO UPDATE SET hal = excluded.hal",
            (ders_id, telebe_id, hal),
        )
        if hal == YOX:
            yay("davamiyyet.qayib", con, telebe_id=telebe_id, ders_id=ders_id,
                ardicil=ardicil_qayib(con, telebe_id))


def vereq_doldur(con, ders_id, isareler):
    """Müəllimin kağız vərəqdəki işarələri, yuxarıdan aşağı: «++-g»."""
    ders = bir(con, """
        SELECT q.kod FROM ders d JOIN qrup q ON q.id = d.qrup_id WHERE d.id = ?""", ders_id)
    siyahi = telebeler(con, ders["kod"])
    if len(isareler) != len(siyahi):
        raise ValueError(f"{len(siyahi)} tələbə var, {len(isareler)} işarə yazılıb")
    with emeliyyat(con):
        for telebe, isare in zip(siyahi, isareler):
            qeyd_et(con, ders_id, telebe["id"], ISARELER[isare])


def faiz(con, telebe_id):
    """İştirak faizi: gecikən gəlmiş sayılır, üzrlü buraxılan hesaba girmir."""
    hallar = [s["hal"] for s in hamisi(con, "SELECT hal FROM davamiyyet WHERE telebe_id = ?", telebe_id)]
    sayilan = [h for h in hallar if h != UZRLU]
    if not sayilan:
        return 100
    return round(100 * sum(h in (VAR, GEC) for h in sayilan) / len(sayilan))


def ardicil_qayib(con, telebe_id):
    """Sonuncu dərsdən geriyə neçə dərs dalbadal buraxılıb."""
    say = 0
    for s in hamisi(con, """
            SELECT v.hal FROM davamiyyet v JOIN ders d ON d.id = v.ders_id
            WHERE v.telebe_id = ? ORDER BY d.gun DESC, d.bas DESC""", telebe_id):
        if s["hal"] != YOX:
            break
        say += 1
    return say


def vereq(con, qrup_kod, ay):
    """Çap olunan jurnal vərəqi: sütun — ayın dərsləri, sətir — tələbələr."""
    dersler = hamisi(con, """
        SELECT d.id, d.gun FROM ders d JOIN qrup q ON q.id = d.qrup_id
        WHERE q.kod = ? AND substr(d.gun, 1, 7) = ? AND d.hal != 'legv'
        ORDER BY d.gun, d.bas""", qrup_kod, ay)
    qeydler = {
        (q["telebe_id"], q["ders_id"]): q["hal"]
        for q in hamisi(con, """
            SELECT v.* FROM davamiyyet v JOIN ders d ON d.id = v.ders_id
            WHERE substr(d.gun, 1, 7) = ?""", ay)
    }
    isare = {hal: i for i, hal in ISARELER.items()}
    siyahi = hamisi(con, """
        SELECT t.id, t.ad FROM telebe t JOIN qrup q ON q.id = t.qrup_id
        WHERE q.kod = ? AND t.hal = 'aktiv' ORDER BY t.axtaris""", qrup_kod)
    return {
        "gunler": [d["gun"] for d in dersler],
        "setirler": [
            {
                "ad": t["ad"],
                "isareler": [isare.get(qeydler.get((t["id"], d["id"])), "") for d in dersler],
                "faiz": faiz(con, t["id"]),
            }
            for t in siyahi
        ],
    }
