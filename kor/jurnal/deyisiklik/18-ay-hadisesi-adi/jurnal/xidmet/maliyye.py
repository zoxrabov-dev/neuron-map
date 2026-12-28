"""Şagirdin hesabı: cərimə, bonus, ödəniş. Mənfi qalıq borcdur."""

from jurnal.baza.baglanti import emeliyyat
from jurnal.komekci.pul import pul_oxu, pul_yaz
from jurnal.komekci.tarix import ay_araligi, ayi, tarix_yaz
from jurnal.xidmet.qaydalar import uygun_qaydalar


class Maliyye:
    def __init__(self, t):
        self.t = t
        self.conn = t.conn

    def yaz(self, sagird_id, mebleg, menbe, sebeb="", tarix=None):
        tarix = tarix or tarix_yaz(self.t.bu_gun())
        with emeliyyat(self.conn):
            self.conn.execute(
                "INSERT INTO hesab (sagird_id, mebleg, menbe, sebeb, tarix) "
                "VALUES (?, ?, ?, ?, ?)", (sagird_id, mebleg, menbe, sebeb, tarix))
        return mebleg

    def qaliq(self, sagird_id):
        setir = self.conn.execute(
            "SELECT qaliq FROM qaliqlar WHERE sagird_id = ?", (sagird_id,)).fetchone()
        return setir["qaliq"] if setir else 0

    def odenis(self, sagird_id, metn, tarix=None):
        """'12,50' və ya 'tam' (bütün borc) qəbul edir."""
        self.t.sagirdler.tap(sagird_id)
        if str(metn).strip().lower() == "tam":
            mebleg = max(0, -self.qaliq(sagird_id))
        else:
            mebleg = pul_oxu(metn)
        if mebleg <= 0:
            raise ValueError("ödəniş sıfırdan böyük olmalıdır")
        return self.yaz(sagird_id, mebleg, "odenis", "ödəniş", tarix)

    def cixaris(self, sagird_id, ay=None):
        """Hesabın hərəkəti, hər sətirdə o ana qədərki qalıq ilə."""
        setirler = self.conn.execute(
            "SELECT * FROM hesab WHERE sagird_id = ? ORDER BY tarix, id", (sagird_id,))
        qaliq, cixis = 0, []
        for s in setirler:
            qaliq += s["mebleg"]
            if ay and ayi(s["tarix"]) != ay:
                continue
            cixis.append({"tarix": s["tarix"], "sebeb": s["sebeb"], "menbe": s["menbe"],
                          "mebleg": pul_yaz(s["mebleg"]), "qaliq": pul_yaz(qaliq)})
        return cixis

    def _ay_cerimesi(self, sagird_id, tarix):
        bas, son = ay_araligi(tarix[:7])
        return -self.conn.execute(
            "SELECT COALESCE(SUM(mebleg), 0) FROM hesab WHERE sagird_id = ? "
            "AND mebleg < 0 AND tarix BETWEEN ? AND ?", (sagird_id, bas, son)).fetchone()[0]

    def _limitle(self, sagird_id, mebleg, tarix):
        """Bir ayın cəriməsi ay_limiti-ni keçmir (0 — limit yoxdur)."""
        limit = self.t.ayar.al("qaydalar.ay_limiti")
        if mebleg >= 0 or not limit:
            return mebleg
        qalan = max(0, limit - self._ay_cerimesi(sagird_id, tarix))
        return max(mebleg, -qalan)

    def hadiseye_bax(self, m):
        """Uyğun qaydaları tətbiq edir və yekunu hadisəyə əlavə edir."""
        yekun = 0
        for qayda, ayar in uygun_qaydalar(self.t, m["hadise"]):
            netice = qayda.hesabla(self.t, m, ayar)
            if not netice:
                continue
            mebleg, sebeb = netice
            mebleg = self._limitle(m["sagird_id"], mebleg, m["tarix"])
            if mebleg:
                yekun += self.yaz(m["sagird_id"], mebleg, qayda.ad, sebeb, m["tarix"])
        m["mebleg"] = yekun

    def ay_bagla(self, ay):
        """Ayın sonunda hər şagird üçün bir hadisə; ikinci dəfə bağlanmır."""
        _, son = ay_araligi(ay)
        if self.conn.execute("SELECT 1 FROM iz WHERE hadise = 'ay.yekunlasdi' "
                             "AND json_extract(melumat, '$.ay') = ?", (ay,)).fetchone():
            raise ValueError(f"{ay} artıq bağlanıb")
        yekun = {}
        with emeliyyat(self.conn):
            for s in self.t.sagirdler.hamisi():
                m = self.t.sin.yay("ay.yekunlasdi", sagird_id=s.id, ay=ay, tarix=son)
                yekun[s.id] = m["mebleg"]
        return yekun


def qos(t):
    t.maliyye = Maliyye(t)
    for numune in ("davamiyyet.*", "qiymet.yazildi", "ay.*"):
        t.sin.qos(numune, t.maliyye.hadiseye_bax)
