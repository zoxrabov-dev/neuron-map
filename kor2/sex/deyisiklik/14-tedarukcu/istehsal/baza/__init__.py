"""SQLite: bazanı açmaq, köhnə bazanı təzə sxemə gətirmək, tranzaksiya."""
import sqlite3
from contextlib import contextmanager
from pathlib import Path

SXEM = Path(__file__).with_name("sxem.sql")
VERSIYA = 4

# köhnə baza addım-addım bu günkü sxemə çatır
KOCURMELER = {
    2: "ALTER TABLE sifaris ADD COLUMN oncelik INTEGER NOT NULL DEFAULT 3",
    3: "ALTER TABLE xammal ADD COLUMN itki_faizi REAL NOT NULL DEFAULT 0",
    4: "ALTER TABLE partiya ADD COLUMN tedarukcu TEXT NOT NULL DEFAULT ''",
}


def ac(yol=":memory:"):
    conn = sqlite3.connect(str(yol), isolation_level=None, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    if conn.execute("SELECT COUNT(*) FROM sqlite_master").fetchone()[0] == 0:
        conn.executescript(SXEM.read_text(encoding="utf-8"))
        conn.execute(f"PRAGMA user_version = {VERSIYA}")
    else:
        kocur(conn)
    return conn


def kocur(conn):
    indiki = conn.execute("PRAGMA user_version").fetchone()[0]
    for versiya in sorted(KOCURMELER):
        if versiya > indiki:
            conn.execute(KOCURMELER[versiya])
            conn.execute(f"PRAGMA user_version = {versiya}")


@contextmanager
def tranzaksiya(conn):
    """İç-içə çağırıla bilər: yazılma və ya geri qayıtma ən üstdəkindədir."""
    if conn.in_transaction:
        yield conn
        return
    conn.execute("BEGIN")
    try:
        yield conn
    except BaseException:
        conn.rollback()
        raise
    conn.commit()
