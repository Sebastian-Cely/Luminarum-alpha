// Modo demo del servidor (DEMO_MODE=true): barra de aviso, botones de cuentas de prueba en «Ingresar»
// y botón «Reiniciar demo». Sirve para que el cliente valide los cambios en un servidor real.
// Nunca se activa con NODE_ENV=production.
const bcrypt = require('bcryptjs');
const db = require('./db');
const { parseCase } = require('./cases');
const { insertCase } = require('./case-store');
const demo = require('../scripts/demo-data');

const requested = process.env.DEMO_MODE === 'true';
if (requested && process.env.NODE_ENV === 'production') {
  throw new Error('DEMO_MODE no se puede usar con NODE_ENV=production: expone cuentas de prueba.');
}
const enabled = requested;

// Lo que necesitan las plantillas (barra y botones de cuentas).
const locals = {
  note: 'Los datos son ficticios y se pueden reiniciar en cualquier momento.',
  password: demo.DEMO_PASSWORD,
  users: demo.users.map((u) => ({ email: u.email, label: `${u.name.split(' ')[0]} · ${u.role === 'admin' ? 'Administrador' : 'Usuario'}` })),
  canReset: true,
};

// Borra las cuentas de prueba (y en cascada sus casos, seguimientos y testimonios) y las vuelve a crear
// con los datos de scripts/demo-data.js. No toca otras cuentas ni los videos.
function resetDemoData() {
  const sqlDaysAgo = (n) => db.prepare("SELECT datetime('now', ?) AS d").get(`-${n} days`).d;
  db.exec('BEGIN');
  try {
    const del = db.prepare('DELETE FROM users WHERE email = ?');
    for (const u of demo.users) del.run(u.email);

    const hash = bcrypt.hashSync(demo.DEMO_PASSWORD, 10);
    const ids = demo.users.map(({ name, email, role }) =>
      Number(db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(name, email, hash, role).lastInsertRowid)
    );

    const caseIds = demo.cases.map((row, i) => {
      const { values, errors } = parseCase(demo.caseBody(row), { requireConsent: false });
      if (errors.length) throw new Error(`Caso de prueba ${i} inválido: ${errors.join(' ')}`);
      const code = insertCase(ids[1 + (i % 2)], values, { createdAt: sqlDaysAgo(10 + i) });
      return db.prepare('SELECT id FROM cases WHERE code = ?').get(code).id;
    });

    for (const f of demo.follows) {
      db.prepare('INSERT INTO follows (user_id, case_id, created_at) VALUES (?, ?, ?)')
        .run(ids[f.userIndex], caseIds[f.caseIndex], sqlDaysAgo(f.daysAgo));
    }

    for (const t of demo.testimonials) {
      db.prepare(`INSERT INTO testimonials (user_id, about, display_name, title, body, status, reviewed_by, reviewed_at)
        VALUES (?, ?, ?, '', ?, ?, ?, CASE WHEN ? IS NULL THEN NULL ELSE datetime('now') END)`)
        .run(ids[t.userIndex], t.about, t.display_name, t.body, t.status,
          t.reviewedBy == null ? null : ids[t.reviewedBy], t.reviewedBy);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { enabled, locals, resetDemoData };
