const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'luminarum.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Casos. Nombres y apellidos se guardan cifrados (AES-256-GCM): solo los ven quien cargó el caso
-- y los administradores. La comunidad ve display_name (primer nombre + primer apellido).
CREATE TABLE IF NOT EXISTS cases (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  code                 TEXT NOT NULL UNIQUE,
  owner_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name_enc        TEXT NOT NULL,
  names_enc            TEXT,
  surnames_enc         TEXT,
  display_name         TEXT,
  initials             TEXT NOT NULL,
  age                  INTEGER,
  gender               TEXT,
  country              TEXT,
  diagnosis            TEXT,
  symptoms             TEXT,
  surgeries_accidents  TEXT,
  personality          TEXT,
  appearance           TEXT,
  physical_description TEXT,
  other                TEXT,
  consent_version      TEXT NOT NULL,
  consent_at           TEXT NOT NULL,
  created_at           TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at           TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_cases_owner   ON cases(owner_id);
CREATE INDEX IF NOT EXISTS idx_cases_created ON cases(created_at);

CREATE TABLE IF NOT EXISTS follows (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  case_id    INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, case_id)
);

CREATE TABLE IF NOT EXISTS testimonials (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  about        TEXT NOT NULL CHECK (about IN ('propio','tercero')),
  display_name TEXT NOT NULL,
  title        TEXT NOT NULL DEFAULT '', -- ya no se pide en el formulario
  body         TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','aprobado','rechazado')),
  review_note  TEXT,
  reviewed_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at  TEXT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_testimonials_status ON testimonials(status);

-- Videos del apartado 1 (explicación de la plataforma y sonidos de apoyo)
CREATE TABLE IF NOT EXISTS videos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  kind        TEXT NOT NULL CHECK (kind IN ('principal','apoyo')),
  title       TEXT NOT NULL,
  description TEXT,
  youtube_id  TEXT NOT NULL,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// ---------- Migraciones de bases creadas con versiones anteriores ----------
const caseCols = db.prepare('PRAGMA table_info(cases)').all().map((c) => c.name);
for (const col of ['names_enc', 'surnames_enc', 'display_name']) {
  if (!caseCols.includes(col)) db.exec(`ALTER TABLE cases ADD COLUMN ${col} TEXT`);
}
// Casos anteriores a la separación nombres/apellidos: primera palabra = nombre, resto = apellidos.
// Quien cargó el caso o un administrador puede corregirlo desde el formulario de edición.
const pending = db.prepare('SELECT id, full_name_enc FROM cases WHERE display_name IS NULL').all();
if (pending.length) {
  const { encrypt, decrypt } = require('./security');
  const { referenceName, initialsOf } = require('./anonymize');
  const upd = db.prepare('UPDATE cases SET names_enc = ?, surnames_enc = ?, display_name = ?, initials = ? WHERE id = ?');
  for (const row of pending) {
    const [names, ...rest] = decrypt(row.full_name_enc).split(/\s+/);
    const surnames = rest.join(' ');
    const display = referenceName(names, surnames);
    upd.run(encrypt(names), encrypt(surnames), display, initialsOf(display), row.id);
  }
}

module.exports = db;
