// Apartado II: cargar un caso nuevo.
const router = require('express').Router();
const { requireLogin, flash } = require('../auth');
const { GENDERS, parseCase } = require('../cases');
const { insertCase } = require('../case-store');

router.use(requireLogin);

router.get('/nuevo', (req, res) => {
  res.render('case-form', { title: 'Cargar un caso', mode: 'new', values: {}, errors: [], GENDERS });
});

router.post('/nuevo', (req, res) => {
  const { values, errors } = parseCase(req.body, { requireConsent: true });
  if (errors.length) {
    return res.status(400).render('case-form', { title: 'Cargar un caso', mode: 'new', values, errors, GENDERS });
  }
  const code = insertCase(req.user.id, values);
  flash(req, 'ok', `Caso ${code} cargado. Sus datos personales quedan protegidos y la comunidad lo verá como «${values.display_name}».`);
  res.redirect('/mis-casos');
});

module.exports = router;
