CREATE TABLE IF NOT EXISTS couriers (
  id        INTEGER PRIMARY KEY,
  name      TEXT NOT NULL,
  phone     TEXT NOT NULL,
  vehicle   TEXT NOT NULL DEFAULT 'bike',
  on_shift  INTEGER NOT NULL DEFAULT 1,
  lat       REAL,
  lng       REAL,
  cash      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id              INTEGER PRIMARY KEY,
  customer        TEXT NOT NULL,
  phone           TEXT NOT NULL,
  pickup_address  TEXT NOT NULL,
  pickup_lat      REAL NOT NULL,
  pickup_lng      REAL NOT NULL,
  dropoff_address TEXT NOT NULL,
  dropoff_lat     REAL NOT NULL,
  dropoff_lng     REAL NOT NULL,
  zone            TEXT NOT NULL,
  km              REAL NOT NULL,
  weight          INTEGER NOT NULL DEFAULT 0,
  express         INTEGER NOT NULL DEFAULT 0,
  price           INTEGER NOT NULL,
  cod             INTEGER NOT NULL DEFAULT 0,
  quote           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'new',
  courier_id      INTEGER REFERENCES couriers(id),
  note            TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

-- sifarişin tarixçəsi: hər hadisə bir sətir
CREATE TABLE IF NOT EXISTS order_events (
  id        INTEGER PRIMARY KEY,
  order_id  INTEGER NOT NULL REFERENCES orders(id),
  kind      TEXT NOT NULL,
  status    TEXT,
  operator  TEXT NOT NULL DEFAULT '',
  at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id          INTEGER PRIMARY KEY,
  phone       TEXT NOT NULL,
  body        TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cash_days (
  day         TEXT NOT NULL,
  courier     TEXT NOT NULL,
  amount      INTEGER NOT NULL,
  PRIMARY KEY (day, courier)
);

CREATE VIEW IF NOT EXISTS courier_load AS
  SELECT courier_id, COUNT(*) AS active
    FROM orders
   WHERE status IN ('assigned', 'picked_up', 'on_way')
   GROUP BY courier_id;

CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id);
