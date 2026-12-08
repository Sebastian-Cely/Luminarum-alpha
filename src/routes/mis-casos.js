// Apartado IV: mis casos (cargados = editar/eliminar; en seguimiento = solo ver, con contador de días).
const router = require('express').Router();
const db = require('../db');
const { requireLogin, flash } = require('../auth');
const { anonymizeCase } = require('../anonymize');
const { GENDERS, parseCase, followProgress } = require('../cases');
const { updateCase, withNames } = require('../case-store');

router.use(requireLogin);

router.get('/', (req, res) => {
  const uid = req.user.id;
  const own = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM follows f WHERE f.case_id = c.id) AS followers
       FROM cases c WHERE owner_id = ? ORDER BY created_at DESC`
    )
    .all(uid)
    .map(withNames);

  const following = db
    .prepare(
      `SELECT c.*, f.created_at AS followed_at FROM follows f JOIN cases c ON c.id = f.case_id
       WHERE f.user_id = ? ORDER BY f.created_at DESC`
    )
    .all(uid)
    .map((c) => ({ ...anonymizeCase(c), followed_at: c.followed_at, progress: followProgress(c.followed_at) }));

  const tab = req.query.vista === 'seguimiento' ? 'seguimiento' : 'cargados';
  res.render('mis-casos', { title: 'Mis casos', own, following, tab });
});

function ownCase(req) {
  return db.prepare('SELECT * FROM cases WHERE id = ? AND owner_id = ?').get(req.params.id, req.user.id);
}

router.get('/:id/editar', (req, res) => {
  const c = ownCase(req);
  if (!c) return res.status(404).render('error', { title: 'Caso no encontrado', message: 'Ese caso no existe o no lo cargaste tú.' });
  res.render('case-form', { title: `Editar caso ${c.code}`, mode: 'edit', caseRow: c, values: withNames(c), errors: [], GENDERS });
});

router.post('/:id/editar', (req, res) => {
  const c = ownCase(req);
  if (!c) return res.redirect('/mis-casos');
  const { values, errors } = parseCase(req.body, { requireConsent: false });
  if (errors.length) {
    return res.status(400).render('case-form', { title: `Editar caso ${c.code}`, mode: 'edit', caseRow: c, values, errors, GENDERS });
  }
  updateCase(c.id, values);
  flash(req, 'ok', `Caso ${c.code} actualizado.`);
  res.redirect('/mis-casos');
});

router.post('/:id/eliminar', (req, res) => {
  const c = ownCase(req);
  if (c) {
    db.prepare('DELETE FROM cases WHERE id = ? AND owner_id = ?').run(c.id, req.user.id);
    flash(req, 'info', `Caso ${c.code} eliminado definitivamente.`);
  }
  res.redirect('/mis-casos');
});

module.exports = router;
