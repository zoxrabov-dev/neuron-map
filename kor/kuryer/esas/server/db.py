"""sqlite3 üzərində nazik qat."""
import sqlite3
from contextlib import contextmanager
from pathlib import Path

SCHEMA = Path(__file__).with_name("schema.sql")


class Database:
    def __init__(self, path=":memory:"):
        self.conn = sqlite3.connect(path, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA foreign_keys = ON")
        self._depth = 0

    def migrate(self):
        self.conn.executescript(SCHEMA.read_text(encoding="utf-8"))
        return self

    def all(self, sql, *params):
        return [dict(row) for row in self.conn.execute(sql, params)]

    def one(self, sql, *params):
        row = self.conn.execute(sql, params).fetchone()
        return dict(row) if row else None

    def value(self, sql, *params):
        row = self.conn.execute(sql, params).fetchone()
        return row[0] if row else None

    def insert(self, table, **fields):
        names = ", ".join(fields)
        marks = ", ".join("?" for _ in fields)
        cursor = self._write(f"INSERT INTO {table} ({names}) VALUES ({marks})", fields.values())
        return cursor.lastrowid

    def update(self, table, row_id, **fields):
        pairs = ", ".join(f"{name} = ?" for name in fields)
        cursor = self._write(f"UPDATE {table} SET {pairs} WHERE id = ?", [*fields.values(), row_id])
        return cursor.rowcount

    def run(self, sql, *params):
        return self._write(sql, params).rowcount

    def _write(self, sql, params):
        cursor = self.conn.execute(sql, tuple(params))
        if self._depth == 0:
            self.conn.commit()
        return cursor

    @contextmanager
    def transaction(self):
        """İç-içə çağırılanda yalnız ən üstdəki bağlayır."""
        self._depth += 1
        try:
            yield self
        except Exception:
            self._depth -= 1
            if self._depth == 0:
                self.conn.rollback()
            raise
        else:
            self._depth -= 1
            if self._depth == 0:
                self.conn.commit()

    def close(self):
        self.conn.close()
