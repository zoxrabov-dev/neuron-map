"""Valideynə bildiriş: şablondan mətn qurulur, növbəyə qoyulur, sonra göndərilir."""

from pathlib import Path
from string import Template

from jurnal.baza.baglanti import emeliyyat
from jurnal.komekci.metn import acar, kes, latin
from jurnal.komekci.pul import pul_yaz
from jurnal.komekci.tarix import tarix_goster, tarix_yaz
from jurnal.sabitler import FENNLER, HALLAR, QAYIB, SMS_UZUNLUQ

SABLONLAR = Path(__file__).resolve().parent.parent / "sablon"


class Bildiris:
    def __init__(self, t):
        self.t = t
        self.conn = t.conn

    def _metn(self, sablon, deyerler):
        """Şablonun birinci sətri başlıqdır."""
        ham = (SABLONLAR / f"bildiris_{sablon}.txt").read_text(encoding="utf-8")
        hazir = Template(ham).safe_substitute(deyerler)
        basliq, _, metn = hazir.partition("\n")
        return basliq.strip(), metn.strip()

    def novbeye(self, sagird_id, sablon, **deyerler):
        s = self.t.sagirdler.tap(sagird_id)
        mekteb = self.t.ayar.bolme("mekteb")
        basliq, metn = self._metn(sablon, {
            "sagird": s.tam_ad, "sinif": s.sinif,
            "valideyn": s.valideyn or "valideyn",
            "mekteb": mekteb["ad"], "telefon": mekteb["telefon"], **deyerler})
        with emeliyyat(self.conn):
            self.conn.execute(
                "INSERT INTO bildiris (sagird_id, kanal, basliq, metn, tarix) "
                "VALUES (?, ?, ?, ?, ?)",
                (sagird_id, s.kanal or self.t.ayar.al("bildiris.kanal"),
                 basliq, metn, tarix_yaz(self.t.bu_gun())))

    def gozleyenler(self):
        setirler = self.conn.execute(
            "SELECT * FROM bildiris WHERE hal = 'gozleyir' ORDER BY id")
        return [dict(s) for s in setirler]

    def gonder(self):
        """Növbədəkiləri kanalına verir; alınmayan növbədə qalır."""
        gonderilen = 0
        for b in self.gozleyenler():
            kanal = getattr(self, f"_kanal_{b['kanal']}", None)
            hal = "gonderildi"
            if kanal is None:
                hal = "xeta"
            else:
                kanal(b, self.t.sagirdler.tap(b["sagird_id"]))
                gonderilen += 1
            with emeliyyat(self.conn):
                self.conn.execute(
                    "UPDATE bildiris SET hal = ? WHERE id = ?", (hal, b["id"]))
        return gonderilen

    def _qutu(self):
        yol = self.t.qovluq / "gonderilen"
        yol.mkdir(parents=True, exist_ok=True)
        return yol

    def _kanal_qovluq(self, b, s):
        fayl = self._qutu() / f"{b['id']:05d}_{acar(s.tam_ad)}.txt"
        fayl.write_text(f"{b['basliq']}\n\n{b['metn']}\n", encoding="utf-8")

    def _kanal_sms(self, b, s):
        metn = kes(latin(" ".join(b["metn"].split())), SMS_UZUNLUQ)
        with (self._qutu() / "sms.txt").open("a", encoding="utf-8") as f:
            f.write(f"{s.elaqe}\t{metn}\n")

    def _kanal_yox(self, b, s):
        return None

    # --- hadisələr ---

    def qiymet_gelende(self, m):
        if m["bal"] >= self.t.ayar.al("bildiris.asagi_bal", 0):
            return
        self.novbeye(
            m["sagird_id"], "asagi_bal", fenn=FENNLER[m["fenn"]], bal=m["bal"],
            tarix=tarix_goster(m["tarix"]),
            orta=self.t.orta.fennler(m["sagird_id"])[m["fenn"]])

    def davamiyyet_gelende(self, m):
        if m["hal"] == QAYIB:
            sablon = "qayib"
        elif m.get("mebleg"):
            sablon = "gecikme"
        else:
            return
        self.novbeye(
            m["sagird_id"], sablon, tarix=tarix_goster(m["tarix"]),
            hal=HALLAR[m["hal"]], deqiqe=m["deqiqe"],
            mebleg=pul_yaz(abs(m.get("mebleg", 0))))

    def borc_xatirlat(self):
        hedd = self.t.ayar.al("bildiris.borc_hedd")
        say = 0
        for s in self.t.sagirdler.hamisi():
            qaliq = self.t.maliyye.qaliq(s.id)
            if qaliq <= -hedd:
                self.novbeye(s.id, "borc", mebleg=pul_yaz(-qaliq))
                say += 1
        return say


def qos(t):
    t.bildiris = Bildiris(t)
    t.sin.qos("qiymet.yazildi", t.bildiris.qiymet_gelende)
    t.sin.qos("davamiyyet.qeyd", t.bildiris.davamiyyet_gelende)
