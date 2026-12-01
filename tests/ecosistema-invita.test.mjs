/**
 * Invitaciones sutiles al ecosistema en las bitácoras.
 *
 * Un bloque pequeño al final del contenido invita a experiencias, café,
 * meliponario, espacios de gestión o propiedades —según el tema, nunca más
 * de 3 enlaces y sin banners ni precios—. Contrato:
 *  1. Todo href del mapa existe y resolvió 200 (verificado 2026-10-08).
 *  2. Máximo 3 invitaciones por contexto.
 *  3. Cableado en las bitácoras de marca; la ficha de experimento usa un solo
 *     cierre de colaboración mediante el modal común.
 *
 * Correr: `npm test`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');

// Rutas internas configuradas por marca. El host destino sale de urlMarca().
const RUTAS = new Set([
  '/naturaleza/experiencias',
  '/cafe/menu',
  '/meliponas/tienda',
  '/meliponas/polinizacion',
  '/meliponas/proyectos',
  '/tierras/propiedades',
  '/tierras/perfiles/productivo',
  '/hospeda/alojamientos',
]);

const COMP = lee('src/components/brand/EcosistemaInvita.astro');

function rutaAstroExiste(href) {
  const path = href.replace(/^\//, '');
  const folder = join(RAIZ, 'src/pages', path);
  const parent = join(RAIZ, 'src/pages', path.split('/').slice(0, -1).join('/'));
  return existsSync(`${folder}.astro`)
    || existsSync(join(folder, 'index.astro'))
    || (existsSync(parent) && readdirSync(parent).some((name) => /^\[.+\]\.astro$/.test(name)));
}

describe('invitaciones sutiles al ecosistema', () => {
  it('todo destino existe y fue verificado', () => {
    const hrefs = [...COMP.matchAll(/urlMarca\('\w+',\s*'([^']+)'\)/g)].map((m) => m[1].split('?')[0]);
    assert.ok(hrefs.length > 0, 'el mapa no trae destinos');
    for (const h of hrefs) {
      assert.ok(RUTAS.has(h), `destino sin verificar: ${h}`);
      assert.ok(rutaAstroExiste(h), `no existe una página para ${h}`);
    }
  });

  it('el bloque se ve (fondo marca, no gris fantasma)', () => {
    assert.ok(COMP.includes('bg-brand-muted'), 'el bloque volvió al gris invisible');
    assert.ok(COMP.includes('text-brand'), 'el encabezado no se distingue');
  });

  it('máximo 3 invitaciones por contexto', () => {
    const grupos = [...COMP.matchAll(/\[([^\]]*?)\]/gs)].map((m) => m[1]);
    for (const g of grupos) {
      const n = (g.match(/href:/g) || []).length;
      assert.ok(n <= 3, `un contexto invita a ${n} destinos (máx 3)`);
    }
  });

  it('la ficha de experimento integra los enlaces temáticos en su cierre único y las bitácoras invitan', () => {
    const fichaExperimento = lee('src/pages/granja/experimentos/[slug].astro');
    assert.ok(fichaExperimento.includes('<ModalFormasApoyo'), 'la ficha no ofrece la puerta común de colaboración');
    assert.ok(fichaExperimento.includes('<EcosistemaInvita') && fichaExperimento.includes('compacto'), 'los enlaces temáticos no se integran en el cierre');
    assert.equal((fichaExperimento.match(/Conoce, analiza y participa/g) || []).length, 1, 'la ficha tiene cierres duplicados');
    for (const marca of ['café', 'hospeda', 'meliponas', 'naturaleza', 'tierras']) {
      const dir = { café: 'cafe' }[marca] || marca;
      const fuente = lee(`src/pages/${dir}/bitacora/[slug].astro`);
      assert.ok(fuente.includes('EcosistemaInvita'), `bitácora ${marca} no invita`);
    }
  });

  it('la bitácora de Granja dirige a la tienda sin añadir el bloque de múltiples destinos', () => {
    const fuente = lee('src/pages/granja/bitacora/[slug].astro');
    assert.ok(fuente.includes('href="/granja/tienda"'));
    assert.ok(!fuente.includes('<EcosistemaInvita'));
  });
});
