"""Ödəniş planı, ödənişin qəbulu və qaytarılması."""
from .. import ayar
from ..baza import bir, deyis, elave, emeliyyat, hamisi, nomreleyici, tek
from ..ortaq.pul import bol, faiz
from ..ortaq.tarix import ay_acari, aylar, bu_gun, oxu
from ..siqnal import dinle, yay
from ..tedris import CIXIB, DONDURULUB
from ..tedris.qrup import telebe_tap
from ..yoxlama import yoxla
from . import endirim

qebz_nomresi = nomreleyici("qebz", "QB-{il}-{n:05d}")


def plan_qur(con, telebe_id, haradan=None):
    """Kursun hər ayı üçün bir sətir. Ayın 15-dən sonra gələn ilk ayın yarısını ödəyir."""
    telebe = telebe_tap(con, telebe_id)
    bas = max(oxu(telebe["qrup_bas"]), haradan or oxu(telebe["qeydiyyat"]))
    ayliq = telebe["ayliq"] - faiz(telebe["ayliq"], endirim.faizi(con, telebe))
    son_gun = ayar.eded("odenis.son_gun", 5)
    for ay in aylar(bas, oxu(telebe["qrup_son"])):
        yarim = ay_acari(ay) == ay_acari(bas) and bas.day > 15
        elave(con, "plan", telebe_id=telebe_id, ay=ay_acari(ay),
              son_tarix=max(ay.replace(day=son_gun), bas),
              mebleg=bol(ayliq, 2)[0] if yarim else ayliq)


@dinle("telebe.elave")
def plan_ac(con, h):
    plan_qur(con, h["telebe_id"])


@dinle("telebe.kocdu")
def plan_yenile(con, h):
    """Yeni qrupun qiyməti gələn aydan işləyir; ödənilmiş aylara toxunulmur."""
    novbeti = [ay for ay in aylar(bu_gun(), oxu(telebe_tap(con, h["telebe_id"])["qrup_son"]))][1:]
    if not novbeti:
        return
    con.execute("DELETE FROM plan WHERE telebe_id = ? AND ay >= ? AND odenilib = 0",
                (h["telebe_id"], ay_acari(novbeti[0])))
    plan_qur(con, h["telebe_id"], haradan=novbeti[0])


@dinle("telebe.hal")
def plan_dayandir(con, h):
    """Dondurulan və çıxan tələbəyə gələcək aylar yazılmır."""
    if h["hal"] in (DONDURULUB, CIXIB):
        con.execute("DELETE FROM plan WHERE telebe_id = ? AND ay > ? AND odenilib = 0",
                    (h["telebe_id"], ay_acari(bu_gun())))


def _paylas(con, telebe_id, mebleg):
    """Məbləği ən köhnə aydan irəli plana yazır; mənfi məbləği son ödənilmiş aydan geri açır."""
    if mebleg > 0:
        sert = "odenilib < mebleg ORDER BY ay"
    else:
        sert = "odenilib > 0 ORDER BY ay DESC"
    for ay in hamisi(con, f"SELECT * FROM plan WHERE telebe_id = ? AND {sert}", telebe_id):
        if not mebleg:
            break
        if mebleg > 0:
            hisse = min(mebleg, ay["mebleg"] - ay["odenilib"])
        else:
            hisse = max(mebleg, -ay["odenilib"])
        deyis(con, "plan", ay["id"], odenilib=ay["odenilib"] + hisse)
        mebleg -= hisse


def qebul_et(con, telebe_id, mebleg, usul="negd", gun=None):
    """Ödənişi ən köhnə aydan başlayaraq bölüşdürür, qəbz nömrəsini qaytarır."""
    temiz = yoxla("odenis", {"mebleg": mebleg, "usul": usul})
    telebe_tap(con, telebe_id)
    gun = gun or bu_gun()
    with emeliyyat(con):
        qebz = qebz_nomresi(con, gun)
        elave(con, "odenis", qebz=qebz, telebe_id=telebe_id, gun=gun, **temiz)
        _paylas(con, telebe_id, temiz["mebleg"])
        yay("odenis.qebul", con, telebe_id=telebe_id, mebleg=temiz["mebleg"], usul=temiz["usul"],
            qebz=qebz, gun=gun)
    return qebz


def geri_qaytar(con, qebz):
    """Qəbzi ləğv edir: mənfi sətir yazır, planı son ödənilmiş aydan geri açır."""
    kohne = bir(con, "SELECT * FROM odenis WHERE qebz = ? AND mebleg > 0", qebz)
    if kohne is None:
        raise LookupError(f"qəbz tapılmadı: {qebz}")
    if tek(con, "SELECT COUNT(*) FROM odenis WHERE qeyd = ?", f"geri:{qebz}"):
        raise ValueError(f"bu qəbz artıq qaytarılıb: {qebz}")
    gun = bu_gun()
    with emeliyyat(con):
        elave(con, "odenis", qebz=qebz_nomresi(con, gun), telebe_id=kohne["telebe_id"],
              mebleg=-kohne["mebleg"], usul=kohne["usul"], gun=gun, qeyd=f"geri:{qebz}")
        _paylas(con, kohne["telebe_id"], -kohne["mebleg"])
        yay("odenis.geri", con, telebe_id=kohne["telebe_id"], qebz=qebz, mebleg=kohne["mebleg"], gun=gun)


def ay_geliri(con, ay):
    """Ayın kassası üsullara görə: {"negd": …, "kart": …, "cemi": …}."""
    setirler = hamisi(con, """
        SELECT usul, SUM(mebleg) AS cem FROM odenis
        WHERE substr(gun, 1, 7) = ? GROUP BY usul ORDER BY usul""", ay)
    gelir = {s["usul"]: s["cem"] for s in setirler}
    return {**gelir, "cemi": sum(gelir.values())}
