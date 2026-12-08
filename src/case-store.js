// Lectura y escritura de casos en SQLite (servidor). Centraliza el cifrado de nombres y apellidos.
const db = require('./db');
const { encrypt, decrypt, caseCode } = require('./security');
const { initialsOf } = require('./anonymize');
const { CONSENT_VERSION } = require('./cases');

const TEXT_COLS = ['age', 'gender', 'country', 'diagnosis', 'symptoms', 'surgeries_accidents', 'personality', 'appearance', 'physical_description', 'other'];

// Columnas calculadas a partir de los valores validados por parseCase().
function nameCols(v) {
  return {
    full_name_enc: encrypt(v.full_name),
    names_enc: encrypt(v.names),
    surnames_enc: encrypt(v.surnames || ''),
    display_name: v.display_name,
    initials: initialsOf(v.display_name),
  };
}

function insertCase(ownerId, v, { createdAt } = {}) {
  let code;
  do code = caseCode();
  while (db.prepare('SELECT 1 FROM cases WHERE code = ?').get(code));
  const cols = { code, owner_id: ownerId, ...nameCols(v), ...pick(v), consent_version: CONSENT_VERSION };
  const keys = Object.keys(cols);
  const when = createdAt ? '?' : "datetime('now')";
  db.prepare(
    `INSERT INTO cases (${keys.join(', ')}, consent_at, created_at, updated_at)
     VALUES (${keys.map(() => '?').join(', ')}, datetime('now'), ${when}, ${when})`
  ).run(...keys.map((k) => cols[k]), ...(createdAt ? [createdAt, createdAt] : []));
  return code;
}

function updateCase(id, v) {
  const cols = { ...nameCols(v), ...pick(v) };
  const keys = Object.keys(cols);
  db.prepare(`UPDATE cases SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`)
    .run(...keys.map((k) => cols[k]), id);
}

function pick(v) {
  const out = {};
  for (const k of TEXT_COLS) out[k] = k === 'gender' ? v.gender || null : v[k] ?? null;
  return out;
}

// Agrega los nombres descifrados. Solo para quien cargó el caso o un administrador.
function withNames(row) {
  return {
    ...row,
    full_name: decrypt(row.full_name_enc),
    names: row.names_enc ? decrypt(row.names_enc) : decrypt(row.full_name_enc),
    surnames: row.surnames_enc ? decrypt(row.surnames_enc) : '',
  };
}

module.exports = { insertCase, updateCase, withNames };
