import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let POST;
let ip = 0;

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: 'custom',
    resolve: { alias: { '@/lib/tierras': new URL('../src/lib/tierras.ts', import.meta.url).pathname } },
    server: { middlewareMode: true, hmr: false, ws: false },
    plugins: [{
      name: 'valoracion-servicios-simulados',
      resolveId(id) {
        if (id === '@/lib/mailer') return '\0valoracion-mailer';
        if (id === '@/lib/contacts') return '\0valoracion-contacts';
        if (id === '@/lib/gestion-valoracion') return '\0valoracion-prospecto';
      },
      load(id) {
        if (id === '\0valoracion-mailer') return `
          export const enviarNotificacion = async (...args) => globalThis.__valoracionTest.mail(...args);
          export const tablaDatos = () => '';
          export const escapeHtml = (value) => value;
        `;
        if (id === '\0valoracion-contacts') return `
          export const registrarContacto = async () => false;
          export const persistirContacto = async (...args) => globalThis.__valoracionTest.persistir(...args);
          export const subscribirListmonk = async () => false;
        `;
        if (id === '\0valoracion-prospecto') return `
          export const registrarProspectoValoracion = async (...args) => globalThis.__valoracionTest.prospectar(...args);
        `;
      },
    }],
  });
  ({ POST } = await vite.ssrLoadModule('/src/pages/api/contacto.ts'));
});

after(async () => {
  delete globalThis.__valoracionTest;
  await vite?.close();
});

const base = {
  nombre: 'Propietaria de prueba',
  whatsapp: '3000000000',
  marca: 'gestion',
  tipo_proyecto: 'gestion_valoracion',
  municipio: 'Ambalá, Ibagué',
  area_aproximada: '5',
  area_unidad: 'ha',
  objetivo_gestion: 'finca_productiva',
  folio_valoracion: 'cc9a7a5b-9c24-4f02-8a94-f35a77591b67',
  acepta_datos: 'si',
};

async function submit(data, channels = { mail: false, persistir: true }) {
  const result = { mails: [], contactos: [], prospectos: [] };
  globalThis.__valoracionTest = {
    mail: async (value) => { result.mails.push(value); return channels.mail; },
    persistir: async (value) => { result.contactos.push(value); return channels.persistir; },
    prospectar: async (value) => { result.prospectos.push(value); if (channels.prospectar === false) throw new Error('Strapi sin respuesta'); },
  };
  const request = new Request('http://localhost/api/contacto', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...base, ...data }),
  });
  const response = await POST({ request, clientAddress: `valuation-test-${ip++}` });
  return { response, body: await response.json(), result };
}

test('la valoración pide zona, área con unidad y objetivo antes de registrar el prospecto', async () => {
  for (const missing of [
    { municipio: '' },
    { area_aproximada: '' },
    { area_unidad: '' },
    { objetivo_gestion: 'desconocido' },
  ]) {
    assert.equal((await submit(missing)).response.status, 400);
  }
});

test('guarda en CRM un prospecto de valoración con datos acotados y consentimiento', async () => {
  const { response, result } = await submit({
    dias_uso_mes: '12',
    interes_capa_secundaria: 'conversar',
    restricciones_propietario: ['eventos', 'no-permitido'],
    capacidades_predio: ['agua', 'vista'],
  });
  assert.equal(response.status, 200);
  assert.equal(result.contactos.length, 1);
  assert.equal(result.contactos[0].marca, 'hospeda');
  assert.equal(result.contactos[0].tipo_proyecto, 'gestion_valoracion');
  assert.match(result.contactos[0].mensaje, /Objetivo principal del propietario: finca_productiva/);
  assert.match(result.contactos[0].mensaje, /Folio de valoración: cc9a7a5b-9c24-4f02-8a94-f35a77591b67/);
  assert.match(result.contactos[0].mensaje, /Área aproximada: 5 hectáreas/);
  assert.match(result.contactos[0].mensaje, /Uso del propietario: 12 días al mes/);
  assert.match(result.contactos[0].mensaje, /Interés en ofrecer el predio en periodos sin uso propio: conversar/);
  assert.match(result.contactos[0].mensaje, /eventos/);
  assert.doesNotMatch(result.contactos[0].mensaje, /no-permitido/);
  assert.equal(result.prospectos.length, 1);
  assert.equal(result.prospectos[0].folio, 'cc9a7a5b-9c24-4f02-8a94-f35a77591b67');
  assert.equal(result.prospectos[0].municipio, 'Ambalá, Ibagué');
  assert.equal('nombre' in result.prospectos[0], false);
  assert.equal('whatsapp' in result.prospectos[0], false);
});

test('no confirma la valoración si falla el registro privado del prospecto en Strapi', async () => {
  const { response, result } = await submit({}, { mail: true, persistir: true, prospectar: false });
  assert.equal(response.status, 503);
  assert.equal(result.prospectos.length, 1);
  assert.equal(result.mails.length, 0);
  assert.equal(result.contactos.length, 0);
});

test('no confirma la valoración si fallan el correo y el CRM', async () => {
  const { response } = await submit({}, { mail: false, persistir: false });
  assert.equal(response.status, 503);
});

test('la consulta general de Alojamientos no exige los campos de una valoración', async () => {
  const { response, result } = await submit({
    tipo_proyecto: 'gestion_consulta',
    municipio: undefined,
    area_aproximada: undefined,
    area_unidad: undefined,
    objetivo_gestion: undefined,
  });
  assert.equal(response.status, 200);
  assert.equal(result.contactos.length, 1);
});
