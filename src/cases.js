// Validación y utilidades compartidas para el formulario de casos.
const CONSENT_VERSION = 'v1-2026-11';

const GENDERS = ['Femenino', 'Masculino', 'No binario', 'Prefiere no decir'];

const FIELDS = {
  full_name: { label: 'Nombre completo', max: 120, required: true },
  age: { label: 'Edad' },
  gender: { label: 'Género' },
  country: { label: 'País', max: 60, required: true },
  diagnosis: { label: 'Diagnóstico médico', max: 2000 },
  symptoms: { label: 'Síntomas', max: 2000, required: true },
  surgeries_accidents: { label: 'Operaciones o accidentes', max: 2000 },
  personality: { label: 'Personalidad', max: 2000 },
  appearance: { label: 'Apariencia', max: 2000 },
  physical_description: { label: 'Descripción física', max: 2000 },
  other: { label: 'Otros', max: 2000 },
};

function parseCase(body, { requireConsent }) {
  const v = {};
  for (const [k, def] of Object.entries(FIELDS)) {
    if (k === 'age') continue;
    v[k] = String(body[k] || '').trim().slice(0, def.max || 200);
  }
  v.age = body.age === '' || body.age == null ? null : Number.parseInt(body.age, 10);

  const errors = [];
  for (const [k, def] of Object.entries(FIELDS)) {
    if (def.required && !v[k]) errors.push(`«${def.label}» es obligatorio.`);
  }
  if (v.age !== null && (!Number.isInteger(v.age) || v.age < 0 || v.age > 120)) errors.push('La edad debe ser un número entre 0 y 120.');
  if (v.gender && !GENDERS.includes(v.gender)) errors.push('Selecciona un género de la lista.');
  if (requireConsent) {
    if (!body.consent_data) errors.push('Debes autorizar el tratamiento de los datos del caso.');
    if (!body.consent_person) errors.push('Debes confirmar que cuentas con el permiso de la persona.');
  }
  return { values: v, errors };
}

module.exports = { CONSENT_VERSION, GENDERS, FIELDS, parseCase };
