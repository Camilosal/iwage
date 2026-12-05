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
  assert.match(seen[2].u, /marca=iwage_cafe/);
  assert.ok(seen.every((s) => s.signal), 'toda llamada lleva senal de timeout');
});
