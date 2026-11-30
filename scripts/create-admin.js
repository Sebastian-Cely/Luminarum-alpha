// Uso: npm run create-admin -- correo@ejemplo.com "Nombre" contraseña
// Si el correo ya existe, lo convierte en administrador (y actualiza la contraseña si se indica).
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const db = require('../src/db');

const [email, name, password] = process.argv.slice(2);
if (!email) {
  console.error('Uso: npm run create-admin -- correo@ejemplo.com "Nombre" contraseña');
  process.exit(1);
}
const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
if (existing) {
  db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
  if (password) db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 12), existing.id);
  console.log(`✦ ${email} ahora es administrador.`);
} else {
  if (!name || !password || password.length < 8) {
    console.error('Para crear un usuario nuevo indica nombre y una contraseña de al menos 8 caracteres.');
    process.exit(1);
  }
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
    .run(name, email.toLowerCase(), bcrypt.hashSync(password, 12));
  console.log(`✦ Administrador ${email} creado.`);
}
