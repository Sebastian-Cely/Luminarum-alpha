// Datos ficticios de prueba. Los usan `npm run seed-demo` (servidor local) y la demo de GitHub Pages.
const DEMO_PASSWORD = 'luminarum123';

const users = [
  { name: 'Admin Demo', email: 'admin@demo.local', role: 'admin' },
  { name: 'Ana Demo', email: 'ana@demo.local', role: 'user' },
  { name: 'Luis Demo', email: 'luis@demo.local', role: 'user' },
];

// [nombre, edad, género, país, diagnóstico, síntomas, operaciones, personalidad, apariencia, descripción física]
// Se reparten entre Ana (índices pares) y Luis (impares).
const cases = [
  ['Carmen Lucía Ríos', 54, 'Femenino', 'Colombia', 'Hipertensión arterial', 'Dolores de cabeza frecuentes, cansancio en las tardes', 'Cirugía de vesícula en 2015', 'Alegre, servicial, se preocupa mucho por los demás', 'Viste con colores vivos, sonrisa amplia', 'Estatura media, cabello corto canoso, ojos cafés'],
  ['Jorge Andrés Pérez', 37, 'Masculino', 'México', 'Hernia discal L4-L5', 'Dolor lumbar que baja por la pierna izquierda', 'Accidente de moto en 2019', 'Reservado, trabajador, perfeccionista', 'Barba corta, usa gafas', 'Alto y delgado, cabello negro'],
  ['Valentina Gómez', 9, 'Femenino', 'Argentina', 'Asma', 'Tos nocturna y dificultad para respirar al hacer ejercicio', '', 'Curiosa, risueña, le encanta dibujar', 'Siempre con trenzas', 'Pequeña para su edad, cabello castaño largo'],
  ['Rosa Elena Martínez', 71, 'Femenino', 'Perú', 'Artrosis de rodilla', 'Rigidez matutina y dolor al subir escaleras', 'Reemplazo de cadera derecha', 'Paciente, espiritual, muy familiar', 'Elegante, usa chal', 'Contextura gruesa, cabello blanco recogido'],
  ['Diego Fernández', 28, 'Masculino', 'Chile', 'Ansiedad generalizada', 'Insomnio, palpitaciones, tensión en hombros', '', 'Creativo, sensible, introvertido', 'Estilo urbano, tatuaje en el brazo', 'Estatura media, cabello rizado'],
  ['Marta Inés Suárez', 46, 'Femenino', 'España', 'Migraña crónica', 'Dolor intenso en el lado derecho, sensibilidad a la luz', '', 'Organizada, exigente consigo misma', 'Cabello rojizo, ropa formal', 'Delgada, ojos verdes'],
  ['Pedro Pablo Castro', 63, 'Masculino', 'Ecuador', 'Diabetes tipo 2', 'Hormigueo en los pies, visión borrosa ocasional', 'Fractura de muñeca en 2001', 'Bromista, terco, generoso', 'Sombrero, camisa a cuadros', 'Robusto, piel morena, bigote'],
];

// userIndex: posición en `users`. reviewedBy: índice del administrador que lo aprobó (o null).
const testimonials = [
  { userIndex: 1, about: 'propio', display_name: 'Ana D., Medellín', title: 'Sentí paz desde la primera semana', status: 'aprobado', reviewedBy: 0,
    body: 'Llegué con mucha ansiedad y poco sueño. Saber que la comunidad me acompañaba cada noche me dio una tranquilidad que no sentía hace años.' },
  { userIndex: 2, about: 'tercero', display_name: 'Familia C.', title: 'Mi papá volvió a caminar tranquilo', status: 'pendiente', reviewedBy: null,
    body: 'Cargamos el caso de mi papá después de su caída. Hoy camina con más confianza y dice que siente las manos de luz cuando medita.' },
];

module.exports = { DEMO_PASSWORD, users, cases, testimonials };
