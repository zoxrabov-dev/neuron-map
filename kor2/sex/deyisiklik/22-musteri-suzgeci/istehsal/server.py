"""Panel və JSON API. Bir proses, bir baza: sorğular növbə ilə cavablanır."""
import json
import re
from dataclasses import asdict, is_dataclass
from datetime import date
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qsl, unquote, urlsplit

from . import dinleyici, keyfiyyet, maya
from .axin import KECIDLER
from .baza import sifaris as sifaris_baza
from .hesabat import SABLONLAR, VEZIYYET_ADLARI
from .model import AnbarCatmir, KecidOlmaz, SexXetasi, Tapilmadi
from .ortaq.vaxt import tarix_oxu, tarix_yaz

YOLLAR = []
XETA_KODLARI = {Tapilmadi: 404, KecidOlmaz: 409, AnbarCatmir: 409}


def yol(metod, qelib):
    """@yol("GET", "/api/sifaris/<kod>") — bucaqdakı hissə funksiyaya adı ilə gedir."""
    ifade = re.compile(re.sub(r"<(\w+)>", r"(?P<\1>[^/]+)", qelib))

    def bezek(funk):
        YOLLAR.append((metod, ifade, funk))
        return funk

    return bezek


class Metn:
    """JSON olmayan cavab."""

    def __init__(self, metn, nov="text/plain"):
        self.metn = metn
        self.nov = nov


def _sifaris_json(sex, s):
    return {
        "kod": s.kod,
        "musteri": s.musteri,
        "mehsul": sex.resept.mehsul(s.mehsul_kod).ad,
        "say": s.say,
        "son_tarix": s.son_tarix,
        "tecili": s.tecili,
        "veziyyet": s.veziyyet,
        "veziyyet_adi": VEZIYYET_ADLARI[s.veziyyet],
        "novbeti": KECIDLER[s.veziyyet],
    }


@yol("GET", "/api/sifarisler")
def sifarisler(sex, sorgu, govde):
    """Süzgəclər: ?veziyyet=hazir&musteri=…"""
    siyahi = sifaris_baza.siyahi(sex.conn, sorgu.get("veziyyet", ()), sorgu.get("musteri"))
    return [_sifaris_json(sex, s) for s in siyahi]


@yol("GET", "/api/sifaris/<kod>")
def sifaris_bir(sex, sorgu, govde, kod):
    s = sifaris_baza.tap(sex.conn, kod)
    hesab = maya.hesabla(sex, kod)
    return {**_sifaris_json(sex, s), "maya": [x._asdict() for x in hesab.setirler], "cemi": hesab.cemi}


@yol("POST", "/api/sifaris")
def sifaris_yeni(sex, sorgu, govde):
    s = sex.axin.yeni(
        govde["mehsul"],
        int(govde["say"]),
        tarix_oxu(govde["son_tarix"]),
        musteri=govde.get("musteri", ""),
        oncelik=int(govde.get("oncelik", 3)),
    )
    return 201, _sifaris_json(sex, s)


@yol("POST", "/api/sifaris/<kod>/kec")
def sifaris_kec(sex, sorgu, govde, kod):
    return _sifaris_json(sex, sex.axin.kec(kod, govde["veziyyet"]))


@yol("POST", "/api/sifaris/<kod>/yoxla")
def sifaris_yoxla(sex, sorgu, govde, kod):
    """Gövdə: {"nusxeler": [{"hundurluk": 750, …}, …]}"""
    return keyfiyyet.yoxla(sex, kod, govde["nusxeler"])


@yol("GET", "/api/anbar")
def anbar(sex, sorgu, govde):
    qaliqlar, ayrilan = sex.anbar.qaliqlar(), sex.anbar.ayrilanlar()
    return [
        {**asdict(x), "qaliq": qaliqlar[x.kod], "ayrilan": ayrilan.get(x.kod, 0)} for x in sex.anbar.xammallar()
    ]


@yol("GET", "/api/az-qalan")
def az_qalan(sex, sorgu, govde):
    return [{"kod": x.kod, "ad": x.ad, "qaliq": q, "minimum": x.minimum} for x, q in sex.anbar.az_qalanlar()]


@yol("GET", "/api/plan")
def plan(sex, sorgu, govde):
    gunden = tarix_oxu(sorgu["gun"]) if "gun" in sorgu else date.today()
    return sex.plan.cedvel(gunden)


@yol("GET", "/api/alis")
def alis(sex, sorgu, govde):
    return sex.plan.alis_siyahisi()


@yol("GET", "/api/xeberler")
def xeberler(sex, sorgu, govde):
    return dinleyici.aciq_xeberler(sex)


@yol("GET", "/hesabat/son")
def son_hesabat(sex, sorgu, govde):
    """Yazılmış gündəlik hesabatların ən təzəsi."""
    fayllar = sorted(sex.ayar.yol("hesabat.qovluq").glob("gunluk-*.txt"))
    if not fayllar:
        raise Tapilmadi("hələ gündəlik hesabat yazılmayıb")
    return Metn(fayllar[-1].read_text(encoding="utf-8"))


@yol("GET", "/hesabat/sifaris/<kod>")
def sifaris_vereqi(sex, sorgu, govde, kod):
    return Metn(sex.hesabat.sifaris_vereqi(kod), "text/html")


@yol("GET", "/")
def panel(sex, sorgu, govde):
    return Metn((SABLONLAR / "panel.html").read_text(encoding="utf-8"), "text/html")


@yol("GET", "/uslub.css")
def uslub(sex, sorgu, govde):
    return Metn((SABLONLAR / "uslub.css").read_text(encoding="utf-8"), "text/css")


def _json_ucun(obyekt):
    if isinstance(obyekt, date):
        return tarix_yaz(obyekt)
    if is_dataclass(obyekt):
        return asdict(obyekt)
    raise TypeError(f"JSON-a çevrilmir: {type(obyekt).__name__}")


def cavabla(sex, metod, unvan, govde=None):
    """Sorğunu yoluna verir: (status, növ, mətn). Şəbəkəsiz də çağırıla bilər."""
    hisse = urlsplit(unvan)
    status, netice = 404, {"xeta": f"belə ünvan yoxdur: {hisse.path}"}
    for m, ifade, funk in YOLLAR:
        uygun = ifade.fullmatch(unquote(hisse.path))
        if m != metod or not uygun:
            continue
        try:
            netice = funk(sex, dict(parse_qsl(hisse.query)), govde or {}, **uygun.groupdict())
            status = 200
            if isinstance(netice, tuple):
                status, netice = netice
        except SexXetasi as e:
            status, netice = XETA_KODLARI.get(type(e), 400), {"xeta": str(e)}
        except (KeyError, ValueError) as e:
            status, netice = 400, {"xeta": f"sorğu düz deyil: {e}"}
        break
    if isinstance(netice, Metn):
        return status, netice.nov, netice.metn
    return status, "application/json", json.dumps(netice, default=_json_ucun, ensure_ascii=False)


def server_qur(sex, unvan=None, port=None):
    """Serveri hazırlayır, işə salmır. Port 0 — boş port seçilir."""

    class Istek(BaseHTTPRequestHandler):
        def _ver(self, metod):
            uzunluq = int(self.headers.get("Content-Length") or 0)
            try:
                govde = json.loads(self.rfile.read(uzunluq)) if uzunluq else None
            except ValueError:
                status, nov, metn = 400, "application/json", '{"xeta": "gövdə JSON deyil"}'
            else:
                status, nov, metn = cavabla(sex, metod, self.path, govde)
            bayt = metn.encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", f"{nov}; charset=utf-8")
            self.send_header("Content-Length", str(len(bayt)))
            self.end_headers()
            self.wfile.write(bayt)

        def do_GET(self):
            self._ver("GET")

        def do_POST(self):
            self._ver("POST")

        def log_message(self, *_):
            pass

    ayar = sex.ayar
    if port is None:
        port = ayar.al("server.port")
    return HTTPServer((unvan or ayar.al("server.unvan"), port), Istek)
