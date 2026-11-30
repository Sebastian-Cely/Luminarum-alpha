// Datos ficticios para probar la plataforma en local. NO usar en producción.
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const db = require('../src/db');
const { encrypt, initialsOf, caseCode } = require('../src/security');
const { CONSENT_VERSION } = require('../src/cases');

if (process.env.NODE_ENV === 'production') { console.error('No ejecutes el seed en producción.'); process.exit(1); }

const hash = bcrypt.hashSync('luminarum123', 10);
const users = [
  ['Admin Demo', 'admin@demo.local', 'admin'],
  ['Ana Demo', 'ana@demo.local', 'user'],
  ['Luis Demo', 'luis@demo.local', 'user'],
].map(([name, email, role]) => {
  db.prepare('INSERT OR IGNORE INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(name, email, hash, role);
  return db.prepare('SELECT id FROM users WHERE email = ?').get(email).id;
});

const cases = [
  ['Carmen Lucía Ríos', 54, 'Femenino', 'Colombia', 'Hipertensión arterial', 'Dolores de cabeza frecuentes, cansancio en las tardes', 'Cirugía de vesícula en 2015', 'Alegre, servicial, se preocupa mucho por los demás', 'Viste con colores vivos, sonrisa amplia', 'Estatura media, cabello corto canoso, ojos cafés'],
  ['Jorge Andrés Pérez', 37, 'Masculino', 'México', 'Hernia discal L4-L5', 'Dolor lumbar que baja por la pierna izquierda', 'Accidente de moto en 2019', 'Reservado, trabajador, perfeccionista', 'Barba corta, usa gafas', 'Alto y delgado, cabello negro'],
  ['Valentina Gómez', 9, 'Femenino', 'Argentina', 'Asma', 'Tos nocturna y dificultad para respirar al hacer ejercicio', '', 'Curiosa, risueña, le encanta dibujar', 'Siempre con trenzas', 'Pequeña para su edad, cabello castaño largo'],
  ['Rosa Elena Martínez', 71, 'Femenino', 'Perú', 'Artrosis de rodilla', 'Rigidez matutina y dolor al subir escaleras', 'Reemplazo de cadera derecha', 'Paciente, espiritual, muy familiar', 'Elegante, usa chal', 'Contextura gruesa, cabello blanco recogido'],
  ['Diego Fernández', 28, 'Masculino', 'Chile', 'Ansiedad generalizada', 'Insomnio, palpitaciones, tensión en hombros', '', 'Creativo, sensible, introvertido', 'Estilo urbano, tatuaje en el brazo', 'Estatura media, cabello rizado'],
  ['Marta Inés Suárez', 46, 'Femenino', 'España', 'Migraña crónica', 'Dolor intenso en el lado derecho, sensibilidad a la luz', '', 'Organizada, exigente consigo misma', 'Cabello rojizo, ropa formal', 'Delgada, ojos verdes'],
  ['Pedro Pablo Castro', 63, 'Masculino', 'Ecuador', 'Diabetes tipo 2', 'Hormigueo en los pies, visión borrosa ocasional', 'Fractura de muñeca en 2001', 'Bromista, terco, generoso', 'Sombrero, camisa a cuadros', 'Robusto, piel morena, bigote'],
];
cases.forEach((c, i) => {
  const owner = users[1 + (i % 2)];
  db.prepare(`INSERT INTO cases (code, owner_id, full_name_enc, initials, age, gender, country, diagnosis, symptoms,
      surgeries_accidents, personality, appearance, physical_description, other, consent_version, consent_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, datetime('now'), datetime('now', ?), datetime('now', ?))`)
    .run(caseCode(), owner, encrypt(c[0]), initialsOf(c[0]), c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], CONSENT_VERSION, `-${i} days`, `-${i} days`);
});

db.prepare(`INSERT INTO testimonials (user_id, about, display_name, title, body, status, reviewed_by, reviewed_at)
  VALUES (?, 'propio', 'Ana D., Medellín', 'Sentí paz desde la primera semana', ?, 'aprobado', ?, datetime('now'))`)
  .run(users[1], 'Llegué con mucha ansiedad y poco sueño. Saber que la comunidad me acompañaba cada noche me dio una tranquilidad que no sentía hace años.', users[0]);
db.prepare(`INSERT INTO testimonials (user_id, about, display_name, title, body) VALUES (?, 'tercero', 'Familia C.', 'Mi papá volvió a caminar tranquilo', ?)`)
  .run(users[2], 'Cargamos el caso de mi papá después de su caída. Hoy camina con más confianza y dice que siente las manos de luz cuando medita.');

console.log('✦ Datos demo cargados. Usuarios: admin@demo.local, ana@demo.local, luis@demo.local · contraseña: luminarum123');
