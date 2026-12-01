import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCupoMaximo, filtrarExperienciasPorDisponibilidad } from '../src/lib/naturaleza-disponibilidad.ts';

test('parseCupoMaximo interpreta rangos y valores de texto', () => {
  assert.equal(parseCupoMaximo('6-8 personas'), 8);
  assert.equal(parseCupoMaximo('Máx. 12'), 12);
  assert.equal(parseCupoMaximo(null, 8), 8);
});

test('filtrarExperienciasPorDisponibilidad filtra por cupo máximo y disponibilidad real por fecha', () => {
  const exps = [
    { slug: 'ruta-chica', cupo_maximo_desc: '4 personas' },
    { slug: 'ruta-grande', cupo_maximo_desc: '6-10 personas' },
    { slug: 'ruta-llena', cupo_maximo_desc: '8 personas' },
  ];

  // Solo personas = 6: excluye ruta-chica (4)
  const porPersonas = filtrarExperienciasPorDisponibilidad(exps, { personas: 6 });
  assert.deepEqual(
    porPersonas.map((e) => e.slug),
    ['ruta-grande', 'ruta-llena'],
  );

  // Fecha + personas = 5: exige slot en la fecha con capacidad >= 5
  const porFecha = filtrarExperienciasPorDisponibilidad(exps, {
    fecha: '2026-12-05',
    personas: 5,
    slotsPorSlug: {
      'ruta-chica': [{ documentId: 's1', fecha: '2026-12-05', hora_inicio: '08:00', hora_fin: '12:00', capacidad_total: 4, capacidad_disponible: 4, precio_override: null }],
      'ruta-grande': [{ documentId: 's2', fecha: '2026-12-05', hora_inicio: '08:00', hora_fin: '12:00', capacidad_total: 10, capacidad_disponible: 6, precio_override: null }],
      'ruta-llena': [{ documentId: 's3', fecha: '2026-12-05', hora_inicio: '08:00', hora_fin: '12:00', capacidad_total: 8, capacidad_disponible: 2, precio_override: null }],
    },
  });
  assert.deepEqual(
    porFecha.map((e) => e.slug),
    ['ruta-grande'],
  );
});

test('NatureSearchBar simplifica Home sin Zona/Personas mientras ExperienceFilters, experiencias/index y BookingWidget soportan fecha y personas', async () => {
  const searchBar = await readFile(new URL('../src/components/naturaleza/NatureSearchBar.astro', import.meta.url), 'utf8');
  const filters = await readFile(new URL('../src/components/naturaleza/ExperienceFilters.astro', import.meta.url), 'utf8');
  const idx = await readFile(new URL('../src/pages/naturaleza/experiencias/index.astro', import.meta.url), 'utf8');
  const slug = await readFile(new URL('../src/pages/naturaleza/experiencias/[slug].astro', import.meta.url), 'utf8');
  const widget = await readFile(new URL('../src/components/reservas/BookingWidget.tsx', import.meta.url), 'utf8');

  assert.match(searchBar, /name="search"/);
  assert.match(searchBar, /name="categoria"/);
  assert.match(searchBar, /name="fecha"/);
  assert.doesNotMatch(searchBar, /name="ubicacion"/);
  assert.doesNotMatch(searchBar, /name="personas"/);

  assert.match(filters, /name="ubicacion"/);
  assert.match(filters, /name="fecha"/);
  assert.match(filters, /name="personas"/);
  assert.match(idx, /consultarSlotsPorFecha/);
  assert.match(idx, /filtrarExperienciasPorDisponibilidad/);
  assert.match(idx, /tracking\.set\('fecha'/);
  assert.match(idx, /tracking\.set\('personas'/);
  assert.match(slug, /fechaInicial=\{fechaParam \|\| undefined\}/);
  assert.match(slug, /personasInicial=\{personasParam\}/);
  assert.match(widget, /fechaInicial\?: string/);
  assert.match(widget, /personasInicial\?: number/);
});

test('naturaleza/index mueve Ecosistema Iwagé debajo de Impacto y nav condensa submenús', async () => {
  const home = await readFile(new URL('../src/pages/naturaleza/index.astro', import.meta.url), 'utf8');
  const nav = await readFile(new URL('../src/config/brands/naturaleza.ts', import.meta.url), 'utf8');

  const posGuardianes = home.indexOf('Quienes te guían');
  const posImpacto = home.indexOf('Cómo documentamos el impacto');
  const posEcosistema = home.indexOf('Explora el <span');
  assert.ok(posGuardianes > 0 && posImpacto > posGuardianes && posEcosistema > posImpacto, 'Ecosistema Iwagé debe ir después de Impacto');

  assert.doesNotMatch(nav, /label:\s*'Clasificación'/);
  assert.doesNotMatch(nav, /label:\s*'Escalafón'/);
  assert.doesNotMatch(nav, /label:\s*'Políticas y Legal'/);
});
