// Apartado 2: cargar un caso nuevo.
const router = require('express').Router();
const db = require('../db');
const { requireLogin, flash } = require('../auth');
const { encrypt, initialsOf, caseCode } = require('../security');
const { CONSENT_VERSION, GENDERS, parseCase } = require('../cases');

router.use(requireLogin);

router.get('/nuevo', (req, res) => {
  res.render('case-form', { title: 'Cargar un caso', mode: 'new', values: {}, errors: [], GENDERS });
});

router.post('/nuevo', (req, res) => {
  const { values, errors } = parseCase(req.body, { requireConsent: true });
  if (errors.length) {
    return res.status(400).render('case-form', { title: 'Cargar un caso', mode: 'new', values, errors, GENDERS });
  }

  let code;
  do code = caseCode();
  while (db.prepare('SELECT 1 FROM cases WHERE code = ?').get(code));

  db.prepare(
    `INSERT INTO cases (code, owner_id, full_name_enc, initials, age, gender, country, diagnosis, symptoms,
       surgeries_accidents, personality, appearance, physical_description, other, consent_version, consent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  ).run(
    code, req.user.id, encrypt(values.full_name), initialsOf(values.full_name), values.age,
    values.gender || null, values.country, values.diagnosis, values.symptoms, values.surgeries_accidents,
    values.personality, values.appearance, values.physical_description, values.other, CONSENT_VERSION
  );

  flash(req, 'ok', `Caso ${code} cargado. La comunidad solo verá sus iniciales ✦`);
  res.redirect('/mis-casos');
});

module.exports = router;
