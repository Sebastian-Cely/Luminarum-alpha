const db = require('./db');

function loadUser(req, res, next) {
  res.locals.user = null;
  if (req.session.userId) {
    const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.session.userId);
    if (user) {
      req.user = user;
      res.locals.user = user;
    } else {
      req.session.userId = null;
    }
  }
  next();
}

function requireLogin(req, res, next) {
  if (req.user) return next();
  req.session.returnTo = req.originalUrl;
  flash(req, 'info', 'Inicia sesión para entrar a este apartado.');
  res.redirect('/ingresar');
}

function requireAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403).render('error', { title: 'Acceso restringido', message: 'Este apartado es solo para administradores.' });
}

function flash(req, type, text) {
  req.session.flash = { type, text };
}

function exposeFlash(req, res, next) {
  res.locals.flash = req.session.flash || null;
  req.session.flash = null;
  next();
}

module.exports = { loadUser, requireLogin, requireAdmin, flash, exposeFlash };
