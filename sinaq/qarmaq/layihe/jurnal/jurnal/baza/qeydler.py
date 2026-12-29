"""Qiymət və davamiyyət qeydləri."""

from jurnal.baza.baglanti import emeliyyat
from jurnal.baza.sagirdler import Tapilmadi

_ACIQ = ("0000-01-01", "9999-12-31")


class QiymetAnbari:
    def __init__(self, conn):
        self.conn = conn

    def elave(self, sagird_id, fenn, bal, nov, tarix, muellim="", qeyd=""):
        with emeliyyat(self.conn):
            yazi = self.conn.execute(
                "INSERT INTO qiymet (sagird_id, fenn, bal, nov, tarix, muellim, qeyd) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (sagird_id, fenn, bal, nov, tarix, muellim, qeyd))
        return yazi.lastrowid

    def tap(self, qiymet_id):
        setir = self.conn.execute(
            "SELECT * FROM qiymet WHERE id = ?", (qiymet_id,)).fetchone()
        if setir is None:
            raise Tapilmadi(f"qiymət tapılmadı: {qiymet_id}")
        return dict(setir)

    def bal_deyis(self, qiymet_id, bal, qeyd):
        with emeliyyat(self.conn):
            self.conn.execute(
                "UPDATE qiymet SET bal = ?, qeyd = ? WHERE id = ?",
                (bal, qeyd, qiymet_id))

    def sil(self, qiymet_id):
        with emeliyyat(self.conn):
            self.conn.execute("DELETE FROM qiymet WHERE id = ?", (qiymet_id,))

    def sagird_uzre(self, sagird_id, fenn=None, aralig=None):
        bas, son = aralig or _ACIQ
        sql = "SELECT * FROM qiymet WHERE sagird_id = ? AND tarix BETWEEN ? AND ?"
        deyerler = [sagird_id, bas, son]
        if fenn:
            sql += " AND fenn = ?"
            deyerler.append(fenn)
        return [dict(s) for s in self.conn.execute(sql + " ORDER BY tarix, id", deyerler)]

    def sinif_uzre(self, sinif, aralig=None):
        bas, son = aralig or _ACIQ
        setirler = self.conn.execute(
            "SELECT q.*, s.soyad || ' ' || s.ad AS tam_ad, s.sinif "
            "FROM qiymet q JOIN sagird s ON s.id = q.sagird_id "
            "WHERE s.sinif = ? AND s.aktiv = 1 AND q.tarix BETWEEN ? AND ? "
            "ORDER BY q.tarix, s.soyad, s.ad, q.id", (sinif, bas, son))
        return [dict(s) for s in setirler]


def hal_yaz(conn, sagird_id, tarix, hal, deqiqe=0):
    """Eyni gün üçün ikinci qeyd birincini əvəz edir; köhnə halı qaytarır."""
    evvel = conn.execute(
        "SELECT hal FROM davamiyyet WHERE sagird_id = ? AND tarix = ?",
        (sagird_id, tarix)).fetchone()
    with emeliyyat(conn):
        conn.execute(
            "INSERT INTO davamiyyet (sagird_id, tarix, hal, deqiqe) VALUES (?, ?, ?, ?) "
            "ON CONFLICT (sagird_id, tarix) DO UPDATE SET "
            "hal = excluded.hal, deqiqe = excluded.deqiqe",
            (sagird_id, tarix, hal, deqiqe))
    return evvel["hal"] if evvel else None


def hallar(conn, sagird_id, aralig=None):
    bas, son = aralig or _ACIQ
    setirler = conn.execute(
        "SELECT tarix, hal, deqiqe FROM davamiyyet "
        "WHERE sagird_id = ? AND tarix BETWEEN ? AND ? ORDER BY tarix",
        (sagird_id, bas, son))
    return [dict(s) for s in setirler]
