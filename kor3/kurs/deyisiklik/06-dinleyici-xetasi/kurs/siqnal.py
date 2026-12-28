"""Hadisələr: hissələr bir-birini birbaşa çağırmır, ad ilə xəbər verir."""
import logging
from operator import itemgetter

log = logging.getLogger(__name__)
_dinleyenler = {}


def dinle(ad, sira=50):
    """`@dinle("odenis.qebul")`. «*» bütün hadisələrdir; kiçik `sira` əvvəl gəlir."""
    def bagla(fn):
        _dinleyenler.setdefault(ad, []).append((sira, fn))
        return fn
    return bagla


def ayir(ad, fn):
    _dinleyenler[ad] = [(sira, f) for sira, f in _dinleyenler.get(ad, []) if f is not fn]


def yay(ad, con, **melumat):
    """Hadisəni dinləyənlərə sıra ilə çatdırır; neçəsinin işlədiyini qaytarır.

    Bir dinləyənin xətası o birilərə və hadisəni yayana mane olmur.
    """
    hadise = dict(melumat, hadise=ad)
    dinleyenler = _dinleyenler.get(ad, []) + _dinleyenler.get("*", [])
    islenen = 0
    for _sira, fn in sorted(dinleyenler, key=itemgetter(0)):
        try:
            fn(con, hadise)
            islenen += 1
        except Exception:
            log.exception("%s: %s alınmadı", ad, fn.__name__)
    return islenen
