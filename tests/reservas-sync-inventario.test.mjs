import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const source = await readFile(new URL('../strapi/src/api/reservas-sync.ts', import.meta.url), 'utf8');
const batchSource = await readFile(new URL('../strapi/scripts/sync-recursos-reservas.mjs', import.meta.url), 'utf8');
const productoLifecycle = await readFile(new URL('../strapi/src/api/producto/content-types/producto/lifecycles.ts', import.meta.url), 'utf8');
const require = createRequire(new URL('../strapi/package.json', import.meta.url));
const ts = require('typescript');
const syncExecutable = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const syncModule = await import(`data:text/javascript;base64,${Buffer.from(syncExecutable).toString('base64')}`);

function cargarLifecycleProducto(strapi, setImmediateMock) {
  const ejecutable = productoLifecycle
    .replace(/^import .*;\s*$/m, '')
    .replace(/event: \{ result: any \}/g, 'event')
    .replace(/: Promise<void>/g, '')
    .replace(/: void/g, '')
    .replace(/: any/g, '')
    .replace(/strapi as any/g, 'strapi')
    .replace('export default {', 'return {');

  return new Function(
    'strapi', 'productoEnOperacionDocumentService', 'sincronizarProductoPublicado', 'setImmediate', ejecutable,
  )(
    strapi,
    syncModule.productoEnOperacionDocumentService,
    syncModule.sincronizarProductoPublicado,
    setImmediateMock,
  );
}

function crearMiddlewareProducto(productoPublicado) {
  let publicado = productoPublicado;
  const middlewares = [];
  const llamadasSync = [];
  const fetchAnterior = globalThis.fetch;

  const documents = () => ({
    findOne: async ({ status }) => {
      assert.equal(status, 'published');
      return publicado;
    },
  });
  documents.use = (middleware) => middlewares.push(middleware);
  globalThis.fetch = async (_url, request) => {
    llamadasSync.push(JSON.parse(request.body));
    return { ok: true, status: 200 };
  };

  const strapi = { documents, log: { error: (message) => { throw new Error(message); } } };
  syncModule.registrarMiddlewareReservasProducto(strapi);

  return {
    middleware: middlewares[0],
    llamadasSync,
    get publicado() { return publicado; },
    set publicado(value) { publicado = value; },
    restaurarFetch() { globalThis.fetch = fetchAnterior; },
  };
}

async function esperarLlamadasSync(llamadas, cantidad) {
  for (let intento = 0; intento < 20 && llamadas.length < cantidad; intento++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.equal(llamadas.length, cantidad);
}

function extraerMetodoPayload(nombre) {
  const firma = new RegExp(`^  ${nombre}\\(prod: any, slug: string\\) \\{`, 'm');
  const coincidencia = firma.exec(source);
  assert.ok(coincidencia, `No se encontró el método ${nombre}`);

  const inicio = coincidencia.index + coincidencia[0].lastIndexOf('{');
  let profundidad = 0;
  for (let indice = inicio; indice < source.length; indice++) {
    if (source[indice] === '{') profundidad++;
    if (source[indice] === '}') profundidad--;
    if (profundidad === 0) {
      return new Function('prod', 'slug', source.slice(inicio + 1, indice));
    }
  }

  assert.fail(`El método ${nombre} no cerró sus llaves`);
}

for (const nombre of ['productoMeliponas', 'productoGranja']) {
  test(`${nombre}: sincroniza productos publicados como producción bajo pedido`, () => {
    const payload = extraerMetodoPayload(nombre);
    const urlEsperada = nombre === 'productoMeliponas'
      ? 'https://meliponas.iwage.co/meliponas/tienda'
      : 'https://granja.iwage.co/granja/tienda';

    for (const producto of [
      { stock_disponible: true, stock_cantidad: 0 },
      { stock_disponible: false, stock_cantidad: 12 },
      { stock_disponible: true, stock_cantidad: null },
      { stock_disponible: true, stock_cantidad: 12 },
    ]) {
      const recurso = payload(producto, 'miel');
      assert.equal(recurso.capacidad_maxima, null);
      assert.equal(recurso.tipo_disponibilidad, 'inmediato');
      assert.equal(recurso.metadata.modelo_abastecimiento, 'produccion_bajo_pedido');
      assert.equal(recurso.url_publica, urlEsperada);
      assert.equal('stock_cantidad' in recurso, false);
      assert.equal('stock_disponible' in recurso, false);
    }
  });
}

function extraerObjetoDespues(texto, marcador) {
  const inicioMarcador = texto.indexOf(marcador);
  assert.notEqual(inicioMarcador, -1, `No se encontró ${marcador}`);
  const inicio = texto.indexOf('{', inicioMarcador);
  let profundidad = 0;
  for (let indice = inicio; indice < texto.length; indice++) {
    if (texto[indice] === '{') profundidad++;
    if (texto[indice] === '}') profundidad--;
    if (profundidad === 0) {
      return new Function(`return (${texto.slice(inicio, indice + 1)})`)();
    }
  }
  assert.fail(`No se cerró el objeto ${marcador}`);
}

test('el sync manual marca bajo pedido y no consulta ni asigna cantidades de stock', () => {
  for (const funcion of ['syncProductosMeliponas', 'syncProductosGranja']) {
    const inicio = batchSource.indexOf(`async function ${funcion}()`);
    assert.ok(inicio >= 0, `No se encontró ${funcion}`);
    const fin = batchSource.indexOf('\n// ── Sync:', inicio + 1);
    const cuerpo = batchSource.slice(inicio, fin < 0 ? undefined : fin);
    assert.doesNotMatch(cuerpo, /'stock_cantidad'/, `${funcion} no debe depender del conteo de stock`);
    assert.match(cuerpo, /capacidad_maxima: null/);
    assert.match(cuerpo, /modelo_abastecimiento: 'produccion_bajo_pedido'/);
  }
});

test('la visita de Granja conserva su recurso de experiencia con cupo por franja', () => {
  const inicio = batchSource.indexOf('async function syncProductosGranja()');
  const fin = batchSource.indexOf('\n// ── Sync:', inicio + 1);
  const syncProductos = batchSource.slice(inicio, fin);
  const visita = batchSource.slice(batchSource.indexOf('async function syncVisitaGranja()'));

  assert.match(syncProductos, /if \(prod\.categoria === 'experiencia' \|\| slug === 'granja-visita-guiada'\)[\s\S]*?continue;/);
  assert.match(visita, /tipo: 'experiencia'/);
  assert.match(visita, /capacidad_maxima: 10/);
  assert.match(visita, /tipo_disponibilidad: 'slot_horario'/);
  assert.match(source, /producto\.marca === 'granja' && \(producto\.categoria === 'experiencia' \|\| slug === 'granja-visita-guiada'\)\) return null/);
});

test('al republicar Strapi puede borrar la versión anterior sin retirar el recurso activo', async () => {
  const anterior = {
    documentId: 'producto-doc-1', marca: 'granja', nombre: 'Compost madurado', slug: 'compost-madurado',
  };
  const actualizado = { ...anterior, nombre: 'Compost madurado bajo pedido' };
  const harness = crearMiddlewareProducto(anterior);
  const programaciones = [];
  const lifecycle = cargarLifecycleProducto({}, (...args) => programaciones.push(args));

  try {
    const result = await harness.middleware({
      uid: 'api::producto.producto', action: 'publish', params: { documentId: anterior.documentId },
    }, async () => {
      // Strapi 5 removes the previous published row before storing its replacement.
      harness.publicado = null;
      lifecycle.afterDelete({ result: anterior });
      assert.equal(syncModule.productoEnOperacionDocumentService(anterior.documentId), true);
      assert.equal(programaciones.length, 0, 'afterDelete interno no debe programar un retiro');
      harness.publicado = actualizado;
      return { entries: [actualizado] };
    });

    assert.equal(result.entries[0], actualizado);
    await esperarLlamadasSync(harness.llamadasSync, 1);
    assert.equal(harness.llamadasSync[0].origen, 'iwage_granja');
    assert.equal(harness.llamadasSync[0].origen_slug, 'compost-madurado');
    assert.equal(harness.llamadasSync[0].accion, undefined, 'republicar el mismo producto no debe retirarlo');
  } finally {
    harness.restaurarFetch();
  }
});

test('despublicar usa el estado final de Strapi y retira el recurso publicado', async () => {
  const anterior = {
    documentId: 'producto-doc-2', marca: 'meliponas', nombre: 'Miel Angelita', slug: 'miel-angelita',
  };
  const harness = crearMiddlewareProducto(anterior);
  const programaciones = [];
  const lifecycle = cargarLifecycleProducto({}, (...args) => programaciones.push(args));

  try {
    await harness.middleware({
      uid: 'api::producto.producto', action: 'unpublish', params: { documentId: anterior.documentId },
    }, async () => {
      harness.publicado = null;
      lifecycle.afterDelete({ result: anterior });
      assert.equal(programaciones.length, 0, 'afterDelete de Strapi se suprime mientras corre Document Service');
      return anterior;
    });

    await esperarLlamadasSync(harness.llamadasSync, 1);
    assert.deepEqual(harness.llamadasSync[0], {
      origen: 'iwage_meliponas', origen_slug: 'miel-angelita', accion: 'retirar',
    });
  } finally {
    harness.restaurarFetch();
  }
});

test('Café: cada producto tiene 20 unidades por franja horaria de una hora', () => {
  const firma = /^  cafe\(item: any, slug: string\) \{/m.exec(source);
  assert.ok(firma, 'No se encontró payloads.cafe');
  const configCafe = extraerObjetoDespues(source, 'const SLOT_CAFE =');
  const inicio = firma.index + firma[0].lastIndexOf('{');
  let profundidad = 0;
  let fin = -1;
  for (let indice = inicio; indice < source.length; indice++) {
    if (source[indice] === '{') profundidad++;
    if (source[indice] === '}') profundidad--;
    if (profundidad === 0) { fin = indice; break; }
  }
  assert.notEqual(fin, -1, 'El método cafe no cerró sus llaves');
  const payload = new Function('item', 'slug', 'parsePrice', 'SLOT_CAFE', source.slice(inicio + 1, fin))(
    { nombre: 'Café QA', precio: '$5.000', categoria: 'cafe' },
    'cafe-qa',
    (value) => Number(String(value).replace(/\D/g, '')) || null,
    configCafe,
  );

  assert.equal(payload.tipo, 'pedido_cafe');
  assert.equal(payload.capacidad_maxima, 20);
  assert.equal(payload.duracion_minutos, 60);
  assert.equal(payload.tipo_disponibilidad, 'slot_horario');
  assert.equal(payload.config_disponibilidad.capacidad_por_slot, 20);
  assert.equal(payload.config_disponibilidad.duracion_slot_minutos, 60);
  assert.equal(payload.config_disponibilidad.hora_apertura, '07:00');
  assert.equal(payload.config_disponibilidad.hora_cierre, '19:00');
  assert.deepEqual(payload.config_disponibilidad.horarios_por_dia[7], {
    hora_apertura: '07:00', hora_cierre: '17:00',
  });
  assert.equal(payload.url_publica, 'https://cafe.iwage.co/cafe/menu');
});

test('el sync batch de Café conserva la misma política de franjas', () => {
  const configTs = extraerObjetoDespues(source, 'const SLOT_CAFE =');
  const inicioCafe = batchSource.indexOf('async function syncCafeMenu()');
  assert.notEqual(inicioCafe, -1, 'No se encontró syncCafeMenu');
  const configBatch = extraerObjetoDespues(batchSource.slice(inicioCafe), 'config_disponibilidad:');

  assert.deepEqual(configBatch, configTs);
  assert.match(batchSource.slice(inicioCafe), /capacidad_maxima: 20/);
  assert.match(batchSource.slice(inicioCafe), /duracion_minutos: 60/);
  assert.match(batchSource.slice(inicioCafe), /tipo_disponibilidad: 'slot_horario'/);
});

test('los sincronizadores publican recursos Iwagé en el subdominio de su marca', () => {
  const urlsPorSincronizador = [
    ['auto-sync', source, [
      'https://naturaleza.iwage.co/naturaleza/programas/${pkg.slug}',
      'https://tierras.iwage.co/tierras/propiedades/${prop.slug}',
      'https://meliponas.iwage.co/meliponas/tienda',
      'https://granja.iwage.co/granja/tienda',
      'https://cafe.iwage.co/cafe/menu',
      'https://hospeda.iwage.co/hospeda/alojamientos',
    ]],
    ['sync batch', batchSource, [
    'https://naturaleza.iwage.co/naturaleza/experiencias/${exp.slug}',
    'https://naturaleza.iwage.co/naturaleza/programas/${pkg.slug}',
    'https://hospeda.iwage.co/hospeda/alojamientos/${prop.slug}',
    'https://hospeda.iwage.co/hospeda/alojamientos',
    'https://tierras.iwage.co/tierras/propiedades/${prop.slug}',
    'https://cafe.iwage.co/cafe/menu',
    'https://meliponas.iwage.co/meliponas/tienda',
    'https://meliponas.iwage.co/meliponas/polinizacion',
    'https://granja.iwage.co/granja/tienda',
    'https://granja.iwage.co/granja/visitas',
    ]],
  ];

  for (const [nombre, texto, urlsEsperadas] of urlsPorSincronizador) {
    for (const url of urlsEsperadas) assert.ok(texto.includes(url), `Falta URL de marca en ${nombre}: ${url}`);
    assert.doesNotMatch(texto, /url_publica:\s*['`"]https:\/\/iwage\.co\/(?:naturaleza|gestion|tierras|cafe|meliponas|granja)\//);
  }
});

test('el sync batch de Café incluye indisponibles para retirarlos y permite limitar la ejecución', () => {
  const inicioCafe = batchSource.indexOf('async function syncCafeMenu()');
  const finCafe = batchSource.indexOf('// ── Sync: iwage_meliponas', inicioCafe);
  const cafe = batchSource.slice(inicioCafe, finCafe);

  assert.ok(inicioCafe >= 0 && finCafe > inicioCafe, 'No se encontró la función completa de syncCafeMenu');
  assert.doesNotMatch(cafe, /filters\[disponible\]/);
  assert.match(cafe, /if \(item\.disponible === false\)/);
  assert.match(cafe, /accion: 'retirar'/);
  assert.match(batchSource, /--only=cafe/);
  assert.ok(batchSource.includes('/api/recursos?origen=iwage_cafe&tipo=pedido_cafe&activo=true'));
  assert.ok(batchSource.includes('signal: AbortSignal.timeout(60000)'));
  assert.match(batchSource, /if \(!res\.ok\) \{\s*syncFailures \+= 1;/);
  assert.match(batchSource, /syncFailures \+= 1/);
  assert.match(batchSource, /process\.exitCode = 1/);
  assert.match(batchSource, /const taskName = only === 'cafe' \? 'cafe_menu' : only/);
});
