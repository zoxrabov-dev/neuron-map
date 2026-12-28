"""Mebel sexi üçün istehsal və anbar planlaması."""

VERSIYA = "1.4.0"


class Sex:
    """Açıq sex: ayar, baza, hadisə şini və onların üstündə qurulan hissələr."""

    def __init__(self, ayar, baza_yolu=None):
        # hissələr bir-birini tanıyır, ona görə idxal burada
        from . import baza, dinleyici
        from .axin import Axin
        from .baza.anbar import Anbar
        from .hesabat import Hesabat
        from .ortaq.hadise import Sin
        from .plan import Planlayici
        from .resept import ReseptKitabi

        self.ayar = ayar
        self.conn = baza.ac(baza_yolu or ayar.yol("baza.fayl"))
        self.sin = Sin()
        self.anbar = Anbar(self.conn, self.sin)
        self.resept = ReseptKitabi(self.conn, self.sin)
        self.plan = Planlayici(self)
        self.axin = Axin(self)
        self.hesabat = Hesabat(self)
        dinleyici.qosul(self)

    def bagla(self):
        self.conn.close()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.bagla()


def ac(ayar_yolu=None, baza_yolu=None):
    """Ayar faylını oxuyub sexi açır."""
    from .ayar import yukle

    return Sex(yukle(ayar_yolu), baza_yolu)
