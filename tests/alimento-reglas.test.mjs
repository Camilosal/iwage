// tests/alimento-reglas.test.mjs
// Contracto de las reglas puras de Preparaciones: filtrado del catálogo, escalado de
// cantidades (incluida la sal, que depende del peso base y del porcentaje vigente),
// duración ISO de los ciclos, enlaces a tienda y el blob que consume la capa cliente.
// Estas funciones son el espejo verificable de lo que app.js ejecuta en el DOM; si acá
// cambia una regla, change también el comportamiento del usuario.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  cantidadEscalada,
  catalogoCompacto,
  datosCliente,
  enlacesTienda,
  filtrarRecetas,
  insumosDelLote,
  isoDuracion,
  normalizarBusqueda,
  parseCycleDays,
} from '../src/lib/alimento-reglas.ts';

const chucrut = {
  id: 'chucrut',
  titulo: 'Chucrut',
  subtitulo: 'Repollo fermentado',
  puerta: 'cultivar',
  puertaLabel: 'Cultivar',
  evidencia: 'Guía oficial / extensión',
  dificultad: 'Inicial',
  tiempoTotal: '21 días',
  basePesoG: 1000,
  baseUnidad: '1 kg de repollo',
  salPct: 2.3,
  usaSalmuera: true,
  objetivos: ['microbiota'],
  ingredientes: [
    { ref: 'ing-repollo', cantidad: 1000, unidad: 'g' },
    { ref: 'ing-sal', cantidad: 23, unidad: 'g' },
    { ref: 'ing-agua', nota: 'Al gusto' },
  ],
  tecnicas: ['tec-salado'],
  tips: ['tip-sal-pesada'],
};

const dicts = {
  ingredientes: {
    'ing-repollo': { id: 'ing-repollo', titulo: 'Repollo' },
    'ing-sal': { id: 'ing-sal', titulo: 'Sal sin yodo' },
    'ing-agua': { id: 'ing-agua', titulo: 'Agua' },
  },
  tecnicas: { 'tec-salado': { id: 'tec-salado', titulo: 'Salado en seco' } },
  tips: { 'tip-sal-pesada': { id: 'tip-sal-pesada', titulo: 'Pesa la sal' } },
};

test('normalizarBusqueda quita tildes y pasa a minúsculas', () => {
  assert.equal(normalizarBusqueda('Más Útil'), 'mas util');
});

test('filtrarRecetas por puerta', () => {
  const otra = { ...chucrut, id: 'otra', puerta: 'extraer' };
  const res = filtrarRecetas([chucrut, otra], dicts, { puerta: 'cultivar' });
  assert.deepEqual(res.map((r) => r.id), ['chucrut']);
});

test('filtrarRecetas por texto busca también en ingredientes, técnicas y tips', () => {
  assert.deepEqual(filtrarRecetas([chucrut], dicts, { q: 'sal sin yodo' }).map((r) => r.id), ['chucrut']);
  assert.deepEqual(filtrarRecetas([chucrut], dicts, { q: 'salado en seco' }).map((r) => r.id), ['chucrut']);
  assert.deepEqual(filtrarRecetas([chucrut], dicts, { q: 'zzz' }), []);
});

test('cantidadEscalada escala cantidades y respeta la sal con override', () => {
  const sal = chucrut.ingredientes[1];
  assert.deepEqual(cantidadEscalada(sal, chucrut, 1, null), { cantidad: 23, unidad: 'g' });
  assert.deepEqual(cantidadEscalada(sal, chucrut, 2, null), { cantidad: 46, unidad: 'g' });
  assert.deepEqual(cantidadEscalada(sal, chucrut, 2, 2.5), { cantidad: 50, unidad: 'g' });
});

test('cantidadEscalada devuelve nota cuando la entrada no tiene cantidad', () => {
  assert.deepEqual(cantidadEscalada(chucrut.ingredientes[2], chucrut, 1, null), { nota: 'Al gusto' });
});

test('parseCycleDays extrae días y tolera textos sin días', () => {
  assert.equal(parseCycleDays('21 días'), 21);
  assert.equal(parseCycleDays('2–3 días'), 2);
  assert.equal(parseCycleDays('30 min (en total)'), 1);
  assert.equal(parseCycleDays(undefined), 1);
});

test('isoDuracion da el formato ISO8601 de duración', () => {
  assert.equal(isoDuracion(21), 'P21D');
});

test('enlacesTienda solo devuelve productos disponibles, con su precio y su presentación', () => {
  const receta = { ...chucrut, productos: [{ slug: 'kit-chucrut', etiqueta: 'Kit chucrut' }] };
  const disponibles = [
    { slug: 'kit-chucrut', nombre: 'Kit chucrut', precio: 52000, presentacion: 'Frasco 500 g' },
  ];
  assert.deepEqual(enlacesTienda(receta, disponibles), [
    { slug: 'kit-chucrut', etiqueta: 'Kit chucrut', nombre: 'Kit chucrut', precio: 52000, presentacion: 'Frasco 500 g' },
  ]);
  // Producto sin precio ni presentación publicados: viajan como 0 y null, y la ficha omite el número.
  assert.deepEqual(enlacesTienda(receta, [{ slug: 'kit-chucrut', nombre: 'Kit chucrut' }]), [
    { slug: 'kit-chucrut', etiqueta: 'Kit chucrut', nombre: 'Kit chucrut', precio: 0, presentacion: null },
  ]);
  assert.deepEqual(enlacesTienda(receta, []), []);
  assert.deepEqual(enlacesTienda(chucrut, disponibles), []);
});

test('insumosDelLote asocia el producto de la tienda con su precio y su presentación', () => {
  // La lista se pinta por defecto (no depende de crear un lote) y cada renglón lleva el precio del
  // producto que lo surte: calibrar la mezcla también es decidir cuánto cuesta subir el porcentaje.
  const tienda = [
    { slug: 'sal-marina', nombre: 'Sal marina sin yodo', precio: 8500, presentacion: '500 g' },
    { slug: 'repollo-verde', nombre: 'Repollo verde orgánico', precio: 6000, presentacion: '1 unidad' },
  ];
  const filas = insumosDelLote(chucrut, dicts.ingredientes, tienda);
  assert.deepEqual(filas.map((f) => f.titulo), ['Repollo', 'Sal sin yodo', 'Agua']);
  assert.deepEqual(filas[1].producto, {
    slug: 'sal-marina', nombre: 'Sal marina sin yodo', precio: 8500, presentacion: '500 g',
  });
  // Un insumo que la tienda no surte sigue en la lista, sin producto: decir que la granja vende el agua
  // sería inventar un proveedor.
  assert.deepEqual(filas[2], { titulo: 'Agua' });
  assert.deepEqual(insumosDelLote(chucrut, dicts.ingredientes, []), [
    { titulo: 'Repollo' }, { titulo: 'Sal sin yodo' }, { titulo: 'Agua' },
  ]);
  // Producto sin precio publicado => 0, y la ficha lo omite en vez de imprimir «$0».
  assert.equal(insumosDelLote(chucrut, dicts.ingredientes, [{ slug: 'col', nombre: 'Repollo' }])[0].producto.precio, 0);
});

// El único catálogo con stock de la marca granja hoy: velas, jabones, bálsamos y setas transformadas.
// Nombran la materia prima (en el nombre o en los tags) pero no la venden suelta.
const GRANJA = [
  { slug: 'balsamo', nombre: 'Bálsamo de cera de abeja', precio: 16000, presentacion: '15 ml · lata', tags: ['balsamo', 'sin-agua', 'lata-reutilizable'] },
  { slug: 'jabon-miel', nombre: 'Jabón de miel y avena', precio: 14000, presentacion: 'Barra ~100 g', tags: ['miel', 'avena'] },
  { slug: 'vela-soya', nombre: 'Vela de cera de soya 8 oz', precio: 26000, presentacion: '8 oz', tags: ['cera-vegetal', 'alternativa-soya'] },
  { slug: 'vela-abeja', nombre: 'Vela de cera de abeja', precio: 32000, presentacion: 'Pillar ~180 g', tags: ['cera-de-abeja'] },
  { slug: 'seta-250', nombre: 'Seta ostra fresca 250 g', precio: 9000, presentacion: '250 g', tags: ['seta-ostra', 'sustrato-de-paja'] },
  { slug: 'canasta', nombre: 'Canasta de hortalizas de temporada', precio: 45000, presentacion: '~5 kg', tags: ['col', 'repollo'] },
];

const proveedorDe = (titulo) =>
  insumosDelLote({ ...chucrut, ingredientes: [{ ref: 'x' }] }, { x: { id: 'x', titulo } }, GRANJA)[0].producto;

test('un insumo no se enlaza a un producto que solo lo menciona o lo carga de tag', () => {
  // Cuatro relaciones que el matching por tags producía contra el catálogo real y que eran falsas: la
  // granja no vende agua, miel, soya ni bandejas con sustrato. Afirmarlo en la ficha es prometer una
  // existencia que nadie puede despachar.
  for (const insumo of ['Agua', 'Miel', 'Soya seca', 'Bandeja con sustrato', 'Cera de abeja', 'Col']) {
    assert.equal(proveedorDe(insumo), undefined, `${insumo} no lo vende la granja`);
  }
  // El cabezal del nombre sí dice qué es el producto: huevos son huevos y miel es miel, aunque después
  // el nombre agregue de qué está hecho o en qué formato viene.
  const conHuevos = [{ slug: 'huevos', nombre: 'Huevos de gallina feliz (docena)', precio: 18000 }];
  assert.equal(insumosDelLote({ ...chucrut, ingredientes: [{ ref: 'x' }] }, { x: { id: 'x', titulo: 'Huevo' } }, conHuevos)[0].producto.slug, 'huevos');
  const conMiel = [{ slug: 'miel-angelita', nombre: 'Miel Angelita 60 ml', precio: 24000 }];
  assert.equal(insumosDelLote({ ...chucrut, ingredientes: [{ ref: 'x' }] }, { x: { id: 'x', titulo: 'Miel' } }, conMiel)[0].producto.slug, 'miel-angelita');
});

test('catalogoCompacto conserva lo que el cliente necesita y nada más', () => {
  const [c] = catalogoCompacto([chucrut]);
  assert.deepEqual(Object.keys(c).sort(), ['basePesoG', 'id', 'puerta', 'salPct', 'tiempoTotal', 'titulo', 'usaSalmuera']);
  assert.equal(c.salPct, 2.3);
});

test('datosCliente trae solo lo que el enhancer del cliente lee', () => {
  // El embed es JSON sin tipo: si viaja una clave que nadie consume, el blob de la página engorda y
  // nadie se entera; si falta una que el cliente lee, el control nace mudo. Se comprueba el viaje de
  // cada clave, no una lista copiada que hay que mantener a mano.
  const js = readFileSync(fileURLToPath(new URL('../src/client/alimento-app.js', import.meta.url)), 'utf8');
  const db = datosCliente([chucrut]);
  for (const clave of Object.keys(db)) {
    assert.match(js, new RegExp(`DB\\.${clave}\\b`), `el embed envía ${clave} y el cliente no la lee`);
  }
  assert.ok(Array.isArray(db.puertas));
  assert.deepEqual(Object.keys(db.estadosLote).sort(), ['completado', 'descartado', 'en_preparacion']);
  assert.equal(db.catalogo[0].id, 'chucrut');
  // El rango y las etiquetas salen de la regla: el cliente no vuelve a declarar porcentajes ni nombres
  // (así no hay un segundo dueño del «Suave/Intenso» ni del 2–5 % de sal).
  assert.deepEqual(db.rangoSal, { min: 2, max: 5, paso: 0.1 });
  assert.deepEqual(db.presetsDulzor, [0.8, 1, 1.25]);
  assert.deepEqual(db.etiquetasDulzor, { 0.8: 'Suave', 1: 'Estándar', 1.25: 'Intenso' });
  assert.doesNotMatch(js, /PRESETS_SAL|presetsSal|Suave.*Intenso/, 'el cliente trae su propia lista de presets');
});

test('fmt deja una decimal con coma y sin ceros colgando', async () => {
  const { fmt, fechaISO } = await import('../src/lib/alimento-reglas.ts');
  assert.equal(fmt(1000), '1000');
  assert.equal(fmt(0.5), '0,5');
  assert.equal(fmt(333.33333), '333,3');
  assert.equal(fmt(19.999), '20');
  assert.equal(fechaISO(new Date(2026, 0, 5)), '2026-01-05');
});
