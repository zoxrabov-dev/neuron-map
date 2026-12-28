"""Hadisə şini: hissələr bir-birini tanımadan xəbərləşir."""
import logging

jurnal = logging.getLogger(__name__)


class Sin:
    def __init__(self):
        self._dinleyiciler = {}

    def abune(self, ad, funk=None):
        """sin.abune("anbar.azaldi", f) və ya @sin.abune("anbar.azaldi")."""
        if funk is None:
            return lambda f: self.abune(ad, f)
        self._dinleyiciler.setdefault(ad, []).append(funk)
        return funk

    def yay(self, ad, **yuk):
        """Dinləyiciləri qoşulma sırası ilə çağırır, işləyənlərin sayını qaytarır.

        Biri xəta versə, jurnala yazılır, qalanları yenə çağırılır.
        """
        islenen = 0
        for funk in self._dinleyiciler.get(ad, []):
            try:
                funk(**yuk)
            except Exception:
                jurnal.exception("«%s»: %s alınmadı", ad, funk.__qualname__)
            else:
                islenen += 1
        return islenen
