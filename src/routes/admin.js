// Panel de administración: moderar testimonios, gestionar videos y roles.
const router = require('express').Router();
const db = require('../db');
const { requireLogin, requireAdmin, flash } = require('../auth');

router.use(requireLogin, requireAdmin);

router.get('/', (req, res) => res.redirect('/admin/testimonios'));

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
