require('dotenv').config({ quiet: true });
const path = require('node:path');
const express = require('express');
const cookieSession = require('cookie-session');
const helmet = require('helmet');

const db = require('./db');
const { loadUser, exposeFlash } = require('./auth');
const { csrf } = require('./security');
const demoMode = require('./demo-mode');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET es obligatorio en producción.');
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
if (isProd) app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https://i.ytimg.com'],
        frameSrc: ['https://www.youtube-nocookie.com'],
        scriptSrc: ["'self'"],
      },
    },
  })
);

app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: isProd ? '7d' : 0 }));
app.use(express.urlencoded({ extended: false, limit: '200kb' }));
app.use(
  cookieSession({
    name: 'lum_sess',
    secret: process.env.SESSION_SECRET || 'luminarum-dev-secret', // solo desarrollo
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 7,
  })
);

app.use(loadUser);
app.use(exposeFlash);
app.use(csrf);
app.use((req, res, next) => {
  res.locals.path = req.path;
  res.locals.demo = demoMode.enabled ? demoMode.locals : null;
  res.locals.fmtDate = (s) =>
    s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  if (req.user && req.user.role === 'admin') {
    res.locals.pendingTestimonials = db
      .prepare("SELECT COUNT(*) AS n FROM testimonials WHERE status = 'pendiente'")
      .get().n;
  }
  next();
});

if (demoMode.enabled) {
  // Reinicia los datos de prueba y cierra la sesión (las cuentas de prueba se vuelven a crear).
  app.post('/demo/reiniciar', (req, res) => {
    demoMode.resetDemoData();
    req.session = { flash: { type: 'ok', text: 'La demo volvió a los datos iniciales.' } };
    res.redirect('/');
  });
}

app.use(require('./routes/home'));
app.use(require('./routes/auth'));
app.use('/proceso', require('./routes/proceso'));
app.use('/casos', require('./routes/casos'));
app.use('/comunidad', require('./routes/comunidad'));
app.use('/mis-casos', require('./routes/mis-casos'));
app.use('/testimonios', require('./routes/testimonios'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => {
  res.status(404).render('error', { title: 'Página no encontrada', message: 'Este camino no existe… todavía.' });
});

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Algo salió mal', message: 'Ocurrió un error inesperado. Intenta de nuevo.' });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Luminarum · Acompañamiento Energético en http://localhost:${port}`);
  if (demoMode.enabled) console.log('Modo demo activo: cuentas de prueba visibles en /ingresar (DEMO_MODE=true).');
});
