// Panel de administración: casos (datos completos), testimonios, videos y roles.
const router = require('express').Router();
const db = require('../db');
const { requireLogin, requireAdmin, flash } = require('../auth');
const { GENDERS, parseCase } = require('../cases');
const { updateCase, withNames } = require('../case-store');

router.use(requireLogin, requireAdmin);

router.get('/', (req, res) => res.redirect('/admin/casos'));

// ---------- Casos (datos completos) ----------
// La protección de identidad aplica a la comunidad; el administrador autorizado ve y gestiona todo.
router.get('/casos', (req, res) => {
  const q = String(req.query.q || '').trim().toLocaleLowerCase('es');
  let cases = db
    .prepare(
      `SELECT c.*, u.name AS owner_name, u.email AS owner_email,
         (SELECT COUNT(*) FROM follows f WHERE f.case_id = c.id) AS followers
       FROM cases c JOIN users u ON u.id = c.owner_id ORDER BY c.created_at DESC`
    )
    .all()
    .map(withNames);
  // El nombre está cifrado en la base de datos, así que la búsqueda se hace después de descifrar.
  if (q) {
    cases = cases.filter((c) =>
      [c.full_name, c.display_name, c.code, c.country, c.owner_name, c.owner_email].some((f) => String(f || '').toLocaleLowerCase('es').includes(q))
    );
  }
  res.render('admin/casos', { title: 'Casos', cases, q: req.query.q || '' });
});

function anyCase(req) {
  return db.prepare('SELECT * FROM cases WHERE id = ?').get(req.params.id);
}

router.get('/casos/:id/editar', (req, res) => {
  const c = anyCase(req);
  if (!c) return res.status(404).render('error', { title: 'Caso no encontrado', message: 'Ese caso no existe.' });
  res.render('case-form', { title: `Editar caso ${c.code}`, mode: 'admin', caseRow: c, values: withNames(c), errors: [], GENDERS });
});

router.post('/casos/:id/editar', (req, res) => {
  const c = anyCase(req);
  if (!c) return res.redirect('/admin/casos');
  const { values, errors } = parseCase(req.body, { requireConsent: false });
  if (errors.length) {
    return res.status(400).render('case-form', { title: `Editar caso ${c.code}`, mode: 'admin', caseRow: c, values, errors, GENDERS });
  }
  updateCase(c.id, values);
  flash(req, 'ok', `Caso ${c.code} actualizado.`);
  res.redirect('/admin/casos');
});

router.post('/casos/:id/eliminar', (req, res) => {
  const c = anyCase(req);
  if (c) {
    db.prepare('DELETE FROM cases WHERE id = ?').run(c.id);
    flash(req, 'info', `Caso ${c.code} eliminado definitivamente.`);
  }
  res.redirect('/admin/casos');
});

// ---------- Testimonios ----------
router.get('/testimonios', (req, res) => {
  const estado = ['pendiente', 'aprobado', 'rechazado'].includes(req.query.estado) ? req.query.estado : 'pendiente';
  const items = db
    .prepare(
      `SELECT t.*, u.name AS author_name, u.email AS author_email FROM testimonials t
       JOIN users u ON u.id = t.user_id WHERE t.status = ? ORDER BY t.created_at DESC`
    )
    .all(estado);
  const counts = Object.fromEntries(
    db.prepare('SELECT status, COUNT(*) AS n FROM testimonials GROUP BY status').all().map((r) => [r.status, r.n])
  );
  res.render('admin/testimonios', { title: 'Moderar testimonios', items, estado, counts });
});

router.post('/testimonios/:id', (req, res) => {
  const status = { aprobar: 'aprobado', rechazar: 'rechazado', pendiente: 'pendiente' }[req.body.accion];
  if (status) {
    db.prepare(
      `UPDATE testimonials SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?`
    ).run(status, String(req.body.nota || '').trim().slice(0, 500) || null, req.user.id, req.params.id);
    flash(req, 'ok', status === 'aprobado' ? 'Testimonio aprobado: ya aparece en la página principal.' : `Testimonio marcado como ${status}.`);
  }
  res.redirect(`/admin/testimonios?estado=${encodeURIComponent(req.body.desde || 'pendiente')}`);
});

// ---------- Videos ----------
function youtubeId(input) {
  const s = String(input || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
  return m ? m[1] : null;
}

router.get('/videos', (req, res) => {
  const videos = db.prepare('SELECT * FROM videos ORDER BY kind DESC, position, id').all();
  res.render('admin/videos', { title: 'Videos del proceso', videos });
});

router.post('/videos', (req, res) => {
  const kind = req.body.kind === 'principal' ? 'principal' : 'apoyo';
  const id = youtubeId(req.body.url);
  const title = String(req.body.title || '').trim().slice(0, 120);
  if (!id || !title) {
    flash(req, 'error', 'Necesitas un título y un enlace válido de YouTube.');
    return res.redirect('/admin/videos');
  }
  if (kind === 'principal') db.prepare("DELETE FROM videos WHERE kind = 'principal'").run();
  db.prepare('INSERT INTO videos (kind, title, description, youtube_id, position) VALUES (?, ?, ?, ?, ?)').run(
    kind, title, String(req.body.description || '').trim().slice(0, 300) || null, id,
    Number.parseInt(req.body.position, 10) || 0
  );
  flash(req, 'ok', 'Video guardado.');
  res.redirect('/admin/videos');
});

router.post('/videos/:id/eliminar', (req, res) => {
  db.prepare('DELETE FROM videos WHERE id = ?').run(req.params.id);
  flash(req, 'info', 'Video eliminado.');
  res.redirect('/admin/videos');
});

// ---------- Usuarios ----------
router.get('/usuarios', (req, res) => {
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
         (SELECT COUNT(*) FROM cases c WHERE c.owner_id = u.id) AS cases
       FROM users u ORDER BY u.created_at DESC`
    )
    .all();
  res.render('admin/usuarios', { title: 'Usuarios', users });
});

router.post('/usuarios/:id/rol', (req, res) => {
  const role = req.body.role === 'admin' ? 'admin' : 'user';
  if (Number(req.params.id) === req.user.id) {
    flash(req, 'error', 'No puedes cambiar tu propio rol.');
  } else {
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
    flash(req, 'ok', 'Rol actualizado.');
  }
  res.redirect('/admin/usuarios');
});

module.exports = router;
