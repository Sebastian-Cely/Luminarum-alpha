// Datos ficticios para probar la plataforma en local. NO usar en producción.
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const db = require('../src/db');
const { encrypt, initialsOf, caseCode } = require('../src/security');
const { CONSENT_VERSION } = require('../src/cases');
const demo = require('./demo-data');

if (process.env.NODE_ENV === 'production') { console.error('No ejecutes el seed en producción.'); process.exit(1); }

const hash = bcrypt.hashSync(demo.DEMO_PASSWORD, 10);
const users = demo.users.map(({ name, email, role }) => {
  db.prepare('INSERT OR IGNORE INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(name, email, hash, role);
  return db.prepare('SELECT id FROM users WHERE email = ?').get(email).id;
});

demo.cases.forEach((c, i) => {
  const owner = users[1 + (i % 2)];
  db.prepare(`INSERT INTO cases (code, owner_id, full_name_enc, initials, age, gender, country, diagnosis, symptoms,
      surgeries_accidents, personality, appearance, physical_description, other, consent_version, consent_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, datetime('now'), datetime('now', ?), datetime('now', ?))`)
    .run(caseCode(), owner, encrypt(c[0]), initialsOf(c[0]), c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], CONSENT_VERSION, `-${i} days`, `-${i} days`);
});

for (const t of demo.testimonials) {
  db.prepare(`INSERT INTO testimonials (user_id, about, display_name, title, body, status, reviewed_by, reviewed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, CASE WHEN ? IS NULL THEN NULL ELSE datetime('now') END)`)
    .run(users[t.userIndex], t.about, t.display_name, t.title, t.body, t.status,
      t.reviewedBy == null ? null : users[t.reviewedBy], t.reviewedBy);
}

console.log(`✦ Datos demo cargados. Usuarios: ${demo.users.map((u) => u.email).join(', ')} · contraseña: ${demo.DEMO_PASSWORD}`);
