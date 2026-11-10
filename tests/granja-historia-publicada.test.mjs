import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const snapshot = JSON.parse(await readFile(new URL('../src/data/granja/fichas-publicadas-2026-11-10.json', import.meta.url)));
const manifest = JSON.parse(await readFile(new URL('../strapi/scripts/capas-investigacion.manifest.json', import.meta.url)));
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
