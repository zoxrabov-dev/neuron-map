"""Dərs cədvəli: həftəlik saatlar, toqquşma, dərslərin yazılması."""
import json
import re
from datetime import timedelta
from operator import itemgetter

from .. import ayar
from ..baza import bir, deyis, elave, emeliyyat, hamisi, tek
from ..ortaq import qrupla
from ..ortaq.tarix import GUNLER, deqiqe, gunler, oxu, yaz
from ..siqnal import yay
from .qrup import qrup_tap

_VAXT = re.compile(r"(\S+)\s+(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})")


class Toqqusma(ValueError):
    """Otaq və ya müəllim həmin vaxt məşğuldur."""


class Aralik:
    """Həftənin bir günündə dərs vaxtı. Saat həmişə iki rəqəmlədir: «09:30»."""

    def __init__(self, gun, bas, son):
        if bas >= son:
            raise ValueError(f"dərsin sonu başlanğıcından əvvəldir: {bas}-{son}")
        self.gun, self.bas, self.son = gun, bas, son

    @classmethod
    def oxu(cls, metn):
        """«B.e 18:30-20:00»."""
        m = _VAXT.fullmatch(metn.strip())
        if not m or m[1] not in GUNLER:
            raise ValueError(f"dərs vaxtı anlaşılmadı: {metn.strip()!r}")
        return cls(GUNLER.index(m[1]), f"{int(m[2]):02d}:{m[3]}", f"{int(m[4]):02d}:{m[5]}")

    @property
    def muddet(self):
        return deqiqe(self.son) - deqiqe(self.bas)

    def kesisir(self, basqa):
        return self.gun == basqa.gun and self.bas < basqa.son and basqa.bas < self.son

    def __str__(self):
        return f"{GUNLER[self.gun]} {self.bas}-{self.son}"


def saatlar(qrup):
    """Qrupun bazada saxlanan həftəlik saatları."""
    return [Aralik(**s) for s in json.loads(qrup["saatlar"])]


def qur(con, qrup_kod, metn):
    """Həftəlik saatları yazır: «B.e 18:30-20:00, Ç 18:30-20:00»."""
    qrup = qrup_tap(con, qrup_kod)
    yeni = [Aralik.oxu(hisse) for hisse in metn.split(",")]
    qonsular = hamisi(con, """
        SELECT * FROM qrup WHERE id != ? AND (otaq = ? OR muellim_id = ?)
        AND bas <= ? AND son >= ?""",
        qrup["id"], qrup["otaq"], qrup["muellim_id"], qrup["son"], qrup["bas"])
    for qonsu in qonsular:
        for movcud in saatlar(qonsu):
            for aralik in yeni:
                if aralik.kesisir(movcud):
                    sebeb = "otaq" if qonsu["otaq"] == qrup["otaq"] else "müəllim"
                    raise Toqqusma(f"{aralik}: {sebeb} məşğuldur ({qonsu['kod']}, {movcud})")
    deyis(con, "qrup", qrup["id"], saatlar=[vars(a) for a in yeni])
    return yeni


def _bayramlar():
    return set(ayar.cedvel("bayramlar"))


def dersler_yarat(con, qrup_kod):
    """Kursun bütün dərslərini yazır, bayramları ötürür. Təkrar çağırmaq olar."""
    qrup = qrup_tap(con, qrup_kod)
    hefteliyi, bayram = saatlar(qrup), _bayramlar()
    say = 0
    with emeliyyat(con):
        con.execute("DELETE FROM ders WHERE qrup_id = ? AND hal = 'plan'", (qrup["id"],))
        qalan = {(d["gun"], d["bas"]) for d in hamisi(con, "SELECT gun, bas FROM ders WHERE qrup_id = ?", qrup["id"])}
        for gun in gunler(oxu(qrup["bas"]), oxu(qrup["son"])):
            if gun.isoformat() in bayram:
                continue
            for aralik in hefteliyi:
                if aralik.gun == gun.weekday() and (gun.isoformat(), aralik.bas) not in qalan:
                    elave(con, "ders", qrup_id=qrup["id"], muellim_id=qrup["muellim_id"],
                          gun=gun, bas=aralik.bas, son=aralik.son, otaq=qrup["otaq"])
                    say += 1
    return say


def _ders(con, ders_id):
    ders = bir(con, "SELECT * FROM ders WHERE id = ?", ders_id)
    if ders is None:
        raise LookupError(f"dərs tapılmadı: {ders_id}")
    if ders["hal"] != "plan":
        raise ValueError(f"dərs artıq bağlanıb: {yaz(ders['gun'])}")
    return ders


def ders_kecdi(con, ders_id, muellim_id=None):
    """Dərsi keçirilmiş sayır; `muellim_id` — əvəz edən müəllim."""
    ders = _ders(con, ders_id)
    muellim_id = muellim_id or ders["muellim_id"]
    with emeliyyat(con):
        deyis(con, "ders", ders_id, hal="kecdi", muellim_id=muellim_id)
        yay("ders.kecdi", con, ders_id=ders_id, muellim_id=muellim_id, gun=ders["gun"],
            muddet=deqiqe(ders["son"]) - deqiqe(ders["bas"]))


def ders_legv(con, ders_id):
    """Dərsi ləğv edir, kursun sonuna həmin gün və saatda əvəzini qoyur."""
    ders = _ders(con, ders_id)
    son = tek(con, "SELECT MAX(gun) FROM ders WHERE qrup_id = ?", ders["qrup_id"])
    evez, bayram = oxu(son) + timedelta(days=1), _bayramlar()
    while evez.weekday() != oxu(ders["gun"]).weekday() or evez.isoformat() in bayram:
        evez += timedelta(days=1)
    with emeliyyat(con):
        deyis(con, "ders", ders_id, hal="legv")
        elave(con, "ders", qrup_id=ders["qrup_id"], muellim_id=ders["muellim_id"], gun=evez,
              bas=ders["bas"], son=ders["son"], otaq=ders["otaq"])
        yay("ders.legv", con, ders_id=ders_id, qrup_id=ders["qrup_id"], gun=ders["gun"], evez=evez)
    return evez


def hefte(con, gun):
    """Həmin həftənin dərsləri: yeddi gün, hər biri `gun` və `dersler` ilə."""
    birinci = gun - timedelta(days=gun.weekday())
    sonuncu = birinci + timedelta(days=6)
    dersler = qrupla(hamisi(con, """
        SELECT d.gun, d.bas, d.son, d.otaq, d.hal, q.kod AS qrup, q.fenn, m.ad AS muellim
        FROM ders d JOIN qrup q ON q.id = d.qrup_id JOIN muellim m ON m.id = d.muellim_id
        WHERE d.gun BETWEEN ? AND ? AND d.hal != 'legv'
        ORDER BY d.gun, d.bas, d.otaq""", birinci, sonuncu), itemgetter("gun"))
    return [
        {"ad": ad, "gun": gunu, "dersler": dersler.get(gunu.isoformat(), [])}
        for ad, gunu in zip(GUNLER, gunler(birinci, sonuncu))
    ]
