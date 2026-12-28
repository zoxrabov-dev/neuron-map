"""Hadisə şini: hissələr bir-birini tanımadan xəbərləşir."""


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
        """Dinləyiciləri qoşulma sırası ilə çağırır, saylarını qaytarır."""
        siyahi = self._dinleyiciler.get(ad, [])
        for funk in siyahi:
            funk(**yuk)
        return len(siyahi)
