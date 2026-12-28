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

    def ayril(self, ad, funk):
        """Dinləyicini çıxarır; qoşulmayıbsa, heç nə olmur."""
        qalan = [f for f in self._dinleyiciler.get(ad, []) if f != funk]
        self._dinleyiciler[ad] = qalan

    def yay(self, ad, **yuk):
        """Dinləyiciləri qoşulma sırası ilə çağırır, saylarını qaytarır.

        Siyahı əvvəldən götürülür: dinləyici iş vaxtı özünü çıxara bilər.
        """
        siyahi = tuple(self._dinleyiciler.get(ad, ()))
        for funk in siyahi:
            funk(**yuk)
        return len(siyahi)
