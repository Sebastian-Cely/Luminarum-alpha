// Validación y utilidades compartidas para los casos. Sin dependencias de Node: también lo usa la demo estática.
const { referenceName } = require('./anonymize');

const CONSENT_VERSION = 'v2-2026-12';

const GENDERS = ['Femenino', 'Masculino', 'No binario', 'Prefiere no decir'];

const FIELDS = {
  names: { label: 'Nombres', max: 80, required: true },
  surnames: { label: 'Apellidos', max: 80 },
  age: { label: 'Edad' },
  gender: { label: 'Género' },
  country: { label: 'País', max: 60, required: true },
  diagnosis: { label: 'Diagnóstico médico', max: 2000 },
  symptoms: { label: 'Síntomas', max: 2000, required: true },
  surgeries_accidents: { label: 'Operaciones, accidentes o antecedentes relevantes', max: 2000 },
  personality: { label: 'Personalidad', max: 2000 },
  appearance: { label: 'Apariencia', max: 2000 },
  physical_description: { label: 'Descripción física', max: 2000 },
  other: { label: 'Otros', max: 2000 },
};

function parseCase(body, { requireConsent }) {
  const v = {};
  for (const [k, def] of Object.entries(FIELDS)) {
    if (k === 'age') continue;
    let s = String(body[k] || '').trim();
    if (k === 'names' || k === 'surnames') s = s.replace(/\s+/g, ' ');
    v[k] = s.slice(0, def.max || 200);
  }
  v.age = body.age === '' || body.age == null ? null : Number.parseInt(body.age, 10);
  v.full_name = [v.names, v.surnames].filter(Boolean).join(' ');
  v.display_name = referenceName(v.names, v.surnames);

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

// ---------- Tiempo de acompañamiento ----------
// Mínimo 3 días, recomendado 7, sin máximo. Se cuenta desde el día en que se guardó el caso
// (el día en que se guarda es el día 1). Se calcula con la fecha guardada, así que persiste entre sesiones.
const MIN_DAYS = 3;
const RECOMMENDED_DAYS = 7;

function followProgress(followedAt, now = new Date()) {
  const start = new Date(String(followedAt).replace(' ', 'T') + 'Z');
  const day = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const days = Math.max(1, Math.floor((day(now) - day(start)) / 86400000) + 1);
  let stage;
  let message;
  if (days < MIN_DAYS) {
    stage = 'inicio';
    const left = MIN_DAYS - days;
    message = `Te ${left === 1 ? 'falta 1 día' : `faltan ${left} días`} para completar el mínimo de ${MIN_DAYS} días.`;
  } else if (days < RECOMMENDED_DAYS) {
    stage = 'minimo';
    const left = RECOMMENDED_DAYS - days;
    message = `Completaste el mínimo. Lo recomendado es una semana: ${left === 1 ? 'falta 1 día' : `faltan ${left} días`}.`;
  } else {
    stage = 'recomendado';
    message = 'Completaste la semana recomendada. Puedes seguir acompañando este caso el tiempo que quieras.';
  }
  return { days, stage, message };
}

module.exports = { CONSENT_VERSION, GENDERS, FIELDS, parseCase, MIN_DAYS, RECOMMENDED_DAYS, followProgress };
