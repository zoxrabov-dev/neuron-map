"""Hadisələrə qoşulan işlər: xammal ayırmaq və çıxarmaq, hazır mal, xəbərdarlıq."""
from .baza import sifaris as sifaris_baza
from .ortaq import miqdar_yaz


def qosul(sex):
    """Sex açılanda bir dəfə çağırılır."""
    sin, anbar, conn = sex.sin, sex.anbar, sex.conn

    def yararli_say(sifaris):
        return sifaris.say - sifaris.qeyd.get("zay", 0)

    @sin.abune("sifaris.planlandi")
    def xammal_ayir(sifaris, **_):
        anbar.ayir(sifaris.kod, sex.plan.teleb(sifaris.mehsul_kod, sifaris.say))

    @sin.abune("sifaris.istehsalda")
    def xammal_cixar(sifaris, gun):
        anbar.ayrilmani_sil(sifaris.kod)
        deyer = 0
        for kod, miqdar in sex.plan.teleb(sifaris.mehsul_kod, sifaris.say).items():
            deyer += anbar.mexaric(kod, miqdar, sifaris.kod, gun)
        sifaris_baza.qeyd_yaz(conn, sifaris.kod, xammal_deyeri=deyer)

    @sin.abune("sifaris.hazir")
    def hazir_qebul(sifaris, **_):
        conn.execute(
            """INSERT INTO hazir_mal (mehsul_kod, say) VALUES (?, ?)
               ON CONFLICT (mehsul_kod) DO UPDATE SET say = say + excluded.say""",
            (sifaris.mehsul_kod, yararli_say(sifaris)),
        )

    @sin.abune("sifaris.tehvil")
    def hazir_cixar(sifaris, **_):
        conn.execute(
            "UPDATE hazir_mal SET say = say - ? WHERE mehsul_kod = ?",
            (yararli_say(sifaris), sifaris.mehsul_kod),
        )

    @sin.abune("sifaris.legv")
    def ayrilani_burax(sifaris, **_):
        anbar.ayrilmani_sil(sifaris.kod)

    @sin.abune("anbar.azaldi")
    def xeber_ver(kod, qaliq, minimum):
        """Eyni xammal üçün açıq xəbər varsa, ikincisi yazılmır."""
        aciq = conn.execute("SELECT 1 FROM bildiris WHERE kod = ? AND bagli = 0", (kod,)).fetchone()
        if aciq is None:
            x = anbar.xammal(kod)
            metn = f"{x.ad}: {miqdar_yaz(qaliq, x.vahid)} qalıb, minimum {miqdar_yaz(minimum)}"
            conn.execute("INSERT INTO bildiris (kod, metn) VALUES (?, ?)", (kod, metn))

    @sin.abune("anbar.medaxil")
    def xeberi_bagla(kod, qaliq, minimum):
        if qaliq >= minimum:
            conn.execute("UPDATE bildiris SET bagli = 1 WHERE kod = ?", (kod,))


def aciq_xeberler(sex):
    return [s["metn"] for s in sex.conn.execute("SELECT metn FROM bildiris WHERE bagli = 0 ORDER BY id")]


def hazir_mal(sex):
    """Təhvil gözləyən hazır məhsul: {kod: say}."""
    setirler = sex.conn.execute("SELECT mehsul_kod, say FROM hazir_mal WHERE say > 0 ORDER BY mehsul_kod")
    return {s["mehsul_kod"]: s["say"] for s in setirler}
