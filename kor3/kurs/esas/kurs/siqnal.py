"""Hadisələr: hissələr bir-birini birbaşa çağırmır, ad ilə xəbər verir."""
from operator import itemgetter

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
    """Hadisəni dinləyənlərə sıra ilə çatdırır; neçə dinləyən olduğunu qaytarır."""
    hadise = dict(melumat, hadise=ad)
    dinleyenler = _dinleyenler.get(ad, []) + _dinleyenler.get("*", [])
    for _sira, fn in sorted(dinleyenler, key=itemgetter(0)):
        fn(con, hadise)
    return len(dinleyenler)
