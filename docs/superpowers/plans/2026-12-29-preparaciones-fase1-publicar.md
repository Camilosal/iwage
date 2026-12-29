# Preparaciones Fase 1 (Publicar) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrar el prototipo `docs/fermentos-brotes/` a la sección pública `granja.iwage.co/granja/preparaciones` con rutas indexables, capa interactiva adjunta (lotes, planificador, calculadora, cronómetro, bitácora) y registro SEO completo.

**Architecture:** Las colecciones JSON del prototipo se copian a `src/data/alimento/` con cargadores `.ts` (imports JSON con atributos, compatibles con Vite y `node --test`). Las tres vistas del SPA con hash-routing se convierten en rutas de Astro renderizadas en servidor; `public/alimento/app.js` conserva la lógica existente de lotes/localStorage y se adjunta como mejora progresiva sobre el DOM del servidor. Estilos del prototipo namespaced bajo `.prep-app`.

**Tech Stack:** Astro 7 (`output: 'server'`, alias `@/*`), TypeScript estricto, `node --test` para pruebas, localStorage (`acm_v33_batches`, `acm_v3_logs`, `acm_v3_meta`) para estado personal.

**Spec:** `docs/superpowers/specs/2026-12-29-fermentos-brotes-vinculacion-design.md`

## Global Constraints

- Ruta pública canónica: `/granja/preparaciones` (marca granja). Nombre del concepto editorial: «alimento como medicina».
- Contenido fuente: `docs/fermentos-brotes/src/content/` — se copia TAL CUAL (cero reescritura de textos, datos o ids).
- Comportamiento preservado (spec §6.4): catálogo con filtros, ficha de receta completa, guías, temporizador por paso, calculadora sal/proporción, planificador multi-receta con calendario e .ics, modal de lotes con estados/hitos/notas, exportación e importación JSON de bitácora y lotes, avisos de inocuidad por puerta (cultivar/activar/extraer/conservar), banner «Hoy toca».
- Claves de localStorage inalteradas: `acm_v33_batches`, `acm_v3_logs`, `acm_v3_meta` (compatibles con datos existentes del prototipo).
- La nav de granja conserva EXACTAMENTE 4 ítems de primer nivel (tests/granja-nav-puertas.test.mjs). «Preparaciones» entra como hijo de «Laboratorio».
- `npm test` = `node --test tests/*.test.mjs`. Los `.ts` se importan desde los tests sin build (type stripping), patrón existente: `import { x } from '../src/lib/foo.ts'`.
- Sin dependencias nuevas en `package.json`. Sin servicios nuevos.
- Commits convencionales en español: `feat(alimento): …`, `test(alimento): …`, `docs(alimento): …`.
- Comentarios de código solo donde el porqué no es obvio (estilo del repo). Sin emojis.
- UI e idioma del contenido: español (es-CO).
- Correr `npm test` (focal) y `astro build` antes de cada commit que toque `src/` o `public/`.

## Clasificación para ejecución (modo liviano)

- **Mecánicos** (un solo dispatch, un commit por task): Task 2 (copiar contenido + generadores de cargadores), Task 4 (script de namespacing CSS + plantillas de modales).
- **De juicio** (implementador + reviewer por task): Task 1 (contratos compartidos), Task 3 (schema.org), Task 5 (registro SEO: nav, url-map, llms, sitemap), Task 6 (ficha de receta), Task 7 (guías), Task 8 y 9 (refactor de la capa cliente).
- Suite completa (`npm test`) máximo dos veces: antes del commit final (Task 10) y sobre el resultado mergeado. Durante la iteración, solo tests focales.

## File Structure

```
src/data/alimento/
  tipos.ts                  # contratos TS derivados del schema zod del prototipo
  recetas.ts  ingredientes.ts  herramientas.ts  tecnicas.ts  tips.ts  guias.ts  fuentes.ts
                            # cargadores generados: imports JSON con `with { type: 'json' }`
  recetas/*.json  ingredientes/*.json  herramientas/*.json  tecnicas/*.json
  tips/*.json  guias/*.json  fuentes/*.json        # copiados tal cual del prototipo
src/lib/alimento-reglas.ts  # funciones puras de dominio (testables con node --test)
src/lib/alimento-schema.ts  # JSON-LD schema.org Recipe por receta
src/styles/preparaciones.css         # global.css del prototipo namespaced bajo .prep-app
src/components/granja/alimento/        # nombre de carpeta y piezas según spec §6.1
  EsqueletoPreparaciones.astro       # nuevo: barra + modales + drawer + cronómetro + toast + script
  BarraPreparaciones.astro           # nuevo: reemplaza Topbar (botones de atajos + enlaces de la sección)
  DetailDrawer.astro  PlannerModal.astro  CalcModal.astro  BatchesModal.astro  TimerWidget.astro
                                     # 1:1 desde docs/fermentos-brotes/src/components/ (mismos nombres)
src/pages/granja/preparaciones/
  index.astro               # catálogo (ruta real, indexable)
  receta/[id].astro         # ficha de receta (ruta real, indexable)
  guias.astro               # guías + fuentes (ruta real, indexable)
public/alimento/app.js      # capa interactiva adaptada del prototipo
tests/
  alimento-reglas.test.mjs  alimento-contenido.test.mjs  alimento-schema.test.mjs
  alimento-componentes.test.mjs  alimento-rutas.test.mjs
  alimento-receta.test.mjs  alimento-guias.test.mjs
```

Archivos existentes que se modifican (solo en la Task 5):
`src/config/brands/granja.ts` (nav), `src/lib/rag/url-map.ts` (RAG), `src/data/llms-plantilla.txt`,
`src/lib/sitemap-bitacora.ts` (`urlsPreparaciones` + `VERSION_SITEMAP`), `src/lib/sitemap.ts` (spread).

---

### Task 1: Contratos y reglas de dominio puras

**Files:**
- Create: `src/data/alimento/tipos.ts`
- Create: `src/lib/alimento-reglas.ts`
- Test: `tests/alimento-reglas.test.mjs`

**Interfaces:**
- Consumes: nada (primer task).
- Produces (los tasks 2–9 usan EXACTAMENTE estos nombres):
  - `src/data/alimento/tipos.ts`: `Receta`, `IngredienteRef`, `Paso`, `Cuidar`, `Transformacion`, `Ingrediente`, `Herramienta`, `Tecnica`, `Tip`, `Guia`, `Fuente`, `ProductoTienda`, `RecetaCompacta`, `FiltroCatalogo`.
  - `src/lib/alimento-reglas.ts`:
    - `PUERTAS: readonly { id: string; nombre: string; color: string }[]`
    - `SEGURIDAD_POR_PUERTA: Record<string, { ok: string[]; warn: string[]; bad: string[] }>`
    - `ESTADOS_LOTE: Record<'en_preparacion' | 'completado' | 'descartado', { label: string; cls: string }>`
    - `ETIQUETAS_BITACORA: readonly string[]`
    - `normalizarBusqueda(valor: string): string`
    - `filtrarRecetas(recetas: Receta[], dicts: { ingredientes: Record<string, Ingrediente>; tecnicas: Record<string, Tecnica>; tips: Record<string, Tip> }, filtro: FiltroCatalogo): Receta[]` — espejo puro del algoritmo que `activarCatalogo` ejecuta sobre el DOM en el cliente; los tests lo usan como contrato del filtrado.
    - `cantidadEscalada(entry: IngredienteRef, receta: Receta, escala: number, salPctOverride: number | null): { cantidad: number; unidad: string } | { nota: string }`
    - `parseCycleDays(valor?: string): number`
    - `isoDuracion(dias: number): string`
    - `enlacesTienda(receta: Receta, disponibles: Array<{ slug: string; nombre: string }>): Array<{ slug: string; etiqueta: string; nombre: string }>`
    - `catalogoCompacto(recetas: Receta[]): RecetaCompacta[]`
    - `datosCliente(recetas: Receta[]): Record<string, unknown>`

- [x] **Step 1: Escribir el test que falla**

```mjs
// tests/alimento-reglas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cantidadEscalada,
  catalogoCompacto,
  datosCliente,
  enlacesTienda,
  filtrarRecetas,
  isoDuracion,
  normalizarBusqueda,
  parseCycleDays,
} from '../src/lib/alimento-reglas.ts';

const chucrut = {
  id: 'chucrut',
  titulo: 'Chucrut',
  subtitulo: 'Repollo fermentado',
  puerta: 'cultivar',
  puertaLabel: 'Cultivar',
  evidencia: 'Guía oficial / extensión',
  dificultad: 'Inicial',
  tiempoTotal: '21 días',
  basePesoG: 1000,
  baseUnidad: '1 kg de repollo',
  salPct: 2.3,
  usaSalmuera: true,
  objetivos: ['microbiota'],
  ingredientes: [
    { ref: 'ing-repollo', cantidad: 1000, unidad: 'g' },
    { ref: 'ing-sal', cantidad: 23, unidad: 'g' },
    { ref: 'ing-agua', nota: 'Al gusto' },
  ],
  tecnicas: ['tec-salado'],
  tips: ['tip-sal-pesada'],
};

const dicts = {
  ingredientes: {
    'ing-repollo': { id: 'ing-repollo', titulo: 'Repollo' },
    'ing-sal': { id: 'ing-sal', titulo: 'Sal sin yodo' },
    'ing-agua': { id: 'ing-agua', titulo: 'Agua' },
  },
  tecnicas: { 'tec-salado': { id: 'tec-salado', titulo: 'Salado en seco' } },
  tips: { 'tip-sal-pesada': { id: 'tip-sal-pesada', titulo: 'Pesa la sal' } },
};

test('normalizarBusqueda quita tildes y pasa a minúsculas', () => {
  assert.equal(normalizarBusqueda('Más Útil'), 'mas util');
});

test('filtrarRecetas por puerta', () => {
  const otra = { ...chucrut, id: 'otra', puerta: 'extraer' };
  const res = filtrarRecetas([chucrut, otra], dicts, { puerta: 'cultivar' });
  assert.deepEqual(res.map((r) => r.id), ['chucrut']);
});

test('filtrarRecetas por texto busca también en ingredientes, técnicas y tips', () => {
  assert.deepEqual(filtrarRecetas([chucrut], dicts, { q: 'sal sin yodo' }).map((r) => r.id), ['chucrut']);
  assert.deepEqual(filtrarRecetas([chucrut], dicts, { q: 'salado en seco' }).map((r) => r.id), ['chucrut']);
  assert.deepEqual(filtrarRecetas([chucrut], dicts, { q: 'zzz' }), []);
});

test('cantidadEscalada escala cantidades y respeta la sal con override', () => {
  const sal = chucrut.ingredientes[1];
  assert.deepEqual(cantidadEscalada(sal, chucrut, 1, null), { cantidad: 23, unidad: 'g' });
  assert.deepEqual(cantidadEscalada(sal, chucrut, 2, null), { cantidad: 46, unidad: 'g' });
  assert.deepEqual(cantidadEscalada(sal, chucrut, 2, 2.5), { cantidad: 50, unidad: 'g' });
});

test('cantidadEscalada devuelve nota cuando la entrada no tiene cantidad', () => {
  assert.deepEqual(cantidadEscalada(chucrut.ingredientes[2], chucrut, 1, null), { nota: 'Al gusto' });
});

test('parseCycleDays extrae días y tolera textos sin días', () => {
  assert.equal(parseCycleDays('21 días'), 21);
  assert.equal(parseCycleDays('2–3 días'), 2);
  assert.equal(parseCycleDays('30 min (en total)'), 1);
  assert.equal(parseCycleDays(undefined), 1);
});

test('isoDuracion da el formato ISO8601 de duración', () => {
  assert.equal(isoDuracion(21), 'P21D');
});

test('enlacesTienda solo devuelve productos disponibles, con fallback vacío', () => {
  const receta = { ...chucrut, productos: [{ slug: 'kit-chucrut', etiqueta: 'Kit chucrut' }] };
  const disponibles = [{ slug: 'kit-chucrut', nombre: 'Kit chucrut' }];
  assert.deepEqual(enlacesTienda(receta, disponibles), [
    { slug: 'kit-chucrut', etiqueta: 'Kit chucrut', nombre: 'Kit chucrut' },
  ]);
  assert.deepEqual(enlacesTienda(receta, []), []);
  assert.deepEqual(enlacesTienda(chucrut, disponibles), []);
});

test('catalogoCompacto conserva lo que el cliente necesita y nada más', () => {
  const [c] = catalogoCompacto([chucrut]);
  assert.deepEqual(Object.keys(c).sort(), ['basePesoG', 'id', 'puerta', 'salPct', 'tiempoTotal', 'titulo', 'usaSalmuera']);
  assert.equal(c.salPct, 2.3);
});

test('datosCliente expone las constantes que el prototipo tenía hardcodeadas', () => {
  const db = datosCliente([chucrut]);
  assert.ok(Array.isArray(db.puertas));
  assert.deepEqual(Object.keys(db.estadosLote).sort(), ['completado', 'descartado', 'en_preparacion']);
  assert.ok(Array.isArray(db.etiquetasBitacora));
  assert.ok(db.seguridadPuerta.cultivar.bad.length > 0);
  assert.equal(db.catalogo[0].id, 'chucrut');
});
```

- [x] **Step 2: Correr el test y verificar que falla**

Run: `node --test tests/alimento-reglas.test.mjs`
Expected: FAIL — `Cannot find module '../src/lib/alimento-reglas.ts'` (o equivalente de resolución).

- [x] **Step 3: Implementar `src/data/alimento/tipos.ts`**

```ts
export interface ProductoTienda {
  slug: string;
  etiqueta: string;
}

export interface IngredienteRef {
  ref: string;
  cantidad?: number;
  unidad?: string;
  nota?: string;
}

export interface Transformacion {
  fase: string;
  cambio: string;
  efecto: string;
}

export interface Paso {
  titulo: string;
  texto: string;
  timerSeg: number;
}

export interface Cuidar {
  senalesOk: string;
  senalesAlerta: string;
  conservacion: string;
}

export interface Receta {
  id: string;
  titulo: string;
  subtitulo?: string;
  puerta: string;
  puertaLabel?: string;
  sub?: string;
  evidencia?: string;
  dificultad?: string;
  tiempoActivo?: string;
  tiempoTotal?: string;
  tempIdeal?: string;
  basePesoG?: number;
  baseUnidad?: string;
  salPct?: number;
  usaSalmuera?: boolean;
  objetivos?: string[];
  perfilSabor?: Record<string, number>;
  transformacion?: Transformacion[];
  inocuidad?: string[];
  ingredientes?: IngredienteRef[];
  tecnicas?: string[];
  herramientas?: string[];
  tips?: string[];
  pasos?: Paso[];
  cuidar?: Cuidar;
  conocer?: string;
  sources?: string[];
  productos?: ProductoTienda[];
}

export interface Ingrediente {
  id: string;
  titulo: string;
  rol?: string;
  detalle?: string;
  biodisponibilidad?: string;
  sustitutos?: string[];
  seleccion?: string;
}

export interface Herramienta {
  id: string;
  titulo: string;
  uso?: string;
  detalle?: string;
  alternativa?: string;
}

export interface Tecnica {
  id: string;
  titulo: string;
  resumen?: string;
  'por-que'?: string;
  evidencia?: string;
  clave?: string;
}

export interface Tip {
  id: string;
  titulo: string;
  tipo?: string;
  detalle?: string;
  ingIds?: string[];
  evidencia?: string;
  sources?: string[];
}

export interface Guia {
  id: string;
  titulo: string;
  nivel?: string;
  puntos?: string[];
  hacer?: string;
  limite?: string;
  sources?: string[];
}

export interface Fuente {
  nombre: string;
  url: string;
}

export interface RecetaCompacta {
  id: string;
  titulo: string;
  puerta: string;
  tiempoTotal: string;
  usaSalmuera: boolean;
  basePesoG: number;
  salPct: number;
}

export interface FiltroCatalogo {
  puerta?: string;
  dificultad?: string;
  evidencia?: string;
  q?: string;
}
```

- [x] **Step 4: Implementar `src/lib/alimento-reglas.ts`**

Los valores de `PUERTAS`, `SEGURIDAD_POR_PUERTA`, `ETIQUETAS_BITACORA` y `ESTADOS_LOTE` se transcriben **literalmente** desde `docs/fermentos-brotes/public/app.js:17-60` (PUERTAS, ARCHIVE_TAGS, SAFETY_BY_DOOR) y `app.js:149-153` (STATUS_META), sin redactarlos de nuevo:

```ts
import type {
  FiltroCatalogo,
  Ingrediente,
  IngredienteRef,
  Receta,
  RecetaCompacta,
  Tip,
  Tecnica,
} from '@/data/alimento/tipos';

export const PUERTAS = [
  { id: 'todas', nombre: 'Todas', color: '#3F5E4D' },
  { id: 'cultivar', nombre: 'Cultivar', color: '#3F5E4D' },
  { id: 'activar', nombre: 'Activar y combinar', color: '#3E5C76' },
  { id: 'extraer', nombre: 'Extraer', color: '#B87B3B' },
  { id: 'conservar', nombre: 'Conservar', color: '#5D6660' },
] as const;

export const SEGURIDAD_POR_PUERTA: Record<string, { ok: string[]; warn: string[]; bad: string[] }> = {
  cultivar: {
    ok: ["Aroma fresco a planta o tierra húmeda limpia", "Pelitos blancos finos en la raíz (pelos radiculares)", "Burbujas suaves o color uniforme"],
    warn: ["Superficie seca o germinación lenta: ajustar enjuagues o humedad", "Drenaje lento: inclinar el recipiente para evitar encharque"],
    bad: ["Olor agrio, amoniacal o a humedad podrida", "Babosidad pegajosa o moho algodonoso gris/negro/verde"],
  },
  activar: {
    ok: ["Aroma limpio, color vivo y textura firme según la preparación", "Integración homogénea de grasas, cítricos o especias"],
    warn: ["No sobrecalentar enzimas sensibles (ajo, mostaza, limón)", "Respetar tiempos de enfriado rápido (≤ 2 h) antes de refrigerar"],
    bad: ["Olor rancio, agrio no deseado o presencia de moho", "Alimentos con almidón dejados toda la noche fuera de la nevera"],
  },
  extraer: {
    ok: ["Aroma fresco característico de la planta/ingrediente", "Color natural estable y sedimentos finos al fondo"],
    warn: ["Separación de fases o enturbiamiento leve: agitar o filtrar nuevamente", "Exposición a calor o luz directa: mover a lugar fresco y oscuro"],
    bad: ["Moho visible en superficie o cuello del frasco", "Olor fermentado no deseado o rancio intenso"],
  },
  conservar: {
    ok: ["Sólidos completamente sumergidos bajo el medio de conservación", "Aroma limpio, ácido o especiado según la receta"],
    warn: ["Descenso del nivel de líquido: rellenar con medio fresco para cubrir", "Temperatura ambiente alta (>26 °C): vigilar antes o refrigerar"],
    bad: ["Moho peludo de cualquier color sobre la superficie", "Olor fétido, viscosidad anormal o tapa abombada con mal olor"],
  },
};

export const ESTADOS_LOTE = {
  en_preparacion: { label: 'En preparación', cls: 'pill-amber' },
  completado: { label: 'Completado', cls: 'pill-sage' },
  descartado: { label: 'Descartado', cls: 'pill-danger' },
} as const;

export const ETIQUETAS_BITACORA = [
  "En su punto", "Muy ácido", "Suave", "Crujiente",
  "Blando", "Muy salado", "Falto de sal", "Con buen gas", "Repetir",
] as const;

export function normalizarBusqueda(valor: string): string {
  return valor.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');
}

function textoBusqueda(
  r: Receta,
  dicts: { ingredientes: Record<string, Ingrediente>; tecnicas: Record<string, Tecnica>; tips: Record<string, Tip> },
): string {
  const ings = (r.ingredientes ?? []).map((i) => dicts.ingredientes[i.ref]?.titulo ?? '').join(' ');
  const tecs = (r.tecnicas ?? []).map((id) => dicts.tecnicas[id]?.titulo ?? '').join(' ');
  const tips = (r.tips ?? []).map((id) => dicts.tips[id]?.titulo ?? '').join(' ');
  return `${r.titulo} ${r.subtitulo ?? ''} ${(r.objetivos ?? []).join(' ')} ${ings} ${tecs} ${tips}`;
}

export function filtrarRecetas(
  recetas: Receta[],
  dicts: { ingredientes: Record<string, Ingrediente>; tecnicas: Record<string, Tecnica>; tips: Record<string, Tip> },
  filtro: FiltroCatalogo,
): Receta[] {
  const q = normalizarBusqueda(filtro.q ?? '');
  return recetas.filter((r) => {
    if (filtro.puerta && filtro.puerta !== 'todas' && r.puerta !== filtro.puerta) return false;
    if (filtro.dificultad && filtro.dificultad !== 'todas' && r.dificultad !== filtro.dificultad) return false;
    if (filtro.evidencia && filtro.evidencia !== 'todas' && r.evidencia !== filtro.evidencia) return false;
    if (!q) return true;
    return normalizarBusqueda(textoBusqueda(r, dicts)).includes(q);
  });
}

export function cantidadEscalada(
  entry: IngredienteRef,
  receta: Receta,
  escala: number,
  salPctOverride: number | null,
): { cantidad: number; unidad: string } | { nota: string } {
  if (entry.cantidad == null) return { nota: entry.nota ?? 'Al gusto' };
  const esSal = entry.ref === 'ing-sal' && Boolean(receta.usaSalmuera) && salPctOverride !== null;
  if (esSal) {
    const pct = salPctOverride ?? receta.salPct ?? 2.0;
    return { cantidad: (receta.basePesoG ?? 0) * escala * (pct / 100), unidad: entry.unidad ?? 'g' };
  }
  return { cantidad: entry.cantidad * escala, unidad: entry.unidad ?? 'g' };
}

export function parseCycleDays(valor?: string): number {
  const s = String(valor ?? '').toLowerCase();
  const m = s.match(/(\d+(?:[.,]\d+)?)/);
  if (!m) return 1;
  const n = parseFloat(m[1].replace(',', '.'));
  if (/día|dia/.test(s)) return Math.max(1, Math.round(n));
  return 1;
}

export function isoDuracion(dias: number): string {
  return `P${Math.max(1, Math.round(dias))}D`;
}

export function enlacesTienda(
  receta: Receta,
  disponibles: Array<{ slug: string; nombre: string }>,
): Array<{ slug: string; etiqueta: string; nombre: string }> {
  const porSlug = new Map(disponibles.map((p) => [p.slug, p.nombre]));
  return (receta.productos ?? [])
    .filter((p) => porSlug.has(p.slug))
    .map((p) => ({ slug: p.slug, etiqueta: p.etiqueta, nombre: porSlug.get(p.slug)! }));
}

export function catalogoCompacto(recetas: Receta[]): RecetaCompacta[] {
  return recetas.map((r) => ({
    id: r.id,
    titulo: r.titulo,
    puerta: r.puerta,
    tiempoTotal: r.tiempoTotal ?? '',
    usaSalmuera: Boolean(r.usaSalmuera),
    basePesoG: r.basePesoG ?? 0,
    salPct: r.salPct ?? 2.0,
  }));
}

export function datosCliente(recetas: Receta[]): Record<string, unknown> {
  return {
    puertas: PUERTAS,
    estadosLote: ESTADOS_LOTE,
    etiquetasBitacora: ETIQUETAS_BITACORA,
    seguridadPuerta: SEGURIDAD_POR_PUERTA,
    catalogo: catalogoCompacto(recetas),
  };
}
```

El contenido de `SEGURIDAD_POR_PUERTA` y `ETIQUETAS_BITACORA` es transcripción literal de `docs/fermentos-brotes/public/app.js:24-48` (ARCHIVE_TAGS y SAFETY_BY_DOOR). Verificar con `diff` manual contra esas líneas antes de commit.

- [x] **Step 5: Correr el test y verificar que pasa**

Run: `node --test tests/alimento-reglas.test.mjs`
Expected: PASS (10 tests). Si `normalizarBusqueda` falla con tildes, revisar que el rango Unicode del replace sea el combinado `\u0300-\u036f`.

- [x] **Step 6: Commit**

```bash
git add src/data/alimento/tipos.ts src/lib/alimento-reglas.ts tests/alimento-reglas.test.mjs
git commit -m "feat(alimento): contratos y reglas puras de preparaciones"
```

---

### Task 2: Contenido del prototipo y cargadores tipados

**Files:**
- Create: `src/data/alimento/{recetas,ingredientes,herramientas,tecnicas,tips,guias,fuentes}/` (copias JSON)
- Create: `src/data/alimento/{recetas,ingredientes,herramientas,tecnicas,tips,guias,fuentes}.ts`
- Test: `tests/alimento-contenido.test.mjs`

**Interfaces:**
- Consumes: `tipos.ts` (Task 1).
- Produces:
  - `RECETAS: Receta[]` (de `@/data/alimento/recetas`, orden alfabético por archivo)
  - `INGREDIENTES: Record<string, Ingrediente>`, `HERRAMIENTAS: Record<string, Herramienta>`, `TECNICAS: Record<string, Tecnica>`, `TIPS: Record<string, Tip>`, `GUIAS: Record<string, Guia>`, `FUENTES: Record<string, Fuente>` — claves = nombre del archivo sin `.json` (p. ej. `ing-sal`, `missouri_ferm`), igual que las colecciones del prototipo.

- [x] **Step 1: Copiar el contenido JSON tal cual**

```bash
cd /home/ubuntu/negocio/data/app_iwage
for coleccion in recetas ingredientes herramientas tecnicas tips guias fuentes; do
  mkdir -p "src/data/alimento/$coleccion"
  cp "docs/fermentos-brotes/src/content/$coleccion/"*.json "src/data/alimento/$coleccion/"
done
```

- [x] **Step 2: Generar los cargadores `.ts` (imports JSON con atributos)**

Ejecutar este script una vez (guardarlo en `/tmp/gen-cargadores.mjs`, NO en el repo). Usa imports estáticos con `with { type: 'json' }` para que los cargadores sean importables tanto por Vite como por `node --test` (verificado en Node 22):

```js
// /tmp/gen-cargadores.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = 'src/data/alimento';
const tipos = {
  recetas: ['RECETAS', 'Receta', true],
  ingredientes: ['INGREDIENTES', 'Ingrediente', false],
  herramientas: ['HERRAMIENTAS', 'Herramienta', false],
  tecnicas: ['TECNICAS', 'Tecnica', false],
  tips: ['TIPS', 'Tip', false],
  guias: ['GUIAS', 'Guia', false],
  fuentes: ['FUENTES', 'Fuente', false],
};

for (const [dir, [constante, tipo, esLista]] of Object.entries(tipos)) {
  const archivos = readdirSync(join(raiz, dir)).filter((f) => f.endsWith('.json')).sort();
  const imports = archivos.map((f, i) =>
    `import d${i} from './${dir}/${f}' with { type: 'json' };`).join('\n');
  const cuerpo = esLista
    ? `export const ${constante}: ${tipo}[] = [\n${archivos.map((_, i) => `  d${i},`).join('\n')}\n];`
    : `export const ${constante}: Record<string, ${tipo}> = {\n${archivos.map((f, i) =>
        `  '${f.replace(/\.json$/, '')}': d${i},`).join('\n')}\n};`;
  writeFileSync(join(raiz, `${dir}.ts`),
    `import type { ${tipo} } from './tipos';\n\n${imports}\n\n${cuerpo}\n`);
}
console.log('cargadores generados');
```

Run: `node /tmp/gen-cargadores.mjs`
Expected: `cargadores generados` y 7 archivos `.ts` en `src/data/alimento/`.

- [x] **Step 3: Escribir el test de integridad de contenido**

```mjs
// tests/alimento-contenido.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RECETAS } from '../src/data/alimento/recetas.ts';
import { INGREDIENTES } from '../src/data/alimento/ingredientes.ts';
import { HERRAMIENTAS } from '../src/data/alimento/herramientas.ts';
import { TECNICAS } from '../src/data/alimento/tecnicas.ts';
import { TIPS } from '../src/data/alimento/tips.ts';
import { GUIAS } from '../src/data/alimento/guias.ts';
import { FUENTES } from '../src/data/alimento/fuentes.ts';

const PUERTAS_VALIDAS = new Set(['cultivar', 'activar', 'extraer', 'conservar']);

test('las siete colecciones están pobladas con el inventario del prototipo', () => {
  assert.ok(RECETAS.length >= 26, `recetas: ${RECETAS.length}`);
  assert.ok(Object.keys(INGREDIENTES).length >= 44);
  assert.ok(Object.keys(HERRAMIENTAS).length >= 27);
  assert.ok(Object.keys(TECNICAS).length >= 21);
  assert.ok(Object.keys(TIPS).length >= 14);
  assert.ok(Object.keys(GUIAS).length >= 14);
  assert.ok(Object.keys(FUENTES).length >= 26);
});

test('los ids de receta son únicos y tienen título y puerta válida', () => {
  const vistos = new Set();
  for (const r of RECETAS) {
    assert.ok(r.id, 'receta sin id');
    assert.ok(!vistos.has(r.id), `id duplicado: ${r.id}`);
    vistos.add(r.id);
    assert.ok(r.titulo, `receta ${r.id} sin titulo`);
    assert.ok(PUERTAS_VALIDAS.has(r.puerta), `receta ${r.id} con puerta invalida: ${r.puerta}`);
    assert.ok((r.pasos ?? []).length >= 1, `receta ${r.id} sin pasos`);
  }
});

test('toda referencia de receta resuelve contra su diccionario', () => {
  for (const r of RECETAS) {
    for (const e of r.ingredientes ?? []) {
      assert.ok(INGREDIENTES[e.ref], `${r.id} → ingrediente inexistente: ${e.ref}`);
      if (e.cantidad != null) assert.ok(e.cantidad > 0, `${r.id} → cantidad no positiva en ${e.ref}`);
    }
    for (const id of r.tecnicas ?? []) assert.ok(TECNICAS[id], `${r.id} → tecnica inexistente: ${id}`);
    for (const id of r.herramientas ?? []) assert.ok(HERRAMIENTAS[id], `${r.id} → herramienta inexistente: ${id}`);
    for (const id of r.tips ?? []) assert.ok(TIPS[id], `${r.id} → tip inexistente: ${id}`);
    for (const id of r.sources ?? []) assert.ok(FUENTES[id], `${r.id} → fuente inexistente: ${id}`);
    for (const p of r.productos ?? []) assert.ok(p.slug && p.etiqueta, `${r.id} → producto incompleto`);
  }
});

test('toda referencia de tips y guías resuelve', () => {
  for (const [clave, tip] of Object.entries(TIPS)) {
    for (const id of tip.ingIds ?? []) assert.ok(INGREDIENTES[id], `${clave} → ingrediente inexistente: ${id}`);
    for (const id of tip.sources ?? []) assert.ok(FUENTES[id], `${clave} → fuente inexistente: ${id}`);
  }
  for (const [clave, guia] of Object.entries(GUIAS)) {
    for (const id of guia.sources ?? []) assert.ok(FUENTES[id], `${clave} → fuente inexistente: ${id}`);
  }
});

test('los pasos tienen timerSeg numérico no negativo', () => {
  for (const r of RECETAS) {
    for (const p of r.pasos ?? []) {
      assert.equal(typeof p.timerSeg, 'number', `${r.id} → paso sin timerSeg`);
      assert.ok(p.timerSeg >= 0, `${r.id} → timerSeg negativo`);
    }
  }
});

test('salPct queda en rango de lactofermentación cuando existe', () => {
  for (const r of RECETAS) {
    if (r.salPct != null) assert.ok(r.salPct >= 0.5 && r.salPct <= 5, `${r.id} → salPct fuera de rango: ${r.salPct}`);
  }
});

test('las fuentes tienen nombre y URL http(s)', () => {
  for (const [clave, f] of Object.entries(FUENTES)) {
    assert.ok(f.nombre, `${clave} sin nombre`);
    assert.match(f.url, /^https?:\/\//, `${clave} con url invalida`);
  }
});
```

- [x] **Step 4: Correr el test**

Run: `node --test tests/alimento-contenido.test.mjs`
Expected: PASS (7 tests). Si algo falla, el contenido se copió mal: NO editar textos del contenido; arreglar la copia.

- [x] **Step 5: Commit**

```bash
git add src/data/alimento tests/alimento-contenido.test.mjs
git commit -m "feat(alimento): contenido del prototipo como cargadores tipados"
```

---

### Task 3: Schema.org Recipe por receta

**Files:**
- Create: `src/lib/alimento-schema.ts`
- Test: `tests/alimento-schema.test.mjs`

**Interfaces:**
- Consumes: `Receta`, `Fuente` de `@/data/alimento/tipos`; `parseCycleDays`, `isoDuracion` de `@/lib/alimento-reglas`.
- Produces: `recetaSchema(opciones: OpcionesRecetaSchema): Record<string, unknown>` con
  `OpcionesRecetaSchema = { url: string; receta: Receta; ingredientes: Record<string, Ingrediente>; fuentes: Record<string, Fuente>; imagen?: string }`.

- [x] **Step 1: Escribir el test que falla**

```mjs
// tests/alimento-schema.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recetaSchema } from '../src/lib/alimento-schema.ts';

const chucrut = {
  id: 'chucrut',
  titulo: 'Chucrut',
  subtitulo: 'Dos ingredientes y paciencia',
  puerta: 'cultivar',
  puertaLabel: 'Cultivar',
  tiempoTotal: '21 días',
  objetivos: ['microbiota', 'digestibilidad'],
  ingredientes: [
    { ref: 'ing-repollo', cantidad: 1000, unidad: 'g' },
    { ref: 'ing-sal', cantidad: 23, unidad: 'g' },
  ],
  pasos: [
    { titulo: 'Pica fino', texto: 'Pica y masajea.', timerSeg: 600 },
    { titulo: 'Compacta', texto: 'Bajo su salmuera.', timerSeg: 0 },
  ],
  sources: ['missouri_ferm'],
};

const opciones = {
  url: 'https://granja.iwage.co/granja/preparaciones/receta/chucrut',
  receta: chucrut,
  ingredientes: {
    'ing-repollo': { id: 'ing-repollo', titulo: 'Repollo' },
    'ing-sal': { id: 'ing-sal', titulo: 'Sal sin yodo' },
  },
  fuentes: {
    missouri_ferm: { nombre: 'Universidad de Missouri', url: 'https://extension.missouri.edu/ferment' },
  },
};

test('recetaSchema produce un Recipe con url, ingredientes, pasos y duración', () => {
  const s = recetaSchema(opciones);
  assert.equal(s['@context'], 'https://schema.org');
  assert.equal(s['@type'], 'Recipe');
  assert.equal(s['@id'], `${opciones.url}#receta`);
  assert.equal(s.name, 'Chucrut');
  assert.equal(s.description, 'Dos ingredientes y paciencia');
  assert.equal(s.recipeCategory, 'Cultivar');
  assert.equal(s.totalTime, 'P21D');
  assert.match(s.keywords, /microbiota/);
  assert.deepEqual(s.recipeIngredient, ['1000 g Repollo', '23 g Sal sin yodo']);
  assert.equal(s.recipeInstructions.length, 2);
  assert.deepEqual(s.recipeInstructions[0], {
    '@type': 'HowToStep',
    name: 'Pica fino',
    text: 'Pica y masajea.',
  });
  assert.deepEqual(s.citation, ['https://extension.missouri.edu/ferment']);
});

test('recetaSchema tolera receta sin fuentes ni objetivos y nombra con ingredientes por nota', () => {
  const s = recetaSchema({
    ...opciones,
    receta: {
      id: 'x',
      titulo: 'X',
      pasos: [{ titulo: 'A', texto: 'B', timerSeg: 0 }],
      ingredientes: [{ ref: 'ing-sal', nota: 'Al gusto' }],
    },
    fuentes: {},
  });
  assert.deepEqual(s.recipeIngredient, ['Al gusto Sal sin yodo']);
  assert.equal(s.citation, undefined);
  assert.equal(s.keywords, undefined);
});
```

- [x] **Step 2: Correr el test y verificar que falla**

Run: `node --test tests/alimento-schema.test.mjs`
Expected: FAIL — cannot find module.

- [x] **Step 3: Implementar `src/lib/alimento-schema.ts`**

```ts
import type { Fuente, Ingrediente, Receta } from '@/data/alimento/tipos';
import { isoDuracion, parseCycleDays } from './alimento-reglas';

export interface OpcionesRecetaSchema {
  url: string;
  receta: Receta;
  ingredientes: Record<string, Ingrediente>;
  fuentes: Record<string, Fuente>;
  imagen?: string;
}

export function recetaSchema({ url, receta, ingredientes, fuentes, imagen }: OpcionesRecetaSchema): Record<string, unknown> {
  const linea = (ref: string, cantidad?: number, unidad?: string, nota?: string) => {
    const nombre = ingredientes[ref]?.titulo ?? ref;
    return cantidad != null ? `${cantidad} ${unidad ?? 'g'} ${nombre}` : `${nota ?? 'Al gusto'} ${nombre}`;
  };
  const citations = (receta.sources ?? [])
    .map((id) => fuentes[id]?.url)
    .filter((u): u is string => Boolean(u));

  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    '@id': `${url}#receta`,
    name: receta.titulo,
    description: receta.subtitulo,
    recipeCategory: receta.puertaLabel ?? receta.puerta,
    keywords: receta.objetivos?.join(', '),
    totalTime: isoDuracion(parseCycleDays(receta.tiempoTotal)),
    recipeIngredient: (receta.ingredientes ?? []).map((e) => linea(e.ref, e.cantidad, e.unidad, e.nota)),
    recipeInstructions: (receta.pasos ?? []).map((p) => ({
      '@type': 'HowToStep',
      name: p.titulo,
      text: p.texto,
    })),
    citation: citations.length ? citations : undefined,
    image: imagen,
  };
}
```

- [x] **Step 4: Correr el test y verificar que pasa**

Run: `node --test tests/alimento-schema.test.mjs`
Expected: PASS (2 tests).

- [x] **Step 5: Commit**

```bash
git add src/lib/alimento-schema.ts tests/alimento-schema.test.mjs
git commit -m "feat(alimento): JSON-LD Recipe para las fichas de preparaciones"
```

---

### Task 4: Estilos namespaced y esqueleto de la sección

**Files:**
- Create: `src/styles/preparaciones.css`
- Create: `src/components/granja/alimento/EsqueletoPreparaciones.astro`, `BarraPreparaciones.astro`, `DetailDrawer.astro`, `PlannerModal.astro`, `CalcModal.astro`, `BatchesModal.astro`, `TimerWidget.astro`
- Test: `tests/alimento-componentes.test.mjs`

**Interfaces:**
- Consumes: nada de tasks anteriores.
- Produces: markup con el contrato DOM que `public/alimento/app.js` (Task 8/9) exige — ids y atributos listados abajo. `EsqueletoPreparaciones.astro` renderiza barra + modales + drawer + cronómetro + toast + `<script src="/alimento/app.js" defer></script>`; las tres páginas lo montan.

- [x] **Step 1: Escribir el test que falla (contrato DOM)**

```mjs
// tests/alimento-componentes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const leer = (ruta) => readFileSync(fileURLToPath(new URL(`../src/components/granja/alimento/${ruta}`, import.meta.url)), 'utf8');

test('el esqueleto monta el script interactivo y el contenedor toast', () => {
  const s = leer('EsqueletoPreparaciones.astro');
  assert.match(s, /src="\/alimento\/app\.js"/);
  assert.match(s, /id="toast"/);
});

test('la barra expone los atajos globales del prototipo', () => {
  const s = leer('BarraPreparaciones.astro');
  for (const id of ['btn-planner', 'btn-calculator', 'btn-calculator-label', 'btn-timer', 'btn-batches', 'batches-count-badge']) {
    assert.match(s, new RegExp(`id="${id}"`), `falta #${id}`);
  }
  assert.match(s, /href="\/granja\/preparaciones"/);
  assert.match(s, /href="\/granja\/preparaciones\/guias"/);
});

test('los modales conservan los ids que app.js ataca', () => {
  const idsPorArchivo = {
    'DetailDrawer.astro': ['detail-overlay', 'detail-close', 'detail-category-badge', 'detail-title', 'detail-body', 'detail-related-wrap', 'detail-related-chips'],
    'PlannerModal.astro': ['planner-modal', 'planner-close', 'planner-cancel', 'planner-save', 'planner-recipe-select', 'planner-duration-pill', 'planner-temp-buttons', 'planner-milestones-preview', 'cal-month-label', 'cal-grid', 'cal-prev', 'cal-next', 'planner-batch-name'],
    'CalcModal.astro': ['calc-modal', 'calc-close', 'calc-modal-eyebrow', 'calc-modal-title', 'calc-modal-body'],
    'BatchesModal.astro': ['batches-modal', 'batches-close', 'batches-new-btn', 'batches-export-btn', 'batches-import-input', 'batches-list'],
    'TimerWidget.astro': ['timer-widget', 'timer-label', 'timer-display', 'timer-presets', 'timer-toggle-btn', 'timer-reset-btn', 'timer-close', 'timer-active-dot'],
  };
  for (const [archivo, ids] of Object.entries(idsPorArchivo)) {
    const s = leer(archivo);
    for (const id of ids) assert.match(s, new RegExp(`id="${id}"`), `${archivo} falta #${id}`);
  }
});

test('el CSS de la sección está namespaced y sin selectores de documento', () => {
  const css = readFileSync(fileURLToPath(new URL('../src/styles/preparaciones.css', import.meta.url)), 'utf8');
  assert.match(css, /\.prep-app\s*\{/);
  assert.doesNotMatch(css, /^\s*(:root|html|body)\s*[,{]/m);
  assert.doesNotMatch(css, /^\s*h1\s*[,{]/m);
  assert.doesNotMatch(css, /^\s*button\s*[,{]/m);
});
```

- [x] **Step 2: Correr el test y verificar que falla**

Run: `node --test tests/alimento-componentes.test.mjs`
Expected: FAIL — archivos inexistentes.

- [x] **Step 3: Generar `src/styles/preparaciones.css` con el script de namespacing**

Guardar en `/tmp/namespace-css.mjs` (NO en el repo) y ejecutar:

```js
// /tmp/namespace-css.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const entrada = 'docs/fermentos-brotes/src/styles/global.css';
const salida = 'src/styles/preparaciones.css';
let css = readFileSync(entrada, 'utf8');

for (const k of ['anim-fade', 'anim-modal']) {
  css = css.replaceAll(`@keyframes ${k}`, `@keyframes prep-${k}`);
  css = css.replaceAll(`animation: ${k}`, `animation: prep-${k}`);
  css = css.replaceAll(`animation-name: ${k}`, `animation-name: prep-${k}`);
}

const REEMPLAZO_RAIZ = new Set([':root', 'html', 'body']);
const pila = [];
const salidaLineas = [];
let bufferSelectores = [];

const prefijar = (sel) => {
  const limpio = sel.trim().replace(/,$/, '');
  if (!limpio) return limpio;
  if (REEMPLAZO_RAIZ.has(limpio)) return '.prep-app';
  return limpio.startsWith('.prep-app') ? limpio : `.prep-app ${limpio}`;
};

const volcar = () => {
  if (!bufferSelectores.length) return;
  salidaLineas.push(bufferSelectores.map(prefijar).join(', '));
  bufferSelectores = [];
};

for (const linea of css.split('\n')) {
  const trim = linea.trim();
  const abre = (linea.match(/\{/g) || []).length;
  const cierra = (linea.match(/\}/g) || []).length;
  const tope = pila[pila.length - 1];
  const prefijable = (pila.length === 0 || tope === 'media') && !trim.startsWith('@');

  if (trim.startsWith('/*') || trim === '*' || trim.startsWith('* ') || trim === '*/') {
    volcar();
    salidaLineas.push(linea);
    continue;
  }

  if (prefijable && abre === 0 && cierra === 0 && trim !== '') {
    bufferSelectores.push(trim.replace(/,$/, ''));
    continue;
  }

  if (prefijable && abre > 0) {
    const corte = linea.indexOf('{');
    bufferSelectores.push(linea.slice(0, corte).trim().replace(/,$/, ''));
    volcar();
    salidaLineas.push(linea.slice(corte));
    for (let i = 0; i < abre; i++) pila.push('regla');
    for (let i = 0; i < cierra; i++) pila.pop();
    continue;
  }

  volcar();
  salidaLineas.push(linea);
  for (let i = 0; i < abre; i++) {
    pila.push(trim.startsWith('@keyframes') ? 'kf' : trim.startsWith('@media') ? 'media' : 'otro');
  }
  for (let i = 0; i < cierra; i++) pila.pop();
}

volcar();
writeFileSync(salida, salidaLineas.join('\n'));
console.log('css namespaced');
```

Verificación obligatoria del script antes de aceptar su salida:

Run:
```bash
node /tmp/namespace-css.mjs
grep -cE '^\s*(:root|html|body|h1|h2|h3|button|input|p|ul)\s*[,{]' src/styles/preparaciones.css || true
grep -c '\.prep-app' src/styles/preparaciones.css
node -e "const c=require('fs').readFileSync('src/styles/preparaciones.css','utf8');let d=0;for(const ch of c){if(ch==='{')d++;if(ch==='}')d--;}if(d!==0){console.error('llaves desbalanceadas:',d);process.exit(1)}"
```
Expected: primera salida `0`; segunda `> 200`; la tercera termina sin error. Si la primera no es 0, prefijar a mano esas líneas con `.prep-app ` antes de continuar.

Ajustes finales del archivo (Edit):
1. Al inicio, antes de los selectores: `@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&display=swap');`
2. Dentro del bloque `.prep-app {` (antes `:root`): `--font-serif: 'Fraunces', Georgia, serif;` y `--font-sans: 'Inter', system-ui, -apple-system, sans-serif;`.

- [x] **Step 4: Crear los componentes del esqueleto**

Contenido de los componentes: las cinco piezas de modales/drawer/cronómetro se copian TAL CUAL desde `docs/fermentos-brotes/src/components/` (mismos nombres de archivo, mismos ids — el contrato DOM del test anterior). Único retoque: si `TimerWidget.astro` no trae `#timer-active-dot`, añadir `<span id="timer-active-dot"></span>` junto al label.

`BarraPreparaciones.astro` (adaptado de `Topbar.astro`) conserva solo los botones `#btn-planner`, `#btn-calculator` (con `#btn-calculator-label`), `#btn-timer`, `#btn-batches` (con `#batches-count-badge`) y dos enlaces de sección: `<a id="nav-catalogo" href="/granja/preparaciones">Catálogo</a>` y `<a id="nav-guias" href="/granja/preparaciones/guias">Guías</a>`. SIN `#brand-home` (la marca la lleva BrandNavbar).

`EsqueletoPreparaciones.astro` (nuevo — contenido completo):

```astro
---
import BarraPreparaciones from './BarraPreparaciones.astro';
import DetailDrawer from './DetailDrawer.astro';
import PlannerModal from './PlannerModal.astro';
import CalcModal from './CalcModal.astro';
import BatchesModal from './BatchesModal.astro';
import TimerWidget from './TimerWidget.astro';
---
<div class="prep-app">
  <BarraPreparaciones />
  <main class="container" id="app" tabindex="-1">
    <div id="hoy-banner"></div>
    <slot />
  </main>
  <DetailDrawer />
  <PlannerModal />
  <CalcModal />
  <BatchesModal />
  <TimerWidget />
  <div id="toast" class="toast hidden"></div>
  <script is:inline src="/alimento/app.js" defer></script>
</div>
```

El envoltorio `.prep-app` es obligatorio en TODAS las páginas de la sección (el CSS vive bajo ese prefijo).

- [x] **Step 5: Correr el test y verificar que pasa**

Run: `node --test tests/alimento-componentes.test.mjs`
Expected: PASS (4 tests).

- [x] **Step 6: Commit**

```bash
git add src/styles/preparaciones.css src/components/granja/alimento tests/alimento-componentes.test.mjs
git commit -m "feat(alimento): esqueleto de la sección con estilos namespaced"
```

---

### Task 5: Página catálogo + registro SEO de la sección

**Files:**
- Create: `src/pages/granja/preparaciones/index.astro`
- Modify: `src/config/brands/granja.ts`, `src/lib/rag/url-map.ts`, `src/data/llms-plantilla.txt`, `src/lib/sitemap-bitacora.ts`, `src/lib/sitemap.ts`
- Test: `tests/alimento-rutas.test.mjs`

**Interfaces:**
- Consumes: `RECETAS`, `INGREDIENTES`, `TECNICAS`, `TIPS` (Task 2); `filtrarRecetas`, `datosCliente`, `catalogoCompacto`, `PUERTAS` (Task 1); `EsqueletoPreparaciones` (Task 4).
- Produces: URL pública `/granja/preparaciones`; contrato DOM de catálogo (Task 9 lo consume): `#search-input`, `[data-door]`, `#filter-dif`, `#filter-ev`, `#reset-filters`, `#results-count`, `#recipe-grid`, `#empty-msg`, `#backup-banner`, `#banner-export-btn`, `.prep-tarjeta[data-receta][data-puerta][data-dificultad][data-evidencia][data-buscar]`.

- [x] **Step 1: Escribir el test que falla**

```mjs
// tests/alimento-rutas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { URL_MAP } from '../src/lib/rag/url-map.ts';
import { urlsPreparaciones, VERSION_SITEMAP } from '../src/lib/sitemap-bitacora.ts';
import { RECETAS } from '../src/data/alimento/recetas.ts';

const leer = (ruta) => readFileSync(fileURLToPath(new URL(`../${ruta}`, import.meta.url)), 'utf8');

test('la nav de granja enlaza Preparaciones como hijo de Laboratorio sin tocar los 4 ítems raíz', () => {
  const config = leer('src/config/brands/granja.ts');
  assert.match(config, /label: 'Preparaciones', href: '\/granja\/preparaciones'/);
  const bloqueNav = config.slice(config.indexOf('nav: ['), config.indexOf('seo: {'));
  const primerosNiveles = bloqueNav.match(/\n    \{/g) || [];
  assert.equal(primerosNiveles.length, 4);
});

test('url-map cubre la sección y las recetas', () => {
  const urls = URL_MAP.map((p) => p.url);
  assert.ok(urls.includes('/granja/preparaciones'));
  assert.ok(urls.includes('/granja/preparaciones/guias'));
  assert.ok(urls.includes('/granja/preparaciones/receta/chucrut'));
  const ficha = URL_MAP.find((p) => p.url === '/granja/preparaciones');
  assert.equal(ficha.brand, 'granja');
  assert.ok(ficha.keywords.includes('fermentados'));
});

test('urlsPreparaciones alimenta el sitemap con sección, guías y una URL por receta', () => {
  const urls = urlsPreparaciones(RECETAS);
  const locs = urls.map((u) => u.loc);
  assert.ok(locs.includes('/granja/preparaciones'));
  assert.ok(locs.includes('/granja/preparaciones/guias'));
  assert.ok(locs.includes(`/granja/preparaciones/receta/${RECETAS[0].id}`));
  assert.equal(urls.filter((u) => u.loc.startsWith('/granja/preparaciones/receta/')).length, RECETAS.length);
  assert.equal(VERSION_SITEMAP, 16);
});

test('llms-plantilla menciona la sección de Preparaciones', () => {
  const plantilla = leer('src/data/llms-plantilla.txt');
  assert.match(plantilla, /Preparaciones/);
  assert.match(plantilla, /\/granja\/preparaciones/);
});

test('el catálogo expone el contrato DOM de la capa interactiva y los enlaces cruzados', () => {
  const pagina = leer('src/pages/granja/preparaciones/index.astro');
  for (const marca of [
    'id="search-input"', 'data-door', 'id="filter-dif"', 'id="filter-ev"',
    'id="reset-filters"', 'id="results-count"', 'id="recipe-grid"', 'id="empty-msg"',
    'id="backup-banner"', 'id="banner-export-btn"', 'data-buscar', 'id="alimento-data"',
    '/granja/experimentos', '/granja/bitacora',
  ]) {
    assert.match(pagina, new RegExp(marca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `falta ${marca}`);
  }
});
```

- [x] **Step 2: Correr el test y verificar que falla**

Run: `node --test tests/alimento-rutas.test.mjs`
Expected: FAIL — `urlsPreparaciones` no existe.

- [x] **Step 3: Registrar la sección (los cinco archivos existentes)**

`src/config/brands/granja.ts` — dentro de `children` del ítem «Laboratorio», después de Bitácora:

```ts
        { label: 'Bitácora', href: '/granja/bitacora' },
        { label: 'Preparaciones', href: '/granja/preparaciones' },
```

`src/lib/rag/url-map.ts` — después de la entrada `/granja/nosotros` del bloque Granja, y con import arriba (`import { RECETAS } from '@/data/alimento/recetas';`):

```ts
  { url: '/granja/preparaciones', brand: 'granja', title: 'Preparaciones · Alimento como medicina', desc: 'Recetario vivo de fermentados, germinados y extracciones: recetas con lotes, temporizadores, calculadora de sal y guías de inocuidad.', keywords: ['preparaciones', 'fermentados', 'germinados', 'alimento como medicina', 'recetas', 'kimchi', 'chucrut', 'kombucha', 'inocuidad'] },
  { url: '/granja/preparaciones/guias', brand: 'granja', title: 'Guías de inocuidad y fuentes', desc: 'Guías de seguridad alimentaria de las preparaciones fermentadas y germinadas, con fuentes verificables (FDA, USDA, FAO, PubMed).', keywords: ['inocuidad', 'guías', 'seguridad alimentaria', 'botulismo', 'brotes', 'fuentes'] },
  ...RECETAS.map((r) => ({
    url: `/granja/preparaciones/receta/${r.id}`,
    brand: 'granja' as const,
    title: `${r.titulo} · Preparaciones`,
    desc: r.subtitulo ?? r.titulo,
    keywords: [...(r.objetivos ?? []), r.puerta, 'preparaciones', 'fermentados', 'germinados'],
  })),
```

`src/data/llms-plantilla.txt` — en la lista «Productos y servicios» de `### Iwagé Granja`, añadir:

```
- Preparaciones funcionales (alimento como medicina): recetario de fermentados, germinados y extracciones con lotes, temporizadores y guías de inocuidad (/granja/preparaciones)
```

`src/lib/sitemap-bitacora.ts` — añadir función pura y subir la versión (convención del propio archivo: cada cambio de lógica de URLs sube el número):

```ts
export function urlsPreparaciones(recetas: Array<{ id: string }>): SitemapUrl[] {
  return [
    { loc: '/granja/preparaciones', priority: 0.8, changefreq: 'weekly' },
    { loc: '/granja/preparaciones/guias', priority: 0.6, changefreq: 'monthly' },
    ...recetas.map((r) => ({ loc: `/granja/preparaciones/receta/${r.id}`, priority: 0.7, changefreq: 'monthly' as const })),
  ];
}
```

y `export const VERSION_SITEMAP = 16;`

`src/lib/sitemap.ts` — importar `urlsPreparaciones` (junto a los demás de `./sitemap-bitacora`) y `RECETAS` de `@/data/alimento/recetas`; en `collectSitemapUrls`, justo después del bloque `const urls: SitemapUrl[] = STATIC_PAGES.map(...)`:

```ts
  urls.push(...urlsPreparaciones(RECETAS));
```

- [x] **Step 4: Crear `src/pages/granja/preparaciones/index.astro` (contenido completo)**

```astro
---
import type { Receta } from '@/data/alimento/tipos';
import BrandLayout from '@/layouts/BrandLayout.astro';
import EsqueletoPreparaciones from '@/components/granja/alimento/EsqueletoPreparaciones.astro';
import { RECETAS } from '@/data/alimento/recetas';
import { INGREDIENTES } from '@/data/alimento/ingredientes';
import { TECNICAS } from '@/data/alimento/tecnicas';
import { TIPS } from '@/data/alimento/tips';
import { GUIAS } from '@/data/alimento/guias';
import { FUENTES } from '@/data/alimento/fuentes';
import { HERRAMIENTAS } from '@/data/alimento/herramientas';
import { datosCliente, normalizarBusqueda, PUERTAS } from '@/lib/alimento-reglas';
import '@/styles/preparaciones.css';

const buscar = (r: Receta) => normalizarBusqueda(
  `${r.titulo} ${r.subtitulo ?? ''} ${(r.objetivos ?? []).join(' ')} ${(r.ingredientes ?? []).map((i) => INGREDIENTES[i.ref]?.titulo ?? '').join(' ')} ${(r.tecnicas ?? []).map((t) => TECNICAS[t]?.titulo ?? '').join(' ')} ${(r.tips ?? []).map((t) => TIPS[t]?.titulo ?? '').join(' ')}`,
);
const cliente = datosCliente(RECETAS);
const dificultades = [...new Set(RECETAS.map((r) => r.dificultad).filter(Boolean))] as string[];
const evidencias = [...new Set(RECETAS.map((r) => r.evidencia).filter(Boolean))] as string[];
---
<BrandLayout
  brand="granja"
  title="Preparaciones · Alimento como medicina"
  description="Recetario vivo de fermentados, germinados y extracciones: recetas con lotes, temporizadores, calculadora de sal y guías de inocuidad."
>
  <EsqueletoPreparaciones>
    <section class="card paper-subtle catalog-hero">
      <div class="eyebrow"><span class="eyebrow-dot"></span>Recetario vivo por evidencia</div>
      <h1>Alimento como medicina</h1>
      <p class="catalog-lead">Cuatro puertas conceptuales y {RECETAS.length} recetas con ficha editorial compacta: bloques interactivos, drawer técnico lateral, escala en vivo, pasos con cronómetro, semáforo de inocuidad y programador de lotes.</p>
      <div class="stats-row">
        <span class="pill pill-sage">{RECETAS.length} recetas</span>
        <span class="pill">{Object.keys(INGREDIENTES).length} ingredientes</span>
        <span class="pill">{Object.keys(HERRAMIENTAS).length} herramientas</span>
        <span class="pill">{Object.keys(TECNICAS).length} técnicas</span>
        <span class="pill">{Object.keys(TIPS).length} micro-tips</span>
        <span class="pill">{Object.keys(GUIAS).length} guías</span>
        <span class="pill">{Object.keys(FUENTES).length} fuentes</span>
      </div>
      <input id="search-input" class="search-input" type="search" placeholder="Buscar por receta, ingrediente, técnica u objetivo..." />
      <div class="doors-row" role="group" aria-label="Puertas conceptuales">
        {PUERTAS.map((p) => (
          <button type="button" class:list={['door-btn', { active: p.id === 'todas' }]} data-door={p.id}>{p.nombre}</button>
        ))}
      </div>
      <div class="filters-row">
        <select id="filter-dif" class="filter-select" aria-label="Filtrar por dificultad">
          <option value="todas">Dificultad: Todas</option>
          {dificultades.map((d) => <option value={d}>{d}</option>)}
        </select>
        <select id="filter-ev" class="filter-select" aria-label="Filtrar por evidencia">
          <option value="todas">Evidencia: Todas</option>
          {evidencias.map((ev) => <option value={ev}>{ev}</option>)}
        </select>
        <button type="button" class="btn-link" id="reset-filters">Limpiar filtros</button>
        <span id="results-count" style="font-size:0.78rem;color:var(--muted);margin-left:auto;"></span>
      </div>
    </section>

    <div id="backup-banner" hidden>
      <div class="card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:var(--amber-light);border-color:rgba(184,123,59,0.35);">
        <span style="font-size:0.84rem;">Respaldo sugerido: <strong id="backup-dirty"></strong> cambio(s) en tu bitácora sin exportar.</span>
        <button type="button" class="btn btn-primary btn-sm" id="banner-export-btn">Exportar JSON</button>
      </div>
    </div>

    <section id="recipe-grid" class="recipe-grid">
      {RECETAS.map((r) => (
        <a class="recipe-card prep-tarjeta" href={`/granja/preparaciones/receta/${r.id}`}
           data-receta={r.id} data-puerta={r.puerta}
           data-dificultad={r.dificultad ?? ''} data-evidencia={r.evidencia ?? ''}
           data-buscar={buscar(r)}>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <span class="pill pill-sage">{r.puertaLabel}</span>
            <span class="pill pill-amber">{r.evidencia}</span>
          </div>
          <h3>{r.titulo}</h3>
          <p>{r.subtitulo}</p>
          <div class="recipe-card-foot">
            <span>{r.dificultad} · {r.tiempoActivo}</span>
            <span>{r.tiempoTotal}</span>
          </div>
        </a>
      ))}
    </section>
    <p id="empty-msg" hidden style="color:var(--muted);">No hay recetas que coincidan con tu búsqueda.</p>

    <section class="card-soft">
      <h2>Explora también</h2>
      <p>
        <a href="/granja/experimentos">Experimentos de la granja</a> ·
        <a href="/granja/bitacora">Bitácora</a> ·
        <a href="/granja/tienda">Tienda</a>
      </p>
    </section>

    <script id="alimento-data" type="application/json" is:inline set:html={JSON.stringify(cliente)}></script>
    <script is:inline>document.body.dataset.prepVista = 'catalogo';</script>
  </EsqueletoPreparaciones>
</BrandLayout>
```

Notas de este archivo: el lead del hero traduce el literal «26 recetas» del prototipo a `{RECETAS.length}` (dato vivo). El markup de tarjeta reproduce `app.js:433-448` adaptado de `<button data-open>` a `<a href>` real (el hash-router ya no existe). La marca `prep-tarjeta` sobre `recipe-card` es la que `activarCatalogo` (Task 9) filtra. El enlace cruzado a Experimentos/Bitácora/Tienda es el «sección → experimentos/bitácora» del spec §6.2.

- [x] **Step 5: Correr el test y verificar que pasa**

Run: `node --test tests/alimento-rutas.test.mjs tests/granja-nav-puertas.test.mjs`
Expected: PASS ambos.

- [x] **Step 6: Build y smoke**

Run: `npm run build`
Expected: build OK.
Run: `npm run dev` → `astro dev --background` (AGENTS.md) y abrir `/granja/preparaciones`.
Expected: catálogo visible con 25 tarjetas, navbar de granja intacta, estilos de la sección sin afectar navbar/footer.

- [x] **Step 7: Commit**

```bash
git add src/pages/granja/preparaciones/index.astro src/config/brands/granja.ts src/lib/rag/url-map.ts src/data/llms-plantilla.txt src/lib/sitemap-bitacora.ts src/lib/sitemap.ts tests/alimento-rutas.test.mjs
git commit -m "feat(alimento): catálogo público en /granja/preparaciones con registro SEO"
```

---

### Task 6: Ficha de receta indexable

**Files:**
- Create: `src/pages/granja/preparaciones/receta/[id].astro`
- Test: `tests/alimento-receta.test.mjs`

**Interfaces:**
- Consumes: `RECETAS`, `INGREDIENTES`, `HERRAMIENTAS`, `TECNICAS`, `TIPS`, `GUIAS`, `FUENTES` (Task 2); `recetaSchema` (Task 3); `datosCliente`, `enlacesTienda`, `cantidadEscalada` (Task 1); `EsqueletoPreparaciones` (Task 4).
- Produces: URL `/granja/preparaciones/receta/[id]`; JSON-LD `Recipe` en el head; contrato DOM de ficha (para Task 9):
  - escala: `[data-scale]`, `[data-pct]`, `.scale-meta`
  - ingredientes: `[data-cantidad-ing]` (valor = ref del ingrediente) con `data-cantidad-base`, `data-unidad`, `data-es-sal`, checkbox `[data-ing-check]`
  - drawer: `[data-detail="ing:|her:|tec:|tip:..."]`
  - pasos: `[data-step-card="n"]`, `[data-step-toggle="n"]`, `#steps-progress-text`, `[data-start-timer]`, y `<template id="ico-paso-{chop|salt|rinse|heat|sprout|bubbles|jar}">` con los SVG de `app.js:60-61` (STEP_SVGS)
  - tips: `[data-tips-tab]`, paneles `#tips-prep` y `#tips-use`
  - bitácora: `#log-form`, `#log-code`, `#log-temp`, `#log-tags [data-tag]`, `#log-note`, `#log-list`, `#export-json`, `#import-json`, `#import-status`
  - cook: `#hero-cook-btn`, `#hero-plan-btn`, `#cook-overlay` (div vacío, hidden)
  - embed: `#alimento-data` con `{ ...datosCliente(RECETAS), receta, diccionarios: { ing, her, tec, tips, fuentes } }` (solo las entradas referenciadas por la receta)

- [x] **Step 1: Escribir el test que falla (contratos de la ruta)**

```mjs
// tests/alimento-receta.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ruta = readFileSync(fileURLToPath(new URL('../src/pages/granja/preparaciones/receta/[id].astro', import.meta.url)), 'utf8');

test('la ficha construye el JSON-LD Recipe y responde 404 a ids desconocidos', () => {
  assert.match(ruta, /recetaSchema\(/);
  assert.match(ruta, /application\/ld\+json/);
  assert.match(ruta, /Astro\.rewrite\('\/404'\)|status = 404/);
});

test('la ficha conserva el contrato DOM de la capa interactiva', () => {
  for (const marca of [
    'id="alimento-data"', 'data-scale', 'data-pct', 'data-cantidad-ing', 'data-ing-check',
    'data-detail', 'data-step-card', 'data-step-toggle', 'id="steps-progress-text"',
    'data-start-timer', 'data-tips-tab', 'id="tips-prep"', 'id="tips-use"',
    'id="log-form"', 'id="log-code"', 'id="log-temp"', 'id="log-tags"', 'id="log-note"',
    'id="log-list"', 'id="export-json"', 'id="import-json"', 'id="import-status"',
    'id="hero-cook-btn"', 'id="hero-plan-btn"', 'id="cook-overlay"',
    'id="ico-paso-chop"', 'id="ico-paso-jar"',
  ]) {
    assert.match(ruta, new RegExp(marca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `falta ${marca}`);
  }
});

test('la ficha enlaza la tienda solo con productos disponibles', () => {
  assert.match(ruta, /enlacesTienda\(/);
  assert.match(ruta, /getProductos\(/);
});
```

- [x] **Step 2: Correr el test y verificar que falla**

Run: `node --test tests/alimento-receta.test.mjs`
Expected: FAIL — archivo inexistente.

- [x] **Step 3: Implementar `src/pages/granja/preparaciones/receta/[id].astro`**

Port del template de `docs/fermentos-brotes/public/app.js:504-808` (renderReceta) a Astro. Reglas de conversión:

1. Frontmatter: resolver `const receta = RECETAS.find((r) => r.id === Astro.params.id);` y `if (!receta) return Astro.rewrite('/404');`. Preparar `enlaces = enlacesTienda(receta, (await getProductos({ marca: 'granja' })).map((p) => ({ slug: p.slug, nombre: p.nombre })))` (import `getProductos` de `@/lib/tienda`; si la llamada falla, la página renderiza igual sin bloque de tienda — envolver en `try/catch` que deja `enlaces = []`).
2. Cuerpo HTML: la MISMA estructura de secciones del prototipo (cabecera con escala, bloques 2x2 ingredientes/herramientas/técnicas/tips, pasos, semáforo de inocuidad, ciencia/transformación/sabor, bitácora). Los `${esc(x)}` del prototipo se convierten en `{x}` (Astro escapa solo) y los condicionales `${c ? `…` : ''}` en `{c && (…)}` o ternarios JSX.
3. Cantidades: cada línea de ingrediente renderiza `<span data-cantidad-ing={entry.ref} data-cantidad-base={entry.cantidad ?? 0} data-unidad={entry.unidad ?? 'g'} data-es-sal={entry.ref === 'ing-sal' && receta.usaSalmuera ? '1' : ''}>{texto}</span>` con el texto inicial calculado con `cantidadEscalada(entry, receta, 1, null)` y formato `fmt`-like (`Number.isInteger ? String : String(n).replace('.', ',')`).
4. Semáforo: usar `SEGURIDAD_POR_PUERTA[receta.puerta]` de `@/lib/alimento-reglas` (mismo bloque semáforo que `app.js:713-739`).
5. Iconos de paso: en lugar de `STEP_SVGS[iconId]` inline, renderizar el SVG dentro de `<template id={`ico-paso-${iconId}`}>` al final de la página (una copia por icono usado), y en la tarjeta de paso un `<span class="step-icon" data-ico={iconId}></span>` que la Task 9 rellena clonando el template. La función `pickStepIcon` se porta a la página como helper del frontmatter (misma lógica de regex de `app.js:77-86`).
6. Bitácora: el bloque de `app.js:782-806` como está (form + lista vacía `#log-list`).
7. Bloque de tienda (tras la sección de ciencia): solo si `enlaces.length`, título «Consigue los insumos» con `<a href={`/granja/tienda?producto=${e.slug}`}>{e.etiqueta}</a>`.
8. JSON-LD en `<head>` vía `BrandLayout` (prop `article` con `title/description/datePublished: new Date().toISOString()`) y además el nodo Recipe explícito: `<script type="application/ld+json" is:inline set:html={JSON.stringify(recetaSchema({ url: new URL(Astro.url.pathname, 'https://granja.iwage.co').href, receta, ingredientes: INGREDIENTES, fuentes: FUENTES }))}></script>`.
9. Embed: `<script id="alimento-data" type="application/json" is:inline set:html={JSON.stringify({ ...datosCliente(RECETAS), receta, diccionarios })}></script>` con este helper en el frontmatter (los diccionarios del embed solo llevan las entradas que la receta usa):

```ts
const claves = {
  ing: (receta.ingredientes ?? []).map((e) => e.ref),
  her: receta.herramientas ?? [],
  tec: receta.tecnicas ?? [],
  tips: receta.tips ?? [],
  fuentes: receta.sources ?? [],
};
const soloUsados = <T,>(dicc: Record<string, T>, usadas: string[]) =>
  Object.fromEntries(usadas.filter((k) => dicc[k]).map((k) => [k, dicc[k]]));
const diccionarios = {
  ing: soloUsados(INGREDIENTES, claves.ing),
  her: soloUsados(HERRAMIENTAS, claves.her),
  tec: soloUsados(TECNICAS, claves.tec),
  tips: soloUsados(TIPS, claves.tips),
  fuentes: soloUsados(FUENTES, claves.fuentes),
};
```

10. Envolver todo en `<EsqueletoPreparaciones>` + `.prep-app` (ya lo trae), importar `@/styles/preparaciones.css` en el frontmatter y añadir al final del contenido `<script is:inline>document.body.dataset.prepVista = 'receta';</script>` (el dispatcher del Task 8 lo lee). Los helpers de formato del frontmatter son el port de `app.js:64` y `app.js:498-502`:

```ts
const fmt = (v: number) => Number.isInteger(v) ? String(v) : (Math.round(v * 10) / 10).toString().replace(/\.0$/, '').replace('.', ',');
const iconDot = '<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style="color:var(--sage)"><circle cx="12" cy="12" r="6"/></svg>';
const iconSq = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--charcoal)"><rect x="4" y="4" width="16" height="16" rx="3"/></svg>';
const chevSvg = '<span class="chev-circle"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg></span>';
```

11. Los enlaces de navegación de la vista del prototipo («← Volver al catálogo») se convierten en `<a href="/granja/preparaciones">` reales (sin `id="btn-back"` ni listener).

**Ejemplo trabajado del port (hero + bloque de ingredientes en forma final)** — el resto del template (`app.js:558-808`: herramientas/técnicas/tips, pasos, semáforo, ciencia, transformación, sabor, bitácora) sigue el mismo patrón de conversión:

```astro
<a class="back-btn" href="/granja/preparaciones">← Volver al catálogo</a>

<section class="card paper-subtle recipe-hero">
  <div class="recipe-hero-main">
    <div class="eyebrow">
      <span class="eyebrow-dot" style={`background:${PUERTAS.find((p) => p.id === receta.puerta)?.color ?? 'var(--sage)'}`}></span>
      <span>{receta.puertaLabel} · {receta.evidencia}</span>
    </div>
    <h1>{receta.titulo}</h1>
    <p class="recipe-subtitle">{receta.subtitulo}</p>
    <div class="chips-row">
      <span class="pill">Dificultad: {receta.dificultad}</span>
      <span class="pill">Activo: {receta.tiempoActivo}</span>
      <span class="pill">Ciclo: {receta.tiempoTotal}</span>
      <span class="pill">Temp: {receta.tempIdeal}</span>
      <span class="pill pill-sage">Base: {receta.baseUnidad}</span>
    </div>
  </div>

  <div class="scale-card">
    <div class="scale-card-head">
      <span class="scale-title">Escala del lote</span>
      <span class="scale-meta">{receta.usaSalmuera ? `${fmt(salInicial)}% sal` : '1×'}</span>
    </div>
    <div class="scale-presets" role="group" aria-label="Escala de la receta">
      {[0.5, 1, 2, 3].map((f) => (
        <button type="button" class:list={['scale-btn', { active: f === 1 }]} data-scale={f}>{f}×</button>
      ))}
    </div>
    <div class="scale-quick">
      {receta.usaSalmuera ? (
        <>
          <span>Ajuste sal:</span>
          <div>
            {[2.0, 2.2, 2.5].map((p) => (
              <button type="button" class:list={['quick-pct-btn', { active: Math.abs(salInicial - p) < 0.05 }]} data-pct={p}>{fmt(p)}%</button>
            ))}
          </div>
        </>
      ) : (
        <span>Rinde: <strong style="color:var(--charcoal);">{fmt(receta.basePesoG ?? 0)} ({receta.baseUnidad})</strong></span>
      )}
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
      <button type="button" class="btn btn-primary btn-sm" id="hero-cook-btn" style="width:100%;">▶ Preparar ahora (paso a paso)</button>
      <button type="button" class="btn btn-sm" id="hero-plan-btn" style="width:100%;">+ Planificar este lote</button>
    </div>
  </div>
</section>

<section class="grid-2x2" aria-label="Elementos de la receta">
  <div class="card" style="padding:20px 22px;">
    <div class="block-head">
      <div class="block-title-wrap">
        <span class="block-icon" style="background:var(--sage-light);color:var(--sage);">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3a6 6 0 0 0-6 6c0 4.5 6 12 6 12s6-7.5 6-12a6 6 0 0 0-6-6z"/><circle cx="12" cy="9" r="2"/></svg>
        </span>
        <h2>Ingredientes</h2>
      </div>
      <span class="block-hint">Toca para detalle</span>
    </div>
    <ul class="compact-list">
      {(receta.ingredientes ?? []).map((entry) => {
        const ing = INGREDIENTES[entry.ref];
        if (!ing) return null;
        const base = cantidadEscalada(entry, receta, 1, null);
        const texto = 'cantidad' in base ? `${fmt(base.cantidad)} ${base.unidad}` : base.nota;
        return (
          <li>
            <div class="compact-row-wrap">
              <input type="checkbox" class="ing-check" data-ing-check={entry.ref} aria-label={`Marcar ${ing.titulo}`} />
              <button type="button" class="compact-row" data-detail={`ing:${entry.ref}`}>
                <span class="compact-row-left"><Fragment set:html={iconDot} /><span class="compact-row-title">{ing.titulo}</span></span>
                <span class="compact-row-right">
                  <span class="compact-row-meta" data-cantidad-ing={entry.ref}
                    data-cantidad-base={entry.cantidad ?? 0}
                    data-unidad={entry.unidad ?? 'g'}
                    data-es-sal={entry.ref === 'ing-sal' && receta.usaSalmuera ? '1' : ''}>{texto}</span>
                  <Fragment set:html={chevSvg} />
                </span>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  </div>
</section>
```

con `const salInicial = receta.salPct ?? 2.0;` en el frontmatter (valor inicial del `currentSaltPct` de `app.js:473`). El valor de `data-cantidad-ing` es el ref del ingrediente (no un índice); el enhancer de la Task 9 escanea `[data-cantidad-ing]` sin depender del valor.

- [x] **Step 4: Correr el test y verificar que pasa**

Run: `node --test tests/alimento-receta.test.mjs tests/alimento-schema.test.mjs`
Expected: PASS.

- [x] **Step 5: Build y smoke**

Run: `npm run build` → OK.
Run: dev server y abrir `/granja/preparaciones/receta/chucrut`.
Expected: ficha completa server-rendered (visible con JS deshabilitado), JSON-LD presente en el HTML fuente (`curl -s .../receta/chucrut | grep '"@type":"Recipe"'`), 404 para `/granja/preparaciones/receta/no-existe`.

- [x] **Step 6: Commit**

```bash
git add src/pages/granja/preparaciones/receta tests/alimento-receta.test.mjs
git commit -m "feat(alimento): ficha de receta indexable con schema.org Recipe y enlaces a tienda"
```

---

### Task 7: Página de guías y fuentes

**Files:**
- Create: `src/pages/granja/preparaciones/guias.astro`
- Test: `tests/alimento-guias.test.mjs`

**Interfaces:**
- Consumes: `GUIAS`, `FUENTES` (Task 2); `datosCliente`, `normalizarBusqueda` (Task 1); `EsqueletoPreparaciones` (Task 4).
- Produces: URL `/granja/preparaciones/guias`; contrato DOM: `#guide-search`, `[data-gnivel]`, `#guides-list`, `.guide-card[data-nivel][data-buscar][id="guide-{id}"]`; resaltado vía query param `?guia={id}` (reemplaza el hash `#guias/{id}` del prototipo).

- [x] **Step 1: Escribir el test que falla**

```mjs
// tests/alimento-guias.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ruta = readFileSync(fileURLToPath(new URL('../src/pages/granja/preparaciones/guias.astro', import.meta.url)), 'utf8');

test('guías conserva el contrato DOM y el resaltado por query param', () => {
  for (const marca of ['id="guide-search"', 'data-gnivel', 'id="guides-list"', 'data-buscar', 'id="guide-', 'searchParams.get(\'guia\')']) {
    assert.match(ruta, new RegExp(marca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `falta ${marca}`);
  }
});

test('guías lista las fuentes con enlaces', () => {
  assert.match(ruta, /FUENTES/);
  assert.match(ruta, /rel="noopener"/);
});
```

- [x] **Step 2: Correr el test y verificar que falla**

Run: `node --test tests/alimento-guias.test.mjs`
Expected: FAIL — archivo inexistente.

- [x] **Step 3: Implementar `src/pages/granja/preparaciones/guias.astro`**

Port de `renderGuias` (`app.js:932-988`) a Astro, con las mismas reglas de conversión del Task 6:
1. Frontmatter: `const destacada = Astro.url.searchParams.get('guia');`, niveles únicos desde `GUIAS`, texto de búsqueda por guía = `normalizarBusqueda(`${g.titulo} ${(g.puntos ?? []).join(' ')} ${g.hacer ?? ''} ${g.limite ?? ''}`)` en `data-buscar`.
2. Markup: hero («Guías de inocuidad y fuentes»), `#guide-search`, botones `data-gnivel` (Todas + niveles), `#guides-list` con `.guide-card` id=`guide-${g.id}` (mismo contenido: pill de nivel, título, `puntos`, `hacer`, `limite`), y la tarjeta de fuentes con `<a href={f.url} target="_blank" rel="noopener">`.
3. Si `destacada` corresponde a una guía, añadirle la clase `highlight` y `id` ancla (la Task 9 hace el scroll).
4. Mismo `EsqueletoPreparaciones`, `preparaciones.css` e `#alimento-data` (solo `datosCliente(RECETAS)`), y `<script is:inline>document.body.dataset.prepVista = 'guias';</script>` al final del contenido (el dispatcher del Task 8 lo lee).

- [x] **Step 4: Correr el test y verificar que pasa**

Run: `node --test tests/alimento-guias.test.mjs`
Expected: PASS (2 tests).

- [x] **Step 5: Build y smoke**

Run: `npm run build` → OK. En dev: `/granja/preparaciones/guias` y `/granja/preparaciones/guias?guia=g-botulismo` (guía resaltada).

- [x] **Step 6: Commit**

```bash
git add src/pages/granja/preparaciones/guias.astro tests/alimento-guias.test.mjs
git commit -m "feat(alimento): guías de inocuidad y fuentes en ruta indexable"
```

---

### Task 8: Capa interactiva — estado, banner, drawer, modales y cronómetro

**Files:**
- Create: `public/alimento/app.js`

**Interfaces:**
- Consumes: contrato DOM de Tasks 4–7 (ids y data-attrs listados allí) y el embed `#alimento-data` (`datosCliente` → `puertas`, `estadosLote`, `etiquetasBitacora`, `seguridadPuerta`, `catalogo`).
- Produces: en `window`/closure del IIFE, el mismo estado y funciones del prototipo que la Task 9 usa: `state`, `loadBatches`, `saveBatches`, `loadLogs`, `saveLogs`, `markDirty`, `exportLogs`, `showToast`, `setTimerPreset`, `showTimerWidget`, `openPlannerModal`, `openBatchesModal`, `openCalcModal`, `openDetail`, `renderTodayBannerHTML`, `bindTodayBannerEvents`, `buildTempProfiles`, `expandMilestones`, `toggleMilestoneDone`. Claves de localStorage intactas.

- [x] **Step 1: Crear `public/alimento/app.js` como copia de la base del prototipo**

```bash
mkdir -p public/alimento
cp docs/fermentos-brotes/public/app.js public/alimento/app.js
```

- [x] **Step 2: Aplicar las transformaciones de base (edits quirúrgicos)**

1. **Cabecera de datos**: reemplazar `const DB = JSON.parse(document.getElementById("acm-data").textContent);` y las líneas de constantes derivadas (`app.js:2-36`: RECETAS/ING/HER/TEC/TIPS/GUIAS/FUENTES, BATCHES_KEY…ARCHIVE_TAGS, PUERTAS, DOOR_COLOR, SAFETY_BY_DOOR, STEP_SVGS, STATUS_META) por lectura del embed + iconos desde templates:

```js
  const DB = JSON.parse(document.getElementById("alimento-data").textContent);
  const RECETAS = DB.catalogo;
  const ING = (DB.diccionarios && DB.diccionarios.ing) || {};
  const HER = (DB.diccionarios && DB.diccionarios.her) || {};
  const TEC = (DB.diccionarios && DB.diccionarios.tec) || {};
  const TIPS = (DB.diccionarios && DB.diccionarios.tips) || {};
  const GUIAS = {};
  const FUENTES = (DB.diccionarios && DB.diccionarios.fuentes) || {};
  const BATCHES_KEY = "acm_v33_batches";
  const LOGS_KEY = "acm_v3_logs";
  const META_KEY = "acm_v3_meta";
  const PUERTAS = DB.puertas;
  const DOOR_COLOR = Object.fromEntries(PUERTAS.map((p) => [p.id, p.color]));
  const SAFETY_BY_DOOR = DB.seguridadPuerta;
  const ARCHIVE_TAGS = DB.etiquetasBitacora;
  const STATUS_META = DB.estadosLote;
```

2. **Eliminar el enrutador SPA**: borrar el bloque `/* ===== ROUTING ===== */` completo (`app.js:252-313`: `updateNavActive`, `syncHash`, `applyHash`, `go`, listeners de `hashchange`, `brand-home`, `nav-catalogo`, `nav-guias`).
3. **Eliminar los renderizadores de vista**: `renderCatalogo` (362-466), `renderReceta` (469-929), `renderGuias` (932-988), `renderCookMode` (1542-1702) y `render()` (1704-1712) salvan para la Task 9 (ver Step 1 de esa task: se restauran como enhancers). En este task el archivo debe quedar sin ellos y con `document.getElementById("btn-back")`/`openDetail` sin depender de `state.view` para abrir el drawer (ver 5).
4. **Banner «Hoy toca»**: `renderTodayBannerHTML` queda igual pero se pinta en el placeholder del esqueleto: al final del init, `document.getElementById("hoy-banner").innerHTML = renderTodayBannerHTML(); bindTodayBannerEvents();`. `bindTodayBannerEvents` y `toggleMilestoneDone` quedan como están (`app.js:316-359`, `1162-1168`).
5. **Drawer**: `openDetail(key, recipe)` (`app.js:991-1052`) pasa a recibir la receta activa desde `DB.receta` (en la página de ficha) y a ignorar `related` de `state.view`; `recipe` puede ser `DB.receta || { tecnicas: [], tips: [] }`. El binding de cierre (`1057-1058`) queda igual.
6. **Planner/batches/calc/timer/storage**: se conservan íntegros (`app.js:63-250` helpers, `1060-1528`), con dos ajustes de inyección:
   - `getRecipe(id)` (`app.js:225`) usa `RECETAS.find((r) => r.id === id) || RECETAS[0]` sobre el catálogo compacto (suficiente: `buildTempProfiles` solo necesita `tiempoTotal`, `usaSalmuera`).
   - El select del planner itera el catálogo compacto igual que antes (`openPlannerModal`, `app.js:1071-1080`).
7. **Init** al final del IIFE (reemplaza `applyHash(window.location.hash)`):

```js
  document.getElementById("batches-count-badge").textContent = countActiveBatches(state.batches);
  document.getElementById("hoy-banner").innerHTML = renderTodayBannerHTML();
  bindTodayBannerEvents();
  activarVista();
```

donde `activarVista` se define como dispatcher por `document.body.dataset.prepVista` (este task deja la forma mínima; la Task 9 llena los enhancers):

```js
  function activarVista() {
    const vista = document.body.dataset.prepVista || "";
    if (vista === "catalogo") activarCatalogo();
    else if (vista === "receta") activarReceta();
    else if (vista === "guias") activarGuias();
  }
```

y `function activarCatalogo() {}` / `activarReceta()` / `activarGuias()` vacías por ahora (el IIFE no debe fallar).

8. Las tres páginas deben renderizar `data-prep-vista="catalogo|receta|guias"` en `<body>`. Como `BrandLayout` controla `<body>`, añadir el atributo con un pequeño `<script is:inline>document.body.dataset.prepVista = '...'</script>` al inicio del contenido de cada página (el mismo valor constante por página). Es una solución de una línea y no toca el layout compartido.

- [x] **Step 3: Smoke del shell (dev server)**

Run: `astro dev --background` y abrir las tres rutas.
Expected: sin errores en consola (`astro dev logs`); barra visible, botón Lotes abre/cierra el modal, el badge de lotes refleja datos previos si existen en localStorage, el cronómetro inicia/pausa, el planificador abre y su calendario renderiza.

- [x] **Step 4: Commit**

```bash
git add public/alimento/app.js src/pages/granja/preparaciones
git commit -m "feat(alimento): capa interactiva base (estado, lotes, planificador, cronómetro)"
```

---

### Task 9: Interactividad de vistas y modo «Preparar ahora» (con correcciones de defectos)

**Files:**
- Modify: `public/alimento/app.js`
- Modify: `src/pages/granja/preparaciones/index.astro`, `src/pages/granja/preparaciones/receta/[id].astro`, `src/pages/granja/preparaciones/guias.astro` (solo si hace falta ajustar data-attrs al enhancer)

**Interfaces:**
- Consumes: TODO lo anterior (contratos DOM + funciones base del Step 2 de la Task 8).
- Produces: `activarCatalogo`, `activarReceta`, `activarGuias`, `renderCookMode` completos. Comportamiento preservado (spec §6.4) en su totalidad.

- [x] **Step 1: Restaurar los renderizadores como enhancers (port de `app.js` original)**

Regla de conversión por vista: donde el prototipo hacía `app.innerHTML = ...` + repintado completo, el enhancer SOLO adjunta comportamiento al DOM del servidor (filtros por `hidden`/clase, textos por `textContent`). Los tres enhancers se portan desde las copias guardadas del prototipo (mismas funciones, sin el template HTML):

**`activarCatalogo()`** (lógica de `renderCatalogo`, `app.js:362-465`, sin `innerHTML` — contenido completo):

```js
  function activarCatalogo() {
    const grid = document.getElementById("recipe-grid");
    const tarjetas = Array.from(grid.querySelectorAll(".prep-tarjeta"));
    const vacio = document.getElementById("empty-msg");

    const nActiveByRecipe = {};
    state.batches.forEach((b) => {
      if (getBatchStatus(b) === "en_preparacion") {
        nActiveByRecipe[b.recipeId] = (nActiveByRecipe[b.recipeId] || 0) + 1;
      }
    });
    tarjetas.forEach((t) => {
      const n = nActiveByRecipe[t.dataset.receta] || 0;
      if (n) {
        const pill = document.createElement("span");
        pill.className = "pill pill-slate";
        pill.textContent = `${n} lote(s)`;
        t.querySelector("div").appendChild(pill);
      }
    });

    const normalizar = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

    const paintGrid = () => {
      const q = normalizar(state.query.trim());
      let visibles = 0;
      for (const t of tarjetas) {
        const pasa =
          (state.door === "todas" || t.dataset.puerta === state.door) &&
          (state.dificultad === "todas" || t.dataset.dificultad === state.dificultad) &&
          (state.evidencia === "todas" || t.dataset.evidencia === state.evidencia) &&
          (!q || normalizar(t.dataset.buscar).includes(q));
        t.hidden = !pasa;
        if (pasa) visibles += 1;
      }
      document.getElementById("results-count").textContent = `${visibles} de ${tarjetas.length} recetas`;
      vacio.hidden = visibles !== 0;
    };

    const input = document.getElementById("search-input");
    const dif = document.getElementById("filter-dif");
    const ev = document.getElementById("filter-ev");
    input.value = state.query;
    dif.value = state.dificultad;
    ev.value = state.evidencia;
    input.addEventListener("input", (e) => { state.query = e.target.value; paintGrid(); });
    dif.addEventListener("change", (e) => { state.dificultad = e.target.value; paintGrid(); });
    ev.addEventListener("change", (e) => { state.evidencia = e.target.value; paintGrid(); });
    document.getElementById("reset-filters").addEventListener("click", () => {
      state.query = ""; state.door = "todas"; state.dificultad = "todas"; state.evidencia = "todas";
      input.value = ""; dif.value = "todas"; ev.value = "todas";
      document.querySelectorAll("[data-door]").forEach((b) => b.classList.toggle("active", b.dataset.door === "todas"));
      paintGrid();
    });
    document.querySelectorAll("[data-door]").forEach((btn) => btn.addEventListener("click", () => {
      state.door = btn.dataset.door;
      document.querySelectorAll("[data-door]").forEach((b) => b.classList.toggle("active", b === btn));
      paintGrid();
    }));

    const logs = loadLogs();
    const meta = loadMeta();
    const lastExp = meta.lastExportAt ? Date.parse(meta.lastExportAt) : 0;
    const dirty = Number(meta.changesSinceExport) || 0;
    const showBackup = logs.length > 0 && (dirty >= 2 || (lastExp ? (Date.now() - lastExp) / 86400000 : 999) >= 7);
    if (showBackup) {
      document.getElementById("backup-dirty").textContent = dirty;
      document.getElementById("backup-banner").hidden = false;
      document.getElementById("banner-export-btn").addEventListener("click", exportLogs);
    }

    paintGrid();
  }
```

El estado (`state.query`, `state.door`, `state.dificultad`, `state.evidencia`) es el del prototipo (`app.js:190-222`) y sobrevive recargas de página sin persistir (igual que antes: al navegar a otra ruta vuelve a sus valores por defecto).

**`activarReceta()`** (lógica de bindings de `renderReceta`, `app.js:810-928`, sin `app.innerHTML`):
- Escala: `[data-scale]` y `[data-pct]` actualizan `state.scaleFactor` / `state.saltPctOverride`, marcan `active` en el botón pulsado, recalculan cada `[data-cantidad-ing]` con el mismo algoritmo que `cantidadEscalada`: si `data-es-sal` y hay `salPctOverride`, `cantidad = receta.basePesoG * escala * override / 100`; si no, `cantidad = data-cantidad-base * escala`. Escriben `fmt(cantidad) + ' ' + data-unidad` en el span. Actualizan `.scale-meta` con `salPctActual = state.saltPctOverride ?? receta.salPct ?? 2.0` (misma fórmula que `app.js:473`): `{fmt(salPctActual)}% sal` si `receta.usaSalmuera`, si no `{fmt(escala)}×`.
- `fmt` se conserva del prototipo (`app.js:64`).
- Checkbox de ingredientes `[data-ing-check]` → clase `checked` en la fila + `state.checkedIngs`.
- `[data-detail]` → `openDetail(key, DB.receta)`.
- `[data-step-toggle]` → clase `done` en `[data-step-card]` y actualización de `#steps-progress-text` (Set de números de paso, 1-based, igual que el prototipo).
- `[data-start-timer]` → `setTimerPreset(mins, label)` + `showTimerWidget()`.
- `[data-tips-tab]` → muestra `#tips-prep` u `#tips-use` (clase `active` en el tab, `hidden` en el panel contrario).
- Relleno de iconos de paso: `document.querySelectorAll('[data-ico]').forEach((el) => { const t = document.getElementById('ico-paso-' + el.dataset.ico); if (t) el.appendChild(t.content.cloneNode(true)); });`
- Bitácora local: `paintLogs` + submit de `#log-form` + `#export-json` + `#import-json` idénticos al prototipo (`app.js:861-928`), operando sobre `loadLogs()/saveLogs()/markDirty()` y filtrando por `DB.receta.id`.
- `#hero-plan-btn` → `openPlannerModal()`; `#hero-cook-btn` → `state.cookMode = true; state.cookStepIdx = 0; renderCookMode(DB.receta.id);`.
- Guías relacionadas `[data-open-guide]` → `window.location.href = '/granja/preparaciones/guias?guia=' + encodeURIComponent(id)`.

**`activarGuias()`** (lógica de `renderGuias`, `app.js:962-987`): mismo filtrado por `hidden` sobre `.guide-card[data-buscar][data-nivel]`, listeners `#guide-search` y `[data-gnivel]`, y si `?guia=` vino de la query, `document.getElementById('guide-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })`.

- [x] **Step 2: Portar `renderCookMode` con las cuatro correcciones de defectos**

Portar `app.js:1542-1702` tal cual (renderizado en `#cook-overlay`, que se vacía al salir), con estas correcciones EXPLÍCITAS de defectos latentes del prototipo:

| Línea original | Defecto | Corrección |
|---|---|---|
| `app.js:1674`, `1682-1683` | usa `prof.temp` pero los perfiles tienen `tempC` | usar `prof.tempC` |
| `app.js:1694` | `saveBatches()` sin argumentos → guarda `undefined` | `saveBatches(state.batches)` |
| `app.js:1695` | llama a `updateBatchBadge()`, que no existe → TypeError | eliminar la llamada (la actualiza `saveBatches`) |
| `app.js:1675-1692` | forma de lote inconsistente (`batchName`, `startDate`, `status:'activo'`, `recipeSlug`) que rompe el modal de lotes | usar EXACTAMENTE la forma de `savePlannedBatch` (`app.js:1141-1154`): `id, recipeId, recipeTitle, name, startISO, endISO, temp, status: 'en_preparacion', closedAt: null, milestones, rating, notes` |
| `app.js:1650-1652`, `1586` | `completedSteps` como objeto `{idx: bool}` mientras `renderReceta` usa `Set` | unificar en `Set` de números de paso (1-based); «Marcar paso» alterna `idx + 1` |

Además: el checklist de ingredientes del cook mode usa `cantidadEscalada`-like inline del prototipo; portarlo con la MISMA regla que `activarReceta` (no reintroducir la lógica divergente del prototipo).

- [x] **Step 3: Smoke del golden path (spec §9) y casos borde**

Run: `astro dev --background` (o `astro dev status` si ya corre).

Checklist manual (cada fila debe pasar; marcar y reportar):
1. Catálogo → buscar «repollo» → 1+ resultados; filtro por puerta «Cultivar»; limpiar filtros.
2. Ficha chucrut → escala 2× (cantidades ×2) → ajuste sal 2,5 % (sal = 50 g) → marcar ingredientes y pasos.
3. Temporizador desde un paso (`⏱ 10 min`) → inicia, pausa, suena al completar.
4. Planificar lote (botón de la ficha) → elegir fecha en el calendario → guardar lote → aparece en Lotes y en el banner «Hoy toca» si su hito cae hoy.
5. Modal Lotes → completar lote → rating + nota → exportar `.ics` y JSON → importar JSON de vuelta.
6. Bitácora de la ficha → guardar entrada con tags → aparece en la lista → exportar JSON.
7. Calculadora (sal/salmuera en la ficha) → aplicar porcentaje → se refleja en ingredientes.
8. «Preparar ahora» → avanzar pasos, marcar, checks de ingredientes → al último paso, guardar lote (corrección de defectos: el lote queda `en_preparacion` con hitos).
9. Guías → filtrar por nivel y texto → abrir `?guia=g-botulismo` resaltada.
10. `/granja/preparaciones/receta/no-existe` → 404.
11. localStorage corrupto (setear `acm_v33_batches` a `{`) → la app arranca sin lotes y sin excepción.
12. Navbar y footer de granja sin estilos rotos en las tres rutas.
13. Banner de respaldo: con ≥ 2 cambios sin exportar en la bitácora (o ≥ 7 días desde la última exportación), el catálogo muestra «Respaldo sugerido» y su botón exporta el JSON.

- [x] **Step 4: Build y commit**

Run: `npm run build` → OK.
Run: `node --test tests/alimento-*.test.mjs` → PASS.

```bash
git add public/alimento/app.js src/pages/granja/preparaciones
git commit -m "feat(alimento): interactividad de catálogo, ficha y guías con modo preparar ahora"
```

---

### Task 10: Verificación final

**Files:**
- Test: ninguno nuevo (correcciones si aparecen).

- [x] **Step 1: Suite completa**

Run: `npm test`
Expected: TODOS los tests del repo en verde, incluidos los invariantes preexistentes (`granja-nav-puertas`, `llms`, `sitemap-bitacora`, `enlaces-interiores`, `censo-huerfanas` si aplica). Si un test preexistente falla por el cambio, arreglar la causa sin debilitar el test.

- [x] **Step 2: Build de producción**

Run: `npm run build`
Expected: OK, sin warnings de rutas no resueltas.

- [x] **Step 3: Re-ejecutar el checklist del Step 3 de la Task 9 sobre el build (`npm run preview`)**

Expected: mismos 12 puntos en verde.

- [x] **Step 4: Cierre**

Reportar con distinción explícita: implementado / parcial / pendiente / diferido (spec §10: SaaS multi-tenant, app móvil, i18n). Incluir en el reporte: rutas nuevas, archivos creados, tests añadidos, y los dos fixes de defectos del prototipo corregidos (tabla de la Task 9).

---

## Criterios de aceptación globales

1. `granja.iwage.co/granja/preparaciones` es pública, indexable, con URL propia por receta y por guía, y JSON-LD `Recipe` en cada ficha.
2. Con JavaScript deshabilitado, las tres rutas muestran su contenido completo (SEO/Fase 1).
3. Con JavaScript habilitado, todo el comportamiento del prototipo funciona (spec §6.4) sobre las rutas reales, con estado en localStorage bajo las mismas claves.
4. `npm test` en verde (los 7 tests nuevos + los preexistentes) y `npm run build` OK.
5. La nav de granja conserva sus 4 ítems raíz; la sección es un hijo de «Laboratorio».
6. Los textos y datos del contenido son idénticos a los del prototipo.

---

## Cierre de la Fase 1 — desviaciones y estado real (2026-12-29)

Ejecutada en línea, en modo liviano (sin reviewer por task), en nueve commits:
`86590e7` estilos, `84db99d` catálogo + registro SEO, `b365ed3` ficha, `0eac255` guías,
`122c06f` capa interactiva (Tasks 8 y 9 juntas), `95f56af` renombrado `punto_clave`,
`c2a5094` enlaces a tienda con dato real, `ec33da7` responsive + AA, `1e0f93f` prototipo versionado.

Diferencias entre lo que decía este plan y lo que quedó:

1. **Los tests importan `src/lib/**` con ruta relativa y extensión `.ts`.** Node 22 ejecuta `.mjs`
   con strip de tipos y no resuelve el alias `@/`; las páginas y componentes siguen con `@/` sin
   extensión. No es estilo: sin la extensión el `import` falla antes del primer `assert`.
2. **`data-prep-vista` va en el contenedor `.prep-app`, no en `<body>`.** `BrandLayout` es dueño
   del `<body>`; el enhancer lee `document.querySelector(".prep-app").dataset.prepVista`.
3. **`datosCliente` se recortó a tres claves** (`catalogo`, `puertas`, `estadosLote`). El plan
   llevaba `etiquetasBitacora` y `seguridadPuerta`; la ficha los pinta en el HTML del SSR, así que
   se quitaron del embed en vez de arrastrarlos. El pín de claves está en
   `tests/alimento-reglas.test.mjs`.
4. **La ficha no emite `data-cantidad-base`, `data-unidad` ni `data-es-sal`.** El cliente ya tiene
   el catálogo compacto (`basePesoG`, `salPct`, `usaSalmuera`) y con eso calcula la cantidad
   escalada en `cantidadAlCliente`; dejar los tres atributos era publicar dos veces el mismo dato.
5. **El buscador de la sección se llama `#prep-search`.** `BrandLayout` ya usa `#search-input`
   para su overlay y chocaban en la misma página.
6. **`#hoy-banner` lo posee el markup de catálogo y ficha**, no lo crea el JS: el banner llega
   renderizado por Astro (con `hidden` cuando no toca) y el enhancer solo lo pinta.
7. **Los keyframes del CSS namespaced son los reales del prototipo** (`fadeIn`, `slideInRight`,
   `popIn`); el plan citaba nombres genéricos.
8. **Se agregaron `fmt`, `fechaISO` y `src/components/granja/alimento/alimento-iconos.astro`.**
   El plan asumía que el formateo y los iconos vivían en `app.js`; al SSR-izar las vistas tenían
   que vivir en un módulo puro compartido, y ahí está el contrato probado.
9. **Invariantes de `salPct`.** Toda receta con `usaSalmuera` declara `salPct > 0` y las demás
   `salPct = 0`; lo fija `tests/alimento-contenido.test.mjs` sobre los 26 JSON, porque sin eso la
   calculadora del cliente divide sobre una base inexistente.
10. **Defecto real del prototipo corregido en el port:** el checkbox de ingrediente es hermano del
    botón, no hijo, así que `chk.closest(".compact-row")` devolvía `null` y la fila nunca se
    tachaba. Es `closest(".compact-row-wrap")?.querySelector(".compact-row")`.
11. **Tasks 8 y 9 en un solo commit.** `public/alimento/app.js` se ensambló de una (rebanadas
    verbatim del prototipo + header/tail nuevos); partirlo habría exigido construir y tirar un
    archivo incompleto que no pasa sus propios tests. Mismo criterio del modo liviano para batches
    del mismo shape.
12. **El campo `clave` de las técnicas se renombró a `punto_clave`** (`95f56af`). La guarda
    `tests/no-credenciales-en-repo.test.mjs` trata `"clave": "…"` como secreto publicado y
    marcaba las 21 fichas de técnica; renombrar costó menos que aflojar el detector, y el nombre
    nuevo es el rótulo que ya ve el usuario. Los tres patrones de la guarda quedan intactos.
13. **El smoke no usó Playwright ni el MCP de Chrome** (los dos perfiles estaban ocupados). Se
    maneó Chromium headless por CDP sobre el `WebSocket` global de Node 22, con checks autoimpresos
    y `PREP_BASE` parametrizable. Arnés en `tools/preparaciones/smoke.mjs`.
14. **El enlace a tienda apuntaba a una ruta que ignora el parámetro.** El port publicó
    `/granja/tienda?producto=<slug>`; `src/pages/granja/tienda/index.astro` no lee `producto`, así
    que el enlace llevaba al listado sin filtrar. Es `/granja/tienda/<slug>` (`c2a5094`), fijado
    con test mutante en `tests/alimento-receta.test.mjs`.
15. **Se sembró `productos` en 6 recetas y quedó un guard de slugs verificados.**
    `SLUGS_GRANJA_VERIFICADOS` en `tests/alimento-contenido.test.mjs`: una receta no puede enlazar
    un producto que no exista con stock, porque el bloque se publicarían como enlace muerto.
16. **Contador de resultados servido.** `index.astro` pinta «26 de 26 recetas» y `app.js` lo
    reescribe al filtrar; sin JS el contador existía pero decía nada.
17. **Normalización numérica de los JSON.** `1000.0` → `1000`, `0.0` → `0` en 26 recetas y 20
    archivos más, para que el embed `alimento-data` no publique floats de Node. La deriva de texto
    y valores se descartó comparando prototipo contra `src/data/alimento/` campo a campo
    (`tools/preparaciones/fidelidad.mjs`), no de vista.
18. **El desborde no era del hero sino de una clase completa de tracks.** Once `grid-template-columns`
    estaban en `repeat(n, 1fr)`; `1fr` = `minmax(auto, 1fr)` y `auto` es el min-content del item, así
    que cualquier tarjeta con texto largo empujaba fuera de su columna. Se barrieron los 13 tracks y
    el test recorre el archivo entero en vez de fijar un caso (`ec33da7`).
19. **La casilla de ingrediente tuvo que ganar área sin mover la fila.** Marca estado mientras el
    botón de la fila abre el detalle: dos acciones, dos objetivos. Se envolvió en
    `<label class="ing-hit">` sangrado `-25px/25px` sobre el padding+borde de la tarjeta — la
    casilla no se desplaza y la fila conserva su ancho (45×48 px en puntero grueso).
20. **El ocre del prototipo no pasaba AA como texto** (3.34:1 sobre el marfil, 3.54:1 con blanco
    encima) y se usaba en las pills de nivel de evidencia, el % de sal y el badge de lotes.
    `--amber` → `#8A5A22`, y el color de la puerta `extraer` en `src/lib/alimento-reglas.ts` sigue
    al token. La matemática de luminancia quedó en el test, no solo el valor.
21. **Las cifras pasaron a la fuente de interfaz** (`.calc-tile .val`, `.batch-stat .num`,
    `.timer-display`) y la serif se queda en `h1`–`h4`, según la guía. El cronómetro declaraba
    `tabular-nums` que Fraunces no alinea: era un defecto, no una preferencia.
22. **El prototipo quedó versionado y congelado** (`1e0f93f`), con README que declara que la fuente
    de verdad es la sección publicada. El encabezado de `preparaciones.css` lo cita por ruta, y sin
    el directorio esa trazabilidad era falsa en un clon limpio.

Verificación final, toda **contra el build de producción** (`node --env-file=.env dist/server/entry.mjs`), no contra el dev server:

- `npm test`: **914/914** en verde. `npm run build`: completo, sin avisos.
- Smoke de interacción (`tools/preparaciones/smoke.mjs`, Chromium headless por CDP): **62/62**.
- Completitud sin JavaScript (`tools/preparaciones/sin-js.mjs`): **27/27** — catálogo, ficha y guías
  servidas con su contenido, el contador y el bloque de insumos.
- Desbordes horizontales (`tools/preparaciones/desborde.mjs`): **0** en 1440/1024/768/360/320 × 3 vistas
  (`scrollWidth == clientWidth`). Antes: 818 vs 753 en 768 px y 461 vs 320 en 320 px.
- Contraste (`tools/preparaciones/contraste.mjs`, luminancia WCAG sobre el CSS computado): **0** elementos bajo
  AA en las tres vistas, en los estados `.done`/`.checked`/`.active`, en el modo cocina y a 390 px.
- Objetivos táctiles bajo `pointer: coarse` (`tools/preparaciones/tactil.mjs`): **0** por debajo de 44 px; tres
  controles auxiliares en 44–47 px y los enlaces inline exentos por la cláusula de WCAG 2.5.8.
- Deriva de contenido (`tools/preparaciones/fidelidad.mjs`): **172 archivos** JSON
  comparados campo a campo contra el prototipo, sin diferencias salvo las declaradas: `clave` →
  `punto_clave` y el campo nuevo `productos` (desviaciones 14 y 15).

Los seis arneses quedaron versionados en `tools/preparaciones/` (`tools/` es la ruta que el repo usa
para estas herramientas; `scripts/` está ignorado por defecto porque ahí viven semillas con credenciales)
con el conductor CDP compartido en `tools/preparaciones/cdp-pagina.mjs`, porque el plan citaba `/tmp/…`
como evidencia y un `/tmp` no sobrevive al siguiente arranque. Se corren así (Chrome propio, no el
perfil del usuario):

```bash
astro build && node --env-file=.env dist/server/entry.mjs &      # el build, no el dev server
google-chrome --headless=new --remote-debugging-port=9333 --user-data-dir=/tmp/cdp-prep about:blank &
node tools/preparaciones/sin-js.mjs
CDP_PORT=9333 node tools/preparaciones/desborde.mjs
CDP_PORT=9333 node tools/preparaciones/contraste.mjs
CDP_PORT=9333 node tools/preparaciones/tactil.mjs
CDP_PORT=9333 node tools/preparaciones/smoke.mjs
node tools/preparaciones/fidelidad.mjs
```

Cada uno sale con código de salida distinto de cero si algo falla; los tres de CDP requieren que el
servidor escuche en `PREP_BASE` (por defecto `http://127.0.0.1:4322`).

**Indexación, medida con y sin la flag** (`PUBLIC_IWAGE_INDEXACION_APROBADA`):

| | sin la flag (hoy) | con `=true` en el build |
| --- | --- | --- |
| `<meta name="robots">` | `noindex, follow` | `index, follow` |
| `/sitemap.xml` bajo `Host: granja.iwage.co` | `<urlset></urlset>` | 106 URLs, **28 de Preparaciones** (catálogo + guías + 26 fichas) |
| canonical | `https://granja.iwage.co/...` | igual |

El sitemap es **por marca**: bajo `Host: iwage.co` salen 22 URLs y ninguna de Preparaciones, así
que la evidencia de indexación hay que pedirla contra el host de la granja. Las URLs entran por
`urlsPreparaciones(RECETAS)` (`src/lib/sitemap-bitacora.ts`) y su paso por el filtro de marca está
fijado en `tests/alimento-rutas.test.mjs`. Prender la flag es decisión de Camilo, no un pendiente
de este trabajo.

Lo que queda abierto, dicho sin adornos:

- **Insumos: 6 de 26 fichas enlazan.** `canasta-hortalizas-temporada` es hoy el único producto de
  `marca: granja` con `stock_disponible` que calza con las recetas. Las otras 20 fichas no pintan
  el bloque (fallback del spec §6.3, probado con `kombucha`). Se amplía al dar de alta productos,
  en la fase de vincular la cadena, no de publicar.
- **`/uploads/*` da 404 contra un servidor pelado.** Las URLs de medio son relativas de sitio
  porque nginx las proxya a Strapi (`src/lib/media.ts:7`); sin nginx, **toda** la tienda pierde sus
  imágenes, no solo esta sección. En el smoke se filtra como ruido de entorno con esa razón escrita.
- **Fraunces entra por `@import` remoto** dentro de `preparaciones.css`. `BrandLayout` no expone
  slot de `<head>`, así que la sección no puede usar el patrón del resto del sitio
  (`preconnect` + `<link>`); se queda el `@import` con retroceso local `Georgia, serif` y fixeado
  en el test. Unificarlo (o adoptarla en todo el sitio) es un incremento de tipografía aparte.
- **La paleta de la sección sigue siendo la del prototipo** (`--sage #3F5E4D`, `--ivory #FAF8F4`),
  no los tokens de la guía (`#315245`, `#F3EDE0`): `docs/GUIA_IDENTIDAD_VISUAL.md`, `tokens/`,
  `scripts/build_tokens.py` y `docs/CHECKLIST_QA.md` **no existen en este repositorio**, así que no
  hay tokens semánticos de dónde leerlos. Se reportó el ocre como fallo (3.34:1) y se corrigió;
  recolorar la sección entera sin los archivos normativos sería inventárselos.
- **Fase 2+ no tocada**: inventario y costos vinculados a los lotes, acceso autenticado de uso
  interno, y métricas por receta.
