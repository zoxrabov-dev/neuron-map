"""Tədris hissəsi: qrup, cədvəl, davamiyyət, imtahan, sertifikat."""


class TedrisXetasi(Exception):
    """Qayda pozulub: istifadəçiyə mətni göstərilir, proqram xətası deyil."""


# tələbənin halı
AKTIV = "aktiv"
DONDURULUB = "dondurulub"
MEZUN = "mezun"
CIXIB = "cixib"

# dərsdə iştirak
VAR = "var"
YOX = "yox"
GEC = "gec"
UZRLU = "uzrlu"
