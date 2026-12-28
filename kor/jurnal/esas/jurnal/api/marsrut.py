"""Ünvan -> funksiya cədvəli."""

import re
from dataclasses import dataclass, field


@dataclass
class Sorgu:
    metod: str
    yol: str
    parametr: dict = field(default_factory=dict)
    sorgu: dict = field(default_factory=dict)
    govde: dict = field(default_factory=dict)
    kim: object = None


@dataclass
class Cavab:
    melumat: object
    kod: int = 200
    nov: str = "application/json"


class Marsrutlar:
    def __init__(self):
        self._siyahi = []

    def yol(self, metod, numune, icaze=None):
        """'/api/sagird/<int:nomre>' və '/hesabat/<ad>' kimi nümunə qəbul edir."""
        def evez(m):
            return f"(?P<{m[2]}>\\d+)" if m[1] else f"(?P<{m[2]}>[^/]+)"
        ifade = re.compile(re.sub(r"<(int:)?(\w+)>", evez, numune))
        tamlar = set(re.findall(r"<int:(\w+)>", numune))

        def bezek(funksiya):
            self._siyahi.append((metod, ifade, tamlar, icaze, funksiya))
            return funksiya
        return bezek

    def tap(self, metod, yol):
        """(funksiya, icazə, parametrlər); ünvan var, metod yoxdursa — 405."""
        yol = yol.rstrip("/") or "/"
        basqa = False
        for m, ifade, tamlar, icaze, funksiya in self._siyahi:
            uygun = ifade.fullmatch(yol)
            if not uygun:
                continue
            if m != metod:
                basqa = True
                continue
            parametr = {k: int(v) if k in tamlar else v
                        for k, v in uygun.groupdict().items()}
            return funksiya, icaze, parametr
        raise LookupError(405 if basqa else 404)
