import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const snapshot = JSON.parse(await readFile(new URL('../src/data/granja/fichas-publicadas-2026-11-10.json', import.meta.url)));
const manifest = JSON.parse(await readFile(new URL('../strapi/scripts/capas-investigacion.manifest.json', import.meta.url)));
const rutasLegadas = await readFile(new URL('../src/lib/granja-experimentos-legado.ts', import.meta.url), 'utf8');
const fichaExperimento = await readFile(new URL('../src/pages/granja/experimentos/[slug].astro', import.meta.url), 'utf8');
const fichaDocumental = await readFile(new URL('../src/pages/granja/documentacion/[slug].astro', import.meta.url), 'utf8');
test('conserva las diez fichas publicadas y sus datos editoriales', () => {
  assert.equal(snapshot.fichas.length, 10);
  for (const f of snapshot.fichas) {
    assert.ok(f.slug && f.titulo && f.documentId && f.publishedAt);
    assert.ok(manifest.historial.some(row => row.slug === f.slug));
  }
});
test('la pregunta financiera original del meliponario permanece fechada', () => {
  const original = snapshot.fichas.find(f => f.slug === 'meliponario-iwage');
  assert.match(original.titulo, /modelo financiero/i);
  assert.ok(original.publishedAt && original.hipotesis && original.fuentes_inspiracion);
});
test('las fichas iniciales se conservan como historial y dejan de publicarse como experimentos', () => {
  const slugsHistoricos = snapshot.fichas.map(f => f.slug);
  for (const slug of slugsHistoricos) {
    assert.ok(rutasLegadas.includes(`'${slug}'`), `falta clasificar la ficha histórica ${slug}`);
  }
  assert.ok(fichaExperimento.includes('destinoInicialReclasificado(slug)'), 'la ruta antigua del experimento no redirige');
  assert.ok(fichaDocumental.includes('destinoInicialReclasificado(slug)'), 'la ruta documental antigua no redirige');
  const experimentosVigentes = manifest.proyectos.flatMap(proyecto => proyecto.experimentos || []);
  for (const experimento of experimentosVigentes) {
    assert.ok(!rutasLegadas.includes(`'${experimento.slug}'`), `se retiró por error el experimento vigente ${experimento.slug}`);
  }
});
