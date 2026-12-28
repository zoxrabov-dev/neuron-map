"""SQLite: sxem, bağlantı, qısa sorğu köməkçiləri, ehtiyat nüsxə."""
import json
import sqlite3
from contextlib import contextmanager
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

SXEM_VERSIYA = 7

SXEM = """
CREATE TABLE IF NOT EXISTS muellim (
    id INTEGER PRIMARY KEY,
    ad TEXT NOT NULL,
    saat_qiymeti INTEGER NOT NULL,
    ise_baslama TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS qrup (
    id INTEGER PRIMARY KEY,
    kod TEXT NOT NULL UNIQUE,
    fenn TEXT NOT NULL,
    muellim_id INTEGER NOT NULL REFERENCES muellim (id),
    otaq TEXT NOT NULL,
    ayliq INTEGER NOT NULL,
    bas TEXT NOT NULL,
    son TEXT NOT NULL,
    saatlar TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS telebe (
    id INTEGER PRIMARY KEY,
    ad TEXT NOT NULL,
    axtaris TEXT NOT NULL,
    telefon TEXT NOT NULL,
    dogum TEXT,
    dil TEXT NOT NULL DEFAULT 'az',
    qrup_id INTEGER REFERENCES qrup (id),
    hal TEXT NOT NULL DEFAULT 'aktiv',
    endirim TEXT NOT NULL DEFAULT '',
    qeydiyyat TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ders (
    id INTEGER PRIMARY KEY,
    qrup_id INTEGER NOT NULL REFERENCES qrup (id),
    muellim_id INTEGER NOT NULL REFERENCES muellim (id),
    gun TEXT NOT NULL,
    bas TEXT NOT NULL,
    son TEXT NOT NULL,
    otaq TEXT NOT NULL,
    hal TEXT NOT NULL DEFAULT 'plan'
);
CREATE TABLE IF NOT EXISTS davamiyyet (
    ders_id INTEGER NOT NULL REFERENCES ders (id),
    telebe_id INTEGER NOT NULL REFERENCES telebe (id) ON DELETE CASCADE,
    hal TEXT NOT NULL,
    PRIMARY KEY (ders_id, telebe_id)
);
CREATE TABLE IF NOT EXISTS plan (
    id INTEGER PRIMARY KEY,
    telebe_id INTEGER NOT NULL REFERENCES telebe (id) ON DELETE CASCADE,
    ay TEXT NOT NULL,
    son_tarix TEXT NOT NULL,
    mebleg INTEGER NOT NULL,
    odenilib INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS odenis (
    id INTEGER PRIMARY KEY,
    qebz TEXT NOT NULL UNIQUE,
    telebe_id INTEGER NOT NULL REFERENCES telebe (id) ON DELETE CASCADE,
    mebleg INTEGER NOT NULL,
    usul TEXT NOT NULL,
    gun TEXT NOT NULL,
    qeyd TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS imtahan (
    id INTEGER PRIMARY KEY,
    telebe_id INTEGER NOT NULL REFERENCES telebe (id) ON DELETE CASCADE,
    nov TEXT NOT NULL,
    bal INTEGER NOT NULL,
    gun TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sertifikat (
    nomre TEXT PRIMARY KEY,
    telebe_id INTEGER NOT NULL,
    ad TEXT NOT NULL,
    fenn TEXT NOT NULL,
    orta TEXT NOT NULL,
    gun TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ders_saat (
    ders_id INTEGER PRIMARY KEY,
    muellim_id INTEGER NOT NULL,
    ay TEXT NOT NULL,
    deqiqe INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bildiris (
    id INTEGER PRIMARY KEY,
    telebe_id INTEGER NOT NULL,
    telefon TEXT NOT NULL,
    nov TEXT NOT NULL,
    metn TEXT NOT NULL,
    gun TEXT NOT NULL,
    hal TEXT NOT NULL DEFAULT 'gozleyir'
);
CREATE TABLE IF NOT EXISTS jurnal (
    id INTEGER PRIMARY KEY,
    vaxt TEXT NOT NULL,
    hadise TEXT NOT NULL,
    melumat TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS is_qeydi (ad TEXT PRIMARY KEY, son TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS saygac (
    ad TEXT NOT NULL,
    il INTEGER NOT NULL,
    deyer INTEGER NOT NULL,
    PRIMARY KEY (ad, il)
);
CREATE TABLE IF NOT EXISTS dovr (ay TEXT PRIMARY KEY, baglandi TEXT NOT NULL);
CREATE VIEW IF NOT EXISTS v_qaliq AS
    SELECT telebe_id, ay, son_tarix, mebleg - odenilib AS qaliq
    FROM plan WHERE odenilib < mebleg;
"""

# Ehtiyat nüsxəyə düşənlər (növbə və jurnal düşmür).
NUSXE = (
    "muellim", "qrup", "telebe", "ders", "davamiyyet", "plan", "odenis",
    "imtahan", "sertifikat", "ders_saat", "saygac", "dovr",
)


def ac(yol=":memory:"):
    con = sqlite3.connect(yol, isolation_level=None)
    con.row_factory = _luget_setri
    con.executescript(SXEM)
    return con


def _luget_setri(kursor, deyerler):
    return {sutun[0]: deyer for sutun, deyer in zip(kursor.description, deyerler)}


def _sade(deyer):
    """Python dəyəri → SQLite-ın saxlaya bildiyi dəyər."""
    if isinstance(deyer, datetime):
        return deyer.isoformat(" ", "minutes")
    if isinstance(deyer, date):
        return deyer.isoformat()
    if isinstance(deyer, Decimal):
        return str(deyer)
    if isinstance(deyer, (list, dict)):
        return json.dumps(deyer, ensure_ascii=False)
    return deyer


def hamisi(con, sorgu, *deyerler):
    return con.execute(sorgu, [_sade(d) for d in deyerler]).fetchall()


def bir(con, sorgu, *deyerler):
    return con.execute(sorgu, [_sade(d) for d in deyerler]).fetchone()


def tek(con, sorgu, *deyerler):
    """Bir sətir, bir sütun: COUNT, SUM, MAX."""
    setir = bir(con, sorgu, *deyerler)
    return next(iter(setir.values())) if setir else None


def elave(con, cedvel, **saheler):
    adlar = ", ".join(saheler)
    yerler = ", ".join("?" * len(saheler))
    kursor = con.execute(
        f"INSERT INTO {cedvel} ({adlar}) VALUES ({yerler})",
        [_sade(d) for d in saheler.values()],
    )
    return kursor.lastrowid


def deyis(con, cedvel, id_, **saheler):
    qoy = ", ".join(f"{ad} = ?" for ad in saheler)
    con.execute(
        f"UPDATE {cedvel} SET {qoy} WHERE id = ?",
        [*(_sade(d) for d in saheler.values()), id_],
    )


@contextmanager
def emeliyyat(con):
    """Ya hamısı yazılır, ya heç biri. İç-içə olanda yalnız xarici blok qərar verir."""
    if con.in_transaction:
        yield con
        return
    con.execute("BEGIN")
    try:
        yield con
    except BaseException:
        con.execute("ROLLBACK")
        raise
    con.execute("COMMIT")


def nomreleyici(ad, qelib):
    """Hər il birdən başlayan sıra nömrəsi: `nomreleyici("qebz", "QB-{il}-{n:05d}")`."""
    def novbeti(con, gun):
        con.execute(
            "INSERT INTO saygac (ad, il, deyer) VALUES (?, ?, 1) "
            "ON CONFLICT (ad, il) DO UPDATE SET deyer = deyer + 1",
            (ad, gun.year),
        )
        n = tek(con, "SELECT deyer FROM saygac WHERE ad = ? AND il = ?", ad, gun.year)
        return qelib.format(il=gun.year, n=n)
    return novbeti


def yedek(con, yol):
    """Bütün cədvəlləri bir JSON faylına yazır, sətir sayını qaytarır."""
    cedveller = {ad: hamisi(con, f"SELECT * FROM {ad}") for ad in NUSXE}
    metn = json.dumps({"versiya": SXEM_VERSIYA, "cedveller": cedveller}, ensure_ascii=False, indent=1)
    Path(yol).write_text(metn, encoding="utf-8")
    return sum(map(len, cedveller.values()))


def berpa(con, yol):
    """`yedek` faylından bərpa edir; bazadakı köhnə sətirlər silinir."""
    nusxe = json.loads(Path(yol).read_text(encoding="utf-8"))
    if nusxe.get("versiya") != SXEM_VERSIYA:
        raise ValueError(f"nüsxə başqa versiyadandır: {nusxe.get('versiya')}")
    with emeliyyat(con):
        for ad in reversed(NUSXE):
            con.execute(f"DELETE FROM {ad}")
        for ad in NUSXE:
            for setir in nusxe["cedveller"].get(ad, []):
                elave(con, ad, **setir)
    return sum(map(len, nusxe["cedveller"].values()))
