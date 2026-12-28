"""Gündəlik hesabat və sifariş vərəqi. Qəliblər sablon/ qovluğundadır."""
from string import Template
from pathlib import Path
from html import escape

from . import dinleyici, maya, novbe
from .baza import sifaris as sifaris_baza
from .ortaq import cedvel, miqdar_yaz
from .ortaq.vaxt import muddet_yaz, tarix_yaz
from .ortaq.pul import pul_yaz

SABLONLAR = Path(__file__).with_name("sablon")

VEZIYYET_ADLARI = {
    "qaralama": "Qaralama",
    "planlandi": "Planda",
    "istehsalda": "İstehsalda",
    "yoxlamada": "Yoxlamada",
    "duzelisde": "Düzəlişdə",
    "hazir": "Hazır",
    "tehvil": "Təhvil verilib",
    "legv": "Ləğv olunub",
}


class Hesabat:
    def __init__(self, sex):
        self.sex = sex

    def gunluk(self, gun):
        """Konsol və fayl üçün düz mətn."""
        conn = self.sex.conn
        say = dict(conn.execute("SELECT veziyyet, COUNT(*) FROM sifaris GROUP BY veziyyet"))
        geciken = conn.execute(
            "SELECT COUNT(*) FROM sifaris WHERE son_tarix < ? AND veziyyet NOT IN ('hazir', 'tehvil', 'legv')",
            (gun.isoformat(),),
        ).fetchone()[0]
        hereket = {
            s["nov"]: s["cem"]
            for s in conn.execute(
                "SELECT nov, SUM(mebleg) AS cem FROM hereket WHERE tarix = ? GROUP BY nov", (gun.isoformat(),)
            )
        }
        az = [f"  {x.ad}: {miqdar_yaz(qaliq, x.vahid)}" for x, qaliq in self.sex.anbar.az_qalanlar()]
        mal = [f"  {self.sex.resept.mehsul(kod).ad}: {n} ədəd" for kod, n in dinleyici.hazir_mal(self.sex).items()]
        return self._doldur(
            "gunluk.txt",
            sex_adi=self.sex.ayar.al("sex.ad"),
            tarix=tarix_yaz(gun),
            aciq=sum(n for v, n in say.items() if v not in ("hazir", "tehvil", "legv")),
            hazir=say.get("hazir", 0),
            geciken=geciken,
            medaxil=pul_yaz(hereket.get("medaxil", 0)),
            mexaric=pul_yaz(hereket.get("mexaric", 0)),
            qirinti=pul_yaz(hereket.get("qirinti", 0)),
            novbeler=self._gunun_novbeleri(gun),
            hazir_mal="\n".join(mal) or "  yoxdur",
            az_qalanlar="\n".join(az) or "  yoxdur",
        )

    def _gunun_novbeleri(self, gun):
        setirler = [(ad, saat, b) for g, ad, saat, b in novbe.hefte_cedveli(gun, self.sex.ayar) if g == gun]
        return cedvel(["Növbə", "Saat", "Briqada"], setirler) if setirler else "  iş günü deyil"

    def sifaris_vereqi(self, kod):
        """Çap üçün HTML: sifariş, xammal və maya."""
        ayar = self.sex.ayar
        s = sifaris_baza.tap(self.sex.conn, kod)
        mehsul = self.sex.resept.mehsul(s.mehsul_kod)
        hesab = maya.hesabla(self.sex, kod)
        kontekst = {
            "sex_adi": escape(ayar.al("sex.ad")),
            "unvan": escape(ayar.al("sex.unvan")),
            "kod": s.kod,
            "musteri": escape(s.musteri) or "—",
            "mehsul": escape(mehsul.ad),
            "say": s.say,
            "son_tarix": tarix_yaz(s.son_tarix),
            "veziyyet": s.veziyyet,
            "veziyyet_adi": VEZIYYET_ADLARI[s.veziyyet],
            "emek_muddeti": muddet_yaz(self.sex.resept.emek_deq(s.mehsul_kod) * s.say),
            "qusurlar": ", ".join(f"{ad} × {n}" for ad, n in s.qeyd.get("sebebler", {}).items()) or "yoxdur",
            "xammal_setirleri": self._xammal_setirleri(s),
            "menfeet_faizi": ayar.al("maya.menfeet_faizi"),
            "cemi": pul_yaz(hesab.cemi),
            "bir_ededi": pul_yaz(hesab.bir_ededi),
            "uslub": (SABLONLAR / "uslub.css").read_text(encoding="utf-8"),
        }
        for ad in maya.adlar():
            kontekst[ad] = "—"
        for setir in hesab.setirler:
            kontekst[setir.ad] = pul_yaz(setir.mebleg)
        return self._doldur("sifaris.html", **kontekst)

    def _xammal_setirleri(self, s):
        setirler = []
        for kod, miqdar in self.sex.plan.teleb(s.mehsul_kod, s.say).items():
            x = self.sex.anbar.xammal(kod)
            setirler.append(f"<tr><td>{escape(x.ad)}</td><td>{miqdar_yaz(miqdar, x.vahid)}</td></tr>")
        return "\n".join(setirler)

    def _doldur(self, sablon, **kontekst):
        metn = (SABLONLAR / sablon).read_text(encoding="utf-8")
        return Template(metn).safe_substitute(kontekst)

    def fayl_adi(self, nov, gun, uzanti="txt"):
        """Tarix adda da işçilərin öyrəşdiyi kimidir: gunluk-14.12.2026.txt."""
        return f"{nov}-{tarix_yaz(gun)}.{uzanti}"

    def yaz(self, nov, gun, metn, uzanti="txt"):
        """Hesabatı ayardakı qovluğa yazır və yolunu qaytarır."""
        yol = self.sex.ayar.yol("hesabat.qovluq") / self.fayl_adi(nov, gun, uzanti)
        yol.parent.mkdir(parents=True, exist_ok=True)
        yol.write_text(metn, encoding="utf-8", newline="\n")
        return yol
