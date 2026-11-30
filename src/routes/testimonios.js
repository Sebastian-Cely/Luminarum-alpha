// Apartado 5: testimonios. Los usuarios los envían; un administrador los aprueba.
const router = require('express').Router();
const db = require('../db');
const { requireLogin, flash } = require('../auth');

router.use(requireLogin);

function listMine(uid) {
  return db.prepare('SELECT * FROM testimonials WHERE user_id = ? ORDER BY created_at DESC').all(uid);
}

router.get('/', (req, res) => {
  res.render('testimonios', { title: 'Testimonios', mine: listMine(req.user.id), values: { about: 'propio' }, errors: [] });
});

router.post('/', (req, res) => {
  const about = req.body.about === 'tercero' ? 'tercero' : 'propio';
  const values = {
    about,
    display_name: String(req.body.display_name || '').trim().slice(0, 60),
    title: String(req.body.title || '').trim().slice(0, 120),
    body: String(req.body.body || '').trim().slice(0, 3000),
  };
  const errors = [];
  if (!values.display_name) errors.push('Indica cómo quieres que aparezca el nombre (puede ser un seudónimo o iniciales).');
  if (values.title.length < 3) errors.push('Escribe un título para el testimonio.');
  if (values.body.length < 30) errors.push('El testimonio debe tener al menos 30 caracteres.');
  if (about === 'tercero' && !req.body.consent_third) errors.push('Confirma que la persona autorizó compartir su testimonio.');
  if (!req.body.consent_publish) errors.push('Debes autorizar la publicación del testimonio.');

  if (errors.length) {
    return res.status(400).render('testimonios', { title: 'Testimonios', mine: listMine(req.user.id), values, errors });
  }
  db.prepare('INSERT INTO testimonials (user_id, about, display_name, title, body) VALUES (?, ?, ?, ?, ?)').run(
    req.user.id, values.about, values.display_name, values.title, values.body
  );
  flash(req, 'ok', 'Gracias por compartir. Tu testimonio quedó pendiente de revisión ✦');
  res.redirect('/testimonios');
});

router.post('/:id/eliminar', (req, res) => {
  const r = db.prepare('DELETE FROM testimonials WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (r.changes) flash(req, 'info', 'Testimonio eliminado.');
  res.redirect('/testimonios');
});

module.exports = router;
