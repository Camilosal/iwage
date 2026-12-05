// tests/formacion-anclas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const carga = () => import('../src/lib/formacion-anclas.ts');

test('claveDeRuta normaliza y solo conoce el registro', async () => {
  const { claveDeRuta, ANCLAS_SITIO } = await carga();
  assert.equal(claveDeRuta('/cafe/proveedores'), 'cafe/proveedores');
  assert.equal(claveDeRuta('/cafe/proveedores/'), 'cafe/proveedores');
  assert.equal(claveDeRuta('/cafe/proveedores?utm=x'), 'cafe/proveedores');
  assert.equal(claveDeRuta('/hospeda/alojamientos/casa-fina'), null, 'ruta dinamica no es ancla');
  assert.equal(claveDeRuta('/meliponas/trazabilidad'), null, 'no existe como pagina');
  assert.equal(ANCLAS_SITIO.length, 28);
});

test('fetchRecursosPorAncla degrada a vacio y usa timeout', async () => {
  const { fetchRecursosPorAncla } = await carga();
  const original = globalThis.fetch;
  const seen = [];
  try {
    globalThis.fetch = async (u, o) => { seen.push({ u: String(u), signal: o?.signal }); return new Response('{}', { status: 500 }); };
    assert.deepEqual(await fetchRecursosPorAncla('cafe/proveedores'), []);

    globalThis.fetch = async (u, o) => { seen.push({ u: String(u), signal: o?.signal }); throw new Error('red'); };
    assert.deepEqual(await fetchRecursosPorAncla('cafe/menu', 'cliente'), []);

    globalThis.fetch = async (u, o) => { seen.push({ u: String(u), signal: o?.signal }); return Response.json({ items: [{ slug: 'a', titulo: 'T', resumen: 'R' }] }); };
    const items = await fetchRecursosPorAncla('cafe/recetas', 'titular', 3);
    assert.deepEqual(items.map((i) => i.slug), ['a']);
  } finally { globalThis.fetch = original; }

  assert.match(seen[2].u, /ancla=cafe%2Frecetas/);
  assert.match(seen[2].u, /actor=titular/);
  assert.ok(!seen.some((s) => s.u.includes('marca=')), 'ninguna llamada lleva marca (ADR-008 §4, invariantes 1 y 4): ancla ya codifica el destino. Es sobre las TRES llamadas porque seen[2] es la unica con actor y cafe/recetas, naturaleza/programas y tierras/protocolo-vap llaman sin actor: un marca= condicionado a !actor dejaria verde un pin de una sola URL');
  assert.ok(seen.every((s) => s.signal), 'toda llamada lleva senal de timeout');
});

test('un limit sucio no puede pedir el catalogo entero', async () => {
  const { fetchRecursosPorAncla } = await carga();
  const original = globalThis.fetch;
  const vistos = [];
  try {
    globalThis.fetch = async (u) => { vistos.push(decodeURIComponent(String(u))); return Response.json({ items: [] }); };
    const casos = [[NaN, 3], [Infinity, 3], [-2, 1], [2.7, 2], [99, 6], [undefined, 3]];
    for (const [entrada] of casos) await fetchRecursosPorAncla('cafe/menu', '', entrada);
    casos.forEach(([entrada, esperado], i) => assert.match(vistos[i], new RegExp(`[?&]limit=${esperado}(&|$)`), `limit=${String(entrada)} dio ${vistos[i]}`));
  } finally { globalThis.fetch = original; }
  // Regla: lo no finito (NaN, Infinity) se trata como 'no informado' y cae al default 3; lo finito se pisa
  // a entero y se recorta a 1..6. Sin clamp, NaN llega al endpoint y la ruta responde el catalogo sin
  // recortar (app_formacion src/pages/api/public/recursos/index.ts:47), hasta 250 tarjetas en un bloque de 3.
});

test('un 500 con cuerpo util degrada a vacio, y el timeout es un timeout real', async () => {
  const { fetchRecursosPorAncla, TIMEOUT_MS } = await carga();
  const original = globalThis.fetch;
  const originalTimeout = AbortSignal.timeout;
  const ms = [];
  try {
    AbortSignal.timeout = (n) => { ms.push(n); return new AbortController().signal; };
    globalThis.fetch = async () => Response.json({ items: [{ slug: 'fuga', titulo: 'F' }], total: 1 }, { status: 500 });
    assert.deepEqual(await fetchRecursosPorAncla('cafe/menu'), [], 'sin la rama !res.ok un 500 con cuerpo json filtraria items');
    assert.equal(TIMEOUT_MS, 2500, 'el presupuesto anclado es 2500 ms: comparar ms contra la propia constante seria autorreferente y seguiria verde si alguien la sube a 60000');
    assert.deepEqual(ms, [TIMEOUT_MS], 'AbortSignal.timeout(TIMEOUT_MS): un AbortController() jamas corta la llamada');
  } finally {
    globalThis.fetch = original;
    AbortSignal.timeout = originalTimeout;
  }
});

test('la lib corta a lo pedido y descarta lo que no se puede enlazar', async () => {
  const { fetchRecursosPorAncla } = await carga();
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json({ items: [
      { slug: 'a', titulo: 'A' }, { titulo: 'sin slug' }, null, { slug: '', titulo: 'vacio' }, { slug: '   ', titulo: 'espacios' }, { slug: 'b', titulo: 'B' }, { slug: 'c', titulo: 'C' },
    ] });
    const items = await fetchRecursosPorAncla('cafe/menu', '', 2);
    assert.deepEqual(items.map((i) => i.slug), ['a', 'b'], 'corta en lo pedido y descarta lo que no se puede enlazar');
  } finally { globalThis.fetch = original; }
});
