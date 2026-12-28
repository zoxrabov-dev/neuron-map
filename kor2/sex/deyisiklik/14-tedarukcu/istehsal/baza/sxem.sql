-- Sexin bazası: tarixlər ISO yazılışında, pul qəpiklə.

CREATE TABLE xammal (
    kod         TEXT PRIMARY KEY,
    ad          TEXT NOT NULL,
    vahid       TEXT NOT NULL,
    qiymet      INTEGER NOT NULL,
    minimum     REAL NOT NULL DEFAULT 0,
    itki_faizi  REAL NOT NULL DEFAULT 0
);

CREATE TABLE mehsul (
    kod            TEXT PRIMARY KEY,
    ad             TEXT NOT NULL,
    emek_deq       REAL NOT NULL DEFAULT 0,
    yarimfabrikat  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE resept (
    mehsul_kod  TEXT NOT NULL REFERENCES mehsul (kod),
    hisse_kod   TEXT NOT NULL,
    miqdar      REAL NOT NULL CHECK (miqdar > 0),
    PRIMARY KEY (mehsul_kod, hisse_kod)
);

CREATE TABLE partiya (
    id            INTEGER PRIMARY KEY,
    xammal_kod    TEXT NOT NULL REFERENCES xammal (kod),
    qalan         REAL NOT NULL,
    qiymet        INTEGER NOT NULL,
    giris_tarixi  TEXT NOT NULL,
    menbe         TEXT NOT NULL DEFAULT 'alis',
    tedarukcu     TEXT NOT NULL DEFAULT ''
);

-- nov: medaxil, mexaric, qirinti
CREATE TABLE hereket (
    id           INTEGER PRIMARY KEY,
    nov          TEXT NOT NULL,
    kod          TEXT NOT NULL,
    miqdar       REAL NOT NULL,
    mebleg       INTEGER NOT NULL DEFAULT 0,
    sifaris_kod  TEXT,
    tarix        TEXT NOT NULL
);

CREATE INDEX hereket_tarix ON hereket (tarix);

CREATE TABLE ayrilma (
    sifaris_kod  TEXT NOT NULL,
    xammal_kod   TEXT NOT NULL,
    miqdar       REAL NOT NULL,
    PRIMARY KEY (sifaris_kod, xammal_kod)
);

CREATE TABLE sifaris (
    kod         TEXT PRIMARY KEY,
    mehsul_kod  TEXT NOT NULL REFERENCES mehsul (kod),
    say         INTEGER NOT NULL CHECK (say > 0),
    musteri     TEXT NOT NULL DEFAULT '',
    oncelik     INTEGER NOT NULL DEFAULT 3,
    son_tarix   TEXT NOT NULL,
    veziyyet    TEXT NOT NULL DEFAULT 'qaralama',
    yaradildi   TEXT NOT NULL,
    qeyd        TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE hazir_mal (
    mehsul_kod  TEXT PRIMARY KEY REFERENCES mehsul (kod),
    say         INTEGER NOT NULL
);

CREATE TABLE yoxlama (
    id           INTEGER PRIMARY KEY,
    sifaris_kod  TEXT NOT NULL REFERENCES sifaris (kod),
    tarix        TEXT NOT NULL,
    yoxlanan     INTEGER NOT NULL,
    zay          INTEGER NOT NULL,
    qerar        TEXT NOT NULL
);

CREATE TABLE bildiris (
    id     INTEGER PRIMARY KEY,
    kod    TEXT NOT NULL,
    metn   TEXT NOT NULL,
    bagli  INTEGER NOT NULL DEFAULT 0
);
