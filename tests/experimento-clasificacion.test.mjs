import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let vite;
let lifecycle;
const strapiUtilsStub = fileURLToPath(new URL('./fixtures/strapi-utils-stub.mjs', import.meta.url));

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: 'custom',
    resolve: { alias: { '@strapi/utils': strapiUtilsStub } },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  lifecycle = await vite.ssrLoadModule('/strapi/src/api/experimento/content-types/experimento/lifecycles.ts');
});

after(async () => vite?.close());

test('exige ámbito y marca canónica coherentes para crear experiencias', async () => {
  await lifecycle.default.beforeCreate({ params: { data: { ambito: 'meliponas', marca_canonica: 'meliponas' } } });
  await lifecycle.default.beforeCreate({ params: { data: { ambito: 'compartido', marca_canonica: 'granja' } } });
  await assert.rejects(
    () => lifecycle.default.beforeCreate({ params: { data: { ambito: 'meliponas', marca_canonica: 'granja' } } }),
    /no coinciden/,
  );
  await assert.rejects(
    () => lifecycle.default.beforeCreate({ params: { data: { ambito: 'granja' } } }),
    /ámbito y marca canónica/,
  );
});

test('permite editar campos de fichas legadas y obliga a actualizar juntos los dos clasificadores', async () => {
  await lifecycle.default.beforeUpdate({ params: { data: { titulo: 'Ficha histórica' } } });
  await assert.rejects(
    () => lifecycle.default.beforeUpdate({ params: { data: { ambito: 'meliponas' } } }),
    /Actualiza juntos/,
  );
});

test('permite republicar documentación histórica con ambas marcas legadas vacías', async () => {
  await lifecycle.default.beforeCreate({ params: { data: { tipo_contenido: 'documentacion', ambito: null, marca_canonica: null } } });
  await assert.rejects(() => lifecycle.default.beforeCreate({ params: { data: { tipo_contenido: 'experimento', ambito: null, marca_canonica: null } } }), /ámbito y la marca/);
});

test('no permite guardar un experimento sin proyecto ni campos metodológicos', async () => {
  await assert.rejects(
    () => lifecycle.default.beforeCreate({ params: { data: { ambito: 'granja', marca_canonica: 'granja', tipo_contenido: 'experimento', codigo: 'EXP-TEST-01' } } }),
    /proyecto experimental/,
  );
  await assert.rejects(
    () => lifecycle.default.beforeUpdate({ params: { data: { tipo_contenido: 'experimento', codigo: 'EXP-TEST-01', proyecto_experimental: null } } }),
    /proyecto experimental/,
  );
});

test('el estado de campo y el cierre exigen evidencia y resultados adecuados', async () => {
  const base = { ambito: 'granja', marca_canonica: 'granja', tipo_contenido: 'experimento', codigo: 'EXP-TEST-01', proyecto_experimental: 'proyecto-1', lineas_investigacion: ['LINEA-1'], pregunta: 'Pregunta', hipotesis: 'Hipótesis', protocolo: 'Protocolo', criterio_exito: 'Criterio', indicadores: ['Medida'] };
  await assert.rejects(() => lifecycle.default.beforeCreate({ params: { data: { ...base, estado: 'en-campo' } } }), /período.*evidencia/);
  await assert.rejects(() => lifecycle.default.beforeCreate({ params: { data: { ...base, estado: 'concluido' } } }), /resultado.*lección.*limitaciones.*evidencia/);
});
