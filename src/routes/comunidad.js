// Apartado III: casos de la comunidad (5 a la vez, aleatorios o más recientes).
const router = require('express').Router();
const db = require('../db');
const { requireLogin, flash } = require('../auth');
const { anonymizeCase } = require('../security');

router.use(requireLogin);

const PAGE = 5;

router.get('/', (req, res) => {
  const modo = req.query.modo === 'recientes' ? 'recientes' : 'aleatorio';
  const pagina = Math.max(1, Number.parseInt(req.query.pagina, 10) || 1);
  const uid = req.user.id;

  const total = db.prepare('SELECT COUNT(*) AS n FROM cases WHERE owner_id <> ?').get(uid).n;

  const base = `SELECT c.*, EXISTS(SELECT 1 FROM follows f WHERE f.case_id = c.id AND f.user_id = ?) AS following
                FROM cases c WHERE c.owner_id <> ?`;
  const rows =
    modo === 'recientes'
      ? db.prepare(`${base} ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`).all(uid, uid, PAGE, (pagina - 1) * PAGE)
      : db.prepare(`${base} ORDER BY RANDOM() LIMIT ?`).all(uid, uid, PAGE);

  const cases = rows.map((r) => ({ ...anonymizeCase(r), following: !!r.following }));
  res.render('comunidad', {
    title: 'Casos de la comunidad',
    cases,
    modo,
    pagina,
    hasMore: modo === 'recientes' && pagina * PAGE < total,
    total,
  });
});

function back(req) {
  const ref = String(req.body.volver || '');
  return ref.startsWith('/') && !ref.startsWith('//') ? ref : '/comunidad';
}

router.post('/:id/seguir', (req, res) => {
  const c = db.prepare('SELECT id, code, owner_id, display_name FROM cases WHERE id = ?').get(req.params.id);
  if (!c || c.owner_id === req.user.id) return res.redirect(back(req));
  db.prepare('INSERT OR IGNORE INTO follows (user_id, case_id) VALUES (?, ?)').run(req.user.id, c.id);
  flash(req, 'ok', `Guardaste el caso de ${c.display_name}. Lo encuentras en «Mis casos → Casos en seguimiento».`);
  res.redirect(back(req));
});

router.post('/:id/dejar', (req, res) => {
  const r = db.prepare('DELETE FROM follows WHERE user_id = ? AND case_id = ?').run(req.user.id, req.params.id);
  if (r.changes) flash(req, 'info', 'Dejaste de seguir el caso.');
  res.redirect(back(req));
});

module.exports = router;
