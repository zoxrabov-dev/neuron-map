"""Xammal anbarı: partiyalar (köhnə əvvəl çıxır), hərəkətlər, sifarişə ayrılan mal."""
from datetime import date

from ..model import AnbarCatmir, Tapilmadi, Xammal
from . import tranzaksiya

KICIK = 1e-6


class Anbar:
    def __init__(self, conn, sin):
        self.conn = conn
        self.sin = sin

    # --- xammal kartları

    def xammal_yaz(self, kod, ad, vahid, qiymet, minimum=0, itki_faizi=0):
        """Kart varsa təzələyir, yoxdursa açır."""
        self.conn.execute(
            """INSERT INTO xammal (kod, ad, vahid, qiymet, minimum, itki_faizi)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT (kod) DO UPDATE SET
                 ad = excluded.ad, vahid = excluded.vahid, qiymet = excluded.qiymet,
                 minimum = excluded.minimum, itki_faizi = excluded.itki_faizi""",
            (kod, ad, vahid, qiymet, minimum, itki_faizi),
        )

    def xammal(self, kod):
        setir = self.conn.execute("SELECT * FROM xammal WHERE kod = ?", (kod,)).fetchone()
        if setir is None:
            raise Tapilmadi(f"xammal yoxdur: {kod}")
        return Xammal(**setir)

    def xammallar(self):
        return [Xammal(**s) for s in self.conn.execute("SELECT * FROM xammal ORDER BY kod")]

    # --- giriş və çıxış

    def medaxil(self, kod, miqdar, qiymet=None, tarix=None, menbe="alis"):
        """Yeni partiya; qiymət deyilməyibsə, kartdakı götürülür."""
        if miqdar <= 0:
            raise ValueError("miqdar müsbət olmalıdır")
        kart = self.xammal(kod)
        if qiymet is None:
            qiymet = kart.qiymet
        tarix = tarix or date.today()
        with tranzaksiya(self.conn):
            self.conn.execute(
                "INSERT INTO partiya (xammal_kod, qalan, qiymet, giris_tarixi, menbe) VALUES (?, ?, ?, ?, ?)",
                (kod, miqdar, qiymet, tarix.isoformat(), menbe),
            )
            self._hereket("medaxil", kod, miqdar, round(miqdar * qiymet), None, tarix)
        self.sin.yay("anbar.medaxil", kod=kod, qaliq=self.qaliq(kod), minimum=kart.minimum)

    def mexaric(self, kod, miqdar, sifaris_kod=None, tarix=None):
        """Köhnə partiyadan başlayıb çıxarır, çıxan malın dəyərini qaytarır."""
        kart = self.xammal(kod)
        var = self.qaliq(kod)
        if var + KICIK < miqdar:
            raise AnbarCatmir(kod, miqdar, var)
        lazim, deyer = miqdar, 0
        with tranzaksiya(self.conn):
            partiyalar = self.conn.execute(
                "SELECT id, qalan, qiymet FROM partiya WHERE xammal_kod = ? AND qalan > 0 ORDER BY giris_tarixi, id",
                (kod,),
            ).fetchall()
            for p in partiyalar:
                pay = min(p["qalan"], lazim)
                self.conn.execute(
                    "UPDATE partiya SET qalan = ROUND(qalan - ?, 4) WHERE id = ?", (pay, p["id"])
                )
                deyer += pay * p["qiymet"]
                lazim -= pay
                if lazim <= KICIK:
                    break
            deyer = round(deyer)
            self._hereket("mexaric", kod, miqdar, deyer, sifaris_kod, tarix or date.today())
        qaliq = self.qaliq(kod)
        self.sin.yay("anbar.mexaric", kod=kod, qaliq=qaliq)
        if qaliq < kart.minimum:
            self.sin.yay("anbar.azaldi", kod=kod, qaliq=qaliq, minimum=kart.minimum)
        return deyer

    def _hereket(self, nov, kod, miqdar, mebleg, sifaris_kod, tarix):
        self.conn.execute(
            "INSERT INTO hereket (nov, kod, miqdar, mebleg, sifaris_kod, tarix) VALUES (?, ?, ?, ?, ?, ?)",
            (nov, kod, miqdar, mebleg, sifaris_kod, tarix.isoformat()),
        )

    def qirinti_yaz(self, kod, miqdar, mebleg, sifaris_kod, tarix):
        """Qırıntı artıq çıxmış maldandır: qalığa toxunmur, yalnız jurnala düşür."""
        self._hereket("qirinti", kod, miqdar, mebleg, sifaris_kod, tarix)

    def hereketler(self, kod, son=50):
        return self.conn.execute(
            "SELECT tarix, nov, miqdar, mebleg, sifaris_kod FROM hereket WHERE kod = ? ORDER BY id DESC LIMIT ?",
            (kod, son),
        ).fetchall()

    # --- qalıq

    def qaliq(self, kod):
        cem = self.conn.execute(
            "SELECT TOTAL(qalan) FROM partiya WHERE xammal_kod = ?", (kod,)
        ).fetchone()[0]
        return round(cem, 4)

    def qaliqlar(self):
        """Bütün xammal üzrə: {kod: miqdar}, boş olanlar da."""
        setirler = self.conn.execute(
            """SELECT x.kod, TOTAL(p.qalan) AS cem
                 FROM xammal x LEFT JOIN partiya p ON p.xammal_kod = x.kod
                GROUP BY x.kod ORDER BY x.kod"""
        )
        return {s["kod"]: round(s["cem"], 4) for s in setirler}

    def orta_qiymet(self, kod):
        """Anbardakı partiyaların çəkili orta qiyməti; anbar boşdursa, kartdakı."""
        cem, deyer = self.conn.execute(
            "SELECT TOTAL(qalan), TOTAL(qalan * qiymet) FROM partiya WHERE xammal_kod = ?", (kod,)
        ).fetchone()
        return deyer / cem if cem > KICIK else self.xammal(kod).qiymet

    def az_qalanlar(self):
        """Minimumdan aşağı düşənlər: [(Xammal, qalıq), …]."""
        setirler = self.conn.execute(
            """SELECT x.*, TOTAL(p.qalan) AS cem
                 FROM xammal x LEFT JOIN partiya p ON p.xammal_kod = x.kod
                GROUP BY x.kod ORDER BY x.kod"""
        )
        netice = []
        for s in setirler:
            saheler = dict(s)
            qaliq = round(saheler.pop("cem"), 4)
            if qaliq < saheler["minimum"]:
                netice.append((Xammal(**saheler), qaliq))
        return netice

    # --- sifarişə ayrılan mal

    def ayir(self, sifaris_kod, teleb):
        """Sərbəst qalıq birinə belə çatmırsa, heç nə ayrılmır."""
        ayrilan = self.ayrilanlar()
        for kod, miqdar in teleb.items():
            serbest = self.qaliq(kod) - ayrilan.get(kod, 0)
            if serbest + KICIK < miqdar:
                raise AnbarCatmir(kod, miqdar, serbest)
        self.conn.executemany(
            "INSERT OR REPLACE INTO ayrilma (sifaris_kod, xammal_kod, miqdar) VALUES (?, ?, ?)",
            [(sifaris_kod, kod, miqdar) for kod, miqdar in teleb.items()],
        )
        self.sin.yay("anbar.ayrildi", sifaris_kod=sifaris_kod)

    def ayrilanlar(self):
        setirler = self.conn.execute(
            "SELECT xammal_kod, TOTAL(miqdar) AS cem FROM ayrilma GROUP BY xammal_kod"
        )
        return {s["xammal_kod"]: round(s["cem"], 4) for s in setirler}

    def ayrilmani_sil(self, sifaris_kod):
        self.conn.execute("DELETE FROM ayrilma WHERE sifaris_kod = ?", (sifaris_kod,))
