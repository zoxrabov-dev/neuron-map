"""Əmrlərin özü. Hər funksiya mətn qaytarır."""

import shlex

from jurnal.hesabat import cap, html, reyestr
from jurnal.komekci.metn import cedvel
from jurnal.komekci.pul import pul_yaz
from jurnal.komekci.tarix import ay_adi, tarix_goster
from jurnal.mubadile import arxiv, idxal, ixrac
from jurnal.sabitler import HALLAR
from jurnal.xidmet import davamiyyet, icaze


class EmrXetasi(Exception):
    pass


def emr_sagird_elave(t, s):
    nomre = t.sagirdler.elave(s.ad, s.soyad, s.sinif, s.valideyn, s.elaqe, s.kanal)
    return f"{nomre}: {t.sagirdler.tap(nomre).tam_ad} əlavə olundu"


def emr_sagirdler(t, s):
    siyahi = t.sagirdler.sinif_uzre(s.sinif) if s.sinif else t.sagirdler.hamisi()
    return cedvel(["Nömrə", "Şagird", "Sinif"], [[x.id, x.tam_ad, x.sinif] for x in siyahi])


def emr_qiymet(t, s):
    t.qiymet.yaz(s.sagird, s.fenn, s.bal, nov=s.nov, tarix=s.tarix, muellim=s.muellim)
    return f"yazıldı, ümumi orta {t.orta.umumi(s.sagird)}"


def emr_davamiyyet(t, s):
    h = davamiyyet.qeyd_et(t, s.sagird, s.hal, s.tarix, s.deqiqe)
    if h is None:
        return "dəyişiklik yoxdur"
    metn = f"{tarix_goster(h['tarix'])}: {HALLAR[s.hal]}"
    if h["mebleg"]:
        metn += f", {pul_yaz(h['mebleg'])}"
    return metn


def emr_odenis(t, s):
    mebleg = t.maliyye.odenis(s.sagird, s.mebleg)
    return f"{pul_yaz(mebleg)} qəbul olundu, qalıq {pul_yaz(t.maliyye.qaliq(s.sagird))}"


def emr_qaliq(t, s):
    return pul_yaz(t.maliyye.qaliq(s.sagird))


def _metn(h):
    if not h.setirler:
        return f"{h.basliq}: məlumat yoxdur"
    return f"{h.basliq}\n\n{cedvel(h.sutunlar.values(), h.xanalar())}"


def emr_hesabat(t, s):
    h = reyestr.qur(t, s.nov, sinif=s.sinif, ay=s.ay)
    if s.format == "csv":
        return ixrac.hesabat_csv(h).rstrip("\n")
    if s.format == "html":
        return html.sehife(t, h)
    if s.format == "cap":
        return cap.cap_metni(html.sehife(t, h))
    return _metn(h)


def emr_ixrac(t, s):
    return f"yazıldı: {ixrac.fayla(t, s.nov, s.sinif, s.ay).name}"


def emr_idxal(t, s):
    n = idxal.fayldan(t, s.nov, s.fayl, s.muellim)
    setirler = [f"{n.ugurlu} sətir yazıldı"]
    setirler += [f"  sətir {nomre}: {sebeb}" for nomre, sebeb in n.xetalar]
    return "\n".join(setirler)


def emr_arxiv(t, s):
    fayllar = arxiv.siyahi(t, s.sinif)
    if not fayllar:
        return "arxiv boşdur"
    return cedvel(["Fayl", "Sinif", "Ay"],
                  [[f["fayl"], f["sinif"], ay_adi(f["ay"])] for f in fayllar])


def emr_xulase(t, s):
    return f"xülasə: {t.orta.xulase_yaz()} sətir"


def emr_borc_xatirlat(t, s):
    return f"xatırlatma: {t.bildiris.borc_xatirlat()}"


def emr_bildiris_gonder(t, s):
    return f"göndərildi: {t.bildiris.gonder()}"


def emr_ay_bagla(t, s):
    yekun = t.maliyye.ay_bagla(s.ay)
    bonuslu = sum(1 for m in yekun.values() if m > 0)
    return f"{ay_adi(s.ay)} bağlandı: {len(yekun)} şagird, bonus {bonuslu}"


def emr_heftelik(t, s):
    """Tərkibi ayarda: direktor.heftelik — hesabat adlarının siyahısı."""
    hisseler = [_metn(reyestr.qur(t, ad)) for ad in t.ayar.al("direktor.heftelik")]
    return "\n\n".join(hisseler)


def emr_gece(t, s):
    """gece.isler-dəki əmrləri sıra ilə işlədir; biri alınmasa, qalanı davam edir."""
    from jurnal.emr.esas import icra
    cixis = []
    for is_ in t.ayar.al("gece.isler"):
        try:
            cixis.append(f"{is_} -> {icra(t, shlex.split(is_))}")
        except (EmrXetasi, ValueError, LookupError) as x:
            cixis.append(f"{is_} -> XƏTA: {x}")
    return "\n".join(cixis)


def emr_istifadeci(t, s):
    acar = icaze.istifadeci_yarat(t, s.ad, s.rol, s.sagird)
    return f"{s.ad} ({s.rol}) üçün açar: {acar}"


def emr_server(t, s):
    from jurnal.api.islemler import isle
    isle(t, port=s.port)
    return "server dayandı"
