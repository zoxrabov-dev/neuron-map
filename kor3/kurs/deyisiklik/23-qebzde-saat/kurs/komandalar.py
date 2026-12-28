"""İstifadəçi əmrləri: parametrləri alır, işi hissələrə verir, qısa mətn qaytarır."""
from datetime import date

from . import ayar, baza, bildiris, isler, jurnal, maliyye
from .cixis import fayl_adi, kocurme, saxla, sehifeler, son_hesabat
from .emr import emr, komek
from .maliyye import borc, maas
from .maliyye import odenis as odenis_isi
from .ortaq.pul import Pul, pul_yaz
from .ortaq.tarix import ay_acari, bu_gun, indi, yaz
from .tedris import CIXIB, DONDURULUB, cedvel, davamiyyet, imtahan, sertifikat
from .tedris import qrup as qrup_isi


@emr("komek")
def komek_goster(con):
    """Əmrlərin siyahısı."""
    return komek()


@emr("muellim-elave")
def muellim_elave(con, ad, saat_qiymeti: Pul, ise_baslama: date = None):
    """Müəllim yazır."""
    return f"№{qrup_isi.muellim_elave(con, ad, saat_qiymeti, ise_baslama)}"


@emr("qrup-yarat")
def qrup_yarat(con, kod, fenn, muellim: int, otaq, ayliq: Pul, bas: date, son: date):
    """Qrup açır."""
    qrup_isi.qrup_yarat(con, kod, fenn, muellim, otaq, ayliq, bas, son)
    return f"{kod}: {yaz(bas)} – {yaz(son)}, ayda {pul_yaz(ayliq)}"


@emr("cedvel-qur")
def cedvel_qur(con, qrup, saatlar):
    """Həftəlik saatları yazır və dərsləri yaradır."""
    cedvel.qur(con, qrup, saatlar)
    return f"{cedvel.dersler_yarat(con, qrup)} dərs yazıldı"


@emr("telebe-elave")
def telebe_elave(con, qrup, ad, telefon, dogum="", dil="", endirim=""):
    """Qrupa tələbə yazır."""
    nomre = qrup_isi.telebe_elave(con, qrup, ad=ad, telefon=telefon, dogum=dogum, dil=dil, endirim=endirim)
    telebe = qrup_isi.telebe_tap(con, nomre)
    return f"№{nomre} {telebe['ad']}, {telebe['telefon']}"


@emr("telebe-axtar")
def telebe_axtar(con, soz):
    """Ad və ya telefonla axtarır."""
    tapilan = qrup_isi.axtar(con, soz)
    return "\n".join(f"№{t['id']} {t['ad']}, {t['telefon']} ({t['qrup']}, {t['hal']})" for t in tapilan) or "Tapılmadı"


@emr("telebe-kocur")
def telebe_kocur(con, telebe: int, qrup):
    """Başqa qrupa keçirir."""
    qrup_isi.telebe_kocur(con, telebe, qrup)


@emr("telebe-dondur")
def telebe_dondur(con, telebe: int):
    """Dərsə ara verir, gələcək ödənişlər silinir."""
    qrup_isi.hal_deyis(con, telebe, DONDURULUB)


@emr("telebe-cixar")
def telebe_cixar(con, telebe: int):
    """Kursdan çıxan tələbə."""
    qrup_isi.hal_deyis(con, telebe, CIXIB)


@emr("ders-kecdi")
def ders_kecdi(con, ders: int, isareler="", evez: int = None):
    """Dərsi bağlayır, istəsə davamiyyəti də yazır."""
    if isareler:
        davamiyyet.vereq_doldur(con, ders, isareler)
    cedvel.ders_kecdi(con, ders, evez)


@emr("ders-legv")
def ders_legv(con, ders: int):
    """Dərsi ləğv edir, əvəzini kursun sonuna qoyur."""
    return f"Əvəzi: {yaz(cedvel.ders_legv(con, ders))}"


@emr("odenis")
def odenis(con, telebe: int, mebleg: Pul, usul="negd"):
    """Ödəniş qəbul edir."""
    qebz = odenis_isi.qebul_et(con, telebe, mebleg, usul)
    return f"{qebz}, qalan borc {pul_yaz(borc.qaliq(con, telebe))}"


@emr("qebz")
def qebz_goster(con, nomre):
    """Qəbzi saatı ilə göstərir."""
    return odenis_isi.qebz_metni(con, nomre)


@emr("odenis-geri")
def odenis_geri(con, qebz):
    """Qəbzi ləğv edir."""
    odenis_isi.geri_qaytar(con, qebz)


@emr("borclar")
def borclar(con, gun: date = None):
    """Borcluların qısa siyahısı."""
    siyahi = borc.borclular(con, gun)
    if not siyahi:
        return "Borclu yoxdur"
    return "\n".join(f"{b['ad']} ({b['qrup']}): {pul_yaz(b['borc'])}, {b['gecikme']} gün" for b in siyahi)


@emr("borc-hesabat")
def borc_hesabat(con, gun: date = None):
    """Borclular səhifəsini yazır."""
    return saxla(fayl_adi("borc", gun), sehifeler.borc_sehifesi(con, gun)).name


@emr("kassa-hesabat")
def kassa_hesabat(con, gun: date = None):
    """Günün kassa səhifəsini yazır."""
    return saxla(fayl_adi("kassa", gun), sehifeler.kassa_sehifesi(con, gun)).name


@emr("cedvel-hesabat")
def cedvel_hesabat(con, gun: date = None):
    """Həftənin cədvəlini yazır."""
    return saxla(fayl_adi("cedvel", gun), sehifeler.cedvel_sehifesi(con, gun)).name


@emr("jurnal-vereqi")
def jurnal_vereqi(con, qrup, ay=""):
    """Qrupun davamiyyət vərəqini çap üçün hazırlayır."""
    ay = ay or ay_acari(bu_gun())
    return saxla(f"jurnal-{qrup}-{ay}.html", sehifeler.jurnal_sehifesi(con, qrup, ay)).name


@emr("maas")
def maas_hesabla(con, ay):
    """Müəllimlərin aylıq maaşı."""
    saxla(f"maas-{ay}.html", sehifeler.maas_sehifesi(con, ay))
    return "\n".join(f"{s['ad']}: {pul_yaz(s['net'])}" for s in maas.vereq(con, ay)) or "Dərs keçirilməyib"


@emr("fond-bol")
def fond_bol(con, ay, mebleg: Pul):
    """Mükafat fondunu müəllimlər arasında saatlara görə bölür."""
    return "\n".join(f"{ad}: {pul_yaz(hisse)}" for ad, hisse in maas.fond_bol(con, ay, mebleg).items())


@emr("bal")
def bal(con, telebe: int, nov, bal: int):
    """İmtahan balı yazır."""
    imtahan.bal_yaz(con, telebe, nov, bal)
    return f"Orta: {imtahan.orta(con, telebe)}"


@emr("sertifikat")
def sertifikat_ver(con, telebe: int):
    """Sertifikat verir."""
    return sertifikat.ver(con, telebe)


@emr("sertifikat-yoxla")
def sertifikat_yoxla(con, nomre):
    """Nömrə ilə sertifikatı yoxlayır."""
    return sertifikat.yoxla_nomre(con, nomre) or "Belə sertifikat verilməyib"


def _kocuren(nov, istiqamet):
    fn = getattr(kocurme, f"{nov}_{istiqamet}", None)
    if fn is None:
        raise ValueError(f"bu növ {istiqamet} yoxdur: {nov}")
    return fn


@emr("ixrac")
def ixrac(con, nov, acar, fayl):
    """CSV yazır; nov: telebe və netice (açar — qrup), odenis (açar — ay)."""
    return f"{_kocuren(nov, 'ixrac')(con, fayl, acar)} sətir"


@emr("bal-idxal")
def bal_idxal(con, nov, fayl):
    """İmtahan ballarını CSV-dən oxuyur."""
    kocurme.bal_idxal(con, fayl, nov)


@emr("idxal")
def idxal(con, nov, fayl):
    """CSV-dən oxuyur; nov: telebe, odenis."""
    netice = _kocuren(nov, "idxal")(con, fayl)
    return "\n".join([f"Yazıldı: {netice['yazildi']}", *(f"{n}-ci sətir: {x}" for n, x in netice["xetalar"])])


@emr("dovr-bagla")
def dovr_bagla(con, ay):
    """Bitmiş ayı mühasibat üçün bağlayır."""
    maliyye.dovr_bagla(con, ay)
    return f"Gəlir: {pul_yaz(odenis_isi.ay_geliri(con, ay)['cemi'])}"


@emr("xatirlat")
def xatirlat(con):
    """Borclulara SMS-i saatını gözləmədən göndərir."""
    return f"{isler.borc_xatirlat(con, bu_gun())} SMS növbədədir"


@emr("sms-novbesi")
def sms_novbesi(con):
    """Göndərilməyi gözləyən SMS-lər."""
    return "\n".join(f"{s['telefon']}: {s['metn']}" for s in bildiris.novbe(con)) or "Növbə boşdur"


@emr("mektub")
def mektub(con, telebe: int):
    """Valideynə aylıq məktubu fayla yazır."""
    return saxla(f"mektub-{telebe}.html", sehifeler.mektub(con, telebe)).name


@emr("isler")
def isler_goster(con):
    """Vaxtı çatmış gündəlik işləri görür."""
    return "\n".join(f"{ad}: {netice}" for ad, netice in isler.islet(con, indi()).items())


@emr("jurnal")
def jurnal_goster(con, say: int = 10):
    """Son hadisələr."""
    return "\n".join(jurnal.son(con, say))


@emr("veziyyet")
def veziyyet(con):
    """Mərkəzin bir baxışda halı."""
    aktiv = baza.tek(con, "SELECT COUNT(*) FROM telebe WHERE hal = 'aktiv'")
    son = son_hesabat("borc")
    return "\n".join([
        ayar.al("merkez.ad"),
        f"Aktiv tələbə: {aktiv}",
        f"Bu ayın gəliri: {pul_yaz(odenis_isi.ay_geliri(con, ay_acari(bu_gun()))['cemi'])}",
        f"Son borc hesabatı: {son.name if son else 'yoxdur'}",
    ])


@emr("yedek")
def yedek(con, fayl):
    """Bazanın nüsxəsini JSON faylına yazır."""
    return f"{baza.yedek(con, fayl)} sətir"


@emr("berpa")
def berpa(con, fayl):
    """Nüsxədən bərpa edir."""
    return f"{baza.berpa(con, fayl)} sətir"
