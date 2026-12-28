CREATE TABLE IF NOT EXISTS musteri (
  id INTEGER PRIMARY KEY,
  ad TEXT NOT NULL,
  telefon TEXT NOT NULL UNIQUE,
  dil TEXT NOT NULL DEFAULT 'az',
  qeyd TEXT NOT NULL DEFAULT '',
  yaradilib TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS masin (
  id INTEGER PRIMARY KEY,
  musteri_id INTEGER NOT NULL REFERENCES musteri(id),
  nomre TEXT NOT NULL UNIQUE,
  marka TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT '',
  son_km INTEGER NOT NULL DEFAULT 0,
  yag_km INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sifaris (
  id INTEGER PRIMARY KEY,
  masin_id INTEGER NOT NULL REFERENCES masin(id),
  usta TEXT,
  novu TEXT NOT NULL DEFAULT 'muherrik',
  merhele TEXT NOT NULL DEFAULT 'qebul',
  sikayet TEXT NOT NULL DEFAULT '',
  gelis_km INTEGER NOT NULL DEFAULT 0,
  acilib TEXT NOT NULL,
  deyisib TEXT NOT NULL,
  baglanib TEXT,
  versiya INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS is_setri (
  id INTEGER PRIMARY KEY,
  sifaris_id INTEGER NOT NULL REFERENCES sifaris(id),
  ad TEXT NOT NULL,
  deqiqe INTEGER NOT NULL,
  qiymet INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS hisse (
  kod TEXT PRIMARY KEY,
  ad TEXT NOT NULL,
  qaliq INTEGER NOT NULL DEFAULT 0,
  rezerv INTEGER NOT NULL DEFAULT 0,
  alis INTEGER NOT NULL
);

-- qiymet hissə sərf olunanda yazılır, ona qədər boşdur
CREATE TABLE IF NOT EXISTS hisse_setri (
  id INTEGER PRIMARY KEY,
  sifaris_id INTEGER NOT NULL REFERENCES sifaris(id),
  kod TEXT NOT NULL REFERENCES hisse(kod),
  say INTEGER NOT NULL,
  qiymet INTEGER
);

CREATE TABLE IF NOT EXISTS faktura (
  nomre TEXT PRIMARY KEY,
  sifaris_id INTEGER NOT NULL UNIQUE REFERENCES sifaris(id),
  tarix TEXT NOT NULL,
  guzest INTEGER NOT NULL DEFAULT 0,
  edv INTEGER NOT NULL,
  cem INTEGER NOT NULL,
  zemanet_bitir TEXT NOT NULL,
  zemanet_km INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS xatirlatma (
  id INTEGER PRIMARY KEY,
  nov TEXT NOT NULL,
  unvan TEXT NOT NULL,
  metn TEXT NOT NULL,
  acar TEXT,
  vaxt TEXT NOT NULL,
  veziyyet TEXT NOT NULL DEFAULT 'gozleyir'
);

CREATE INDEX IF NOT EXISTS masin_sahibi ON masin(musteri_id);
CREATE INDEX IF NOT EXISTS sifaris_masini ON sifaris(masin_id, baglanib);
CREATE INDEX IF NOT EXISTS is_sifarisi ON is_setri(sifaris_id);
CREATE INDEX IF NOT EXISTS hisse_sifarisi ON hisse_setri(sifaris_id);
CREATE INDEX IF NOT EXISTS faktura_tarixi ON faktura(tarix);
CREATE INDEX IF NOT EXISTS xatirlatma_acari ON xatirlatma(nov, acar);
