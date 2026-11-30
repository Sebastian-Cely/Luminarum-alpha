const router = require('express').Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { flash } = require('../auth');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).render('error', { title: 'Demasiados intentos', message: 'Espera unos minutos antes de volver a intentarlo.' }),
});

const registrationOpen = () => process.env.ALLOW_REGISTRATION !== 'false';

router.get('/ingresar', (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('login', { title: 'Ingresar', registrationOpen: registrationOpen(), values: {} });
});

router.post('/ingresar', limiter, (req, res) => {
  const email = String(req.body.email || '').trim();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).render('login', {
      title: 'Ingresar',
      registrationOpen: registrationOpen(),
      values: { email },
      error: 'Correo o contraseña incorrectos.',
    });
  }
  const returnTo = req.session.returnTo;
  req.session = null; // rota la sesión al autenticarse
  req.session = { userId: user.id };
  flash(req, 'ok', `Bienvenida/o, ${user.name.split(' ')[0]} ✦`);
  res.redirect(returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/');
});

router.get('/registro', (req, res) => {
  if (!registrationOpen()) return res.redirect('/ingresar');
  if (req.user) return res.redirect('/');
  res.render('register', { title: 'Crear cuenta', values: {} });
});

router.post('/registro', limiter, (req, res) => {
  if (!registrationOpen()) return res.redirect('/ingresar');
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const values = { name, email };

  let error = null;
  if (name.length < 2 || name.length > 80) error = 'Escribe tu nombre (2 a 80 caracteres).';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error = 'Escribe un correo válido.';
  else if (password.length < 8) error = 'La contraseña debe tener al menos 8 caracteres.';
  else if (password !== req.body.password2) error = 'Las contraseñas no coinciden.';
  else if (!req.body.terms) error = 'Debes aceptar la política de tratamiento de datos.';
  else if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) error = 'Ya existe una cuenta con ese correo.';

  if (error) return res.status(400).render('register', { title: 'Crear cuenta', values, error });

  const hash = bcrypt.hashSync(password, 12);
  const { lastInsertRowid } = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name, email, hash);
  req.session = null;
  req.session = { userId: Number(lastInsertRowid) };
  flash(req, 'ok', 'Tu cuenta fue creada. ¡Bienvenida/o a la comunidad! ✦');
  res.redirect('/');
});

router.post('/salir', (req, res) => {
  req.session = null;
  res.redirect('/');
});

router.get('/privacidad', (req, res) => res.render('privacy', { title: 'Tratamiento de datos' }));

module.exports = router;
