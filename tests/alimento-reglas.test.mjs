// tests/alimento-reglas.test.mjs
// Contracto de las reglas puras de Preparaciones: filtrado del catálogo, escalado de
// cantidades (incluida la sal, que depende del peso base y del porcentaje vigente),
// duración ISO de los ciclos, enlaces a tienda y el blob que consume la capa cliente.
// Estas funciones son el espejo verificable de lo que app.js ejecuta en el DOM; si acá
// cambia una regla, change también el comportamiento del usuario.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cantidadEscalada,
  catalogoCompacto,
  datosCliente,
  enlacesTienda,
  filtrarRecetas,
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

test('enlacesTienda solo devuelve productos disponibles, con fallback vacío', () => {
  const receta = { ...chucrut, productos: [{ slug: 'kit-chucrut', etiqueta: 'Kit chucrut' }] };
  const disponibles = [{ slug: 'kit-chucrut', nombre: 'Kit chucrut' }];
  assert.deepEqual(enlacesTienda(receta, disponibles), [
    { slug: 'kit-chucrut', etiqueta: 'Kit chucrut', nombre: 'Kit chucrut' },
  ]);
  assert.deepEqual(enlacesTienda(receta, []), []);
  assert.deepEqual(enlacesTienda(chucrut, disponibles), []);
});

test('catalogoCompacto conserva lo que el cliente necesita y nada más', () => {
  const [c] = catalogoCompacto([chucrut]);
  assert.deepEqual(Object.keys(c).sort(), ['basePesoG', 'id', 'puerta', 'salPct', 'tiempoTotal', 'titulo', 'usaSalmuera']);
  assert.equal(c.salPct, 2.3);
});

test('datosCliente expone las constantes que el prototipo tenía hardcodeadas', () => {
  const db = datosCliente([chucrut]);
  assert.ok(Array.isArray(db.puertas));
  assert.deepEqual(Object.keys(db.estadosLote).sort(), ['completado', 'descartado', 'en_preparacion']);
  assert.ok(Array.isArray(db.etiquetasBitacora));
  assert.ok(db.seguridadPuerta.cultivar.bad.length > 0);
  assert.equal(db.catalogo[0].id, 'chucrut');
});

test('fmt deja una decimal con coma y sin ceros colgando', async () => {
  const { fmt, fechaISO } = await import('../src/lib/alimento-reglas.ts');
  assert.equal(fmt(1000), '1000');
  assert.equal(fmt(0.5), '0,5');
  assert.equal(fmt(333.33333), '333,3');
  assert.equal(fmt(19.999), '20');
  assert.equal(fechaISO(new Date(2026, 0, 5)), '2026-01-05');
});
