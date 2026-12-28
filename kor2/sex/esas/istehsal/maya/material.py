"""Birbaşa xərclər: xammal, geri qayıdan qırıntı, əmək haqqı."""
from ..novbe import gece_payi
from ..ortaq.pul import faiz, pul_oxu
from . import qayda


@qayda("xammal", "Xammal")
def xammal(h):
    """İşə çıxarılıbsa, faktiki dəyər; yoxsa anbardakı orta qiymətlə proqnoz."""
    faktiki = h.sifaris.qeyd.get("xammal_deyeri")
    if faktiki is not None:
        return faktiki
    teleb = h.sex.plan.teleb(h.sifaris.mehsul_kod, h.sifaris.say)
    return sum(round(miqdar * h.sex.anbar.orta_qiymet(kod)) for kod, miqdar in teleb.items())


@qayda("qirinti", "Qayıdan qırıntı")
def qirinti(h):
    return -h.sifaris.qeyd.get("qirinti_geri", 0)


@qayda("emek", "Əmək haqqı")
def emek(h):
    """Gecə növbəsinə düşən hissəyə əlavə hesablanır."""
    ayar = h.sex.ayar
    deq = h.sex.resept.emek_deq(h.sifaris.mehsul_kod) * h.sifaris.say
    esas = round(deq * pul_oxu(ayar.al("maya.emek_saat")) / 60)
    return esas + faiz(round(esas * gece_payi(ayar)), ayar.al("maya.gece_elave"))
