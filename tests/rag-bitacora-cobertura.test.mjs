/**
 * Cobertura de bitácora en el índice RAG (src/lib/rag/indexer.ts).
 *
 * Atrapa dos pérdidas silenciosas reales (medidas contra Strapi en vuelo):
 *  1. La marca 'granja' no estaba en la lista de marcas indexadas: sus 19
 *     posts quedaban fuera del índice del chat aunque tienen página propia
 *     (/granja/bitacora) y tipo Marca/Brand válidos.
 *  2. pageSize 30 truncaba meliponas (35 publicados) sin pedir la página 2.
 *
 * Test de contrato sobre el fuente (sin importar TS): lo que el indexador
 * declara es lo que el chat puede responder. Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const INDEXER = readFileSync(resolve(RAIZ, 'src/lib/rag/indexer.ts'), 'utf8');

function marcasIndexadas() {
  const m = INDEXER.match(/const marcas:\s*Marca\[\]\s*=\s*\[([^\]]+)\]/);
  assert.ok(m, 'no se encontró la lista de marcas en indexBitacora');
  return m[1]
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

function pageSizeBitacora() {
  const m = INDEXER.match(/getBitacoraByMarca\(marca,\s*\{\s*pageSize:\s*(\d+)/);
  assert.ok(m, 'no se encontró el pageSize de getBitacoraByMarca en indexBitacora');
  return Number(m[1]);
}

describe('RAG bitacora coverage', () => {
  it('indexa todas las marcas con página de bitácora', () => {
    const paginas = readdirSync(resolve(RAIZ, 'src/pages'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .filter((n) => existsSync(resolve(RAIZ, 'src/pages', n, 'bitacora', 'index.astro')));
    assert.ok(paginas.includes('granja'), 'se esperaba página /granja/bitacora en el repo');
    const marcas = marcasIndexadas();
    for (const p of paginas) {
      assert.ok(marcas.includes(p), `marca con página pero fuera del índice: ${p}`);
    }
  });

  it('el pageSize cubre la marca más grande sin paginar', () => {
    // meliponas tiene 35 publicados; con 30 se perdían 5 en silencio.
    assert.ok(pageSizeBitacora() >= 100, `pageSize=${pageSizeBitacora()} insuficiente`);
  });
});
