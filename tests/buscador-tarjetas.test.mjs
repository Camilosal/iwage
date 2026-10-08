/**
 * Buscador: tarjetas con formato y encabezados claros de marca/tipo
 * (src/components/SearchOverlay.astro).
 *
 * Contrato sobre el fuente (sin importar TS/Astro):
 *  1. Cada resultado se renderiza como tarjeta (.search-result-card) con
 *     chip de tipo de contenido y marca visible, no como fila plana.
 *  2. Cada grupo por marca lleva encabezado con nombre, conteo y línea
 *     divisoria, no solo texto monoespaciado en mayúsculas.
 *  3. Todos los tipos de contenido del índice tienen etiqueta legible y
 *     todos los selectores JS apuntan a la tarjeta (navegación ↑↓/Enter
 *     y clics no deben quedar huérfanos).
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OVERLAY = readFileSync(resolve(RAIZ, 'src/components/SearchOverlay.astro'), 'utf8');

function mapaJS(nombre) {
  const m = OVERLAY.match(new RegExp(`const ${nombre}: Record<string, string> = \\{([^}]+)\\}`));
  assert.ok(m, `no se encontró el mapa ${nombre} en SearchOverlay.astro`);
  const entradas = {};
  for (const parte of m[1].split(',')) {
    const kv = parte.trim().match(/^(\w+):\s*'([^']+)'/);
    if (kv) entradas[kv[1]] = kv[2];
  }
  return entradas;
}

describe('buscador: tarjetas y encabezados', () => {
  it('renderiza tarjetas con chip de tipo y marca (no filas planas)', () => {
    assert.ok(OVERLAY.includes('class="search-result-card"'), 'falta la tarjeta .search-result-card en renderResults');
    const cardCss = OVERLAY.match(/\.search-result-card\s*\{[^}]*\}/);
    assert.ok(cardCss && cardCss[0].includes('--color-surface-sunken'), 'la tarjeta debe usar fondo hundido para contrastar con el panel');
    assert.ok(OVERLAY.includes('<style is:global>'), 'el <style> debe ser global: las tarjetas se inyectan por JS sin el atributo de scope de Astro');
    assert.ok(OVERLAY.includes('search-type-chip'), 'falta el chip de tipo de contenido en la tarjeta');
    assert.ok(OVERLAY.includes('search-card-brand'), 'falta la marca visible dentro de la tarjeta');
    assert.ok(OVERLAY.includes('search-card-title'), 'falta el título con formato en la tarjeta');
    assert.ok(OVERLAY.includes('search-card-summary'), 'falta el resumen con formato en la tarjeta');
    assert.ok(!OVERLAY.includes('search-result-item'), 'quedó referencia huérfana a .search-result-item');
  });

  it('el encabezado de marca muestra nombre, conteo y línea divisoria', () => {
    assert.ok(OVERLAY.includes('search-brand-count'), 'el encabezado no muestra conteo de resultados');
    assert.ok( OVERLAY.includes('search-brand-line'), 'el encabezado no tiene línea divisoria');
    const m = OVERLAY.match(/search-brand-header[^`]*\$\{items\.length\}/);
    assert.ok(m, 'el encabezado no interpola el conteo del grupo');
  });

  it('todo tipo de contenido del índice tiene etiqueta legible', () => {
    const tipos = mapaJS('TYPE_NAMES');
    const esperados = [
      'propiedad', 'propiedad_gestion', 'experiencia', 'anfitrion', 'paquete',
      'menu', 'bitacora', 'producto', 'proveedor', 'lote_miel', 'proyecto',
      'cultivo_polinizacion', 'iniciativa', 'complemento', 'historia_visitante',
      'pilar_estandar', 'etapa_proyecto', 'subsistema_granja', 'visita_granja',
      'servicio_granja', 'servicio', 'pagina',
    ];
    for (const t of esperados) {
      assert.ok(tipos[t] && tipos[t].length > 0, `tipo sin etiqueta legible: ${t}`);
    }
  });

  it('navegación por teclado y clics usan el selector de la tarjeta', () => {
    const usos = [...OVERLAY.matchAll(/querySelectorAll\('([^']+)'\)/g)].map((m) => m[1]);
    assert.ok(usos.length > 0, 'no se encontraron selectores de resultados');
    for (const sel of usos) {
      if (sel.includes('search-result')) {
        assert.equal(sel, '.search-result-card', `selector desactualizado: ${sel}`);
      }
    }
  });
});
