// Demo estática de Luminarum para GitHub Pages.
// Reproduce en el navegador las rutas del servidor Express (src/routes) y usa las mismas plantillas EJS,
// precompiladas por scripts/build-pages.js. Los datos son ficticios y se guardan en localStorage.
(function () {
  'use strict';

  const { initialsOf, anonymizeCase } = LUM.require('anonymize');
  const { CONSENT_VERSION, GENDERS, parseCase } = LUM.require('cases');
  const DEMO = LUM.require('demo-data');
  const TEMPLATES = window.LUM_TEMPLATES;
  const STORAGE_KEY = 'luminarum-demo-v1';

  // ---------- Fechas con el formato de SQLite (UTC, "YYYY-MM-DD HH:MM:SS") ----------
  const sqlDate = (d) => d.toISOString().replace('T', ' ').slice(0, 19);
  const now = () => sqlDate(new Date());
  const daysAgo = (n) => sqlDate(new Date(Date.now() - n * 86400000));
  const fmtDate = (s) =>
    s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  function caseCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (const b of crypto.getRandomValues(new Uint8Array(6))) s += alphabet[b % alphabet.length];
    return `LUM-${s}`;
  }

  // ---------- "Base de datos" en el navegador ----------
  function freshState() {
    const db = { users: [], cases: [], follows: [], testimonials: [], videos: [], seq: { users: 0, cases: 0, testimonials: 0, videos: 0 } };
    const ids = DEMO.users.map((u) => {
      const id = ++db.seq.users;
      db.users.push({ id, name: u.name, email: u.email, password: DEMO.DEMO_PASSWORD, role: u.role, created_at: now() });
      return id;
    });
    DEMO.cases.forEach((c, i) => {
      const date = daysAgo(i);
      db.cases.push({
        id: ++db.seq.cases, code: caseCode(), owner_id: ids[1 + (i % 2)], full_name: c[0], initials: initialsOf(c[0]),
        age: c[1], gender: c[2], country: c[3], diagnosis: c[4], symptoms: c[5], surgeries_accidents: c[6],
        personality: c[7], appearance: c[8], physical_description: c[9], other: '',
        consent_version: CONSENT_VERSION, consent_at: now(), created_at: date, updated_at: date,
      });
    });
    for (const t of DEMO.testimonials) {
      db.testimonials.push({
        id: ++db.seq.testimonials, user_id: ids[t.userIndex], about: t.about, display_name: t.display_name,
        title: t.title, body: t.body, status: t.status, review_note: null,
        reviewed_by: t.reviewedBy == null ? null : ids[t.reviewedBy], reviewed_at: t.reviewedBy == null ? null : now(),
        created_at: now(),
      });
    }
    return { db, session: { userId: null, flash: null, returnTo: null } };
  }

  let state;
  try { state = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { state = null; }
  if (!state || !state.db) state = freshState();
  const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* modo privado: queda en memoria */ } };
  const db = () => state.db;
  const session = () => state.session;

  // ---------- Respuestas ----------
  const render = (view, locals = {}) => ({ view, locals });
  const redirect = (url) => ({ redirect: url });
  const flash = (type, text) => { session().flash = { type, text }; };
  const notFound = (title = 'Página no encontrada', message = 'Este camino no existe… todavía.') => render('error', { title, message });
  const desc = (key) => (a, b) => (a[key] < b[key] ? 1 : a[key] > b[key] ? -1 : b.id - a.id);
  const userById = (id) => db().users.find((u) => u.id === id);

  function requireLogin(req) {
    if (req.user) return null;
    session().returnTo = req.url;
    flash('info', 'Inicia sesión para entrar a este apartado.');
    return redirect('/ingresar');
  }
  function requireAdmin(req) {
    return requireLogin(req) || (req.user.role === 'admin' ? null : render('error', { title: 'Acceso restringido', message: 'Este apartado es solo para administradores.' }));
  }
  const loggedIn = (fn) => (req) => requireLogin(req) || fn(req);
  const adminOnly = (fn) => (req) => requireAdmin(req) || fn(req);

  // ---------- Rutas (equivalentes a src/routes/*.js) ----------
  const routes = [];
  const on = (method, pattern, handler) => {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '/?$');
    routes.push({ method, re, keys, handler });
  };

  // Inicio
  on('GET', '/', (req) => {
    const testimonials = db().testimonials.filter((t) => t.status === 'aprobado').sort(desc('reviewed_at')).slice(0, 6);
    const stats = req.user ? {
      mine: db().cases.filter((c) => c.owner_id === req.user.id).length,
      following: db().follows.filter((f) => f.user_id === req.user.id).length,
      community: db().cases.length,
    } : null;
    return render('home', { title: 'Inicio', testimonials, stats });
  });

  // Sesión
  on('GET', '/ingresar', (req) => (req.user ? redirect('/') : render('login', { title: 'Ingresar', registrationOpen: true, values: {} })));
  on('POST', '/ingresar', (req) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = db().users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.password !== String(req.body.password || '')) {
      return render('login', { title: 'Ingresar', registrationOpen: true, values: { email }, error: 'Correo o contraseña incorrectos.' });
    }
    const returnTo = session().returnTo;
    state.session = { userId: user.id, flash: null, returnTo: null };
    flash('ok', `Bienvenida/o, ${user.name.split(' ')[0]} ✦`);
    return redirect(returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/');
  });
  on('GET', '/registro', (req) => (req.user ? redirect('/') : render('register', { title: 'Crear cuenta', values: {} })));
  on('POST', '/registro', (req) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    let error = null;
    if (name.length < 2 || name.length > 80) error = 'Escribe tu nombre (2 a 80 caracteres).';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error = 'Escribe un correo válido.';
    else if (password.length < 8) error = 'La contraseña debe tener al menos 8 caracteres.';
    else if (password !== req.body.password2) error = 'Las contraseñas no coinciden.';
    else if (!req.body.terms) error = 'Debes aceptar la política de tratamiento de datos.';
    else if (db().users.some((u) => u.email.toLowerCase() === email)) error = 'Ya existe una cuenta con ese correo.';
    if (error) return render('register', { title: 'Crear cuenta', values: { name, email }, error });
    const id = ++db().seq.users;
    db().users.push({ id, name, email, password, role: 'user', created_at: now() });
    state.session = { userId: id, flash: null, returnTo: null };
    flash('ok', 'Tu cuenta fue creada. ¡Bienvenida/o a la comunidad! ✦');
    return redirect('/');
  });
  on('POST', '/salir', () => { state.session = { userId: null, flash: null, returnTo: null }; return redirect('/'); });
  on('GET', '/privacidad', () => render('privacy', { title: 'Tratamiento de datos' }));

  // I. El proceso
  on('GET', '/proceso', () => {
    const videos = [...db().videos].sort((a, b) => a.position - b.position || a.id - b.id);
    return render('proceso', {
      title: 'El proceso de sanación',
      principal: videos.find((v) => v.kind === 'principal') || null,
      apoyo: videos.filter((v) => v.kind === 'apoyo'),
    });
  });

  // II. Cargar un caso
  on('GET', '/casos/nuevo', loggedIn(() => render('case-form', { title: 'Cargar un caso', mode: 'new', values: {}, errors: [], GENDERS })));
  on('POST', '/casos/nuevo', loggedIn((req) => {
    const { values, errors } = parseCase(req.body, { requireConsent: true });
    if (errors.length) return render('case-form', { title: 'Cargar un caso', mode: 'new', values, errors, GENDERS });
    let code;
    do code = caseCode(); while (db().cases.some((c) => c.code === code));
    db().cases.push({
      id: ++db().seq.cases, code, owner_id: req.user.id, full_name: values.full_name, initials: initialsOf(values.full_name),
      age: values.age, gender: values.gender || null, country: values.country, diagnosis: values.diagnosis, symptoms: values.symptoms,
      surgeries_accidents: values.surgeries_accidents, personality: values.personality, appearance: values.appearance,
      physical_description: values.physical_description, other: values.other,
      consent_version: CONSENT_VERSION, consent_at: now(), created_at: now(), updated_at: now(),
    });
    flash('ok', `Caso ${code} cargado. La comunidad solo verá sus iniciales ✦`);
    return redirect('/mis-casos');
  }));

  // III. Casos de la comunidad
  const PAGE = 5;
  on('GET', '/comunidad', loggedIn((req) => {
    const modo = req.query.get('modo') === 'recientes' ? 'recientes' : 'aleatorio';
    const pagina = Math.max(1, Number.parseInt(req.query.get('pagina'), 10) || 1);
    const uid = req.user.id;
    const others = db().cases.filter((c) => c.owner_id !== uid);
    let rows;
    if (modo === 'recientes') rows = [...others].sort(desc('created_at')).slice((pagina - 1) * PAGE, pagina * PAGE);
    else {
      rows = [...others];
      for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
      rows = rows.slice(0, PAGE);
    }
    const cases = rows.map((r) => ({ ...anonymizeCase(r), following: db().follows.some((f) => f.case_id === r.id && f.user_id === uid) }));
    return render('comunidad', {
      title: 'Casos de la comunidad', cases, modo, pagina,
      hasMore: modo === 'recientes' && pagina * PAGE < others.length, total: others.length,
    });
  }));
  const back = (req) => { const ref = String(req.body.volver || ''); return ref.startsWith('/') && !ref.startsWith('//') ? ref : '/comunidad'; };
  on('POST', '/comunidad/:id/seguir', loggedIn((req) => {
    const c = db().cases.find((x) => x.id === Number(req.params.id));
    if (!c || c.owner_id === req.user.id) return redirect(back(req));
    if (!db().follows.some((f) => f.user_id === req.user.id && f.case_id === c.id)) {
      db().follows.push({ user_id: req.user.id, case_id: c.id, created_at: now() });
    }
    flash('ok', `Guardaste el caso ${c.code} en tu perfil para hacerle seguimiento.`);
    return redirect(back(req));
  }));
  on('POST', '/comunidad/:id/dejar', loggedIn((req) => {
    const before = db().follows.length;
    db().follows = db().follows.filter((f) => !(f.user_id === req.user.id && f.case_id === Number(req.params.id)));
    if (db().follows.length !== before) flash('info', 'Dejaste de seguir el caso.');
    return redirect(back(req));
  }));

  // IV. Mis casos
  on('GET', '/mis-casos', loggedIn((req) => {
    const uid = req.user.id;
    const own = db().cases.filter((c) => c.owner_id === uid).sort(desc('created_at'))
      .map((c) => ({ ...c, followers: db().follows.filter((f) => f.case_id === c.id).length }));
    const following = db().follows.filter((f) => f.user_id === uid).sort(desc('created_at'))
      .map((f) => { const c = db().cases.find((x) => x.id === f.case_id); return c && { ...anonymizeCase(c), followed_at: f.created_at }; })
      .filter(Boolean);
    const tab = req.query.get('vista') === 'seguimiento' ? 'seguimiento' : 'cargados';
    return render('mis-casos', { title: 'Mis casos', own, following, tab });
  }));
  const ownCase = (req) => db().cases.find((c) => c.id === Number(req.params.id) && c.owner_id === req.user.id);
  on('GET', '/mis-casos/:id/editar', loggedIn((req) => {
    const c = ownCase(req);
    if (!c) return notFound('Caso no encontrado', 'Ese caso no existe o no lo cargaste tú.');
    return render('case-form', { title: `Editar caso ${c.code}`, mode: 'edit', caseRow: c, values: { ...c }, errors: [], GENDERS });
  }));
  on('POST', '/mis-casos/:id/editar', loggedIn((req) => {
    const c = ownCase(req);
    if (!c) return redirect('/mis-casos');
    const { values, errors } = parseCase(req.body, { requireConsent: false });
    if (errors.length) return render('case-form', { title: `Editar caso ${c.code}`, mode: 'edit', caseRow: c, values, errors, GENDERS });
    Object.assign(c, values, { gender: values.gender || null, initials: initialsOf(values.full_name), updated_at: now() });
    flash('ok', `Caso ${c.code} actualizado.`);
    return redirect('/mis-casos');
  }));
  on('POST', '/mis-casos/:id/eliminar', loggedIn((req) => {
    const c = ownCase(req);
    if (c) {
      db().cases = db().cases.filter((x) => x.id !== c.id);
      db().follows = db().follows.filter((f) => f.case_id !== c.id);
      flash('info', `Caso ${c.code} eliminado definitivamente.`);
    }
    return redirect('/mis-casos');
  }));

  // V. Testimonios
  const listMine = (uid) => db().testimonials.filter((t) => t.user_id === uid).sort(desc('created_at'));
  on('GET', '/testimonios', loggedIn((req) => render('testimonios', { title: 'Testimonios', mine: listMine(req.user.id), values: { about: 'propio' }, errors: [] })));
  on('POST', '/testimonios', loggedIn((req) => {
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
    if (errors.length) return render('testimonios', { title: 'Testimonios', mine: listMine(req.user.id), values, errors });
    db().testimonials.push({ id: ++db().seq.testimonials, user_id: req.user.id, ...values, status: 'pendiente', review_note: null, reviewed_by: null, reviewed_at: null, created_at: now() });
    flash('ok', 'Gracias por compartir. Tu testimonio quedó pendiente de revisión ✦');
    return redirect('/testimonios');
  }));
  on('POST', '/testimonios/:id/eliminar', loggedIn((req) => {
    const before = db().testimonials.length;
    db().testimonials = db().testimonials.filter((t) => !(t.id === Number(req.params.id) && t.user_id === req.user.id));
    if (db().testimonials.length !== before) flash('info', 'Testimonio eliminado.');
    return redirect('/testimonios');
  }));

  // Administración
  on('GET', '/admin', adminOnly(() => redirect('/admin/testimonios')));
  on('GET', '/admin/testimonios', adminOnly((req) => {
    const q = req.query.get('estado');
    const estado = ['pendiente', 'aprobado', 'rechazado'].includes(q) ? q : 'pendiente';
    const items = db().testimonials.filter((t) => t.status === estado).sort(desc('created_at'))
      .map((t) => { const u = userById(t.user_id) || {}; return { ...t, author_name: u.name, author_email: u.email }; });
    const counts = {};
    for (const t of db().testimonials) counts[t.status] = (counts[t.status] || 0) + 1;
    return render('admin/testimonios', { title: 'Moderar testimonios', items, estado, counts });
  }));
  on('POST', '/admin/testimonios/:id', adminOnly((req) => {
    const status = { aprobar: 'aprobado', rechazar: 'rechazado', pendiente: 'pendiente' }[req.body.accion];
    const t = db().testimonials.find((x) => x.id === Number(req.params.id));
    if (status && t) {
      Object.assign(t, { status, review_note: String(req.body.nota || '').trim().slice(0, 500) || null, reviewed_by: req.user.id, reviewed_at: now() });
      flash('ok', status === 'aprobado' ? 'Testimonio aprobado: ya aparece en la página principal.' : `Testimonio marcado como ${status}.`);
    }
    return redirect(`/admin/testimonios?estado=${encodeURIComponent(req.body.desde || 'pendiente')}`);
  }));
  const youtubeId = (input) => {
    const s = String(input || '').trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
    return m ? m[1] : null;
  };
  on('GET', '/admin/videos', adminOnly(() => {
    const videos = [...db().videos].sort((a, b) => (a.kind === b.kind ? a.position - b.position || a.id - b.id : a.kind < b.kind ? 1 : -1));
    return render('admin/videos', { title: 'Videos del proceso', videos });
  }));
  on('POST', '/admin/videos', adminOnly((req) => {
    const kind = req.body.kind === 'principal' ? 'principal' : 'apoyo';
    const id = youtubeId(req.body.url);
    const title = String(req.body.title || '').trim().slice(0, 120);
    if (!id || !title) { flash('error', 'Necesitas un título y un enlace válido de YouTube.'); return redirect('/admin/videos'); }
    if (kind === 'principal') db().videos = db().videos.filter((v) => v.kind !== 'principal');
    db().videos.push({
      id: ++db().seq.videos, kind, title, description: String(req.body.description || '').trim().slice(0, 300) || null,
      youtube_id: id, position: Number.parseInt(req.body.position, 10) || 0, created_at: now(),
    });
    flash('ok', 'Video guardado.');
    return redirect('/admin/videos');
  }));
  on('POST', '/admin/videos/:id/eliminar', adminOnly((req) => {
    db().videos = db().videos.filter((v) => v.id !== Number(req.params.id));
    flash('info', 'Video eliminado.');
    return redirect('/admin/videos');
  }));
  on('GET', '/admin/usuarios', adminOnly(() => {
    const users = [...db().users].sort(desc('created_at'))
      .map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at, cases: db().cases.filter((c) => c.owner_id === u.id).length }));
    return render('admin/usuarios', { title: 'Usuarios', users });
  }));
  on('POST', '/admin/usuarios/:id/rol', adminOnly((req) => {
    const role = req.body.role === 'admin' ? 'admin' : 'user';
    if (Number(req.params.id) === req.user.id) flash('error', 'No puedes cambiar tu propio rol.');
    else { const u = userById(Number(req.params.id)); if (u) u.role = role; flash('ok', 'Rol actualizado.'); }
    return redirect('/admin/usuarios');
  }));

  // ---------- Plantillas EJS precompiladas ----------
  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
  const escapeHtml = (v) => (v == null ? '' : String(v).replace(/[&<>'"]/g, (c) => HTML_ESCAPES[c]));
  function resolveView(from, name) {
    const parts = (from.includes('/') ? from.slice(0, from.lastIndexOf('/') + 1) : '').concat(name).split('/');
    const out = [];
    for (const p of parts) { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); }
    return out.join('/');
  }
  function renderView(name, locals) {
    const fn = TEMPLATES[name];
    if (!fn) throw new Error(`Plantilla no encontrada: ${name}`);
    const include = (p, data) => renderView(resolveView(name, p), Object.assign({}, locals, data));
    return fn(locals, escapeHtml, include);
  }

  // ---------- Ciclo de petición (equivale a los middlewares de src/server.js) ----------
  function handle(method, url, body = {}) {
    const u = new URL(url, 'https://demo.local');
    const req = { method, url: u.pathname + u.search, path: u.pathname, query: u.searchParams, body, params: {} };
    req.user = session().userId ? userById(session().userId) || null : null;
    if (!req.user) session().userId = null;
    const flashNow = session().flash;
    session().flash = null;

    let result = null;
    for (const r of routes) {
      if (r.method !== method) continue;
      const m = req.path.match(r.re);
      if (!m) continue;
      r.keys.forEach((k, i) => { req.params[k] = decodeURIComponent(m[i + 1]); });
      result = r.handler(req);
      break;
    }
    if (!result) result = notFound();
    save();

    // Igual que en el servidor: el mensaje que llegó a esta petición se descarta si responde con redirección.
    if (result.redirect) return navigate(result.redirect);

    const locals = Object.assign({
      path: req.path, fmtDate, user: req.user, flash: flashNow, csrfToken: 'demo',
      pendingTestimonials: req.user && req.user.role === 'admin' ? db().testimonials.filter((t) => t.status === 'pendiente').length : 0,
    }, result.locals);
    show(renderView(result.view, locals), req.path);
  }

  // ---------- Mostrar la página ----------
  function show(html, path) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    document.title = doc.title;
    document.body.innerHTML = doc.body.innerHTML;
    for (const a of document.querySelectorAll('a[href^="/"]')) {
      const href = a.getAttribute('href');
      if (!href.startsWith('//')) a.setAttribute('href', '#' + href);
    }
    document.body.prepend(demoBar());
    if (path === '/ingresar') addDemoAccounts();
    window.scrollTo(0, 0);
    if (window.LuminarumInitPage) window.LuminarumInitPage();
    const auto = document.querySelector('[autofocus]');
    if (auto) auto.focus({ preventScroll: true });
  }

  function demoBar() {
    const bar = document.createElement('div');
    bar.className = 'demo-bar';
    bar.innerHTML = '<span><strong>Prototipo de demostración.</strong> Los datos son ficticios y se guardan solo en este navegador.</span>';
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.textContent = 'Reiniciar demo';
    reset.addEventListener('click', () => {
      if (!window.confirm('¿Borrar los cambios hechos en la demo y volver a los datos iniciales?')) return;
      state = freshState();
      save();
      navigate('/');
    });
    bar.append(reset);
    return bar;
  }

  function addDemoAccounts() {
    const form = document.querySelector('form.auth-card');
    if (!form) return;
    const box = document.createElement('div');
    box.className = 'demo-accounts';
    box.innerHTML = `<p><strong>Cuentas de prueba</strong> · contraseña <code>${DEMO.DEMO_PASSWORD}</code></p>`;
    const labels = { admin: 'Administrador', user: 'Usuario' };
    for (const u of DEMO.users) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-ghost btn-sm';
      b.textContent = `${u.name.split(' ')[0]} · ${labels[u.role]}`;
      b.title = u.email;
      b.addEventListener('click', () => {
        form.elements.email.value = u.email;
        form.elements.password.value = DEMO.DEMO_PASSWORD;
        form.requestSubmit();
      });
      box.append(b);
    }
    form.querySelector('.separator').after(box);
  }

  // ---------- Navegación con #/ruta (GitHub Pages no reescribe URLs) ----------
  const currentUrl = () => location.hash.replace(/^#/, '') || '/';
  function navigate(url) {
    if (currentUrl() === url) handle('GET', url);
    else location.hash = url;
  }
  window.addEventListener('hashchange', () => {
    if (currentUrl().startsWith('/')) handle('GET', currentUrl());
  });
  document.addEventListener('submit', (e) => {
    if (e.defaultPrevented) return;
    const form = e.target;
    const action = form.getAttribute('action') || currentUrl();
    if (!action.startsWith('/')) return;
    e.preventDefault();
    const data = new FormData(form, e.submitter || undefined);
    if ((form.getAttribute('method') || 'get').toLowerCase() === 'post') {
      const body = {};
      for (const [k, v] of data) body[k] = v;
      handle('POST', action, body);
    } else {
      navigate(action.split('?')[0] + '?' + new URLSearchParams(data));
    }
  });

  // Después de que app.js corra su propio DOMContentLoaded sobre la página vacía.
  document.addEventListener('DOMContentLoaded', () => handle('GET', currentUrl().startsWith('/') ? currentUrl() : '/'));
})();
