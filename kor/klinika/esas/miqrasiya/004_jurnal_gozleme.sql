CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  event TEXT NOT NULL,
  ref_id INTEGER,
  data TEXT NOT NULL,
  at TEXT NOT NULL
);

CREATE TABLE waitlist (
  id INTEGER PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  doctor_id INTEGER NOT NULL REFERENCES doctors(id),
  day TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'waiting',
  created_at TEXT NOT NULL
);
