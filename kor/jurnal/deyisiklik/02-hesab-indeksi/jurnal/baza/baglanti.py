"""SQLite bağlantısı və sxemin addım-addım qurulması."""

import sqlite3
from contextlib import contextmanager

from jurnal.komekci.metn import kicilt

MIQRASIYALAR = [
    """
    CREATE TABLE sagird (
        id INTEGER PRIMARY KEY,
        ad TEXT NOT NULL,
        soyad TEXT NOT NULL,
        sinif TEXT NOT NULL,
        valideyn TEXT NOT NULL DEFAULT '',
        elaqe TEXT NOT NULL DEFAULT '',
        kanal TEXT,
        aktiv INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE qiymet (
        id INTEGER PRIMARY KEY,
        sagird_id INTEGER NOT NULL REFERENCES sagird(id),
        fenn TEXT NOT NULL,
        bal INTEGER NOT NULL,
        nov TEXT NOT NULL,
        tarix TEXT NOT NULL,
        muellim TEXT NOT NULL DEFAULT '',
        qeyd TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE davamiyyet (
        sagird_id INTEGER NOT NULL REFERENCES sagird(id),
        tarix TEXT NOT NULL,
        hal TEXT NOT NULL,
        deqiqe INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (sagird_id, tarix)
    );
    """,
    """
    CREATE TABLE hesab (
        id INTEGER PRIMARY KEY,
        sagird_id INTEGER NOT NULL REFERENCES sagird(id),
        mebleg INTEGER NOT NULL,
        menbe TEXT NOT NULL,
        sebeb TEXT NOT NULL DEFAULT '',
        tarix TEXT NOT NULL
    );
    CREATE VIEW qaliqlar AS
        SELECT sagird_id, SUM(mebleg) AS qaliq FROM hesab GROUP BY sagird_id;
    CREATE TABLE bildiris (
        id INTEGER PRIMARY KEY,
        sagird_id INTEGER NOT NULL REFERENCES sagird(id),
        kanal TEXT NOT NULL,
        basliq TEXT NOT NULL,
        metn TEXT NOT NULL,
        hal TEXT NOT NULL DEFAULT 'gozleyir',
        tarix TEXT NOT NULL
    );
    """,
    """
    CREATE TABLE istifadeci (
        ad TEXT PRIMARY KEY,
        rol TEXT NOT NULL,
        acar TEXT NOT NULL UNIQUE,
        sagird_id INTEGER REFERENCES sagird(id)
    );
    CREATE TABLE iz (
        id INTEGER PRIMARY KEY,
        hadise TEXT NOT NULL,
        tarix TEXT NOT NULL,
        melumat TEXT NOT NULL
    );
    CREATE TABLE xulase (
        sagird_id INTEGER NOT NULL REFERENCES sagird(id),
        fenn TEXT NOT NULL,
        orta REAL NOT NULL,
        say INTEGER NOT NULL,
        tarix TEXT NOT NULL,
        PRIMARY KEY (sagird_id, fenn)
    );
    """,
    "CREATE INDEX qiymet_sagird ON qiymet (sagird_id, fenn);",
    """
    CREATE INDEX hesab_sagird ON hesab (sagird_id, tarix);
    CREATE INDEX davamiyyet_tarix ON davamiyyet (tarix);
    """,
]


def kocur(conn):
    versiya = conn.execute("PRAGMA user_version").fetchone()[0]
    for n, sql in enumerate(MIQRASIYALAR[versiya:], versiya + 1):
        conn.executescript(sql)
        conn.execute(f"PRAGMA user_version = {n}")
    conn.commit()
    return len(MIQRASIYALAR) - versiya


def ac(yol=":memory:"):
    conn = sqlite3.connect(yol)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.create_function("kicik", 1, kicilt, deterministic=True)
    kocur(conn)
    return conn


@contextmanager
def emeliyyat(conn):
    """İç-içə çağırılanda yalnız ən kənardakı yazır və ya geri qaytarır."""
    kenar = not conn.in_transaction
    if kenar:
        conn.execute("BEGIN")
    try:
        yield conn
    except Exception:
        if kenar:
            conn.rollback()
        raise
    if kenar:
        conn.commit()
