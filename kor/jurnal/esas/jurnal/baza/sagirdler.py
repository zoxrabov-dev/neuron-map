"""Şagirdlərin saxlanması və axtarışı."""

from dataclasses import dataclass

from jurnal.baza.baglanti import emeliyyat
from jurnal.komekci.metn import ad_duzelt, kicilt, sinif_duzelt


class Tapilmadi(LookupError):
    pass


@dataclass
class Sagird:
    id: int
    ad: str
    soyad: str
    sinif: str
    valideyn: str = ""
    elaqe: str = ""
    kanal: str | None = None
    aktiv: bool = True

    @property
    def tam_ad(self):
        return f"{self.soyad} {self.ad}"

    @classmethod
    def setirden(cls, setir):
        melumat = dict(setir)
        melumat["aktiv"] = bool(melumat["aktiv"])
        return cls(**melumat)


class SagirdAnbari:
    DEYISEN = {"ad", "soyad", "sinif", "valideyn", "elaqe", "kanal"}
    _duzelis = {"ad": ad_duzelt, "soyad": ad_duzelt, "sinif": sinif_duzelt,
                "valideyn": ad_duzelt}

    def __init__(self, conn):
        self.conn = conn

    def elave(self, ad, soyad, sinif, valideyn="", elaqe="", kanal=None):
        if not (ad or "").strip() or not (soyad or "").strip():
            raise ValueError("ad və soyad boş ola bilməz")
        with emeliyyat(self.conn):
            yazi = self.conn.execute(
                "INSERT INTO sagird (ad, soyad, sinif, valideyn, elaqe, kanal) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (ad_duzelt(ad), ad_duzelt(soyad), sinif_duzelt(sinif),
                 ad_duzelt(valideyn), (elaqe or "").strip(), kanal),
            )
        return yazi.lastrowid

    def tap(self, sagird_id):
        setir = self.conn.execute(
            "SELECT * FROM sagird WHERE id = ?", (sagird_id,)).fetchone()
        if setir is None:
            raise Tapilmadi(f"şagird tapılmadı: {sagird_id}")
        return Sagird.setirden(setir)

    def ad_ile(self, tam_ad, sinif):
        """CSV-dəki 'Soyad Ad' yazılışı ilə bir şagird."""
        setirler = self.conn.execute(
            "SELECT * FROM sagird WHERE aktiv = 1 AND sinif = ? "
            "AND kicik(soyad || ' ' || ad) = ?",
            (sinif_duzelt(sinif), kicilt(" ".join(tam_ad.split())))).fetchall()
        if len(setirler) != 1:
            raise Tapilmadi(f"{tam_ad} ({sinif}): {len(setirler)} uyğun şagird")
        return Sagird.setirden(setirler[0])

    def axtar(self, soz):
        numune = f"%{kicilt(soz.strip())}%"
        setirler = self.conn.execute(
            "SELECT * FROM sagird WHERE aktiv = 1 "
            "AND (kicik(ad) LIKE ? OR kicik(soyad) LIKE ?) ORDER BY soyad, ad",
            (numune, numune))
        return [Sagird.setirden(s) for s in setirler]

    def sinif_uzre(self, sinif):
        setirler = self.conn.execute(
            "SELECT * FROM sagird WHERE aktiv = 1 AND sinif = ? "
            "ORDER BY soyad, ad", (sinif_duzelt(sinif),))
        return [Sagird.setirden(s) for s in setirler]

    def siniflar(self):
        setirler = self.conn.execute(
            "SELECT DISTINCT sinif FROM sagird WHERE aktiv = 1")
        return sorted((s["sinif"] for s in setirler),
                      key=lambda x: (int(x.split("-")[0]), x))

    def hamisi(self):
        return [s for sinif in self.siniflar() for s in self.sinif_uzre(sinif)]

    def deyis(self, sagird_id, **saheler):
        yad = set(saheler) - self.DEYISEN
        if yad:
            raise ValueError(f"bu sahə dəyişmir: {', '.join(sorted(yad))}")
        self.tap(sagird_id)
        for sahe, deyer in saheler.items():
            duzelt = self._duzelis.get(sahe)
            if duzelt:
                deyer = duzelt(deyer)
            with emeliyyat(self.conn):
                self.conn.execute(
                    f"UPDATE sagird SET {sahe} = ? WHERE id = ?", (deyer, sagird_id))
        return self.tap(sagird_id)

    def cixar(self, sagird_id):
        """Şagird məktəbdən gedir: qeydləri qalır, siyahılarda görünmür."""
        self.tap(sagird_id)
        with emeliyyat(self.conn):
            self.conn.execute("UPDATE sagird SET aktiv = 0 WHERE id = ?", (sagird_id,))
