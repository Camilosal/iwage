import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let mod;

const filas = [
  { documentId: '1', slug: 'legado', titulo: 'Legado', extracto: 'Ficha antigua', ambito: null, marca_canonica: null },
  { documentId: '2', slug: 'granja', titulo: 'Granja', extracto: 'Sistema de agua', ambito: 'granja', marca_canonica: 'granja' },
  { documentId: '3', slug: 'meliponas', titulo: 'Meliponas', extracto: 'Registro de cajas', ambito: 'meliponas', marca_canonica: 'meliponas', proyecto_experimental: { slug: 'meliponario-iwage' } },
  { documentId: '4', slug: 'compartido', titulo: 'Compartido', extracto: 'Polinización', ambito: 'compartido', marca_canonica: 'granja', proyecto_experimental: { slug: 'meliponario-iwage' } },
  { documentId: '5', slug: 'invalido', titulo: 'Invalido', extracto: 'No se debe mostrar', ambito: 'meliponas', marca_canonica: 'granja' },
];

function coincide(fila, filtro = {}) {
  return Object.entries(filtro).every(([key, valor]) => {
    if (key === '$or') return valor.some((v) => coincide(fila, v));
    if (key === '$and') return valor.every((v) => coincide(fila, v));
    if (key === 'proyecto_experimental' && valor.slug?.$eq) return fila.proyecto_experimental?.slug === valor.slug.$eq;
    if ('$eq' in valor) return fila[key] === valor.$eq;
    if ('$in' in valor) return valor.$in.includes(fila[key]);
    if ('$containsi' in valor) return String(fila[key] ?? '').toLocaleLowerCase().includes(String(valor.$containsi).toLocaleLowerCase());
    if ('$null' in valor) return valor.$null ? fila[key] == null : fila[key] != null;
    return false;
  });
}

before(async () => {
  vite = await createServer({
    configFile: false, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
    plugins: [{
      name: 'experimentos-strapi-simulado',
      enforce: 'pre',
      resolveId(id, importer) {
        if ((id === './strapi.ts' || id.endsWith('/src/lib/strapi.ts')) && importer?.includes('granja-experimentos.ts')) return '\0experimentos-strapi';
      },
      load(id) {
        if (id === '\0experimentos-strapi') return `
          export const CACHE_TTL = { list: 300, single: 3600 };
          export const strapiFetch = (...args) => globalThis.__experimentosTest(...args);
        `;
      },
    }],
  });
  mod = await vite.ssrLoadModule('/src/lib/granja-experimentos.ts');
});

after(async () => {
  delete globalThis.__experimentosTest;
  await vite?.close();
});

function usarFilas(datos) {
  globalThis.__experimentosTest = async (_endpoint, opts = {}) => {
    const filtradas = datos.filter((fila) => coincide(fila, opts.filters));
    const page = opts.pagination?.page ?? 1;
    const pageSize = opts.pagination?.pageSize ?? 20;
    return { data: filtradas.slice((page - 1) * pageSize, page * pageSize), meta: { pagination: { total: filtradas.length } } };
  };
}

test('Meliponario filtra por proyecto y Granja reúne todos los ámbitos canónicos', async () => {
  usarFilas(filas);
  const m1 = await mod.getExperimentos({ ambito: 'meliponas', pageSize: 1, page: 1 });
  const m2 = await mod.getExperimentos({ ambito: 'meliponas', pageSize: 1, page: 2 });
  const g = await mod.getExperimentos({ ambito: 'granja', pageSize: 20 });
  assert.equal(m1.total, 2);
  assert.deepEqual([m1.data[0].slug, m2.data[0].slug], ['meliponas', 'compartido']);
  assert.deepEqual(g.data.map((e) => e.slug), ['legado', 'granja', 'meliponas', 'compartido']);
});

test('la ficha general resuelve experimentos meliponarios y conserva su URL canónica', async () => {
  usarFilas(filas);
  const experimento = await mod.getExperimentoBySlug('meliponas');
  assert.equal(experimento?.slug, 'meliponas');
  assert.equal(mod.rutaExperimento(experimento), '/meliponas/investigacion/experimentos/meliponas');
});

test('distingue un CMS inaccesible de una colección sin publicaciones', async () => {
  globalThis.__experimentosTest = async () => { throw new Error('CMS no disponible'); };
  assert.equal((await mod.getExperimentos({ ambito: 'meliponas' })).fallo, true);
  usarFilas([]);
  assert.equal((await mod.getExperimentos({ ambito: 'meliponas' })).fallo, false);
});

test('deja Meliponario vacío mientras el CMS tenga el esquema anterior y mantiene Granja legible', async () => {
  let llamadas = 0;
  globalThis.__experimentosTest = async (_endpoint, opts = {}) => {
    llamadas += 1;
    if (llamadas === 1) {
      const error = new Error('Invalid key ambito');
      error.status = 400;
      error.detail = 'Invalid key ambito';
      throw error;
    }
    const legadas = filas.slice(0, 2);
    return { data: legadas, meta: { pagination: { total: legadas.length } } };
  };
  const meliponas = await mod.getExperimentos({ ambito: 'meliponas' });
  assert.equal(meliponas.esquemaPendiente, true);
  assert.deepEqual(meliponas.data, []);

  llamadas = 0;
  const granja = await mod.getExperimentos({ ambito: 'granja' });
  assert.equal(granja.esquemaPendiente, true);
  assert.equal(granja.fallo, false);
  assert.deepEqual(granja.data.map((e) => e.slug), ['legado', 'granja']);
});

test('la búsqueda usa texto y mantiene el ámbito aplicado a la consulta', async () => {
  usarFilas(filas);
  const resultado = await mod.getExperimentos({ ambito: 'meliponas', q: 'registro' });
  assert.deepEqual(resultado.data.map((e) => e.slug), ['meliponas']);
});

test('conserva la URL de Granja para el legado y una única URL para una ficha compartida', () => {
  assert.equal(typeof mod.rutaExperimento, 'function');
  assert.equal(mod.rutaExperimento(filas[0]), '/granja/experimentos/legado');
  assert.equal(mod.rutaExperimento(filas[2]), '/meliponas/investigacion/experimentos/meliponas');
  assert.equal(mod.rutaExperimento(filas[3]), '/granja/experimentos/compartido');
  assert.equal(mod.rutaExperimento(filas[4]), null);
});
