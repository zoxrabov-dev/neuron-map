"""Hər yerdə lazım olan xırda mətn köməkçiləri."""

_HERFLER = str.maketrans("əıöüğşç", "eiougsc")


def sade(metn):
    """«Üst lövhə» → «ust_lovhe»: kod, sütun adı və axtarış üçün."""
    kicik = metn.replace("İ", "i").replace("I", "ı").lower().translate(_HERFLER)
    return "_".join("".join(h if h.isalnum() else " " for h in kicik).split())


def kod_ver(prefiks, il, nomre):
    return f"{prefiks}-{il}-{nomre:04d}"


def miqdar_yaz(miqdar, vahid=""):
    """0.4 → «0,4», vahidlə «0,4 l»; vergüldən sonra ən çoxu iki rəqəm."""
    metn = f"{miqdar:.2f}".rstrip("0").rstrip(".").replace(".", ",")
    return f"{metn} {vahid}" if vahid else metn


def miqdar_oxu(metn):
    return float(str(metn).replace(" ", "").replace(",", "."))


def cedvel(basliqlar, setirler):
    """Konsol cədvəli: mətn sola, rəqəm sağa düzülür."""
    if not setirler:
        return "(boşdur)"
    reqemdir = [all(isinstance(s[i], (int, float)) for s in setirler) for i in range(len(basliqlar))]
    xanalar = [[str(x) for x in s] for s in [basliqlar, *setirler]]
    enler = [max(len(s[i]) for s in xanalar) for i in range(len(basliqlar))]
    cizgi = "  ".join("-" * en for en in enler)
    metn = []
    for sira, s in enumerate(xanalar):
        hisseler = [x.rjust(en) if r else x.ljust(en) for x, en, r in zip(s, enler, reqemdir)]
        metn.append("  ".join(hisseler).rstrip())
        if sira == 0:
            metn.append(cizgi)
    return "\n".join(metn)
