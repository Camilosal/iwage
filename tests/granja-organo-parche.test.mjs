/**
 * Organismo Granja en /granja (Fase 1 plan Granja).
 *
 * Los subsistemas y órganos salen de Strapi (@/lib/granja-sistema). Si el CMS
 * falla, el módulo devuelve [] y el home oculta mapa y tarjetas —igual que
 * `getExperimentos`—: en este repo no se versiona relleno en `src/`.
 *
 * Contrato sobre el fuente (sin compilar Astro):
 *  1. El módulo lee `subsistemas` y `flujo-granjas`, sin constantes FALLBACK_
 *     ni documentIds cuñados (guarda media-contract).
 *  2. El home consume getSubsistemas(), oculta las secciones en vacío y pinta
 *     órgano, estado y conteo honesto por tarjeta.
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MODULO = readFileSync(join(RAIZ, 'src/lib/granja-sistema.ts'), 'utf8');
const HOME = readFileSync(join(RAIZ, 'src/pages/granja/index.astro'), 'utf8');
const MAPA = readFileSync(join(RAIZ, 'src/components/granja/MapaOrganismo.astro'), 'utf8');

describe('organismo Granja: módulo + home', () => {
  it('el módulo lee Strapi sin versionar relleno', () => {
    assert.ok(MODULO.includes("strapiFetch<StrapiSubsistema>('subsistemas'"), 'falta lector de subsistemas');
    assert.ok(MODULO.includes("strapiFetch<StrapiFlujo>('flujo-granjas'"), 'falta lector de flujos');
    assert.ok(!/\bFALLBACK_[A-Za-z0-9_]*/.test(MODULO), 'el módulo no debe versionar semillas');
    assert.ok(!/documentId:\s*['"`]/.test(MODULO), 'el documentId lo pone Strapi');
    const vacios = (MODULO.match(/return \[\];/g) || []).length;
    assert.ok(vacios >= 2, 'cada lector cae a [] en error');
  });

  it('el home consume el módulo y oculta las secciones en vacío', () => {
    assert.ok(HOME.includes('getSubsistemas'), 'el home no usa el módulo');
    assert.ok(!/const subsistemas = \[/.test(HOME), 'el home volvió a hardcodear el arreglo');
    assert.ok(HOME.includes('subsistemas.length > 0'), 'sin Strapi las secciones deben ocultarse');
    assert.ok(HOME.includes('<MapaOrganismo') && MAPA.includes('{s.organo}'), 'el mapa no pinta el órgano recibido desde Strapi');
    assert.ok(HOME.includes('experimentosPorSubsistema') && MAPA.includes('conteos[s.slug]'), 'el mapa no recibe el conteo calculado para cada subsistema');
    assert.ok(MAPA.includes("' experimento'") || MAPA.includes("' experimentos'"), 'el detalle del mapa no expresa un conteo honesto');
  });
});
