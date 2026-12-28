"""CSV ilə idxal və ixrac. Ayırıcı «;», kodlaşma Excel-in açdığı kimi."""
import csv
import re

from ..baza import emeliyyat, hamisi, tek
from ..maliyye.odenis import qebul_et
from ..ortaq.pul import pul_yaz
from ..ortaq.tarix import oxu, yaz
from ..tedris.imtahan import bal_yaz, qiymet, siralama
from ..tedris.qrup import telebe_elave

TELEBE_SUTUNLARI = {
    "Ad": "ad", "Telefon": "telefon", "Doğum tarixi": "dogum", "Dil": "dil", "Endirim": "endirim",
}


def _setirler(yol):
    """(sətrin nömrəsi, {başlıq: dəyər}); birinci sətir başlıqdır."""
    with open(yol, encoding="utf-8-sig", newline="") as fayl:
        yield from enumerate(csv.DictReader(fayl, delimiter=";"), 2)


def _yaz(yol, basliqlar, setirler):
    with open(yol, "w", encoding="utf-8-sig", newline="") as fayl:
        yazan = csv.writer(fayl, delimiter=";")
        yazan.writerow(basliqlar)
        yazan.writerows(setirler)


def telebe_ixrac(con, yol, qrup_kod):
    setirler = hamisi(con, """
        SELECT t.*, q.kod AS qrup FROM telebe t JOIN qrup q ON q.id = t.qrup_id
        WHERE q.kod = ? ORDER BY t.axtaris""", qrup_kod)
    _yaz(yol, [*TELEBE_SUTUNLARI, "Qrup"], [
        [t["ad"], t["telefon"], yaz(t["dogum"]) if t["dogum"] else "", t["dil"], t["endirim"], t["qrup"]]
        for t in setirler
    ])
    return len(setirler)


def telebe_idxal(con, yol):
    """Düz sətirlər yazılır, alınmayanlar nömrəsi və səbəbi ilə qayıdır."""
    yazildi, xetalar = 0, []
    for nomre, setir in _setirler(yol):
        melumat = {sahe: setir.get(basliq, "") for basliq, sahe in TELEBE_SUTUNLARI.items()}
        try:
            telebe_elave(con, setir["Qrup"], **melumat)
            yazildi += 1
        except (ValueError, LookupError) as xeta:
            xetalar.append((nomre, str(xeta)))
    return {"yazildi": yazildi, "xetalar": xetalar}


def odenis_ixrac(con, yol, ay):
    """Filialın ay ərzindəki ödənişləri — baş ofisə göndərmək üçün."""
    setirler = hamisi(con, """
        SELECT o.*, t.ad, t.telefon FROM odenis o JOIN telebe t ON t.id = o.telebe_id
        WHERE substr(o.gun, 1, 7) = ? AND o.mebleg > 0 ORDER BY o.id""", ay)
    _yaz(yol, ["Qəbz", "Tarix", "Telefon", "Tələbə", "Məbləğ", "Üsul"], [
        [o["qebz"], yaz(o["gun"]), o["telefon"], o["ad"], pul_yaz(o["mebleg"]), o["usul"]]
        for o in setirler
    ])
    return len(setirler)


_MEBLEG = re.compile(r"(\d+)(?:[.,](\d{1,2}))?")


def _mebleg(metn):
    """Filial faylında «120,00 ₼», bank çıxarışında «120.5 AZN» → qəpik."""
    m = _MEBLEG.search(metn or "")
    if not m:
        raise ValueError(f"məbləğ yazılmayıb: {metn!r}")
    return int(m[1]) * 100 + int((m[2] or "0").ljust(2, "0"))


def _telefonla(con, telefon):
    son = re.sub(r"\D", "", telefon or "")[-9:]
    telebe_id = tek(con, "SELECT id FROM telebe WHERE substr(telefon, -9) = ? ORDER BY hal != 'aktiv', id", son)
    if telebe_id is None:
        raise LookupError(f"bu nömrə ilə tələbə yoxdur: {telefon}")
    return telebe_id


def odenis_idxal(con, yol):
    """Filial faylı və ya bank çıxarışı; tələbə telefonla tapılır."""
    yazildi, xetalar = 0, []
    for nomre, setir in _setirler(yol):
        try:
            qebul_et(con, _telefonla(con, setir["Telefon"]), _mebleg(setir["Məbləğ"]),
                     setir.get("Üsul") or "kocurme", oxu(setir["Tarix"]))
            yazildi += 1
        except (ValueError, LookupError) as xeta:
            xetalar.append((nomre, str(xeta)))
    return {"yazildi": yazildi, "xetalar": xetalar}


def bal_idxal(con, yol, nov):
    """İmtahan vərəqi: «Telefon;Bal». Bir səhv sətir olsa, heç nə yazılmır."""
    with emeliyyat(con):
        for nomre, setir in _setirler(yol):
            try:
                bal_yaz(con, _telefonla(con, setir["Telefon"]), nov, setir["Bal"])
            except (ValueError, LookupError) as xeta:
                raise ValueError(f"{nomre}-ci sətir: {xeta}") from None


def netice_ixrac(con, yol, qrup_kod):
    """Qrupun yekun cədvəli."""
    setirler = siralama(con, qrup_kod)
    _yaz(yol, ["Yer", "Ad", "Orta", "Qiymət"],
         [[s["yer"], s["ad"], str(s["orta"]).replace(".", ","), qiymet(s["orta"])] for s in setirler])
    return len(setirler)
