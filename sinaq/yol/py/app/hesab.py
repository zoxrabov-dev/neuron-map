"""Nümunə: dövrə, sinif, geri çağırış, generator, async."""
import functools

VERGI = 0.1


def bezek(f):
    @functools.wraps(f)
    def icra(*a, **k):
        return f(*a, **k)
    return icra


def cem(siyahi):
    c = 0
    for x in siyahi:
        c += qiymet(x)
    return c


@bezek
@bezek
def qiymet(x):
    return x['say'] * x['pul']


def say(n):
    for i in range(n):
        yield i


class Sebet:
    def __init__(self):
        self.mal = []

    def elave(self, x):
        self.mal.append(x)
        return self

    @property
    def cemi(self):
        return cem(self.mal)

    @classmethod
    def bos(cls):
        return cls()

    async def gonder(self, yolla):
        await yolla(self.cemi)
        return bitir(self.cemi)

    def hecvaxt(self):
        return 0


def bitir(c):
    return c > 0


def hazirla():
    return [i for i in range(3)]


HAZIR = hazirla()
sirala = lambda s: sorted(s, key=lambda x: -x)
