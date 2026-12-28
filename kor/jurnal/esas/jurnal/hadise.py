"""Sadə hadisə şini: xidmətlər bir-birini birbaşa çağırmır."""

from collections import deque


def _uygun(numune, ad):
    if numune == "*" or numune == ad:
        return True
    return numune.endswith(".*") and ad.startswith(numune[:-1])


class Sin:
    def __init__(self):
        self._dinleyiciler = []
        self.son = deque(maxlen=50)

    def qos(self, numune, funksiya):
        self._dinleyiciler.append((numune, funksiya))
        return funksiya

    def ayir(self, funksiya):
        self._dinleyiciler = [d for d in self._dinleyiciler if d[1] is not funksiya]

    def dinle(self, numune):
        def bezek(funksiya):
            return self.qos(numune, funksiya)
        return bezek

    def yay(self, ad, **melumat):
        """Dinləyiciləri qoşulma sırası ilə çağırır, məlumatı geri verir."""
        melumat["hadise"] = ad
        self.son.append(ad)
        for numune, funksiya in list(self._dinleyiciler):
            if _uygun(numune, ad):
                funksiya(melumat)
        return melumat
