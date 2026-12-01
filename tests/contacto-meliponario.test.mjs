import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let POST;
let nextIp = 0;

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: 'custom',
    resolve: { alias: { '@/lib/tierras': new URL('../src/lib/tierras.ts', import.meta.url).pathname } },
    server: { middlewareMode: true, hmr: false, ws: false },
    plugins: [{
      name: 'contacto-servicios-simulados',
      resolveId(id) {
        if (id === '@/lib/mailer') return '\0contacto-mailer';
        if (id === '@/lib/contacts') return '\0contacto-contacts';
        if (id === '@/lib/gestion-valoracion') return '\0contacto-gestion-valoracion';
      },
      load(id) {
        if (id === '\0contacto-mailer') return `
          export const enviarNotificacion = async (...args) => globalThis.__contactoTest.mail(...args);
          export const tablaDatos = () => '';
          export const escapeHtml = (value) => value;
        `;
        if (id === '\0contacto-contacts') return `
          export const registrarContacto = async (...args) => globalThis.__contactoTest.registrar(...args);
          export const persistirContacto = async (...args) => globalThis.__contactoTest.persistir(...args);
        `;
        if (id === '\0contacto-gestion-valoracion') return `
          export const registrarProspectoValoracion = async () => {};
        `;
      },
    }],
  });
  ({ POST } = await vite.ssrLoadModule('/src/pages/api/contacto.ts'));
});

after(async () => {
  delete globalThis.__contactoTest;
  await vite?.close();
});

async function enviar(tipo, canales, extra = {}) {
  const registro = { mails: [], contactos: [], suscripciones: [] };
  globalThis.__contactoTest = {
    mail: async (data) => { registro.mails.push(data); return canales.mail; },
    persistir: async (data) => { registro.contactos.push(data); return canales.persistir; },
    registrar: async (data) => { registro.suscripciones.push(data); },
  };
  const request = new Request('http://localhost/api/contacto', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombre: 'Persona de prueba', whatsapp: '3000000000', marca: 'meliponas',
      tipo_proyecto: tipo, acepta_datos: 'si', ...extra,
    }),
  });
  const response = await POST({ request, clientAddress: `test-${nextIp++}` });
  return { response, body: await response.json(), registro };
}

test('acepta la consulta de meliponario y registra contexto de polinización', async () => {
  const meliponario = await enviar('meliponario', { mail: true, persistir: false });
  assert.equal(meliponario.response.status, 200);
  assert.equal(meliponario.registro.mails.length, 1);

  const polinizacion = await enviar('polinizacion', { mail: true, persistir: false }, {
    municipio: 'La Ceja',
    cultivo_consulta: 'Aguacate',
    vereda_consulta: 'San Nicolás',
    area_consulta: '2 hectáreas',
    floracion_consulta: 'Marzo a mayo',
    manejo_consulta: 'Manejo de prueba',
  });
  assert.equal(polinizacion.response.status, 200);
  assert.equal(polinizacion.registro.mails.length, 1);
  assert.match(polinizacion.registro.mails[0].texto, /Cultivo consultado: Aguacate/);
  assert.match(polinizacion.registro.mails[0].texto, /Floración o fechas a revisar: Marzo a mayo/);
});

test('exige cultivo y municipio solo para consultas de polinización', async () => {
  const sinCultivo = await enviar('polinizacion', { mail: true, persistir: true }, { municipio: 'La Ceja' });
  assert.equal(sinCultivo.response.status, 400);
  assert.equal(sinCultivo.registro.mails.length, 0);

  const sinMunicipio = await enviar('polinizacion', { mail: true, persistir: true }, { cultivo_consulta: 'Aguacate' });
  assert.equal(sinMunicipio.response.status, 400);
  assert.equal(sinMunicipio.registro.mails.length, 0);

  const consultaGeneral = await enviar('meliponario', { mail: true, persistir: false });
  assert.equal(consultaGeneral.response.status, 200);
});

test('no confirma recepción cuando fallan los dos canales', async () => {
  const { response, body } = await enviar('otro', { mail: false, persistir: false });
  assert.equal(response.status, 503);
  assert.ok(body.error);
});

test('con correo, guarda el contacto sin inscribirlo a campañas', async () => {
  const { response, registro } = await enviar('otro', { mail: false, persistir: true }, { email: 'persona@example.test' });
  assert.equal(response.status, 200);
  assert.equal(registro.contactos.length, 1);
  assert.equal(registro.suscripciones.length, 0);
});

test('rechaza tipos desconocidos y solicitudes sin autorización de datos', async () => {
  assert.equal((await enviar('inexistente', { mail: true, persistir: true })).response.status, 400);
  assert.equal((await enviar('otro', { mail: true, persistir: true }, { acepta_datos: '' })).response.status, 400);
});
