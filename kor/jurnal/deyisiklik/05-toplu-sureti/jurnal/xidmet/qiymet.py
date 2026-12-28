"""Qiymətin yazılması, düzəlişi və ləğvi."""

from jurnal.baza.baglanti import emeliyyat
from jurnal.komekci.tarix import tarix_oxu, tarix_yaz
from jurnal.sabitler import MAX_BAL, MIN_BAL, QIYMET_NOVLERI, fenn_kodu


class QiymetXetasi(ValueError):
    pass


class QiymetXidmeti:
    def __init__(self, t):
        self.t = t
        self.anbar = t.qiymet_anbari

    def _bal(self, bal):
        try:
            bal = int(str(bal).strip())
        except ValueError:
            raise QiymetXetasi(f"bal rəqəm deyil: {bal!r}") from None
        if not MIN_BAL <= bal <= MAX_BAL:
            raise QiymetXetasi(f"bal {MIN_BAL}–{MAX_BAL} arasında olmalıdır: {bal}")
        return bal

    def hazirla(self, sagird_id, fenn, bal, nov="cari", tarix=None, muellim="", qeyd=""):
        nov = (nov or "cari").strip().lower()
        if nov not in QIYMET_NOVLERI:
            raise QiymetXetasi(f"qiymət növü naməlumdur: {nov}")
        gun = tarix_oxu(tarix) if tarix else self.t.bu_gun()
        if gun > self.t.bu_gun():
            raise QiymetXetasi("gələcək tarixə qiymət yazılmır")
        self.t.sagirdler.tap(sagird_id)
        return {
            "sagird_id": sagird_id, "fenn": fenn_kodu(fenn), "bal": self._bal(bal),
            "nov": nov, "tarix": tarix_yaz(gun), "muellim": muellim, "qeyd": qeyd,
        }

    def yaz(self, sagird_id, fenn, bal, **qalan):
        q = self.hazirla(sagird_id, fenn, bal, **qalan)
        with emeliyyat(self.t.conn):
            qiymet_id = self.anbar.elave(**q)
            self.t.sin.yay(
                "qiymet.yazildi", qiymet_id=qiymet_id, sagird_id=q["sagird_id"],
                fenn=q["fenn"], bal=q["bal"], nov=q["nov"], tarix=q["tarix"],
                muellim=q["muellim"])
        return qiymet_id

    def toplu(self, qiymetler):
        """Bir neçə qiymət birlikdə: biri düz deyilsə, heç biri yazılmır."""
        hazir = [self.hazirla(**q) for q in qiymetler]
        with emeliyyat(self.t.conn):
            return [self.anbar.elave(**q) for q in hazir]

    def duzelt(self, qiymet_id, bal, sebeb, muellim=""):
        if not (sebeb or "").strip():
            raise QiymetXetasi("düzəlişin səbəbi yazılmalıdır")
        kohne = self.anbar.tap(qiymet_id)
        yeni = self._bal(bal)
        with emeliyyat(self.t.conn):
            self.anbar.bal_deyis(qiymet_id, yeni, sebeb.strip())
            self.t.sin.yay(
                "qiymet.duzeldi", qiymet_id=qiymet_id, sagird_id=kohne["sagird_id"],
                fenn=kohne["fenn"], evvel=kohne["bal"], bal=yeni, muellim=muellim)
        return yeni

    def legv_et(self, qiymet_id, muellim=""):
        kohne = self.anbar.tap(qiymet_id)
        with emeliyyat(self.t.conn):
            self.anbar.sil(qiymet_id)
            self.t.sin.yay(
                "qiymet.legv", qiymet_id=qiymet_id, sagird_id=kohne["sagird_id"],
                fenn=kohne["fenn"], evvel=kohne["bal"], muellim=muellim)


def qos(t):
    t.qiymet = QiymetXidmeti(t)
