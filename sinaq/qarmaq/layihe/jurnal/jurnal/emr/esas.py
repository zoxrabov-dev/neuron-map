"""Əmr sətri: python -m jurnal.emr.esas <əmr> [seçimlər]"""

import argparse
import sys

from jurnal import tetbiq
from jurnal.ayar import AyarXetasi
from jurnal.emr import emrler
from jurnal.sabitler import HALLAR, QIYMET_NOVLERI


class _Parser(argparse.ArgumentParser):
    def error(self, message):
        raise emrler.EmrXetasi(message)


def _qiymet(p):
    p.add_argument("--sagird", type=int, required=True)
    p.add_argument("--fenn", required=True)
    p.add_argument("--bal", type=int, required=True)
    p.add_argument("--nov", choices=QIYMET_NOVLERI, default="cari")
    p.add_argument("--tarix")
    p.add_argument("--muellim", default="")


def _davamiyyet(p):
    p.add_argument("--sagird", type=int, required=True)
    p.add_argument("--hal", choices=HALLAR, required=True)
    p.add_argument("--deqiqe", type=int, default=0)
    p.add_argument("--tarix")


def _sagird_elave(p):
    p.add_argument("--ad", required=True)
    p.add_argument("--soyad", required=True)
    p.add_argument("--sinif", required=True)
    p.add_argument("--valideyn", default="")
    p.add_argument("--elaqe", default="")
    p.add_argument("--kanal", choices=("qovluq", "sms", "yox"))


def _hesabat(p):
    p.add_argument("--nov", required=True)
    p.add_argument("--sinif")
    p.add_argument("--ay")
    p.add_argument("--format", choices=("metn", "csv", "html", "cap"), default="metn")


def _ixrac(p):
    p.add_argument("--nov", default="qiymet")
    p.add_argument("--sinif", required=True)
    p.add_argument("--ay", required=True)


def _idxal(p):
    p.add_argument("--nov", default="qiymet")
    p.add_argument("--muellim", default="")
    p.add_argument("fayl")


def _odenis(p):
    p.add_argument("--sagird", type=int, required=True)
    p.add_argument("--mebleg", required=True, help="məsələn 12,50 və ya tam")


def _istifadeci(p):
    p.add_argument("--ad", required=True)
    p.add_argument("--rol", required=True)
    p.add_argument("--sagird", type=int)


EMRLER = {
    "sagird-elave": ("yeni şagird", _sagird_elave),
    "sagirdler": ("sinif siyahısı", lambda p: p.add_argument("--sinif")),
    "qiymet": ("qiymət yaz", _qiymet),
    "davamiyyet": ("bir günün davamiyyəti", _davamiyyet),
    "odenis": ("ödəniş qəbul et", _odenis),
    "qaliq": ("hesabın qalığı", lambda p: p.add_argument("--sagird", type=int, required=True)),
    "hesabat": ("hesabat göstər", _hesabat),
    "ixrac": ("CSV fayla yaz", _ixrac),
    "idxal": ("CSV fayldan oxu", _idxal),
    "arxiv": ("ixrac faylları", lambda p: p.add_argument("--sinif")),
    "xulase": ("orta balların xülasəsini təzələ", None),
    "borc-xatirlat": ("borcu olanlara bildiriş hazırla", None),
    "bildiris-gonder": ("növbədəki bildirişləri göndər", None),
    "ay-bagla": ("ayı bağla", lambda p: p.add_argument("ay")),
    "heftelik": ("direktor üçün həftəlik xülasə", None),
    "gece": ("gecə işləri", None),
    "istifadeci": ("istifadəçi yarat", _istifadeci),
    "server": ("API serveri", lambda p: p.add_argument("--port", type=int, default=8080)),
}


def parser_qur():
    p = _Parser(prog="jurnal", description="Məktəb jurnalı")
    p.add_argument("--baza", default="jurnal.db")
    p.add_argument("--ayar")
    alt = p.add_subparsers(dest="emr", required=True)
    for ad, (izah, secimler) in EMRLER.items():
        emr = alt.add_parser(ad, help=izah)
        if secimler:
            secimler(emr)
    return p


def icra(t, argv):
    """Bir əmri hazır tətbiqdə işlədir və cavab mətnini qaytarır."""
    return _isle(t, parser_qur().parse_args(argv))


def _isle(t, secim):
    funksiya = getattr(emrler, "emr_" + secim.emr.replace("-", "_"))
    return funksiya(t, secim)


def basla(argv, cixis=None):
    cixis = cixis or sys.stdout
    try:
        secim = parser_qur().parse_args(argv)
        t = tetbiq.qur(secim.ayar, secim.baza)
    except (emrler.EmrXetasi, AyarXetasi) as x:
        print(f"xəta: {x}", file=cixis)
        return 2
    try:
        print(_isle(t, secim), file=cixis)
        return 0
    except (ValueError, LookupError, OSError) as x:
        print(f"xəta: {x}", file=cixis)
        return 1
    finally:
        t.bagla()


if __name__ == "__main__":
    sys.exit(basla(sys.argv[1:]))
