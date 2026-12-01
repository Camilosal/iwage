# Rediseño IA y journeys (Tres puertas · piloto granja + matriz) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reestructurar las homes de granja y matriz alrededor del modelo de tres puertas (Visitar / Aprender / Apoyar y comprar), moviendo la investigación densa al hub `/granja/subsistemas` sin crear ni eliminar URLs públicas.

**Architecture:** Cuatro componentes compartidos nuevos en `src/components/shared/` (JourneyDoors, StoryStrip, EvidenceGrid, VisitBlock) más un set de 7 ilustraciones SVG inline (`Ilustracion.astro` + `src/lib/ilustraciones.ts`). Las pages `src/pages/granja/index.astro`, `src/pages/index.astro` y `src/pages/granja/subsistemas/index.astro` se reescriben/editan consumiendo esos componentes. Los tests siguen el patrón del repo: `node --test` con contratos de texto fuente y parseo de `@astrojs/compiler-rs`.

**Tech Stack:** Astro 7, Tailwind 4 (tokens CSS `--color-brand`, `--color-accent`, `--color-border`, `--color-surface-raised`, clases `text-text-primary/secondary/muted`, `bg-surface-sunken`, `bg-brand-muted`), Strapi vía libs `src/lib/*`, node:test.

**Spec:** `docs/superpowers/specs/2026-12-01-ia-journeys-iwage-design.md` — el plan discute desde el spec; ejecutores leen ambos.

## Global Constraints

- **Ninguna URL pública nueva ni eliminada.** Los mapas viven en `/granja/subsistemas` (hub existente). Nota: el spec menciona `/granja/sistema/`, pero esa ruta de índice no existe (solo `/granja/sistema/[subsistema]`); la regla "rutas existentes" del propio spec resuelve a `/granja/subsistemas`.
- **JSON-LD:** Dataset viaja con los datos abiertos a `/granja/subsistemas` (con `url` actualizada); SoftwareApplication "El Gallinero" (`softwareElGallinero()`) se queda en la home de granja.
- **Titles/descriptions de las dos homes no cambian. Sitemap sin cambios.**
- **Máximo un `BannerApoyo` por página.** En la nueva home de granja no queda ninguno (el bloque Apoyar+cierre es markup propio); en matriz queda exactamente `<BannerApoyo variante="compacta" />` una vez.
- **Ilustración propia en SVG inline** (`currentColor` + `var(--color-accent)`), sin fotorealismo ni imágenes generadas que finjan fotos. Las imágenes de hero actuales se mantienen.
- **Accesibilidad:** ilustraciones decorativas `aria-hidden="true"`; estructurales con `role="img"` + `aria-label`. Toda animación respeta `prefers-reduced-motion`.
- **Vocabulario fijo de puertas:** Visitar / Aprender / Apoyar y comprar.
- **Nav de granja:** cuatro ítems, rutas sin cambiar; solo se renombran labels (`Investigación`→`Laboratorio`, `Servicios`→`Visitar`).
- **Árbol de trabajo:** la rama `feat/pr-iwage-gallinero-bridge` tiene cambios sin commitear del propietario (`docs/separacion-web/linea-base.md`, `plan-separacion-web-iwage.md`, `src/lib/schema-bitacora.ts`, `src/pages/granja/index.astro`). **Antes de la Tarea 1**, acordar con el propietario si se commitean o se hace stash; nunca revertirlos. Este plan asume el estado actual del working tree como punto de partida y que al commitear se incluyen los archivos de la tarea (los cambios preexistentes en `src/pages/granja/index.astro` quedan absorbidos por la reescritura de la Tarea 8 — confirmarlo con el propietario primero).
- **Tests:** `npm test` corre `node --test tests/*.test.mjs`. Los contratos de fuente que codifiquen estructura vieja se actualizan preservando su intención de medición; no se borra un test salvo que el spec elimine explícitamente el comportamiento que mide.
- **Sin enlaces relativos cross-brand** desde matriz: todo enlace a otra marca usa `urlMarca(slug, path)` de `@/lib/brand-domains`.

## File Structure

| Acción | Archivo | Responsabilidad |
|---|---|---|
| Crear | `src/lib/ilustraciones.ts` | Nombres y tipo de las 7 ilustraciones |
| Crear | `src/components/shared/Ilustracion.astro` | SVG inline por nombre, theming claro/oscuro |
| Crear | `src/components/shared/JourneyDoors.astro` | Sección de tres puertas (matriz y granja) |
| Crear | `src/components/shared/StoryStrip.astro` | Franja de historia ilustrada + expandibles |
| Crear | `src/components/shared/EvidenceGrid.astro` | StatGrid + grilla mixta proyectos/experimentos |
| Crear | `src/components/shared/VisitBlock.astro` | Bloque Visitar (incluye/para quién/precio/CTA/taller) |
| Modificar | `src/config/brands/granja.ts` | Labels de nav + link BioCorral en "Más" |
| Modificar | `src/pages/granja/subsistemas/index.astro` | Absorbe mapas, antecedentes y datos abiertos |
| Reescribir | `src/pages/granja/index.astro` | 6 bloques según spec §4 |
| Modificar | `src/pages/index.astro` | 5 bloques según spec §5 |
| Modificar | `src/pages/granja/nosotros/index.astro` | Destilado de los modales eliminados |
| Crear | `tests/ilustraciones.test.mjs`, `tests/journey-doors.test.mjs`, `tests/story-strip.test.mjs`, `tests/evidence-grid.test.mjs`, `tests/visit-block.test.mjs`, `tests/granja-nav-puertas.test.mjs`, `tests/granja-home-puertas.test.mjs`, `tests/granja-sistema-mapas.test.mjs`, `tests/matriz-home-puertas.test.mjs` | Contratos nuevos |
| Modificar | `tests/granja-mapa-organismo.test.mjs`, `tests/granja-evidencia.test.mjs`, `tests/granja-audiovisual.test.mjs`, `tests/granja-taller.test.mjs`, `tests/granja-navegacion-movil.test.mjs`, `tests/financiacion-laboratorio-vivo.test.mjs` | Contratos que apuntan a estructura vieja (según fallen) |

---

### Task 1: Set de ilustraciones (`ilustraciones.ts` + `Ilustracion.astro`)

**Files:**
- Create: `src/lib/ilustraciones.ts`
- Create: `src/components/shared/Ilustracion.astro`
- Test: `tests/ilustraciones.test.mjs`

**Interfaces:**
- Produces: `NOMBRES_ILUSTRACION` (array const de 7 strings) y `type NombreIlustracion` desde `@/lib/ilustraciones`; componente `<Ilustracion nombre={...} class={...} decorativa={true|false} etiqueta={string} />`. Tasks 2–5 consumen ambos.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/ilustraciones.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('el componente de ilustraciones parsea como Astro', () => {
  const resultado = parse(lee('src/components/shared/Ilustracion.astro'));
  assert.deepEqual(resultado.diagnostics, []);
});

test('las 7 ilustraciones del spec están declaradas y renderizadas', () => {
  const nombres = ['puerta-visitar', 'puerta-aprender', 'puerta-apoyar',
    'historia-necesidad', 'historia-experimento', 'historia-evidencia', 'historia-servicio'];
  const lib = lee('src/lib/ilustraciones.ts');
  const comp = lee('src/components/shared/Ilustracion.astro');
  for (const n of nombres) {
    assert.ok(lib.includes(`'${n}'`), `falta '${n}' en ilustraciones.ts`);
    assert.ok(comp.includes(`nombre === '${n}'`), `falta la escena '${n}' en Ilustracion.astro`);
  }
});

test('las ilustraciones usan currentColor y el accent del tema, no colores fijos de marca', () => {
  const comp = lee('src/components/shared/Ilustracion.astro');
  assert.match(comp, /stroke="currentColor"/);
  assert.match(comp, /var\(--color-accent\)/);
  assert.doesNotMatch(comp, /#5b4a2f|#c06b2f/i);
});

test('decorativa por defecto; estructurales con role img y aria-label', () => {
  const comp = lee('src/components/shared/Ilustracion.astro');
  assert.match(comp, /aria-hidden/);
  assert.match(comp, /role=\{/);
  assert.match(comp, /aria-label=\{/);
});
```

- [ ] **Step 2: Correr para verlos fallar**

Run: `node --test tests/ilustraciones.test.mjs`
Expected: FAIL — no existen `src/lib/ilustraciones.ts` ni `Ilustracion.astro` (ENOENT).

- [ ] **Step 3: Implementar `src/lib/ilustraciones.ts`**

```ts
export const NOMBRES_ILUSTRACION = [
  'puerta-visitar',
  'puerta-aprender',
  'puerta-apoyar',
  'historia-necesidad',
  'historia-experimento',
  'historia-evidencia',
  'historia-servicio',
] as const;

export type NombreIlustracion = (typeof NOMBRES_ILUSTRACION)[number];
```

- [ ] **Step 4: Implementar `src/components/shared/Ilustracion.astro`**

```astro
---
import type { NombreIlustracion } from '@/lib/ilustraciones';

interface Props {
  nombre: NombreIlustracion;
  class?: string;
  decorativa?: boolean;
  etiqueta?: string;
}

const { nombre, class: className = 'h-16 w-24', decorativa = true, etiqueta = '' } = Astro.props;
---

<svg
  viewBox="0 0 240 160"
  class={className}
  fill="none"
  stroke="currentColor"
  stroke-width="6"
  stroke-linecap="round"
  stroke-linejoin="round"
  role={decorativa ? undefined : 'img'}
  aria-hidden={decorativa ? 'true' : undefined}
  aria-label={decorativa ? undefined : (etiqueta || nombre)}
>
  {nombre === 'puerta-visitar' && (
    <g>
      <circle cx="192" cy="40" r="14" stroke="var(--color-accent)" />
      <path d="M12 132c28-36 56-36 84 0s56 36 84 0" />
      <path d="M60 152h16M112 146h16M164 152h16" stroke="var(--color-accent)" />
    </g>
  )}
  {nombre === 'puerta-aprender' && (
    <g>
      <circle cx="104" cy="72" r="40" />
      <path d="M134 102l42 42" stroke="var(--color-accent)" />
      <path d="M84 72c12-16 28-16 40 0-12 16-28 16-40 0z" />
    </g>
  )}
  {nombre === 'puerta-apoyar' && (
    <g>
      <path d="M56 72h128l-16 64H72z" />
      <path d="M88 72a32 32 0 0 1 64 0" stroke="var(--color-accent)" />
      <circle cx="104" cy="104" r="6" fill="currentColor" stroke="none" />
      <circle cx="136" cy="104" r="6" fill="currentColor" stroke="none" />
    </g>
  )}
  {nombre === 'historia-necesidad' && (
    <g>
      <path d="M120 28s38 46 38 72a38 38 0 0 1-76 0c0-26 38-72 38-72z" stroke="var(--color-accent)" />
      <path d="M32 142h176" />
    </g>
  )}
  {nombre === 'historia-experimento' && (
    <g>
      <path d="M96 24h48M104 24v46l-40 60a12 12 0 0 0 10 18h92a12 12 0 0 0 10-18l-40-60V24" />
      <path d="M82 116h76" stroke="var(--color-accent)" />
      <circle cx="120" cy="94" r="5" fill="currentColor" stroke="none" />
    </g>
  )}
  {nombre === 'historia-evidencia' && (
    <g>
      <rect x="64" y="22" width="112" height="120" rx="10" />
      <path d="M88 110l24-28 20 16 28-36" stroke="var(--color-accent)" />
    </g>
  )}
  {nombre === 'historia-servicio' && (
    <g>
      <path d="M120 150V36" />
      <path d="M120 48h56l16 16-16 16h-56z" stroke="var(--color-accent)" />
      <path d="M120 98H64l-16 16 16 16h56z" />
    </g>
  )}
</svg>
```

- [ ] **Step 5: Correr para verlos pasar**

Run: `node --test tests/ilustraciones.test.mjs`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add src/lib/ilustraciones.ts src/components/shared/Ilustracion.astro tests/ilustraciones.test.mjs
git commit -m "feat(shared): set de 7 ilustraciones SVG inline para el patrón de journeys"
```

---

### Task 2: `JourneyDoors.astro`

**Files:**
- Create: `src/components/shared/JourneyDoors.astro`
- Test: `tests/journey-doors.test.mjs`

**Interfaces:**
- Consumes: `Ilustracion.astro` y `NombreIlustracion` (Task 1); `Icon.astro` existente (`@/components/shared/Icon.astro`, prop `name` = nombre lucide).
- Produces: `<JourneyDoors id={string} etiqueta={string} titulo={string} puertas={Puerta[]} />` con `interface Puerta { titulo: string; descripcion: string; href: string; ilustracion: NombreIlustracion; ctaTexto?: string; marcas?: string[] }`. Tasks 8 y 9 lo consumen.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/journey-doors.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('JourneyDoors parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/JourneyDoors.astro')).diagnostics, []);
});

test('la sección es navegable: aria-labelledby por prop id y h2', () => {
  const c = lee('src/components/shared/JourneyDoors.astro');
  assert.match(c, /aria-labelledby=\{id\}/);
  assert.match(c, /<h2 id=\{id\}/);
});

test('cada puerta es un enlace con ilustración accesible y chips de marcas opcionales', () => {
  const c = lee('src/components/shared/JourneyDoors.astro');
  assert.match(c, /<Ilustracion/);
  assert.match(c, /decorativa=\{false\}/);
  assert.match(c, /p\.marcas/);
  assert.match(c, /href=\{p\.href\}/);
});

test('los estados de foco visible siguen el patrón del repo', () => {
  const c = lee('src/components/shared/JourneyDoors.astro');
  assert.match(c, /focus-visible:outline/);
});
```

- [ ] **Step 2: Correr para verlos fallar**

Run: `node --test tests/journey-doors.test.mjs`
Expected: FAIL — ENOENT `JourneyDoors.astro`.

- [ ] **Step 3: Implementar `src/components/shared/JourneyDoors.astro`**

```astro
---
import Ilustracion from './Ilustracion.astro';
import Icon from './Icon.astro';
import type { NombreIlustracion } from '@/lib/ilustraciones';

export interface Puerta {
  titulo: string;
  descripcion: string;
  href: string;
  ilustracion: NombreIlustracion;
  ctaTexto?: string;
  marcas?: string[];
}

interface Props {
  id: string;
  etiqueta?: string;
  titulo: string;
  puertas: Puerta[];
}

const { id, etiqueta, titulo, puertas } = Astro.props;
---

<section aria-labelledby={id} class="px-4 py-10 sm:px-6 md:py-14">
  <div class="mx-auto max-w-6xl">
    <div class="text-center">
      {etiqueta && <p class="font-mono text-[11px] uppercase tracking-widest text-accent">{etiqueta}</p>}
      <h2 id={id} class="mt-1 text-2xl font-bold text-text-primary sm:text-3xl">{titulo}</h2>
    </div>
    <div class="mt-8 grid gap-4 md:grid-cols-3">
      {puertas.map((p) => (
        <a
          href={p.href}
          class="group flex flex-col rounded-2xl border border-border bg-surface-raised p-6 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Ilustracion nombre={p.ilustracion} class="h-20 w-full text-brand" decorativa={false} etiqueta={p.titulo} />
          <h3 class="mt-4 text-lg font-semibold text-text-primary transition-colors group-hover:text-brand">{p.titulo}</h3>
          <p class="mt-1.5 flex-1 text-sm leading-relaxed text-text-secondary">{p.descripcion}</p>
          {p.marcas && p.marcas.length > 0 && (
            <ul class="mt-3 flex flex-wrap gap-1.5" aria-label={`Marcas implicadas en ${p.titulo}`}>
              {p.marcas.map((m) => (
                <li class="rounded-full bg-brand-muted px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">{m}</li>
              ))}
            </ul>
          )}
          <span class="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
            {p.ctaTexto || 'Entrar'}
            <Icon name="arrow-right" class="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </a>
      ))}
    </div>
  </div>
</section>
```

- [ ] **Step 4: Correr para verlos pasar**

Run: `node --test tests/journey-doors.test.mjs`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/shared/JourneyDoors.astro tests/journey-doors.test.mjs
git commit -m "feat(shared): JourneyDoors, sección de tres puertas reutilizable por marca"
```

---

### Task 3: `StoryStrip.astro`

**Files:**
- Create: `src/components/shared/StoryStrip.astro`
- Test: `tests/story-strip.test.mjs`

**Interfaces:**
- Consumes: `Ilustracion.astro`, `NombreIlustracion` (Task 1), `ScrollReveal.astro` existente (props `class`, `delay`).
- Produces: `<StoryStrip id={string} etiqueta={string} titulo={string} pasos={PasoHistoria[]} notas={NotaHistoria[]} />` con `interface PasoHistoria { titulo: string; texto: string; ilustracion: NombreIlustracion }` y `interface NotaHistoria { termino: string; definicion: string }`. Task 8 lo consume.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/story-strip.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('StoryStrip parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/StoryStrip.astro')).diagnostics, []);
});

test('la franja es una lista ordenada etiquetada', () => {
  const c = lee('src/components/shared/StoryStrip.astro');
  assert.match(c, /<ol/);
  assert.match(c, /aria-label=\{titulo\}/);
  assert.match(c, /aria-labelledby=\{id\}/);
});

test('los conectores animados respetan prefers-reduced-motion', () => {
  const c = lee('src/components/shared/StoryStrip.astro');
  assert.match(c, /prefers-reduced-motion: reduce/);
  assert.match(c, /animation: none !important/);
});

test('las notas de jerga son expandibles details/summary, no diálogos', () => {
  const c = lee('src/components/shared/StoryStrip.astro');
  assert.match(c, /<details/);
  assert.match(c, /<summary/);
  assert.doesNotMatch(c, /<dialog/);
});
```

- [ ] **Step 2: Correr para verlos fallar**

Run: `node --test tests/story-strip.test.mjs`
Expected: FAIL — ENOENT.

- [ ] **Step 3: Implementar `src/components/shared/StoryStrip.astro`**

```astro
---
import ScrollReveal from '@/components/ScrollReveal.astro';
import Ilustracion from './Ilustracion.astro';
import type { NombreIlustracion } from '@/lib/ilustraciones';

export interface PasoHistoria {
  titulo: string;
  texto: string;
  ilustracion: NombreIlustracion;
}

export interface NotaHistoria {
  termino: string;
  definicion: string;
}

interface Props {
  id: string;
  etiqueta?: string;
  titulo: string;
  pasos: PasoHistoria[];
  notas?: NotaHistoria[];
}

const { id, etiqueta, titulo, pasos, notas = [] } = Astro.props;
---

<section aria-labelledby={id} class="bg-surface-sunken px-4 py-10 sm:px-6 md:py-14">
  <div class="mx-auto max-w-6xl">
    <div class="text-center">
      {etiqueta && <p class="font-mono text-[11px] uppercase tracking-widest text-accent">{etiqueta}</p>}
      <h2 id={id} class="mt-1 text-2xl font-bold text-text-primary sm:text-3xl">{titulo}</h2>
    </div>
    <ol class="mt-8 grid gap-4 md:grid-cols-4" aria-label={titulo}>
      {pasos.map((paso, i) => (
        <li class="historia-paso">
          <ScrollReveal class="h-full" delay={i * 80}>
            <div class="historia-vineta">
              <p class="historia-numero" aria-hidden="true">{i + 1}</p>
              <Ilustracion nombre={paso.ilustracion} class="mt-3 h-14 w-full text-brand" decorativa={false} etiqueta={paso.titulo} />
              <h3 class="mt-3 text-sm font-semibold text-text-primary">{paso.titulo}</h3>
              <p class="mt-1 text-xs leading-relaxed text-text-secondary">{paso.texto}</p>
            </div>
          </ScrollReveal>
        </li>
      ))}
    </ol>
    {notas.length > 0 && (
      <div class="mt-6 flex flex-wrap justify-center gap-3">
        {notas.map((n) => (
          <details class="rounded-xl border border-border bg-surface-raised px-4 py-2 text-sm">
            <summary class="cursor-pointer font-semibold text-brand">{n.termino}</summary>
            <p class="mt-1.5 max-w-sm text-xs leading-relaxed text-text-secondary">{n.definicion}</p>
          </details>
        ))}
      </div>
    )}
  </div>
</section>

<style>
  .historia-paso { position: relative; }
  .historia-vineta {
    height: 100%;
    padding: 1rem;
    border: 1px solid var(--color-border);
    border-radius: 1rem;
    background: var(--color-surface-raised);
    transition: border-color 180ms ease, box-shadow 180ms ease;
  }
  .historia-vineta:hover { border-color: color-mix(in srgb, var(--color-brand) 40%, transparent); box-shadow: 0 10px 24px rgb(40 32 20 / 0.08); }
  .historia-numero {
    display: inline-grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 999px;
    color: white;
    background: var(--color-brand);
    font: 700 0.75rem/1 ui-monospace, monospace;
  }
  @media (min-width: 768px) {
    .historia-paso:not(:last-child)::after {
      content: '';
      position: absolute;
      z-index: 1;
      top: 50%;
      right: -0.875rem;
      width: 0.875rem;
      height: 2px;
      background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--color-brand) 55%, transparent) 0 3px, transparent 3px 6px);
      background-size: 12px 2px;
      animation: flujo-historia 5s linear infinite;
    }
  }
  @keyframes flujo-historia { to { background-position: 12px 0; } }
  @media (prefers-reduced-motion: reduce) {
    .historia-vineta { transition: none; }
    .historia-paso::after { animation: none !important; }
  }
</style>
```

- [ ] **Step 4: Correr para verlos pasar**

Run: `node --test tests/story-strip.test.mjs`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/shared/StoryStrip.astro tests/story-strip.test.mjs
git commit -m "feat(shared): StoryStrip, franja de historia ilustrada con expandibles"
```

---

### Task 4: `EvidenceGrid.astro`

**Files:**
- Create: `src/components/shared/EvidenceGrid.astro`
- Test: `tests/evidence-grid.test.mjs`

**Interfaces:**
- Consumes: `StatGrid.astro` existente (props `stats: {value,label}[]`, `animateCountUp`), `CatalogCardFrame.astro` existente (props `title, href, image, imageAlt, icon, eyebrow, status, summary, metadata, action`), `ScrollReveal`, `Icon` (Task 1 no requerida).
- Produces: `<EvidenceGrid id etiqueta titulo descripcion stats nota tarjetas verTodoHref verTodoTexto />` con `interface TarjetaEvidencia { tipo: 'proyecto' | 'experimento'; titulo: string; href: string; imagen?: string | null; imagenAlt?: string; icono?: string; eyebrow?: string | null; estado?: string | null; resumen?: string | null; metadata?: string | null }`. Task 8 lo consume. Envuelve CatalogCardFrame, no lo duplica.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/evidence-grid.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('EvidenceGrid parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/EvidenceGrid.astro')).diagnostics, []);
});

test('envuelve StatGrid y CatalogCardFrame en vez de duplicarlos', () => {
  const c = lee('src/components/shared/EvidenceGrid.astro');
  assert.match(c, /import StatGrid from '@\/components\/StatGrid\.astro'/);
  assert.match(c, /import CatalogCardFrame from '\.\/CatalogCardFrame\.astro'/);
  assert.match(c, /animateCountUp/);
  assert.doesNotMatch(c, /iwage-catalog-card__/);
});

test('la nota metodológica es un note explícito y el ver-todo un enlace', () => {
  const c = lee('src/components/shared/EvidenceGrid.astro');
  assert.match(c, /role="note"/);
  assert.match(c, /href=\{verTodoHref\}/);
});
```

- [ ] **Step 2: Correr para verlos fallar**

Run: `node --test tests/evidence-grid.test.mjs`
Expected: FAIL — ENOENT.

- [ ] **Step 3: Implementar `src/components/shared/EvidenceGrid.astro`**

```astro
---
import StatGrid from '@/components/StatGrid.astro';
import ScrollReveal from '@/components/ScrollReveal.astro';
import CatalogCardFrame from './CatalogCardFrame.astro';
import Icon from './Icon.astro';

export interface TarjetaEvidencia {
  tipo: 'proyecto' | 'experimento';
  titulo: string;
  href: string;
  imagen?: string | null;
  imagenAlt?: string;
  icono?: string;
  eyebrow?: string | null;
  estado?: string | null;
  resumen?: string | null;
  metadata?: string | null;
}

interface Props {
  id: string;
  etiqueta?: string;
  titulo: string;
  descripcion?: string;
  stats: { value: string; label: string }[];
  nota: string;
  tarjetas: TarjetaEvidencia[];
  verTodoHref: string;
  verTodoTexto: string;
}

const { id, etiqueta, titulo, descripcion, stats, nota, tarjetas, verTodoHref, verTodoTexto } = Astro.props;
---

<section aria-labelledby={id} class="px-4 py-10 sm:px-6 md:py-14">
  <div class="mx-auto max-w-7xl">
    <div class="text-center">
      {etiqueta && <p class="font-mono text-[11px] uppercase tracking-widest text-accent">{etiqueta}</p>}
      <h2 id={id} class="mt-1 text-2xl font-bold text-text-primary sm:text-3xl">{titulo}</h2>
      {descripcion && <p class="mx-auto mt-2 max-w-3xl text-sm leading-relaxed text-text-secondary">{descripcion}</p>}
    </div>
    <ScrollReveal>
      <div class="mt-8">
        <StatGrid stats={stats} animateCountUp />
      </div>
      <p role="note" class="mx-auto mt-5 max-w-3xl text-center text-xs leading-relaxed text-text-muted">{nota}</p>
    </ScrollReveal>
    <div class="iwage-card-grid auto-rows-fr mt-10">
      {tarjetas.map((t, i) => (
        <ScrollReveal delay={i * 80}>
          <CatalogCardFrame
            title={t.titulo}
            href={t.href}
            image={t.imagen}
            imageAlt={t.imagenAlt || t.titulo}
            icon={t.icono || (t.tipo === 'proyecto' ? 'sprout' : 'flask-conical')}
            eyebrow={t.eyebrow || (t.tipo === 'proyecto' ? 'Proyecto' : 'Experimento')}
            status={t.estado}
            summary={t.resumen}
            metadata={t.metadata}
            action={t.tipo === 'proyecto' ? 'Ver proyecto' : 'Ver experimento'}
          />
        </ScrollReveal>
      ))}
    </div>
    <p class="mt-8 text-center">
      <a href={verTodoHref} class="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        {verTodoTexto} <Icon name="arrow-right" class="h-4 w-4" />
      </a>
    </p>
  </div>
</section>
```

- [ ] **Step 4: Correr para verlos pasar**

Run: `node --test tests/evidence-grid.test.mjs`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/shared/EvidenceGrid.astro tests/evidence-grid.test.mjs
git commit -m "feat(shared): EvidenceGrid, cifras vivas + grilla mixta de evidencia"
```

---

### Task 5: `VisitBlock.astro`

**Files:**
- Create: `src/components/shared/VisitBlock.astro`
- Test: `tests/visit-block.test.mjs`

**Interfaces:**
- Consumes: `Icon.astro` existente.
- Produce: `<VisitBlock id etiqueta titulo incluye paraQuien duracion cupo precioTexto hrefReservar textoReservar taller />` con `taller?: { nombre: string; detalle: string; href: string } | null`. Task 8 lo consume; naturaleza/hospeda lo adaptarán después.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/visit-block.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('VisitBlock parsea como Astro', () => {
  assert.deepEqual(parse(lee('src/components/shared/VisitBlock.astro')).diagnostics, []);
});

test('el CTA de reserva es un enlace al href recibido y el taller es opcional', () => {
  const c = lee('src/components/shared/VisitBlock.astro');
  assert.match(c, /href=\{hrefReservar\}/);
  assert.match(c, /\{taller &&/);
  assert.match(c, /aria-labelledby=\{id\}/);
});

test('los datos duros (duración, cupo, precio) se pasan por props, no se hardcodean', () => {
  const c = lee('src/components/shared/VisitBlock.astro');
  for (const prop of ['duracion', 'cupo', 'precioTexto', 'paraQuien']) {
    assert.ok(c.includes(prop), `falta la prop ${prop}`);
  }
  assert.doesNotMatch(c, /45000|45\.000/);
});
```

- [ ] **Step 2: Correr para verlos fallar**

Run: `node --test tests/visit-block.test.mjs`
Expected: FAIL — ENOENT.

- [ ] **Step 3: Implementar `src/components/shared/VisitBlock.astro`**

```astro
---
import Icon from './Icon.astro';

interface Props {
  id: string;
  etiqueta?: string;
  titulo: string;
  incluye: string[];
  paraQuien: string;
  duracion: string;
  cupo: number;
  precioTexto: string;
  hrefReservar: string;
  textoReservar?: string;
  taller?: { nombre: string; detalle: string; href: string } | null;
}

const {
  id, etiqueta, titulo, incluye, paraQuien, duracion, cupo,
  precioTexto, hrefReservar, textoReservar = 'Reservar una visita', taller = null,
} = Astro.props;
---

<section aria-labelledby={id} class="bg-surface-sunken px-4 py-10 sm:px-6 md:py-14">
  <div class="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.4fr_1fr]">
    <div class="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8">
      {etiqueta && <p class="font-mono text-[11px] uppercase tracking-widest text-accent">{etiqueta}</p>}
      <h2 id={id} class="mt-1 text-2xl font-bold text-text-primary">{titulo}</h2>
      <ul class="mt-5 space-y-2.5">
        {incluye.map((item) => (
          <li class="flex items-start gap-2.5 text-sm text-text-secondary">
            <Icon name="check-circle" class="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            {item}
          </li>
        ))}
      </ul>
      <div class="mt-6 space-y-2 border-t border-border pt-5 text-sm text-text-secondary">
        <p class="flex items-center gap-2">
          <Icon name="clock" class="h-4 w-4 shrink-0 text-brand" />
          Duración: {duracion} · Grupos de máximo {cupo} personas.
        </p>
        <p class="flex items-center gap-2">
          <Icon name="users" class="h-4 w-4 shrink-0 text-brand" />
          {paraQuien}
        </p>
      </div>
      {taller && (
        <div class="mt-6 rounded-xl border border-accent/25 bg-accent/5 p-4">
          <p class="text-sm font-semibold text-text-primary">Taller: {taller.nombre}</p>
          <p class="mt-0.5 text-xs text-text-secondary">{taller.detalle}</p>
          <a
            href={taller.href}
            target="_blank"
            rel="noopener noreferrer"
            class="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Reservar cupo
          </a>
        </div>
      )}
    </div>
    <div class="flex flex-col justify-center rounded-2xl border border-border bg-surface-raised p-6 text-center sm:p-8">
      <p class="text-3xl font-bold text-brand">{precioTexto}</p>
      <p class="mt-1 text-xs text-text-muted">por persona</p>
      <a
        href={hrefReservar}
        class="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {textoReservar}
      </a>
      <p class="mt-3 text-xs text-text-muted">Corredor Ambalá, Ibagué · ubicación exacta al confirmar la reserva</p>
    </div>
  </div>
</section>
```

- [ ] **Step 4: Correr para verlos pasar**

Run: `node --test tests/visit-block.test.mjs`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/shared/VisitBlock.astro tests/visit-block.test.mjs
git commit -m "feat(shared): VisitBlock, bloque de la puerta Visitar con datos de la experiencia"
```

---

### Task 6: Nav de granja — labels de puertas + BioCorral al footer

**Files:**
- Modify: `src/config/brands/granja.ts:24-60` (campo `nav`)
- Test: `tests/granja-nav-puertas.test.mjs`
- Test afectados (adaptar si fallan): `tests/granja-navegacion-movil.test.mjs`

**Interfaces:**
- Produce: labels de nav `Laboratorio` (href `/granja/subsistemas`), `Visitar` (href `/granja/servicios`), `Tienda`, `Más`; hijo nuevo en `Más`: `{ label: 'BioCorral · software abierto', href: 'https://gallinero.iwage.co', external: true }`. `BrandNavItem` ya soporta `external?: boolean` (`src/config/brands/types.ts:25`); `BrandFooter.astro` ya renderiza `external` con `target="_blank"` y ↗ — el link aparece en el footer de granja sin tocar el footer.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/granja-nav-puertas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const config = readFileSync(fileURLToPath(new URL('../src/config/brands/granja.ts', import.meta.url)), 'utf8');

test('la nav de granja usa el vocabulario de puertas sin cambiar rutas', () => {
  assert.match(config, /label: 'Laboratorio',\s*\n\s*href: '\/granja\/subsistemas'/);
  assert.match(config, /label: 'Visitar',\s*\n\s*href: '\/granja\/servicios'/);
  assert.match(config, /label: 'Tienda', href: '\/granja\/tienda'/);
  assert.doesNotMatch(config, /label: 'Investigación'|label: 'Servicios'/);
});

test('la nav sigue teniendo exactamente cuatro ítems de primer nivel', () => {
  const bloqueNav = config.slice(config.indexOf('nav: ['), config.indexOf('seo: {'));
  const primerosNiveles = bloqueNav.match(/\n    \{/g) || [];
  assert.equal(primerosNiveles.length, 4);
});

test('BioCorral vive en el menú Más como enlace externo (aparece en el footer)', () => {
  assert.match(config, /label: 'BioCorral · software abierto'/);
  assert.match(config, /href: 'https:\/\/gallinero\.iwage\.co'/);
  assert.match(config, /external: true/);
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/granja-nav-puertas.test.mjs`
Expected: FAIL — labels actuales son `Investigación`/`Servicios`, no hay BioCorral.

- [ ] **Step 3: Editar `src/config/brands/granja.ts`**

En el campo `nav`: cambiar `label: 'Investigación'` → `label: 'Laboratorio'` y `label: 'Servicios'` → `label: 'Visitar'` (hrefs y children intactos). En el children de `Más`, después de `{ label: 'Contacto', href: '/granja/contacto' }`, agregar:

```ts
        { label: 'BioCorral · software abierto', href: 'https://gallinero.iwage.co', external: true },
```

- [ ] **Step 4: Correr el test nuevo y la suite completa**

Run: `node --test tests/granja-nav-puertas.test.mjs && npm test`
Expected: el nuevo PASS. Si `granja-navegacion-movil.test.mjs` (u otro) falla por los labels viejos, actualizar sus aserciones al nuevo vocabulario preservando lo que miden (estructura móvil de la nav), y dejar constancia en el mensaje de commit.

- [ ] **Step 5: Commit**

```bash
git add src/config/brands/granja.ts tests/granja-nav-puertas.test.mjs
git commit -m "feat(granja): nav con vocabulario de puertas y BioCorral en el footer"
```

---

### Task 7: `/granja/subsistemas` absorbe mapas, antecedentes y datos abiertos

**Files:**
- Modify: `src/pages/granja/subsistemas/index.astro`
- Test: `tests/granja-sistema-mapas.test.mjs`
- Test afectados (adaptar): `tests/granja-mapa-organismo.test.mjs`, `tests/granja-organo-parche.test.mjs` (apuntan sus constantes `HOME` a la nueva página cuando corresponda)

**Interfaces:**
- Consumes: `MapaOrganismo` (props `subsistemas`, `flujos`, `conteos`), `MapaEstructuraInvestigacion` (props `subsistemas`, `proyectos`, `experimentos`, `fallo`), `getFlujosGranja()` de `@/lib/granja-sistema`, `getAntecedentesParaDestino()` de `@/lib/granja-experimentos` — todo ya usado hoy por la home de granja.
- Produce: anchors `/granja/subsistemas#organismo` y `/granja/subsistemas#subsistemas`; sección "Datos abiertos" condicional a CSV en `public/datos/` + JSON-LD Dataset con `url: 'https://granja.iwage.co/granja/subsistemas/'`. La home (Task 8) enlaza aquí con "Ver todo el laboratorio".

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/granja-sistema-mapas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const pagina = readFileSync(fileURLToPath(new URL('../src/pages/granja/subsistemas/index.astro', import.meta.url)), 'utf8');

test('la página del sistema parsea como Astro', () => {
  assert.deepEqual(parse(pagina).diagnostics, []);
});

test('los dos mapas viven aquí, con sus anclas históricas', () => {
  assert.match(pagina, /import MapaOrganismo from '@\/components\/granja\/MapaOrganismo\.astro'/);
  assert.match(pagina, /import MapaEstructuraInvestigacion from '@\/components\/granja\/MapaEstructuraInvestigacion\.astro'/);
  assert.match(pagina, /id="organismo"/);
  assert.match(pagina, /id="subsistemas"/);
});

test('los antecedentes del organismo siguen renderizándose', () => {
  assert.match(pagina, /getAntecedentesParaDestino\('\/granja\/#organismo'\)/);
  assert.match(pagina, /\/granja\/documentacion\//);
});

test('los datos abiertos y su JSON-LD Dataset viajan con los mapas', () => {
  assert.match(pagina, /public', 'datos'|public',\s*'datos/);
  assert.match(pagina, /'@type': 'Dataset'/);
  assert.match(pagina, /https:\/\/granja\.iwage\.co\/granja\/subsistemas\//);
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/granja-sistema-mapas.test.mjs`
Expected: FAIL — la página aún no tiene mapas ni datos.

- [ ] **Step 3: Editar `src/pages/granja/subsistemas/index.astro`**

3a. Agregar imports al frontmatter (junto a los existentes):

```ts
import MapaOrganismo from '@/components/granja/MapaOrganismo.astro';
import MapaEstructuraInvestigacion from '@/components/granja/MapaEstructuraInvestigacion.astro';
import { getSubsistemas, getFlujosGranja } from '@/lib/granja-sistema';
import { getAntecedentesParaDestino } from '@/lib/granja-experimentos';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
```

(cambiar el import existente de `getSubsistemas` por la línea combinada de arriba; `getExperimentos` ya importa desde `@/lib/granja-experimentos`, agregar `getAntecedentesParaDestino` a ese import.)

3b. Extender el `Promise.all` y agregar la lógica mudada desde la home (después de él):

```ts
const [subsistemas, cartera, resultadoExperimentos, hero, flujos, antecedentesOrganismo] = await Promise.all([
  getSubsistemas(),
  getProyectos(),
  getExperimentos({ pageSize: 100 }),
  getHeroBySlug('/granja/subsistemas'),
  getFlujosGranja(),
  getAntecedentesParaDestino('/granja/#organismo'),
]);
```

```ts
const proyectosPorSlug = new Map(cartera.data.map(p => [p.slug, p]));
const experimentosDeCartera = resultadoExperimentos.data.filter(e => esExperimentoDeCartera(e) && e.proyecto_experimental && proyectosPorSlug.has(e.proyecto_experimental.slug));
const conteosPorSubsistema = new Map<string, number>();
for (const exp of experimentosDeCartera) {
  const sub = proyectosPorSlug.get(exp.proyecto_experimental!.slug)?.subsistema_principal?.slug;
  if (!sub) continue;
  conteosPorSubsistema.set(sub, (conteosPorSubsistema.get(sub) || 0) + 1);
}

const dirDatos = join(process.cwd(), 'public', 'datos');
const archivosDatos = existsSync(dirDatos)
  ? readdirSync(dirDatos).filter((f) => f.toLowerCase().endsWith('.csv')).sort()
  : [];
const datasetLd = archivosDatos.length > 0 ? {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: 'Mediciones abiertas · Granja Autosustentable Iwagé',
  description: 'Series de sensores del gemelo digital de la granja (Ambalá, Ibagué): agua, energía, cultivo y bio-refinería.',
  url: 'https://granja.iwage.co/granja/subsistemas/',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  distribution: archivosDatos.map((f) => ({
    '@type': 'DataDownload',
    encodingFormat: 'text/csv',
    contentUrl: `https://granja.iwage.co/datos/${f}`,
  })),
} : null;
```

3c. En el template, inmediatamente después de `<script type="application/ld+json" ...>` NO existe hoy: agregar el Dataset condicional justo después de la apertura de `<BrandLayout ...>`:

```astro
  {datasetLd && (
    <script type="application/ld+json" set:html={JSON.stringify(datasetLd)} />
  )}
```

3d. Dentro de `<main class="min-w-0">`, después del `<section aria-labelledby="guia-subsistemas">` y antes de `<section id="catalogo-subsistemas">`, insertar los mapas mudados (misma marcación que tenían en la home, adaptada al contenedor):

```astro
      {subsistemas.length > 0 && (
        <section id="organismo" aria-labelledby="titulo-organismo" class="mb-10 scroll-mt-24">
          <p class="text-xs font-semibold uppercase tracking-widest text-brand">El organismo</p>
          <h2 id="titulo-organismo" class="mt-2 text-2xl font-bold text-text-primary">Así se conectan los sistemas de la granja</h2>
          <p class="mt-2 max-w-3xl text-sm leading-relaxed text-text-secondary">Explora cómo circulan el agua, los nutrientes, la energía y los datos. Selecciona una conexión para ver qué recibe cada subsistema y qué entrega.</p>
          <div class="mt-6">
            <MapaOrganismo subsistemas={subsistemas} flujos={flujos} conteos={Object.fromEntries(conteosPorSubsistema)} />
          </div>
          {antecedentesOrganismo.map(a => <p class="mt-4"><a class="underline text-brand" href={'/granja/documentacion/' + a.slug}>{a.titulo}</a></p>)}
        </section>
      )}

      {subsistemas.length > 0 && (
        <section id="subsistemas" aria-labelledby="titulo-estructura" class="mb-10 scroll-mt-24">
          <p class="text-xs font-semibold uppercase tracking-widest text-brand">Estructura de investigación</p>
          <h2 id="titulo-estructura" class="mt-2 text-2xl font-bold text-text-primary">Del subsistema al experimento</h2>
          <p class="mt-2 max-w-3xl text-sm leading-relaxed text-text-secondary">Cada subsistema organiza proyectos; sus líneas agrupan preguntas y los experimentos registran pruebas concretas.</p>
          <div class="mt-6">
            <MapaEstructuraInvestigacion
              subsistemas={subsistemas}
              proyectos={cartera.data}
              experimentos={experimentosDeCartera}
              fallo={cartera.fallo || resultadoExperimentos.fallo}
            />
          </div>
        </section>
      )}

      {archivosDatos.length > 0 && (
        <section aria-labelledby="titulo-datos-abiertos" class="mb-10 scroll-mt-24">
          <p class="text-xs font-semibold uppercase tracking-widest text-brand">Datos abiertos</p>
          <h2 id="titulo-datos-abiertos" class="mt-2 text-2xl font-bold text-text-primary">Mediciones para descargar</h2>
          <p class="mt-2 max-w-3xl text-sm leading-relaxed text-text-secondary">Series de sensores del gemelo digital, en CSV y con licencia abierta. Úsalas, cítanos.</p>
          <div class="mt-5 flex flex-wrap gap-3">
            {archivosDatos.map((f) => (
              <a href={`/datos/${f}`} download class="inline-flex items-center gap-2 rounded-full border border-border bg-surface-raised px-5 py-2.5 text-sm font-medium text-text-primary transition-all hover:border-brand hover:text-brand">
                {f}
              </a>
            ))}
          </div>
          <p class="mt-4 text-xs text-text-muted">Licencia CC BY 4.0 · Ambalá, Ibagué</p>
        </section>
      )}
```

Nota: el `<h2 id="subsistemas">` de la sección de estructura entraría en conflicto de id con el `<section id="subsistemas">`; por eso el h2 usa `titulo-estructura` y la sección conserva el ancla histórica `#subsistemas`.

3e. Verificar que `cartera.fallo` existe en el resultado de `getProyectos()` (la home usaba `resultadoProyectos.fallo`); si el nombre difiere en esta página, usar el campo `fallo` equivalente.

- [ ] **Step 4: Correr el test nuevo**

Run: `node --test tests/granja-sistema-mapas.test.mjs`
Expected: PASS (4 tests).

- [ ] **Step 5: Suite completa y adaptación de contratos viejos**

Run: `npm test`
Expected: pueden fallar `granja-mapa-organismo.test.mjs` / `granja-organo-parche.test.mjs` si sus constantes `HOME` exigen los mapas en la home. Todavía NO se ha tocado la home: estos tests deben seguir pasando en este punto (la home aún tiene los mapas). Si alguno falla por otra razón, investigar antes de seguir.

- [ ] **Step 6: Commit**

```bash
git add src/pages/granja/subsistemas/index.astro tests/granja-sistema-mapas.test.mjs
git commit -m "feat(granja): el hub del sistema absorbe mapas, antecedentes y datos abiertos"
```

---

### Task 8: Reescritura de la home de granja (6 bloques)

**Files:**
- Modify (reescribir): `src/pages/granja/index.astro`
- Modify: `src/pages/granja/nosotros/index.astro` (destilado de modales)
- Test: `tests/granja-home-puertas.test.mjs`
- Test afectados (adaptar): `tests/granja-mapa-organismo.test.mjs`, `tests/granja-evidencia.test.mjs`, `tests/granja-audiovisual.test.mjs`, `tests/granja-taller.test.mjs`, `tests/financiacion-laboratorio-vivo.test.mjs`, `tests/granja-organo-parche.test.mjs`

**Interfaces:**
- Consumes: `JourneyDoors`+`Puerta` (Task 2), `StoryStrip`+`PasoHistoria`/`NotaHistoria` (Task 3), `EvidenceGrid`+`TarjetaEvidencia` (Task 4), `VisitBlock` (Task 5), hub `/granja/subsistemas` con mapas (Task 7).
- Produce: home con 6 bloques; anchors `#organismo`/`#subsistemas` ya NO existen en la home (quedan en `/granja/subsistemas`).

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/granja-home-puertas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const home = readFileSync(fileURLToPath(new URL('../src/pages/granja/index.astro', import.meta.url)), 'utf8');

test('la home de granja parsea como Astro', () => {
  assert.deepEqual(parse(home).diagnostics, []);
});

test('los mapas densos salieron de la home', () => {
  assert.doesNotMatch(home, /MapaOrganismo|MapaEstructuraInvestigacion/);
});

test('la home usa los cuatro componentes del patrón', () => {
  for (const c of ['JourneyDoors', 'StoryStrip', 'EvidenceGrid', 'VisitBlock']) {
    assert.match(home, new RegExp(`<${c}[\\s\\n>]`), `falta <${c}>`);
  }
});

test('sin modales de filosofía ni segundo banner de apoyo', () => {
  assert.doesNotMatch(home, /<dialog/);
  assert.doesNotMatch(home, /data-modal-open/);
  assert.doesNotMatch(home, /<BannerApoyo/);
});

test('El Gallinero se queda y el Dataset se fue con los datos abiertos', () => {
  assert.match(home, /softwareElGallinero\(\)/);
  assert.doesNotMatch(home, /'@type': 'Dataset'/);
});

test('la puerta prioritaria enlaza a visitas y el laboratorio al hub del sistema', () => {
  assert.match(home, /href: '\/granja\/visitas'/);
  assert.match(home, /verTodoHref="\/granja\/subsistemas"/);
  assert.match(home, /cta_secundario_url="\/granja\/subsistemas"/);
});

test('la bitácora sigue cerrando la página', () => {
  assert.match(home, /<UltimasDeBitacora marca="granja" \/>/);
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/granja-home-puertas.test.mjs`
Expected: FAIL — la home actual tiene mapas, diálogos y dos BannerApoyo.

- [ ] **Step 3: Reescribir `src/pages/granja/index.astro` completo**

```astro
---
import BrandLayout from '@/layouts/BrandLayout.astro';
import Hero from '@/components/Hero.astro';
import JourneyDoors from '@/components/shared/JourneyDoors.astro';
import StoryStrip from '@/components/shared/StoryStrip.astro';
import EvidenceGrid from '@/components/shared/EvidenceGrid.astro';
import VisitBlock from '@/components/shared/VisitBlock.astro';
import UltimasDeBitacora from '@/components/brand/UltimasDeBitacora.astro';
import Icon from '@/components/shared/Icon.astro';
import { getExperimentos, formatFecha, urlPublicaExperimento, SUBSISTEMA_META } from '@/lib/granja-experimentos';
import { getBitacoraByMarca } from '@/lib/bitacora';
import { getBrand } from '@/config/brands';
import { getHeroBySlug } from '@/lib/heroes';
import { getProyectos, estadosProyecto } from '@/lib/granja-proyectos';
import { esExperimentoDeCartera } from '@/lib/granja-experimentos-legado';
import { softwareElGallinero } from '@/lib/schema-bitacora';
import { TALLER, precioFormateado, tallerVigente, enlaceWhatsApp } from '@/lib/taller-meliponicultura';

const brand = getBrand('granja')!;
const hero = await getHeroBySlug('/granja');

const [{ data: experimentos }, resultadoExperimentos, resultadoProyectos] = await Promise.all([
  getExperimentos({ pageSize: 4, destacado: true }),
  getExperimentos({ pageSize: 100 }),
  getProyectos(),
]);
const proyectos = resultadoProyectos.data;
const proyectosPorSlug = new Map(proyectos.map(p => [p.slug, p]));
const fechaProyecto = (proyecto: typeof proyectos[number]) => Date.parse((proyecto as any).updatedAt || (proyecto as any).createdAt || '') || 0;
const proyectosRecientes = [...proyectos].sort((a, b) => fechaProyecto(b) - fechaProyecto(a) || a.codigo.localeCompare(b.codigo, 'es')).slice(0, 3);
const todos = resultadoExperimentos.data.filter(e => esExperimentoDeCartera(e) && e.proyecto_experimental && proyectosPorSlug.has(e.proyecto_experimental.slug));
const experimentosHome = [...new Map([...experimentos, ...todos].filter(e => esExperimentoDeCartera(e) && e.proyecto_experimental && proyectosPorSlug.has(e.proyecto_experimental.slug)).map(e => [e.slug, e])).values()].slice(0, 3);

const elGallineroLd = softwareElGallinero();

// Stats honestos (H 2026-10-08): solo conteos calculados en vivo desde Strapi.
const { total: totalBitacora, fallo: falloBitacora } = await getBitacoraByMarca('granja', { pageSize: 1 });
const conteoDisponible = !resultadoExperimentos.fallo && !resultadoProyectos.fallo;
const fmt = (n: number) => (n >= 0 ? String(n) : '—');
const stats = [
  { value: resultadoProyectos.fallo ? '—' : fmt(proyectos.length), label: 'Proyectos experimentales' },
  { value: conteoDisponible ? fmt(todos.filter(e => e.estado === 'planificado').length) : '—', label: 'Experimentos planificados' },
  { value: conteoDisponible ? fmt(todos.filter(e => e.estado === 'en-campo').length) : '—', label: 'Experimentos en campo' },
  { value: conteoDisponible ? fmt(todos.filter(e => e.estado === 'concluido').length) : '—', label: 'Experimentos concluidos' },
];

const puertas = [
  {
    titulo: 'Visitar',
    descripcion: 'Recorridos guiados por el predio y talleres presenciales en Ambalá.',
    href: '/granja/visitas',
    ilustracion: 'puerta-visitar' as const,
    ctaTexto: 'Reservar una visita',
  },
  {
    titulo: 'Aprender',
    descripcion: 'El laboratorio vivo: el organismo completo, sus proyectos, experimentos y datos abiertos.',
    href: '/granja/subsistemas',
    ilustracion: 'puerta-aprender' as const,
    ctaTexto: 'Ver el laboratorio',
  },
  {
    titulo: 'Apoyar y comprar',
    descripcion: 'Productos de la granja en la tienda y formas de sostener la investigación.',
    href: '/granja/tienda',
    ilustracion: 'puerta-apoyar' as const,
    ctaTexto: 'Ir a la tienda',
  },
];

const pasosHistoria = [
  { titulo: 'Necesidad real', texto: 'Un problema concreto del territorio, no una idea abstracta.', ilustracion: 'historia-necesidad' as const },
  { titulo: 'Experimento', texto: 'Se prueba en campo y se mide con sensores antes de afirmarse.', ilustracion: 'historia-experimento' as const },
  { titulo: 'Evidencia publicada', texto: 'Origen, hipótesis, proceso y resultado — bueno o malo — en la bitácora.', ilustracion: 'historia-evidencia' as const },
  { titulo: 'Servicio o lección', texto: 'Si funciona, se vuelve servicio; si no, publicamos la lección.', ilustracion: 'historia-servicio' as const },
];

const notas = [
  { termino: 'Organismo', definicion: 'Seis subsistemas conectados: lo que se interviene en uno se siente en los demás.' },
  { termino: 'Laboratorio vivo', definicion: 'La granja documenta su propia construcción en público, con la obra en curso y transparencia radical.' },
];

const tarjetas = [
  ...proyectosRecientes.map((p) => ({
    tipo: 'proyecto' as const,
    titulo: p.titulo,
    href: `/granja/proyectos/${p.slug}`,
    imagen: p.imagen?.url || '/images/hero-granja.webp',
    imagenAlt: p.imagen?.alt || p.titulo,
    eyebrow: `Proyecto · ${p.codigo} · Fase ${p.fase}`,
    estado: estadosProyecto[p.estado] || p.estado,
    resumen: p.resumen || p.reto,
  })),
  ...experimentosHome.map((e) => {
    const sub = e.subsistema ? SUBSISTEMA_META[e.subsistema] : null;
    return {
      tipo: 'experimento' as const,
      titulo: e.titulo,
      href: urlPublicaExperimento(e) || `/granja/experimentos/${e.slug}`,
      imagen: e.imagen?.url ?? null,
      imagenAlt: e.imagen?.alt || e.titulo,
      icono: 'flask-conical',
      eyebrow: `Experimento · ${sub?.label || 'Laboratorio vivo'}`,
      estado: (e.estado && estadosProyecto[e.estado]) || 'Estado por definir',
      resumen: e.extracto,
      metadata: formatFecha(e.fecha),
    };
  }),
];

const PRECIO_VISITA = 45000;
const CUPO_MAXIMO = 10;
const precioVisitaTexto = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(PRECIO_VISITA);
const incluyeVisita = [
  'Recorrido guiado de ~2 horas por todos los subsistemas',
  'Cata de miel de abejas nativas Angelita',
  'Acceso al panel del gemelo digital en tiempo real',
  'Refrigerio con productos de la granja',
];
const tallerActivo = tallerVigente();
---

<BrandLayout brand="granja" title={brand.seo.defaultTitle} description={brand.seo.defaultDescription}>
  <script type="application/ld+json" set:html={JSON.stringify(elGallineroLd)} />

  <Hero
    titulo={hero?.titulo || 'Una granja regenerativa que se construye en público'}
    subtitulo={hero?.subtitulo || 'Un laboratorio vivo en Ambalá, Ibagué: probamos, medimos y publicamos cada resultado. Ven a recorrerlo, míralo por dentro o llévate algo del sistema.'}
    imagen={hero?.imagen || '/images/hero-granja.webp'}
    cta_primario_texto="Reservar una visita"
    cta_primario_url="/granja/visitas"
    cta_secundario_texto="Ver el laboratorio"
    cta_secundario_url="/granja/subsistemas"
  />

  <JourneyDoors
    id="tres-puertas"
    etiqueta="Empieza por aquí"
    titulo="Tres formas de entrar a la granja"
    puertas={puertas}
  />

  <StoryStrip
    id="como-trabajamos"
    etiqueta="Cómo trabajamos"
    titulo="De la necesidad a la evidencia"
    pasos={pasosHistoria}
    notas={notas}
  />

  <EvidenceGrid
    id="laboratorio"
    etiqueta="Lo último del laboratorio"
    titulo="Proyectos y experimentos en curso"
    stats={stats}
    nota="Los proyectos reúnen preguntas de investigación; los experimentos se cuentan por su estado de ejecución."
    tarjetas={tarjetas}
    verTodoHref="/granja/subsistemas"
    verTodoTexto="Ver todo el laboratorio"
  />

  <VisitBlock
    id="visitar"
    etiqueta="Ven al territorio"
    titulo="Visitar la granja"
    incluye={incluyeVisita}
    paraQuien="Apta para familias, colegios y proyectos que quieran replicar el modelo."
    duracion="~2 horas"
    cupo={CUPO_MAXIMO}
    precioTexto={precioVisitaTexto}
    hrefReservar="/granja/visitas"
    taller={tallerActivo
      ? { nombre: TALLER.nombreCorto, detalle: `${TALLER.dias} · ${precioFormateado} · cupo ${TALLER.cupo}`, href: enlaceWhatsApp() }
      : null}
  />

  <section aria-labelledby="apoyar-cierre" class="bg-brand-muted px-4 py-12 sm:px-6">
    <div class="mx-auto max-w-5xl text-center">
      <h2 id="apoyar-cierre" class="text-2xl font-bold text-dark-text md:text-3xl">Llévate algo o sostén el proyecto</h2>
      <div class="mt-6 grid gap-4 sm:grid-cols-2">
        <a href="/granja/tienda" class="group rounded-2xl border border-dark-text/10 bg-surface-raised p-6 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <Icon name="shopping-basket" class="h-5 w-5 text-brand" />
          <h3 class="mt-3 text-base font-semibold text-text-primary">Comprar en la tienda</h3>
          <p class="mt-1 text-sm text-text-secondary">Productos del sistema: miel de Angelita, cosechas y herramientas documentadas.</p>
        </a>
        <a href="/granja/experimentos" class="group rounded-2xl border border-dark-text/10 bg-surface-raised p-6 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <Icon name="heart-handshake" class="h-5 w-5 text-brand" />
          <h3 class="mt-3 text-base font-semibold text-text-primary">Apoyar el laboratorio</h3>
          <p class="mt-1 text-sm text-text-secondary">Se financia la pregunta, nunca el resultado. Elige un experimento y súmate.</p>
        </a>
      </div>
      <p class="mt-6 text-xs leading-relaxed text-dark-text/70">
        La granja es parte del ecosistema Iwagé en el corredor Ambalá: sus experimentos retroalimentan las visitas de Naturaleza y los insumos de Café.
      </p>
    </div>
  </section>

  <UltimasDeBitacora marca="granja" />
</BrandLayout>
```

Notas para el ejecutor:
- Si `TALLER.dias` no existe con ese nombre en `@/lib/taller-meliponicultura`, usar el campo equivalente que ya usa `src/pages/index.astro` (`TALLER.dias` sí existe: se usa en la matriz).
- `totalBitacora`/`falloBitacora` quedan como hoy (contratos existentes pueden medirlos); si el linter/build acusa no-uso, revisar `tests/granja-evidencia.test.mjs` antes de eliminar la llamada.
- Verificar que `Icon` tiene los nombres `shopping-basket` y `heart-handshake` (heart-handshake ya lo usa `BannerApoyo`); si `shopping-basket` no existe en el set de `Icon.astro`, usar `shopping-bag`.

- [ ] **Step 4: Destilar los modales en `/granja/nosotros`**

En `src/pages/granja/nosotros/index.astro`, dentro del bloque `<div class="space-y-4 text-text-secondary leading-relaxed">` de la sección "Cómo empezó" (tras el segundo `<p>`), agregar:

```astro
          <p>
            <strong class="text-text-primary">Granja autosustentable</strong> significa cerrar ciclos dentro del predio:
            el agua se recircula, la energía se genera, los residuos se vuelven insumo y cada subsistema se mide
            antes de afirmarse.
          </p>
          <p>
            Como <strong class="text-text-primary">laboratorio vivo</strong>, la granja documenta su propio proceso de
            construcción en público —lo que se intenta, lo que se mide y lo que se aprende— porque un callejón sin
            salida documentado le ahorra un año a quien viene detrás.
          </p>
```

- [ ] **Step 5: Correr el test nuevo y la suite completa**

Run: `node --test tests/granja-home-puertas.test.mjs && npm test`
Expected: el nuevo PASS. Fallos esperables por contratos viejos: `granja-mapa-organismo` (exigía mapas en HOME → re-apuntar su constante a `src/pages/granja/subsistemas/index.astro`, preservando lo que mide del script del mapa), `granja-evidencia` / `granja-audiovisual` / `granja-taller` / `financiacion-laboratorio-vivo` / `granja-organo-parche` (aserciones sobre secciones eliminadas por el spec: banner taller en home, BannerApoyo compacta en home, método de 5 pasos). Regla: si el spec elimina el comportamiento, actualizar la aserción a la nueva estructura equivalente (p. ej. banner taller → card de taller del VisitBlock) o quitar la aserción puntual documentándolo en el commit; nunca borrar el test completo si aún puede medir algo.

- [ ] **Step 6: Commit**

```bash
git add src/pages/granja/index.astro src/pages/granja/nosotros/index.astro tests/granja-home-puertas.test.mjs tests/
git commit -m "feat(granja): home rediseñada en 6 bloques alrededor de las tres puertas"
```

---

### Task 9: Reescritura de la home matriz (5 bloques)

**Files:**
- Modify: `src/pages/index.astro`
- Test: `tests/matriz-home-puertas.test.mjs`
- Test afectados (adaptar): `tests/financiacion-laboratorio-vivo.test.mjs` (línea ~232 exige `<BannerApoyo variante="compacta" />` en el hub — se mantiene, verificar)

**Interfaces:**
- Consumes: `JourneyDoors`+`Puerta` (Task 2), `urlMarca` de `@/lib/brand-domains` (existente), `brandList` de `@/config/brands`.
- Produce: matriz de 5 bloques: Hero → puertas del corredor → seis unidades (orden viaje) → vida del corredor → cierre único (BannerApoyo compacta + footer). Botones flotantes, SearchOverlay, UnifiedCart y analytics intactos.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/matriz-home-puertas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const hub = readFileSync(fileURLToPath(new URL('../src/pages/index.astro', import.meta.url)), 'utf8');

test('la matriz parsea como Astro', () => {
  assert.deepEqual(parse(hub).diagnostics, []);
});

test('la matriz enruta con JourneyDoors y no duplica: fuera cadena del ecosistema y Espacios Plus como bloque', () => {
  assert.match(hub, /<JourneyDoors/);
  assert.doesNotMatch(hub, /Cómo se conecta el ecosistema/);
  assert.doesNotMatch(hub, /Fabricado en Espacios Plus/);
  assert.doesNotMatch(hub, /Empieza por cualquiera de estas tres puertas/);
});

test('las puertas del corredor usan urlMarca (nunca rutas relativas cross-brand)', () => {
  const puertas = hub.slice(hub.indexOf('puertasCorredor'), hub.indexOf('puertasCorredor') + 2200);
  assert.match(puertas, /urlMarca\('granja', '\/granja\/visitas'\)/);
  assert.match(puertas, /urlMarca\('granja', '\/granja\/subsistemas'\)/);
  assert.match(puertas, /marcas:/);
});

test('las puertas van antes que las unidades, y la vida del corredor después', () => {
  const iPuertas = hub.indexOf('<JourneyDoors');
  const iUnidades = hub.indexOf('Unidades de negocio');
  const iVida = hub.indexOf('Vida del corredor');
  assert.ok(iPuertas > -1 && iUnidades > -1 && iVida > -1);
  assert.ok(iPuertas < iUnidades && iUnidades < iVida);
});

test('orden por viaje: experiencias, productos, territorio', () => {
  assert.match(hub, /const ordenViaje = \['naturaleza', 'granja', 'hospeda', 'cafe', 'meliponas', 'tierras'\]/);
});

test('un solo BannerApoyo, compacta, antes del footer', () => {
  const apariciones = hub.match(/<BannerApoyo/g) || [];
  assert.equal(apariciones.length, 1);
  assert.match(hub, /<BannerApoyo variante="compacta" \/>/);
  assert.ok(hub.indexOf('<BannerApoyo') < hub.indexOf('<footer'));
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/matriz-home-puertas.test.mjs`
Expected: FAIL — la matriz aún tiene la cadena del ecosistema, Espacios Plus y la sección de tres puertas vieja.

- [ ] **Step 3: Editar `src/pages/index.astro`**

3a. Agregar import en el frontmatter:

```ts
import JourneyDoors from '@/components/shared/JourneyDoors.astro';
```

3b. Agregar al frontmatter (después de `const portadas = ...`):

```ts
const puertasCorredor = [
  {
    titulo: 'Visitar el corredor',
    descripcion: 'Recorridos por la granja, experiencias en la naturaleza y estadías en Ambalá.',
    href: urlMarca('granja', '/granja/visitas'),
    ilustracion: 'puerta-visitar' as const,
    ctaTexto: 'Reservar una visita',
    marcas: ['Granja', 'Naturaleza', 'Hospeda'],
  },
  {
    titulo: 'Aprender',
    descripcion: 'La bitácora del ecosistema y el laboratorio vivo de la granja, con evidencia y datos abiertos.',
    href: urlMarca('granja', '/granja/subsistemas'),
    ilustracion: 'puerta-aprender' as const,
    ctaTexto: 'Ver el laboratorio',
    marcas: ['Granja'],
  },
  {
    titulo: 'Comprar y apoyar',
    descripcion: 'Tiendas de marca: café, miel y productos de la granja; tierra en el corredor para invertir.',
    href: urlMarca('granja', '/granja/tienda'),
    ilustracion: 'puerta-apoyar' as const,
    ctaTexto: 'Ver las tiendas',
    marcas: ['Café', 'Meliponario', 'Granja', 'Tierras'],
  },
];

const ordenViaje = ['naturaleza', 'granja', 'hospeda', 'cafe', 'meliponas', 'tierras'];
const marcasOrdenadas = [
  ...ordenViaje.map((slug) => brandList.find((b) => b.slug === slug)).filter(Boolean),
  ...brandList.filter((b) => !ordenViaje.includes(b.slug)),
];
```

3c. En el template, dentro de `<main>`, como primer elemento antes del `<h2>` "Unidades de negocio":

```astro
      <JourneyDoors
        id="puertas-corredor"
        etiqueta="Empieza por aquí"
        titulo="Tres puertas del corredor Ambalá"
        puertas={puertasCorredor}
      />
```

3d. Reemplazar en la grilla de marcas `{brandList.map((brand) => {` por `{marcasOrdenadas.map((brand) => {` y cambiar el encabezado del bloque:

```astro
      <h2 class="text-center text-sm font-mono uppercase tracking-widest text-accent mb-2">
        Unidades de negocio
      </h2>
      <p class="mx-auto mb-10 max-w-2xl text-center text-sm text-text-secondary">
        Experiencias, productos y territorio: cada línea nació de la anterior y se retroalimentan en el corredor.
      </p>
```

(el `<p>` de la frase reemplaza la idea de ciclo de la cadena eliminada; quitar el `mb-10` del h2 y dejarlo en el párrafo.)

3e. Encima del `<div class="mt-6 grid gap-4 md:grid-cols-2">` de las listas (Bitácora + Eventos), agregar el encabezado del bloque:

```astro
      <h2 class="mt-14 text-center text-sm font-mono uppercase tracking-widest text-accent mb-1">Vida del corredor</h2>
      <p class="mx-auto mb-6 max-w-2xl text-center text-sm text-text-secondary">Lo que se publica y lo que pasa en el territorio.</p>
```

3f. Eliminar tres secciones completas:
- `<section class="mt-14 rounded-2xl ...">` "Empieza por cualquiera de estas tres puertas" (líneas ~235-251).
- `<section class="border-t border-border bg-surface-raised/30 py-14 px-6">` "Cómo se conecta el ecosistema" (líneas ~257-298).
- `<section class="border-t border-border bg-surface py-12 px-6">` "Fabricado en Espacios Plus" (líneas ~301-326). El footer ya contiene "Un proyecto de Espacios Plus · Taller de carpintería a medida en Ibagué" — no se agrega nada al footer.

3g. `<BannerApoyo variante="compacta" />` se queda donde está (después de `</main>`, antes del footer). Botones flotantes, SearchOverlay, UnifiedCart y scripts de analytics: intactos.

- [ ] **Step 4: Correr el test nuevo y la suite completa**

Run: `node --test tests/matriz-home-puertas.test.mjs && npm test`
Expected: PASS el nuevo; adaptar cualquier contrato viejo que midiera las secciones eliminadas (regla de intención preservada de la Tarea 8).

- [ ] **Step 5: Commit**

```bash
git add src/pages/index.astro tests/matriz-home-puertas.test.mjs tests/
git commit -m "feat(matriz): home de 5 bloques, hub de viajes sin duplicar contenido de marca"
```

---

### Task 10: Enlaces internos huérfanos, validación completa y seguimiento manual

**Files:**
- Modify: cualquier archivo de `src/` que enlace a `/granja/#organismo` o `/granja/#subsistemas` ( hallazgos del Step 1)
- Test: suite completa + build

- [ ] **Step 1: Re-mapear anchors internos**

Run: `grep -rn "granja/#organismo\|granja/#subsistemas" src/ public/ --include='*' | grep -v node_modules`
Por cada enlace interno encontrado (p. ej. en documentación o páginas de marca), cambiar el destino a `/granja/subsistemas#organismo` o `/granja/subsistemas#subsistemas`. Los antecedentes de Strapi con destino `/granja/#organismo` se siguen consultando con ese string (el código ya los renderiza en la nueva página, Task 7); la actualización del destino en el CMS es seguimiento manual (Step 5).

- [ ] **Step 2: Suite completa y build**

Run: `npm test && npm run build`
Expected: 0 fallos; build de Astro sin errores ni warnings nuevos.

- [ ] **Step 3: Revisión visual en dev server**

Run: `astro dev --background` (ver AGENTS.md; gestionar con `astro dev status` / `astro dev logs` / `astro dev stop`).
Revisar en navegador: `http://localhost:4321/` (matriz), `/granja/` y `/granja/subsistemas/` — en claro y oscuro, móvil (375px) y desktop (1280px). Verificar: tres puertas visibles sin scroll profundo en ambas homes; ilustraciones con contraste aceptable en ambos temas; conectores de StoryStrip animados y quietos con `prefers-reduced-motion`; chips de marcas en matriz; card de taller solo si `tallerVigente()`; mapas y datos abiertos funcionando en `/granja/subsistemas`; Botón "Ver todo el laboratorio" navega correctamente; sin dobles scrollbars ni secciones duplicadas.

- [ ] **Step 4: Crawl y accesibilidad**

- Crawl local de las URLs tocadas con los criterios del plan de separación: canonical por host, H1 único por página, JSON-LD válido (Dataset en `/granja/subsistemas/`, SoftwareApplication en `/granja/`), sin enlaces relativos cross-brand en matriz.
- Lighthouse de accesibilidad en `/` y `/granja/` (meta: sin regressions frente a la línea base 2026-11-24).

- [ ] **Step 5: Registro de seguimientos manuales (fuera de código)**

Anotar al final del trabajo, para el propietario:
1. Strapi: actualizar el destino de los antecedentes que apuntan a `/granja/#organismo` → `/granja/subsistemas#organismo`.
2. Cloudflare: los fragmentos `#organismo`/`#subsistemas` no llegan al servidor, así que un redirect no puede re-mapearlos; si llegan enlaces externos con esos fragmentos a `/granja/`, evaluar regla de redirect de `/granja/` (sin fragmento) según patrón del ruleset v5 — decisión del propietario.
3. Verificar en producción (tras deploy) las 3 URLs tocadas por host real (`iwage.co`, `granja.iwage.co`).

- [ ] **Step 6: Commit final**

```bash
git add -u
git commit -m "chore(journeys): re-mapeo de anclas internas y validación del piloto tres puertas"
```

(Si los Steps 1-4 no produjeron cambios, no hay commit; reportar la validación en su lugar.)
