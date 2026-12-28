"""İmtahan balları: çəkili orta, qiymət, qrupda yer."""
from decimal import ROUND_HALF_UP, Decimal
from operator import itemgetter

from .. import ayar
from ..baza import elave, hamisi
from ..ortaq import qrupla
from ..ortaq.tarix import bu_gun
from ..tercume import _
from ..yoxlama import qayda, yoxla
from .qrup import telebeler

# növ → yekunda çəkisi, faizlə
NOVLER = {"serbest": 20, "araliq": 30, "yekun": 50}


@qayda("imtahan_novu")
def _nov(deyer):
    if deyer not in NOVLER:
        raise ValueError(_("belə imtahan növü yoxdur"))
    return deyer


def bal_yaz(con, telebe_id, nov, bal, gun=None):
    temiz = yoxla("bal", {"nov": nov, "bal": bal})
    return elave(con, "imtahan", telebe_id=telebe_id, gun=gun or bu_gun(), **temiz)


def orta(con, telebe_id):
    """Hər növün öz ortası çəkisinə vurulur; verilməyən növ hesaba girmir."""
    ballar = qrupla(
        hamisi(con, "SELECT nov, bal FROM imtahan WHERE telebe_id = ?", telebe_id),
        itemgetter("nov"),
    )
    if not ballar:
        return None
    cem = sum(
        NOVLER[nov] * Decimal(sum(b["bal"] for b in siyahi)) / len(siyahi)
        for nov, siyahi in ballar.items()
    )
    return (cem / sum(NOVLER[nov] for nov in ballar)).quantize(Decimal("0.1"), ROUND_HALF_UP)


def qiymet(bal):
    for hedd, herf in ayar.cedvel("qiymet_sxemi"):
        if bal >= hedd:
            return herf
    return "F"


def netice(con, telebe_id):
    """Yekun: orta, hərf, keçib-keçməməsi və bunun sözlə yazılışı."""
    bal = orta(con, telebe_id)
    if bal is None:
        return {"orta": None, "qiymet": "-", "kecdi": False, "soz": "İmtahan verməyib"}
    kecdi = bal >= ayar.eded("imtahan.kecid_bali")
    return {"orta": bal, "qiymet": qiymet(bal), "kecdi": kecdi, "soz": "Keçdi" if kecdi else "Kəsildi"}


def siralama(con, qrup_kod):
    """Qrupda yerlər: eyni bal — eyni yer, sonrakı yer ötürülür (1, 2, 2, 4)."""
    ballar = [(orta(con, t["id"]), t) for t in telebeler(con, qrup_kod)]
    verenler = sorted(((b, t) for b, t in ballar if b is not None), key=lambda c: (-c[0], c[1]["axtaris"]))
    setirler = []
    for n, (bal, telebe) in enumerate(verenler, 1):
        eyni = setirler and setirler[-1]["orta"] == bal
        setirler.append({"yer": setirler[-1]["yer"] if eyni else n, "ad": telebe["ad"], "orta": bal})
    return setirler
