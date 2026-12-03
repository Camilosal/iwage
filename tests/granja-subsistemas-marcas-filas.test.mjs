import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');

describe('subsistemas y marcas relacionadas en una sola fila', () => {
  it('el hub de subsistemas usa tarjetas fotográficas compactas con fallback del repo', () => {
    const hub = lee('src/pages/granja/subsistemas/index.astro');
    assert.ok(hub.includes("import { IMAGEN_SUBSISTEMA } from '@/lib/subsistemas'"));
    assert.ok(hub.includes('subsistema.imagen?.url || IMAGEN_SUBSISTEMA[subsistema.slug]'));
    assert.ok(hub.includes('iwage-subsystem-card'));
    assert.ok(!hub.includes('loading="lazy"'));
    assert.ok(!hub.includes('CatalogCardFrame'));
  });

  it('el catálogo de subsistemas usa dos columnas en móvil y una fila en escritorio', () => {
    const hub = lee('src/pages/granja/subsistemas/index.astro');
    assert.match(hub, /grid grid-cols-2/);
    assert.match(hub, /xl:flex/);
    assert.ok(!hub.includes('iwage-card-grid'));
  });

  it('las tarjetas de subsistema reservan descripción y tags para hover o foco', () => {
    const hub = lee('src/pages/granja/subsistemas/index.astro');
    assert.ok(hub.includes('iwage-subsystem-card__details'));
    assert.ok(hub.includes('group-hover:max-h-48'));
    assert.ok(hub.includes('group-focus-visible:max-h-48'));
    assert.ok(hub.includes('subsistema.resumen || subsistema.descripcion'));
    assert.ok(hub.includes('subsistema.organo'));
    assert.ok(hub.includes('{estado}</span>'));
  });

  it('las tarjetas de subsistema no muestran chips de proyectos ni metadatos', () => {
    const hub = lee('src/pages/granja/subsistemas/index.astro');
    assert.ok(!hub.includes('relations={proyectos.map'));
    assert.ok(!hub.includes('metadata={`${proyectos.length}'));
  });

  it('otros subsistemas usa la primitiva de fila horizontal sin grid', () => {
    const ficha = lee('src/pages/granja/sistema/[subsistema].astro');
    const seccion = ficha.split('<Section id="otros-subsistemas"')[1].split('</Section>')[0];
    assert.ok(seccion.includes('iwage-row'));
    assert.ok(!seccion.includes('iwage-card-grid'));
  });

  it('la fila horizontal compartida no permite wrapping y desplaza en pantallas estrechas', () => {
    const css = lee('src/styles/global.css');
    assert.match(css, /\.iwage-row\s*\{[^}]*display:\s*flex;/s);
    assert.match(css, /\.iwage-row\s*\{[^}]*overflow-x:\s*auto;/s);
    assert.match(css, /\.iwage-row\s*>\s*\*\s*\{[^}]*flex:\s*1 0 var\(--iwage-row-basis\);/s);
  });

  it('existe un componente único de marcas relacionadas con chips en fila', () => {
    const ruta = 'src/components/shared/MarcasRelacionadas.astro';
    assert.ok(existsSync(join(RAIZ, ruta)));
    const componente = lee(ruta);
    assert.ok(componente.includes('iwage-row'));
    assert.ok(componente.includes('whitespace-nowrap'));
  });

  it('footer, home, 404, invitaciones y complementos reutilizan el componente compartido', () => {
    for (const archivo of [
      'src/components/brand/BrandFooter.astro',
      'src/pages/index.astro',
      'src/pages/404.astro',
      'src/components/brand/EcosistemaInvita.astro',
      'src/components/shared/ComplementosSection.astro',
    ]) {
      assert.ok(lee(archivo).includes("@/components/shared/MarcasRelacionadas.astro"), `${archivo}: falta import`);
      assert.ok(lee(archivo).includes('<MarcasRelacionadas'), `${archivo}: falta uso`);
    }
  });

  it('el footer mantiene una columna contraíble en móvil sin expandir el viewport', () => {
    const footer = lee('src/components/brand/BrandFooter.astro');
    assert.match(footer, /grid grid-cols-1/);
    assert.ok(footer.includes('[&>*]:min-w-0'));
  });

  it('las unidades de negocio del home conservan tarjetas pero usan la fila compartida', () => {
    const home = lee('src/pages/index.astro');
    const seccion = home.split('Unidades de negocio')[1].split('</section>')[0];
    assert.ok(seccion.includes('iwage-row iwage-row--cards'));
    assert.ok(!seccion.includes('iwage-card-grid'));
  });

  it('las filas del home no expanden el viewport móvil', () => {
    const home = lee('src/pages/index.astro');
    assert.match(home, /<main class="(?=[^"]*\bw-full\b)(?=[^"]*\bmin-w-0\b)[^"]*"/);
    assert.match(home, /<div class="(?=[^"]*flex flex-col items-center gap-4 md:items-end)(?=[^"]*\bw-full\b)(?=[^"]*\bmin-w-0\b)[^"]*"/);
    assert.ok(!home.includes('group block h-full bg-surface-raised'));
  });

  it('los componentes modificados siguen parseando como Astro', () => {
    for (const archivo of [
      'src/pages/granja/subsistemas/index.astro',
      'src/pages/granja/sistema/[subsistema].astro',
      'src/components/shared/MarcasRelacionadas.astro',
      'src/components/brand/BrandFooter.astro',
      'src/pages/404.astro',
      'src/components/brand/EcosistemaInvita.astro',
      'src/components/shared/ComplementosSection.astro',
      'src/pages/index.astro',
    ]) {
      assert.deepEqual(parse(lee(archivo)).diagnostics, [], `${archivo} no parsea`);
    }
  });
});
