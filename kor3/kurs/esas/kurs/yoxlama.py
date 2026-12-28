"""Daxil olan məlumatın yoxlanması.

Qaydalar adla qeydiyyat olunur, sxem hər sahə üçün qaydaların adını sıra ilə
sadalayır. Qayda təmizlənmiş dəyəri qaytarır, səhvdirsə ValueError atır.
"""
import re

from . import ayar
from .ortaq import ad_duzelt, zencir
from .ortaq.pul import qepik
from .ortaq.tarix import bu_gun, oxu
from .tercume import DILLER, _

QAYDALAR = {}

SXEMLER = {
    "telebe": (
        ("ad", "dolu tam_ad"),
        ("telefon", "dolu telefon"),
        ("dogum", "tarix yas"),
        ("dil", "dil"),
        ("endirim", "endirim"),
    ),
    "muellim": (
        ("ad", "dolu tam_ad"),
        ("saat_qiymeti", "pul musbet"),
        ("ise_baslama", "tarix"),
    ),
    "odenis": (
        ("mebleg", "pul musbet"),
        ("usul", "usul"),
    ),
    "bal": (
        ("nov", "imtahan_novu"),
        ("bal", "yuzluk"),
    ),
}


class YoxlamaXetasi(ValueError):
    """`xetalar` — {sahə: səbəb}; istifadəçi hamısını birdən görür."""

    def __init__(self, xetalar):
        self.xetalar = xetalar
        super().__init__("; ".join(f"{sahe}: {metn}" for sahe, metn in xetalar.items()))


def qayda(ad):
    def qeyd(fn):
        QAYDALAR[ad] = fn
        return fn
    return qeyd


def yoxla(sxem, melumat):
    """Məlumatın təmizlənmiş nüsxəsini qaytarır, səhv varsa YoxlamaXetasi atır."""
    temiz, xetalar = dict(melumat), {}
    for sahe, qaydalar in SXEMLER[sxem]:
        yoxlayan = zencir(*(QAYDALAR[ad] for ad in qaydalar.split()))
        try:
            temiz[sahe] = yoxlayan(temiz.get(sahe))
        except ValueError as xeta:
            xetalar[sahe] = str(xeta)
    if xetalar:
        raise YoxlamaXetasi(xetalar)
    return temiz


@qayda("dolu")
def _dolu(deyer):
    metn = str(deyer or "").strip()
    if not metn:
        raise ValueError(_("boş ola bilməz"))
    return metn


@qayda("tam_ad")
def _tam_ad(deyer):
    if len(deyer.split()) < 2 or re.search(r"\d", deyer):
        raise ValueError(_("ad və soyad yazılmalıdır"))
    return ad_duzelt(deyer)


@qayda("telefon")
def _telefon(deyer):
    """0501234567, (050) 123-45-67, +994 50 123 45 67 → +994501234567."""
    reqemler = re.sub(r"\D", "", deyer)
    reqemler = re.sub(r"^(00)?994", "", reqemler).lstrip("0")
    if not re.fullmatch(r"(10|12|18|50|51|55|60|70|77|99)\d{7}", reqemler):
        raise ValueError(_("telefon nömrəsi düz deyil"))
    return "+994" + reqemler


@qayda("tarix")
def _tarix(deyer):
    if deyer in (None, ""):
        return None
    try:
        return oxu(deyer)
    except ValueError:
        raise ValueError(_("tarix düz deyil")) from None


@qayda("yas")
def _yas(deyer):
    if deyer is None:
        return None
    yas = (bu_gun() - deyer).days // 365
    if not 5 <= yas <= 80:
        raise ValueError(_("yaş 5 ilə 80 arasında olmalıdır"))
    return deyer


@qayda("dil")
def _dil(deyer):
    deyer = deyer or ayar.al("merkez.dil", "az")
    if deyer not in DILLER:
        raise ValueError(_("belə dil yoxdur"))
    return deyer


@qayda("pul")
def _pul(deyer):
    return int(deyer if isinstance(deyer, int) else qepik(deyer))


@qayda("musbet")
def _musbet(deyer):
    if deyer <= 0:
        raise ValueError(_("sıfırdan böyük olmalıdır"))
    return deyer


@qayda("usul")
def _usul(deyer):
    if deyer not in ayar.cedvel("odenis_usulleri"):
        raise ValueError(_("belə ödəniş üsulu yoxdur"))
    return deyer


@qayda("yuzluk")
def _yuzluk(deyer):
    try:
        bal = int(deyer)
    except (TypeError, ValueError):
        raise ValueError(_("rəqəm yazılmalıdır")) from None
    if not 0 <= bal <= 100:
        raise ValueError(_("0 ilə 100 arasında olmalıdır"))
    return bal
