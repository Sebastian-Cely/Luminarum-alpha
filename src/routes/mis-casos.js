// Apartado 4: gestión de mis casos (cargados = editar/eliminar; en seguimiento = solo ver).
const router = require('express').Router();
const db = require('../db');
const { requireLogin, flash } = require('../auth');
const { encrypt, decrypt, initialsOf, anonymizeCase } = require('../security');
const { GENDERS, parseCase } = require('../cases');

router.use(requireLogin);

router.get('/', (req, res) => {
  const uid = req.user.id;
  const own = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM follows f WHERE f.case_id = c.id) AS followers
       FROM cases c WHERE owner_id = ? ORDER BY created_at DESC`
    )
    .all(uid)
    .map((c) => ({ ...c, full_name: decrypt(c.full_name_enc) }));

  const following = db
    .prepare(
      `SELECT c.*, f.created_at AS followed_at FROM follows f JOIN cases c ON c.id = f.case_id
       WHERE f.user_id = ? ORDER BY f.created_at DESC`
    )
    .all(uid)
    .map((c) => ({ ...anonymizeCase(c), followed_at: c.followed_at }));

  const tab = req.query.vista === 'seguimiento' ? 'seguimiento' : 'cargados';
  res.render('mis-casos', { title: 'Mis casos', own, following, tab });
});

function ownCase(req) {
  return db.prepare('SELECT * FROM cases WHERE id = ? AND owner_id = ?').get(req.params.id, req.user.id);
}

router.get('/:id/editar', (req, res) => {
  const c = ownCase(req);
  if (!c) return res.status(404).render('error', { title: 'Caso no encontrado', message: 'Ese caso no existe o no lo cargaste tú.' });
  res.render('case-form', {
    title: `Editar caso ${c.code}`,
    mode: 'edit',
    caseRow: c,
    values: { ...c, full_name: decrypt(c.full_name_enc) },
    errors: [],
    GENDERS,
  });
});

router.post('/:id/editar', (req, res) => {
  const c = ownCase(req);
  if (!c) return res.redirect('/mis-casos');
  const { values, errors } = parseCase(req.body, { requireConsent: false });
  if (errors.length) {
    return res.status(400).render('case-form', { title: `Editar caso ${c.code}`, mode: 'edit', caseRow: c, values, errors, GENDERS });
  }
  db.prepare(
    `UPDATE cases SET full_name_enc = ?, initials = ?, age = ?, gender = ?, country = ?, diagnosis = ?, symptoms = ?,
       surgeries_accidents = ?, personality = ?, appearance = ?, physical_description = ?, other = ?, updated_at = datetime('now')
     WHERE id = ? AND owner_id = ?`
  ).run(
    encrypt(values.full_name), initialsOf(values.full_name), values.age, values.gender || null, values.country,
    values.diagnosis, values.symptoms, values.surgeries_accidents, values.personality, values.appearance,
    values.physical_description, values.other, c.id, req.user.id
  );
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
