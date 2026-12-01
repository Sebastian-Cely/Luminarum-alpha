// Anonimización de casos. Sin dependencias de Node: lo usan el servidor y la demo estática.

function initialsOf(fullName) {
  return String(fullName)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((w) => w[0].toLocaleUpperCase('es') + '.')
    .join(' ');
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

// Vista pública (comunidad / seguimiento): nunca incluye nombre ni quién lo cargó.
const TEXT_FIELDS = [
  'diagnosis', 'symptoms', 'surgeries_accidents', 'personality',
  'appearance', 'physical_description', 'other',
];
function anonymizeCase(row) {
  const out = {
    id: row.id,
    code: row.code,
    initials: row.initials,
    age: row.age,
    gender: row.gender,
    country: row.country,
    created_at: row.created_at,
  };
  for (const f of TEXT_FIELDS) out[f] = redact(row[f]);
  return out;
}

module.exports = { initialsOf, redact, anonymizeCase };
