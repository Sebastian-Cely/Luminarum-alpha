// Protección de identidad de los casos. Sin dependencias de Node: lo usan el servidor y la demo estática.

const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);

// Partículas que forman parte de un apellido compuesto: «de la Cruz», «del Río», «van der Berg».
const PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'da', 'das', 'do', 'dos', 'di', 'van', 'von', 'der', 'den', 'san', 'santa', 'mc', 'mac']);

function firstSurname(surnames) {
  const w = words(surnames);
  const out = [];
  for (const part of w) {
    out.push(part);
    if (!PARTICLES.has(part.toLocaleLowerCase('es'))) break;
  }
  return out.join(' ');
}

// Nombre de referencia que ve la comunidad: primer nombre + primer apellido.
// «María Antonia» + «Rodríguez Pérez» → «María Rodríguez». Si no hay apellidos, solo el primer nombre.
function referenceName(names, surnames) {
  return [words(names)[0] || '', firstSurname(surnames)].filter(Boolean).join(' ');
}

function initialsOf(name) {
  return words(name)
    .filter((w) => !PARTICLES.has(w.toLocaleLowerCase('es')))
    .slice(0, 2)
    .map((w) => w[0].toLocaleUpperCase('es'))
    .join('');
}

// Oculta correos, teléfonos, documentos y URLs que se cuelen en textos libres.
function redact(text) {
  if (!text) return text;
  return String(text)
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[correo oculto]')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[enlace oculto]')
    // Secuencias con 9+ dígitos (teléfonos, cédulas); no afecta fechas ni edades.
    .replace(/\+?\d[\d\s().-]{6,}\d/g, (m) => (m.replace(/\D/g, '').length >= 9 ? '[número oculto]' : m));
}

// Vista de la comunidad (usuarios normales): nombre de referencia y datos necesarios para el
// acompañamiento. Nunca incluye el nombre completo ni quién cargó el caso.
const TEXT_FIELDS = [
  'diagnosis', 'symptoms', 'surgeries_accidents', 'personality',
  'appearance', 'physical_description', 'other',
];
function anonymizeCase(row) {
  const out = {
    id: row.id,
    code: row.code,
    display_name: row.display_name,
    initials: initialsOf(row.display_name),
    age: row.age,
    gender: row.gender,
    country: row.country,
    created_at: row.created_at,
  };
  for (const f of TEXT_FIELDS) out[f] = redact(row[f]);
  return out;
}

module.exports = { referenceName, initialsOf, redact, anonymizeCase };
