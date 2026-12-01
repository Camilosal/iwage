/**
 * Organismo Granja en /granja (Fase 1 plan Granja).
 *
 * Los subsistemas y órganos salen de Strapi (@/lib/granja-sistema). Si el CMS
 * falla, el módulo devuelve [] y el hub del sistema oculta mapa y tarjetas
 * —igual que `getExperimentos`—: en este repo no se versiona relleno en `src/`.
 *
 * Contrato sobre el fuente (sin compilar Astro):
 *  1. El módulo lee `subsistemas` y `flujo-granjas`, sin constantes FALLBACK_
 *     ni documentIds cuñados (guarda media-contract).
 *  2. El hub /granja/subsistemas consume getSubsistemas(), oculta las secciones
 *     en vacío y pinta órgano, estado y conteo honesto por tarjeta. La home de
 *     granja ya no monta el mapa: solo enlaza al hub.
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
const HUB = readFileSync(join(RAIZ, 'src/pages/granja/subsistemas/index.astro'), 'utf8');
const MAPA = readFileSync(join(RAIZ, 'src/components/granja/MapaOrganismo.astro'), 'utf8');

describe('organismo Granja: módulo + hub', () => {
  it('el módulo lee Strapi sin versionar relleno', () => {
    assert.ok(MODULO.includes("strapiFetch<StrapiSubsistema>('subsistemas'"), 'falta lector de subsistemas');
    assert.ok(MODULO.includes("strapiFetch<StrapiFlujo>('flujo-granjas'"), 'falta lector de flujos');
    assert.ok(!/\bFALLBACK_[A-Za-z0-9_]*/.test(MODULO), 'el módulo no debe versionar semillas');
    assert.ok(!/documentId:\s*['"`]/.test(MODULO), 'el documentId lo pone Strapi');
    const vacios = (MODULO.match(/return \[\];/g) || []).length;
    assert.ok(vacios >= 2, 'cada lector cae a [] en error');
  });

  it('el hub consume el módulo y oculta las secciones en vacío', () => {
    assert.ok(HUB.includes('getSubsistemas'), 'el hub no usa el módulo');
    assert.ok(!/const subsistemas = \[/.test(HUB), 'el hub volvió a hardcodear el arreglo');
    assert.ok(HUB.includes('subsistemas.length > 0'), 'sin Strapi las secciones deben ocultarse');
    assert.ok(HUB.includes('<MapaOrganismo') && MAPA.includes('{s.organo}'), 'el mapa no pinta el órgano recibido desde Strapi');
    assert.ok(HUB.includes('conteosPorSubsistema') && MAPA.includes('conteos[s.slug]'), 'el mapa no recibe el conteo calculado para cada subsistema');
    assert.ok(MAPA.includes("' experimento'") || MAPA.includes("' experimentos'"), 'el detalle del mapa no expresa un conteo honesto');
  });
});
