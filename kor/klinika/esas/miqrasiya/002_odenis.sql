CREATE TABLE payments (
  id INTEGER PRIMARY KEY,
  appointment_id INTEGER NOT NULL REFERENCES appointments(id),
  amount INTEGER NOT NULL,
  refunded INTEGER NOT NULL DEFAULT 0,
  method TEXT NOT NULL,
  receipt TEXT NOT NULL,
  paid_at TEXT NOT NULL
);
