"""HTTP API və hesabat səhifələri (WSGI)."""

import json
from dataclasses import asdict
from http import HTTPStatus
from urllib.parse import parse_qsl
from wsgiref.simple_server import make_server

from jurnal.api.marsrut import Cavab, Marsrutlar, Sorgu
from jurnal.hesabat import html, reyestr
from jurnal.komekci.pul import pul_yaz
from jurnal.mubadile import arxiv
from jurnal.xidmet import davamiyyet, icaze
from jurnal.xidmet.bildiris import SABLONLAR

m = Marsrutlar()


@m.yol("GET", "/api/sagirdler", "sagird:oxu")
def sagirdler(t, s):
    if s.sorgu.get("axtar"):
        tapilan = t.sagirdler.axtar(s.sorgu["axtar"])
    elif s.sorgu.get("sinif"):
        tapilan = t.sagirdler.sinif_uzre(s.sorgu["sinif"])
    else:
        tapilan = t.sagirdler.hamisi()
    return [{"id": x.id, "ad": x.tam_ad, "sinif": x.sinif} for x in tapilan]


@m.yol("GET", "/api/sagird/<int:nomre>", "sagird:oxu")
def sagird(t, s):
    """Şagird kartı: ortalar, davamiyyət və hesab bir yerdə."""
    x = t.sagirdler.tap(s.parametr["nomre"])
    kart = asdict(x)
    kart.pop("aktiv")
    kart.update(
        fennler=t.orta.fennler(x.id), orta=t.orta.umumi(x.id), kecir=t.orta.kecir(x.id),
        davamiyyet=davamiyyet.istirak_faizi(t, x.id), qaliq=pul_yaz(t.maliyye.qaliq(x.id)))
    return kart


@m.yol("POST", "/api/qiymet", "qiymet:yaz")
def qiymet_yaz(t, s):
    g = s.govde
    nomre = t.qiymet.yaz(
        g["sagird"], g["fenn"], g["bal"], nov=g.get("nov", "cari"),
        tarix=g.get("tarix"), muellim=s.kim.ad)
    return Cavab({"id": nomre, "orta": t.orta.umumi(g["sagird"])}, 201)


@m.yol("PUT", "/api/qiymet/<int:nomre>", "qiymet:duzelt")
def qiymet_duzelt(t, s):
    yeni = t.qiymet.duzelt(s.parametr["nomre"], s.govde["bal"],
                           s.govde.get("sebeb", ""), muellim=s.kim.ad)
    return {"bal": yeni}


@m.yol("DELETE", "/api/qiymet/<int:nomre>", "qiymet:legv")
def qiymet_legv(t, s):
    t.qiymet.legv_et(s.parametr["nomre"], muellim=s.kim.ad)
    return {"legv": s.parametr["nomre"]}


@m.yol("POST", "/api/davamiyyet", "davamiyyet:yaz")
def davamiyyet_yaz(t, s):
    g = s.govde
    h = davamiyyet.qeyd_et(t, g["sagird"], g["hal"], g.get("tarix"),
                           g.get("deqiqe", 0), muellim=s.kim.ad)
    return Cavab({"yazildi": h is not None,
                  "mebleg": pul_yaz(h["mebleg"]) if h else None}, 201)


@m.yol("GET", "/api/cixaris/<int:nomre>", "maliyye:oxu")
def cixaris(t, s):
    return t.maliyye.cixaris(s.parametr["nomre"], s.sorgu.get("ay"))


@m.yol("GET", "/api/arxiv/<sinif>", "arxiv:oxu")
def arxiv_siyahisi(t, s):
    return arxiv.siyahi(t, s.parametr["sinif"], s.sorgu.get("nov"))


def _hesabat(t, s):
    return reyestr.qur(t, s.parametr["ad"], sinif=s.sorgu.get("sinif"),
                       ay=s.sorgu.get("ay"))


@m.yol("GET", "/api/hesabat/<ad>", "hesabat:oxu")
def hesabat_json(t, s):
    h = _hesabat(t, s)
    return {"basliq": h.basliq, "sutunlar": h.sutunlar, "setirler": h.setirler}


@m.yol("GET", "/hesabat/<ad>", "hesabat:oxu")
def hesabat_sehife(t, s):
    return Cavab(html.sehife(t, _hesabat(t, s)), nov="text/html; charset=utf-8")


@m.yol("GET", "/css/panel.css")
def css(t, s):
    return Cavab((SABLONLAR / "panel.css").read_text(encoding="utf-8"),
                 nov="text/css; charset=utf-8")


def _govde(muhit):
    uzunluq = int(muhit.get("CONTENT_LENGTH") or 0)
    if not uzunluq:
        return {}
    return json.loads(muhit["wsgi.input"].read(uzunluq).decode("utf-8"))


def cavabla(t, muhit):
    """Sorğunu işlədir, xətanı uyğun koda çevirir."""
    metod = muhit["REQUEST_METHOD"]
    yol = muhit.get("PATH_INFO", "/").encode("latin-1").decode("utf-8")
    try:
        funksiya, lazim, parametr = m.tap(metod, yol)
    except LookupError as x:
        return Cavab({"xeta": "ünvan tapılmadı"}, x.args[0])
    kim = icaze.acar_ile(t, muhit.get("HTTP_X_ACAR"))
    try:
        if lazim:
            if kim is None:
                return Cavab({"xeta": "açar lazımdır"}, 401)
            icaze.teleb_et(t, kim, lazim, parametr.get("nomre"))
        s = Sorgu(metod, yol, parametr, dict(parse_qsl(muhit.get("QUERY_STRING", ""))),
                  _govde(muhit), kim)
        netice = funksiya(t, s)
    except icaze.IcazeYoxdur as x:
        return Cavab({"xeta": str(x)}, 403)
    except KeyError as x:
        return Cavab({"xeta": f"sahə çatmır: {x.args[0]}"}, 400)
    except LookupError as x:
        return Cavab({"xeta": str(x)}, 404)
    except ValueError as x:
        return Cavab({"xeta": str(x)}, 400)
    return netice if isinstance(netice, Cavab) else Cavab(netice)


def wsgi(t):
    def tetbiq(muhit, basla):
        c = cavabla(t, muhit)
        metn = c.melumat
        if c.nov == "application/json":
            metn = json.dumps(metn, ensure_ascii=False)
        bayt = metn.encode("utf-8")
        basla(f"{c.kod} {HTTPStatus(c.kod).phrase}",
              [("Content-Type", c.nov), ("Content-Length", str(len(bayt)))])
        return [bayt]
    return tetbiq


def isle(t, unvan="127.0.0.1", port=8080):
    with make_server(unvan, port, wsgi(t)) as server:
        server.serve_forever()
