"""Əmr sətri: python -m istehsal.emrler <əmr> …"""
import argparse
import shlex
import sys
from collections import namedtuple
from datetime import date

from . import VERSIYA, ac, csv_is, keyfiyyet, maya, novbe, qirinti
from .axin import KECIDLER
from .baza import sifaris as sifaris_baza
from .model import SexXetasi
from .ortaq import cedvel, miqdar_oxu, miqdar_yaz
from .ortaq.vaxt import muddet_yaz, tarix_oxu, tarix_yaz
from .ortaq.pul import pul_oxu, pul_yaz
from .resept import metnden

Emr = namedtuple("Emr", "funk komek arqumentler")
EMRLER = {}


def emr(ad, komek, *arqumentler):
    """Funksiyanı əmr kimi qeydiyyata alır: funk(sex, args, cixis) → çıxış kodu."""

    def bezek(funk):
        EMRLER[ad] = Emr(funk, komek, arqumentler)
        return funk

    return bezek


def arq(*adlar, **secim):
    return adlar, secim


@emr("anbar", "xammal qalığı", arq("--az", action="store_true", help="yalnız minimumdan aşağı düşənlər"))
def anbar_emri(sex, args, cixis):
    if args.az:
        setirler = [[x.kod, miqdar_yaz(q, x.vahid), miqdar_yaz(x.minimum)] for x, q in sex.anbar.az_qalanlar()]
        cixis(cedvel(["Kod", "Qalıq", "Minimum"], setirler))
        return
    ayrilan = sex.anbar.ayrilanlar()
    setirler = [[kod, miqdar_yaz(q), miqdar_yaz(ayrilan.get(kod, 0))] for kod, q in sex.anbar.qaliqlar().items()]
    cixis(cedvel(["Kod", "Qalıq", "Ayrılan"], setirler))


@emr(
    "medaxil",
    "anbara xammal qəbulu",
    arq("kod"),
    arq("miqdar", type=miqdar_oxu),
    arq("--qiymet", type=pul_oxu, help="vahidin qiyməti, manat"),
)
def medaxil_emri(sex, args, cixis):
    sex.anbar.medaxil(args.kod, args.miqdar, args.qiymet, args.gun)
    x = sex.anbar.xammal(args.kod)
    cixis(f"{x.ad}: qalıq {miqdar_yaz(sex.anbar.qaliq(x.kod), x.vahid)}")


@emr("hereket", "xammalın son giriş və çıxışları", arq("kod"), arq("--son", type=int, default=20))
def hereket_emri(sex, args, cixis):
    vahid = sex.anbar.xammal(args.kod).vahid
    setirler = []
    for s in sex.anbar.hereketler(args.kod, args.son):
        gun = tarix_yaz(tarix_oxu(s["tarix"]))
        miqdar = miqdar_yaz(s["miqdar"], vahid)
        setirler.append([gun, s["nov"], miqdar, pul_yaz(s["mebleg"]), s["sifaris_kod"] or "—"])
    cixis(cedvel(["Tarix", "Növ", "Miqdar", "Məbləğ", "Sifariş"], setirler))


@emr(
    "resept",
    "məhsulun reseptini göstərir, mətn verilsə dəyişir",
    arq("mehsul"),
    arq("metn", nargs="?", help="məsələn: «ayaq x4 + ust_lovhe + lak 0,4»"),
)
def resept_emri(sex, args, cixis):
    if args.metn:
        sex.resept.yaz(args.mehsul, metnden(args.metn))
    hisseler = sex.resept.oxu(args.mehsul)
    cixis(cedvel(["Hissə", "Miqdar"], [[kod, miqdar_yaz(miqdar)] for kod, miqdar in hisseler.items()]))
    cixis(f"əmək: {muddet_yaz(sex.resept.emek_deq(args.mehsul))}")


@emr(
    "sifaris",
    "yeni sifariş açır",
    arq("mehsul"),
    arq("say", type=int),
    arq("son_tarix", type=tarix_oxu),
    arq("--musteri", default=""),
    arq("--oncelik", type=int, default=3, choices=range(1, 6), help="1 — təcili"),
)
def sifaris_emri(sex, args, cixis):
    s = sex.axin.yeni(args.mehsul, args.say, args.son_tarix, args.musteri, args.oncelik, args.gun)
    cixis(f"açıldı: {s.kod}")


@emr(
    "sifarisler",
    "sifarişlərin siyahısı",
    arq("--veziyyet", choices=list(KECIDLER)),
    arq("--musteri", help="yalnız bu müştərinin sifarişləri"),
)
def sifarisler_emri(sex, args, cixis):
    setirler = [
        [s.kod, s.musteri, s.mehsul_kod, s.say, tarix_yaz(s.son_tarix), s.veziyyet]
        for s in sifaris_baza.siyahi(sex.conn, args.veziyyet or (), args.musteri)
    ]
    cixis(cedvel(["Kod", "Müştəri", "Məhsul", "Say", "Son tarix", "Vəziyyət"], setirler))


@emr("kec", "sifarişi növbəti vəziyyətə keçirir", arq("kod"), arq("veziyyet", choices=list(KECIDLER)))
def kec_emri(sex, args, cixis):
    s = sex.axin.kec(args.kod, args.veziyyet, args.gun)
    cixis(f"{s.kod}: {s.veziyyet}")


@emr("plan", "işlərin növbələrə bölgüsü")
def plan_emri(sex, args, cixis):
    setirler = [[tarix_yaz(p.gun), p.novbe, p.sifaris_kod, p.deqiqe] for p in sex.plan.cedvel(args.gun)]
    cixis(cedvel(["Gün", "Növbə", "Sifariş", "Dəqiqə"], setirler))
    for kod, gun in sex.plan.gecikenler(args.gun).items():
        cixis(f"gecikir: {kod}, bitir {tarix_yaz(gun)}")


@emr("alis", "alınmalı xammal")
def alis_emri(sex, args, cixis):
    siyahi = sex.plan.alis_siyahisi()
    setirler = [[a.ad, miqdar_yaz(a.miqdar, a.vahid), pul_yaz(a.mebleg)] for a in siyahi]
    cixis(cedvel(["Xammal", "Miqdar", "Məbləğ"], setirler))
    cixis(f"cəmi: {pul_yaz(sum(a.mebleg for a in siyahi))}")


@emr("maya", "sifarişin maya hesabı", arq("kod"))
def maya_emri(sex, args, cixis):
    hesab = maya.hesabla(sex, args.kod)
    cixis(cedvel(["Xərc", "Məbləğ"], [[s.basliq, pul_yaz(s.mebleg)] for s in hesab.setirler]))
    cixis(f"cəmi: {pul_yaz(hesab.cemi)}, bir ədədi: {pul_yaz(hesab.bir_ededi)}")


@emr("novbe", "həftənin növbə cədvəli")
def novbe_emri(sex, args, cixis):
    setirler = [[tarix_yaz(g), ad, saat, b] for g, ad, saat, b in novbe.hefte_cedveli(args.gun, sex.ayar)]
    cixis(cedvel(["Gün", "Növbə", "Saat", "Briqada"], setirler))


@emr(
    "qirinti",
    "sifarişdən qalan qırıntını yazır",
    arq("sifaris"),
    arq("xammal"),
    arq("miqdar", type=miqdar_oxu),
    arq("--yararli", action="store_true", help="anbara qaytarılır"),
)
def qirinti_emri(sex, args, cixis):
    itki = qirinti.yaz(sex, args.sifaris, args.xammal, args.miqdar, args.gun, args.yararli)
    cixis(f"itki: {pul_yaz(itki)}")


@emr("qirinti-ay", "ayın qırıntı hesabı")
def qirinti_ay_emri(sex, args, cixis):
    il, ay = args.gun.year, args.gun.month
    setirler = [
        [s["kod"], miqdar_yaz(s["miqdar"]), pul_yaz(s["itki"]), "" if s["faiz"] is None else f"{s['faiz']} %"]
        for s in qirinti.ayliq(sex, il, ay)
    ]
    cixis(cedvel(["Xammal", "Miqdar", "İtki", "Çıxan maldan"], setirler))
    artiq = qirinti.normadan_artiq(sex, il, ay)
    if artiq:
        cixis(f"normadan çox: {', '.join(artiq)}")


@emr("zay", "məhsullar üzrə zay faizi")
def zay_emri(sex, args, cixis):
    setirler = [[m.ad, f"{keyfiyyet.zay_faizi(sex, m.kod)} %"] for m in sex.resept.mehsullar()]
    cixis(cedvel(["Məhsul", "Zay"], setirler))


@emr("idxal", "CSV faylından yükləyir", arq("nov", choices=list(csv_is.IDXAL)), arq("fayl"))
def idxal_emri(sex, args, cixis):
    cixis(f"yükləndi: {csv_is.idxal(sex, args.nov, args.fayl)} sətir")


@emr("ixrac", "CSV faylına yazır", arq("nov", choices=list(csv_is.IXRAC)), arq("--fayl"))
def ixrac_emri(sex, args, cixis):
    hesabat = sex.hesabat
    yol = args.fayl or sex.ayar.yol("hesabat.qovluq") / hesabat.fayl_adi(args.nov, args.gun, "csv")
    cixis(f"yazıldı: {csv_is.ixrac(sex, args.nov, yol).name}")


@emr(
    "hesabat",
    "gündəlik hesabat və ya sifariş vərəqi",
    arq("nov", choices=["gunluk", "sifaris"]),
    arq("--kod", help="vərəqi çıxarılan sifariş"),
    arq("--fayla", action="store_true", help="ekrana yox, hesabat qovluğuna yazır"),
)
def hesabat_emri(sex, args, cixis):
    if args.nov == "gunluk":
        ad, metn, uzanti = "gunluk", sex.hesabat.gunluk(args.gun), "txt"
    elif args.kod:
        ad, metn, uzanti = args.kod, sex.hesabat.sifaris_vereqi(args.kod), "html"
    else:
        raise SexXetasi("sifariş vərəqi üçün --kod lazımdır")
    if args.fayla:
        cixis(f"yazıldı: {sex.hesabat.yaz(ad, args.gun, metn, uzanti).name}")
    else:
        cixis(metn)


@emr("gun-sonu", "günün sonunda görülən işlər (ayarda: gun_sonu.emrler)")
def gun_sonu(sex, args, cixis):
    ugursuz = []
    for setir in sex.ayar.al("gun_sonu.emrler"):
        cixis(f"» {setir}")
        if main(["--gun", tarix_yaz(args.gun), *shlex.split(setir)], sex=sex, cixis=cixis):
            ugursuz.append(setir)
    if ugursuz:
        cixis(f"alınmadı: {', '.join(ugursuz)}")
        return 1


@emr("server", "panel və API", arq("--port", type=int))
def server_emri(sex, args, cixis):
    from .server import server_qur

    server = server_qur(sex, port=args.port)
    cixis("panel: http://{}:{}/".format(*server.server_address))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


def _ayirici():
    p = argparse.ArgumentParser(prog="istehsal", description="Mebel sexi: anbar, plan, maya")
    p.add_argument("--versiya", action="version", version=VERSIYA)
    p.add_argument("--ayar", help="ayar faylı (susmaya: ayar.toml)")
    p.add_argument("--gun", type=tarix_oxu, default=date.today(), help="iş günü (susmaya: bu gün)")
    alt = p.add_subparsers(dest="emr", required=True, metavar="əmr")
    for ad, e in EMRLER.items():
        ap = alt.add_parser(ad, help=e.komek)
        for adlar, secim in e.arqumentler:
            ap.add_argument(*adlar, **secim)
    return p


def main(argv=None, sex=None, cixis=print):
    """Sex verilibsə, onunla işləyir (gün sonu, testlər); yoxsa özü açıb bağlayır."""
    args = _ayirici().parse_args(argv)
    aciq = sex or ac(args.ayar)
    try:
        return EMRLER[args.emr].funk(aciq, args, cixis) or 0
    except (SexXetasi, ValueError) as e:
        cixis(f"xəta: {e}")
        return 1
    finally:
        if sex is None:
            aciq.bagla()


if __name__ == "__main__":
    sys.exit(main())
