const crypto = require('node:crypto');
const { initialsOf, redact, anonymizeCase } = require('./anonymize');

// ---------- Cifrado de campos sensibles (AES-256-GCM) ----------
function getKey() {
  const raw = process.env.DATA_KEY;
  if (!raw) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATA_KEY es obligatorio en producción (32 bytes en base64).');
    }
    // Clave fija SOLO para desarrollo local.
    return crypto.createHash('sha256').update('luminarum-dev-key').digest();
  }
  const key = Buffer.from(raw, 'base64');
  if (key.length !== 32) throw new Error('DATA_KEY debe ser 32 bytes codificados en base64.');
  return key;
}
const KEY = getKey();

function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
}

function decrypt(payload) {
  try {
    const [iv, tag, enc] = payload.split('.').map((s) => Buffer.from(s, 'base64'));
    const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
  } catch {
    return '[no disponible]';
  }
}

function caseCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (const b of crypto.randomBytes(6)) s += alphabet[b % alphabet.length];
  return `LUM-${s}`;
}

// ---------- CSRF ----------
function csrf(req, res, next) {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  res.locals.csrfToken = req.session.csrf;
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const sent = req.body && req.body._csrf;
    const a = Buffer.from(String(sent || ''));
    const b = Buffer.from(req.session.csrf);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(403).render('error', { title: 'Sesión expirada', message: 'El formulario expiró. Vuelve a intentarlo.' });
    }
  }
  next();
}

module.exports = { encrypt, decrypt, initialsOf, redact, caseCode, anonymizeCase, csrf };
