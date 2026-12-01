/**
 * Actualiza únicamente el horario del single type cafe-config en Strapi.
 * Uso:
 *   STRAPI_URL=https://<cms> CAFE_CONFIG_HORARIO_TOKEN=<token> npm run cafe:horario
 *   STRAPI_URL=https://<cms> CAFE_CONFIG_HORARIO_TOKEN=<token> npm run cafe:horario -- --apply
 * Sin --apply, consulta el valor actual y muestra el cambio propuesto.
 */

const STRAPI_URL = process.env.STRAPI_URL?.replace(/\/+$/, '');
// Variable dedicada: no propaga un token de alcance limitado a todas las
// consultas CMS del sitio que usan STRAPI_API_TOKEN.
const STRAPI_API_TOKEN = process.env.CAFE_CONFIG_HORARIO_TOKEN || process.env.STRAPI_API_TOKEN;
const HORARIO_CAFE = 'Lunes a sábado · 7:00 a. m. – 7:00 p. m. · Domingo · 7:00 a. m. – 5:00 p. m.';
const aplicar = process.argv.includes('--apply');

if (!STRAPI_URL) {
  throw new Error('Define STRAPI_URL explícitamente para seleccionar el CMS.');
}

async function obtenerConfig() {
  const response = await fetch(`${STRAPI_URL}/api/cafe-config`, {
    headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
  });
  if (!response.ok) throw new Error(`No se pudo leer cafe-config (HTTP ${response.status}).`);
  return (await response.json()).data;
}

const actual = await obtenerConfig();
console.log(`CMS: ${new URL(STRAPI_URL).host}`);
console.log(`Horario actual: ${actual?.horario || '(vacío)'}`);
console.log(`Horario solicitado: ${HORARIO_CAFE}`);

if (!aplicar) {
  console.log('Sin cambios. Agrega --apply para actualizar únicamente cafe-config.horario.');
  process.exit(0);
}

if (!STRAPI_API_TOKEN) {
  throw new Error('Define CAFE_CONFIG_HORARIO_TOKEN para aplicar el cambio.');
}

const update = await fetch(`${STRAPI_URL}/api/cafe-config`, {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${STRAPI_API_TOKEN}`,
  },
  body: JSON.stringify({ data: { horario: HORARIO_CAFE } }),
});
if (!update.ok) throw new Error(`No se pudo actualizar cafe-config.horario (HTTP ${update.status}).`);

const verificado = await obtenerConfig();
if (verificado?.horario !== HORARIO_CAFE) {
  throw new Error('Strapi respondió al cambio, pero el horario leído no coincide.');
}
console.log('Horario actualizado y releído correctamente.');
