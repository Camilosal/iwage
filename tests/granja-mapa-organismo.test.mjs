/**
 * Mapa del organismo (Fase 2 plan Granja, F3-A3).
 *
 * SVG renderizado en servidor con mejora progresiva: sin JS los nodos son
 * enlaces y las aristas llevan <title>; con JS hay filtros por flujo y panel
 * de recibe/entrega. Si el mapa exigiera JS para navegar, violaría el KPI
 * sin-JavaScript del propio plan.
 *
 * Contrato sobre el fuente (sin compilar Astro):
 *  1. Los nodos son <a href> a fichas reales (navegables sin JS ni teclado).
 *  2. Cada arista lleva <title> con etiqueta y extremos.
 *  3. Filtros por los 4 tipos de flujo + estado inicial Todo.
 *  4. El script se ancla por id fijo (los scripts Astro se empaquetan y
 *     document.currentScript no existe en el bundle).
 *  5. El hub /granja/subsistemas monta el mapa con datos del módulo (Strapi
 *     con respaldo). La home de granja ya no monta mapas: solo enlaza al hub.
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAPA = readFileSync(join(RAIZ, 'src/components/granja/MapaOrganismo.astro'), 'utf8');
const HUB = readFileSync(join(RAIZ, 'src/pages/granja/subsistemas/index.astro'), 'utf8');

describe('mapa del organismo', () => {
  it('los nodos son enlaces a fichas (funciona sin JS)', () => {
    assert.ok(MAPA.includes('<a href={s.href}'), 'los nodos deben ser enlaces, no <g> inertes');
    assert.ok(MAPA.includes('aria-label={`${s.nombre}'), 'cada nodo necesita nombre accesible');
  });

  it('cada arista describe su flujo en <title>', () => {
    assert.ok(MAPA.includes('<title>{f.etiqueta}'), 'las aristas necesitan <title> con la etiqueta del flujo');
  });

  it('filtros por los 4 tipos de flujo con Todo inicial', () => {
    for (const t of ['agua', 'nutrientes', 'energia', 'datos']) {
      assert.ok(MAPA.includes(`${t}: { label:`), `falta el tipo de flujo: ${t}`);
    }
    assert.ok(MAPA.includes('data-filtro="todo" aria-pressed="true"'), 'Todo debe arrancar activo');
    assert.ok(MAPA.includes("document.getElementById('mapa-organismo')"), 'anclaje del script por id fijo');
    assert.ok(!/document\s*\.\s*currentScript\b(?!\s*\?)/.test(MAPA.replace(/\/\/.*$/gm, '')), 'currentScript no existe en scripts empaquetados');
  });

  it('el bus del gemelo es ficha como los otros nodos', () => {
    assert.ok(MAPA.includes('data-nodo="gemelo-digital"'), 'el bus no entra al panel ni a los filtros');
    assert.ok(MAPA.includes('<a href={gemelo.href}'), 'el bus no enlaza a su ficha sin JS');
  });

  it('ningún nombre sale de su nodo (los largos se condensan)', () => {
    assert.ok(MAPA.includes('textLength'), 'sin tope, Agroecosistema/Bio-refinería se salen del rectángulo');
  });

  it('el hub del sistema monta el mapa con datos del módulo', () => {
    assert.ok(HUB.includes('MapaOrganismo'), 'el hub no importa el mapa');
    assert.ok(HUB.includes('getFlujosGranja'), 'el hub no pide los flujos');
    assert.ok(HUB.includes('<MapaOrganismo subsistemas={subsistemas} flujos={flujos}'), 'el mapa no recibe datos del módulo');
  });
});
