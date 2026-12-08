// Carga (o vuelve a cargar) los datos ficticios de prueba en local. NO usar en producción.
// Es idempotente: borra las cuentas @demo.local y sus datos, y los crea de nuevo. No toca otras cuentas.
require('dotenv').config({ quiet: true });

if (process.env.NODE_ENV === 'production') { console.error('No ejecutes el seed en producción.'); process.exit(1); }

const { resetDemoData } = require('../src/demo-mode');
const demo = require('./demo-data');

resetDemoData();
console.log(`Datos demo cargados. Usuarios: ${demo.users.map((u) => u.email).join(', ')} · contraseña: ${demo.DEMO_PASSWORD}`);
