"""Planlama: nə qədər xammal lazımdır, nə almaq, hansı iş hansı növbəyə düşür."""
import math

from . import novbe
from .axin import ISTEHSALDA, PLANLANDI, QARALAMA
from .baza import sifaris as sifaris_baza
from .baza.anbar import KICIK
from .model import AlisSetri, PlanSetri, SexXetasi
from .ortaq.vaxt import gunler


class Planlayici:
    def __init__(self, sex):
        self.sex = sex
        self._catmayan = None
        for is_adi in ("medaxil", "mexaric", "ayrildi"):
            sex.sin.abune(f"anbar.{is_adi}", self.sifirla)
        for ad in ("sifaris.yeni", "sifaris.deyisdi", "resept.deyisdi"):
            sex.sin.abune(ad, self.sifirla)

    def sifirla(self, **_):
        self._catmayan = None

    def teleb(self, mehsul_kod, say=1):
        """Resept üzrə xammal, normal itki də üstündə: {kod: miqdar}."""
        netice = {}
        for kod, miqdar in self.sex.resept.ac(mehsul_kod, say).items():
            itki = self.sex.anbar.xammal(kod).itki_faizi
            netice[kod] = round(miqdar * (1 + itki / 100), 4)
        return netice

    def umumi_teleb(self):
        """Hələ xammal ayrılmamış sifarişlərin cəmi tələbi."""
        cem = {}
        for s in sifaris_baza.siyahi(self.sex.conn, QARALAMA):
            for kod, miqdar in self.teleb(s.mehsul_kod, s.say).items():
                cem[kod] = round(cem.get(kod, 0) + miqdar, 4)
        return cem

    def catismayanlar(self):
        """Anbarda çatmayan xammal: {kod: miqdar}. Dəyişiklik olana qədər yadda qalır."""
        if self._catmayan is None:
            qaliq = self.sex.anbar.qaliqlar()
            ayrilan = self.sex.anbar.ayrilanlar()
            self._catmayan = {}
            for kod, lazim in sorted(self.umumi_teleb().items()):
                serbest = qaliq[kod] - ayrilan.get(kod, 0)
                if lazim > serbest + KICIK:
                    self._catmayan[kod] = round(lazim - serbest, 4)
        return dict(self._catmayan)

    def alis_siyahisi(self):
        """Çatmayan xammal ehtiyatla birlikdə, kartdakı qiymətlə."""
        artiq = 1 + self.sex.ayar.al("anbar.ehtiyat_faizi") / 100
        siyahi = []
        for kod, miqdar in self.catismayanlar().items():
            x = self.sex.anbar.xammal(kod)
            alinan = round(miqdar * artiq, 3)
            siyahi.append(AlisSetri(kod, x.ad, alinan, x.vahid, round(alinan * x.qiymet)))
        return siyahi

    def cedvel(self, gunden):
        """Plandakı sifarişləri növbələrə paylayır; iş növbəyə sığmasa, növbətinə keçir."""
        bosluqlar = self._bosluqlar(gunden)
        setirler, bos = [], 0
        for s in sifaris_baza.siyahi(self.sex.conn, (ISTEHSALDA, PLANLANDI)):
            lazim = math.ceil(self.sex.resept.emek_deq(s.mehsul_kod) * s.say)
            while lazim > 0:
                if bos == 0:
                    gun, ad, bos = next(bosluqlar)
                pay = min(lazim, bos)
                setirler.append(PlanSetri(s.kod, gun, ad, pay))
                lazim -= pay
                bos -= pay
        return setirler

    def gecikenler(self, gunden):
        """Bu planla vaxtına çatmayan sifarişlər: {kod: bitəcəyi gün}."""
        biter = {setir.sifaris_kod: setir.gun for setir in self.cedvel(gunden)}
        return {
            kod: gun for kod, gun in biter.items() if gun > sifaris_baza.tap(self.sex.conn, kod).son_tarix
        }

    def _bosluqlar(self, gunden):
        for gun in gunler(gunden, 366):
            if novbe.is_gunu(gun, self.sex.ayar):
                for n in novbe.novbeler(self.sex.ayar):
                    if n.adam_deqiqe > 0:
                        yield gun, n.ad, n.adam_deqiqe
        raise SexXetasi("bir il irəli boş növbə tapılmadı")
