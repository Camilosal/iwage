# Contenido formativo por actor y marca (KH-10) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Direccionar el contenido formativo por actor × marca × ancla de sitio — roles funcionales en `aliado` (app_reservas), campos `actores_objetivo`/`anclas_sitio` en `recurso-conocimiento` y filtros `actor`/`ancla` en la API pública (app_formacion), y bloques formativos por página en el sitio (app_iwage) — sin crear colecciones nuevas, sin tocar `aliado.tipo` y sin nuevas URLs públicas.

**Architecture:** Tres campos aditivos y cuatro catálogos normativos sobre las colecciones existentes. `app_reservas` es la fuente de verdad del rol (`aliado.roles`); `app_formacion` lo refleja en `marca-origen.aliado_roles` mediante el patrón de sincronización `sincronizado_reservas_*` en lugar de ampliar el claim del SSO HMAC; el recurso declara audiencia y anclas, y el filtro se aplica **en memoria** sobre el catálogo que ya carga `loadPublicCatalog()`. `app_iwage` resuelve path→clave, consulta la API pública con timeout y degrada a vacío, y solo entonces suprime el banner de marca.

**Tech Stack:** Astro 7 SSR (output `server`) en los tres frontends, Strapi 5 embebido (`strapi/src/api/*/content-types/*/schema.json`), Tailwind 4, `node:test` + `node:assert/strict` sin runner externo, `AbortSignal.timeout`, HMAC `x-sync-token` / `X-Sync-Token` ya vigentes.

**Spec:** `docs/superpowers/specs/2026-12-04-contenido-formativo-actores-iwage-design.md` (este repo).
**Alcance:** `KH-10.1`, `KH-10.2` y `KH-10.3` — la infraestructura de direccionamiento. `KH-10.4` (producir el contenido por marca: núcleo transversal y los seis bloques de la matriz §7 del spec) queda **fuera**: el propio §10 lo manda a su ciclo spec → plan por marca, y el ADR §6.4 lo lista como línea separada de producción, no de plataforma. Este plan entrega el mecanismo; el contenido es otro plan por marca.
**ADR que gobierna:** `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/adr/ADR-008-direccionamiento-por-actor-anclas-sitio-y-roles-aliado-kh10.md` — estado `Propuesto`. Cuando el ADR y el spec discrepan, **manda el ADR** (jerarquía de `docs/kh-00/`). Las discrepancias detectadas están listadas en "Decisiones abiertas" al final.

## Global Constraints

- **AJ-03 — sin autorización no hay implementación:** ninguna tarea de código (3 en adelante) comienza antes de que el Task 2 cierre con ADR-008 en estado `Aprobado` firmado por dirección. Hasta entonces esto es diseño.
- **AJ-05 — entorno:** todo se ejecuta primero en `formacion_staging` y en entornos aislados de `app_reservas`. Nada toca producción en este plan.
- **AJ-03 — no editar la copia de compatibilidad** `docs/Plan Maestro de Iwagé Conocimiento.md`.
- **Ninguna colección nueva:** exactamente `aliado.roles`, `recurso-conocimiento.actores_objetivo`, `recurso-conocimiento.anclas_sitio`, `marca-origen.aliado_roles`, `marca-origen.sincronizado_reservas_roles_at`. El modelo sigue dentro del núcleo 6+11 de ADR-001.
- **`aliado.tipo` no se modifica ni se retira.** `TIPOS_ALIADO_ADMIN` (`/home/ubuntu/negocio/data/app_reservas/src/pages/api/admin/aliados/index.ts:13`) y su lectura en `src/pages/aliados.astro:37,158` siguen operando igual.
- **Regla de no colisión de nombres:** los roles funcionales nunca se llaman `rol` ni `role`. Se exponen como `roles` (reservas), `actores_objetivo` (recurso) y `aliado_roles` (reflejo). Ninguna lectura existente de `role` (SSO `session.rol`, `studioScope.role`) cambia de significado.
- **Catálogos verbatim:** `ROLES_ALIADO = ['titular','operador','anfitrion_guia','proveedor']` (4, sin `cliente`); `ACTORES_OBJETIVO = ['cliente','titular','operador','anfitrion_guia','proveedor']` (5); `STAGES_JOURNEY = ['tramo_inicio','tramo_operacion','tramo_decisiones','tramo_colectivo','tramo_continuidad']`.
- **`ANCLAS_SITIO`:** solo páginas de lista o de rol, nunca rutas con parámetro dinámico. 28 claves (la lista exacta está en el Step 3 del Task 7). `meliponas/trazabilidad` queda **excluida**: no es una ruta del sitio.
- **Contrato de lectura:** `/api/public/recursos` incorpora `ancla` y `actor`, y devuelve solo `estado_editorial IN ['publicado','en_actualizacion']`.
- **Filtrado en memoria, no en Strapi:** `loadPublicCatalog()` trae el catálogo publicado (pageSize 250) y `filterPublicResources` filtra en JS. Un filtro nuevo va en `kh-catalog-core.mjs`, no en el query de Strapi.
- **Degradación:** ante fallo o timeout, `FormacionParaPagina` no renderiza nada (ni estado vacío, ni enlace roto) y `FormacionMarcaBanner` permanece.
- **`disponibilidad_comercial: pausada`** es el único mecanismo de bloqueo editorial de KH-10; un recurso pausado no es enlazable desde anclas.
- **Cero contenido de reseñas de Hospeda** visible en producción mientras no exista la entidad `reseña` ni el flujo post-estadía.
- **Suites:** los tres repos corren `node --test tests/*.test.mjs` vía `npm test`.
- **Nada de `astro build` ni `astro dev` contra `dist/` en los tres repos:** los sitios se sirven con `node ./dist/server/entry.mjs` y hay procesos vivos leyéndolo. Construir, reiniciar y desplegar son pasos del propietario en ventana de mantenimiento. Las verificaciones de esta plan son `node --test`, `npm test` y lecturas de disco; las pruebas de render se hacen con el servidor de desarrollo solo donde el plan lo dice explícitamente, y siempre con su `astro dev stop`.
- **Monturas reales de los contenedores Strapi (verificadas con `docker inspect` el 2026-12-04):** el contenedor `reservas_strapi` monta `/home/ubuntu/negocio/data/app_reservas/strapi` entero en `/opt/app` y corre `strapi develop` como root — por eso editar un `schema.json` de Reservas reinicia la instancia viva y regenera `strapi/types/**` al instante; ninguna tarea de este plan toca `app_reservas/strapi/**`. El contenedor `formacion_strapi` monta solo `strapi/private-files` y `strapi/public/uploads`: el código y los esquemas de `app_formacion/strapi` **no** están montados, así que editar `recurso-conocimiento/schema.json` (Task 8) queda inerte hasta que el propietario reconstruya la imagen o reinicie. Escribir el esquema en disco no es desplegarlo, y desplegarlo no es tarea de este plan.
- **Ni un solo script toca la red sin el propietario:** no leer `.env`, no pedir tokens, no ejecutar el `--apply` del backfill. Los scripts de mantenimiento se entregan con el comando exacto para que los corra quien puede distinguir staging de producción.
- **Sin enlaces relativos cross-brand** en `app_iwage`: todo enlace a otra marca usa `urlMarca(slug, path)` de `src/lib/brand-domains.ts:10`.

## File Structure

| Repo | Acción | Archivo | Responsabilidad |
|---|---|---|---|
| app_iwage | Modificar | `tests/schema-bitacora.test.mjs:147-151`, `tests/granja-nav-puertas.test.mjs:24` | Devolver la suite a verde tras el renombre BioCorral |
| app_formacion | Modificar | `docs/kh-00/adr/ADR-008-…-kh10.md` | `Propuesto` → `Aprobado` |
| app_formacion | Modificar | `docs/kh-00/ROADMAP.md`, `docs/kh-00/INDICE-DOCUMENTACION-VIGENTE.md` | Fila KH-10 y registro maestro del ADR |
| app_formacion | Modificar | `docs/kh-00/VOCABULARIO-Y-ESTADOS.md` | Cuatro secciones de catálogo normativo nuevas |
| app_formacion | Crear | `tests/kh10-vocabulario-normativo.test.mjs` | Que el vocabulario normativo y el código no diverjan |
| app_reservas | Crear | `src/lib/roles-aliado.mjs` | `ROLES_ALIADO`, derivación pura y normalización |
| app_reservas | Crear | `tests/roles-aliado.test.mjs` | Contratos del catálogo y del backfill |
| app_reservas | Modificar | `strapi/src/api/aliado/content-types/aliado/schema.json` | `roles` (json, default `[]`) |
| app_reservas | Modificar | `src/pages/api/admin/aliados/index.ts`, `src/pages/api/admin/aliados/[id].ts` | Validación en POST y PUT |
| app_reservas | Crear | `scripts/backfill-roles-aliado.mjs` | Backfill `dry-run` → ejecución |
| app_reservas | Crear | `src/pages/api/admin/aliados/roles.ts` | Proyección mínima de `roles` para el reconciliador |
| app_reservas | Modificar | `src/middleware.ts:190-195` | Registrar esa ruta en el allowlist de `x-sync-token` |
| app_formacion | Modificar | `src/lib/kh-domain-core.mjs` | `ACTORES_OBJETIVO`, `ANCLAS_SITIO`, `STAGES_JOURNEY` + validación |
| app_formacion | Modificar | `strapi/src/api/recurso-conocimiento/content-types/recurso-conocimiento/schema.json` | `actores_objetivo`, `anclas_sitio` |
| app_formacion | Modificar | `tests/kh-schemas-strapi.test.mjs` | Contrato de atributos de Strapi |
| app_formacion | Modificar | `src/lib/kh-catalog-core.mjs:312-316, 399-402, 409-433` | Proyección, facets y filtros `actor`/`ancla` |
| app_formacion | Modificar | `src/pages/api/public/recursos/index.ts:29-41` | Parsing de los dos parámetros nuevos |
| app_formacion | Crear | `tests/kh10-actores-anclas.test.mjs` | Intersección actor × marca × ancla y rechazo de claves inválidas |
| app_formacion | Modificar | `src/pages/operacion/recursos/[slug].astro:107,234-244`, `src/pages/api/operacion/recursos/index.ts:262` | Edición por checkboxes y passthrough validado |
| app_formacion | Modificar | `strapi/src/api/marca-origen/content-types/marca-origen/schema.json` | `aliado_roles`, `sincronizado_reservas_roles_at` |
| app_formacion | Crear | `src/lib/roles-reflejo.ts` + `tests/kh10-roles-reflejo.test.mjs` | Reconciliador inbound Reservas→Formación |
| app_formacion | Modificar | `src/pages/api/operacion/sync-reservas.ts` | Disparar el reflejo con el mecanismo de sync ya vigente |
| app_iwage | Crear | `src/lib/formacion-anclas.ts` | Registro path→clave, consulta, timeout y degradado |
| app_iwage | Crear | `src/components/brand/FormacionParaPagina.astro` | Bloque contextual por página |
| app_iwage | Crear | `tests/formacion-anclas.test.mjs`, `tests/formacion-para-pagina.test.mjs` | Degradación y regla de supresión |
| app_iwage | Modificar | Páginas del registro de anclas (Task 14) | Montaje del bloque |

---

### Task 1: Devolver la suite de `app_iwage` a verde tras el renombre BioCorral

**Contexto:** el commit `08f4cd0` cambió `gallinero.iwage.co` → `biocorral.iwage.co` en `src/config/brands/granja.ts` y `src/lib/schema-bitacora.ts` sin actualizar los contratos que fijaban el dominio viejo. La suite está en 838/842 y dos fallos son de esa causa. Las otras dos fallas (`tests/polizas-operacion.test.mjs`, que importan `strapi/src/utils/polizas.mjs`) son preexistentes y **no** se tocan aquí: se reportan aparte.

**Files:**
- Modify: `tests/schema-bitacora.test.mjs:147-151`
- Modify: `tests/granja-nav-puertas.test.mjs:24`

**Interfaces:**
- Produces: baseline verde para `app_iwage` salvo las 2 fallas preexistentes de pólizas. Todas las verificaciones posteriores del plan se leen contra este baseline.

- [ ] **Step 1: Confirmar exactamente qué falla y por qué**

Run: `node --test tests/schema-bitacora.test.mjs tests/granja-nav-puertas.test.mjs 2>&1 | grep -E "^not ok|Expected|Received|gallinero|biocorral" | head -20`
Expected: dos `not ok` — `softwareElGallinero: enlaza https://gallinero.iwage.co/#software…` y `BioCorral vive en el menú Más como enlace externo…`, con el código produciendo `biocorral.iwage.co`.

- [ ] **Step 2: Actualizar las aserciones al dominio canónico**

En `tests/schema-bitacora.test.mjs`, las líneas 147, 150 y 151 pasan de `gallinero` a `biocorral`:

```js
test('softwareElGallinero: enlaza https://biocorral.iwage.co/#software con el ecosistema e Iwagé Granja', () => {
  // ...
  assert.equal(sw['@id'], 'https://biocorral.iwage.co/#software');
  assert.equal(sw.url, 'https://biocorral.iwage.co');
```

En `tests/granja-nav-puertas.test.mjs:24`:

```js
  assert.match(config, /href: 'https:\/\/biocorral\.iwage\.co'/);
```

El nombre de la función `softwareElGallinero()` **no** cambia: es identificador interno y el propio plan lo referencia (ADR-008 conserva el identificador legado en los símbolos de código, igual que `app_iwagranja` como slug de marca).

- [ ] **Step 3: Inventariar el resto de referencias, sin corregirlas a ciegas**

Run: `grep -rn "gallinero\.iwage\.co" src/`
Expected: **una sola** coincidencia verificada al escribir este plan — `src/pages/ayuda/equipo/pagos.astro:77`, que describe el comercio Wompi compartido con el módulo avícola. No es un enlace de marca: afirma cómo se ve el descriptor de pago real. Cambiarlo haría falsa la página si el comercio de Wompi sigue llamándose así. **Reportarlo al propietario y no tocarlo en este plan.**

En `tests/` quedan tres coincidencias en la línea 147, 150 y 151 de `schema-bitacora.test.mjs`: la 147 es el **nombre** del test, que se reescribe junto con las aserciones; el identificador de función `softwareElGallinero()` en `src/lib/schema-bitacora.ts` **no** cambia (regla de identificadores internos legados).

- [ ] **Step 4: Correr la suite completa**

Run: `npm test 2>&1 | tail -8`
Expected: `# fail 2` y nada más — las dos fallas de `polizas-operacion`. Si el conteo es distinto, detenerse e investigar antes de commitear.

- [ ] **Step 5: Commit**

```bash
git add tests/schema-bitacora.test.mjs tests/granja-nav-puertas.test.mjs
git commit -m "test(iwage): alinea los contratos de dominio con biocorral.iwage.co"
```

---

### Task 2: Aprobación y registro de gobierno de ADR-008 (gate humano)

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/adr/ADR-008-direccionamiento-por-actor-anclas-sitio-y-roles-aliado-kh10.md:3`
- Modify: `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/ROADMAP.md`
- Modify: `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/INDICE-DOCUMENTACION-VIGENTE.md`

**Interfaces:**
- Produces: `ADR-008: Aprobado` como precondition de las Tareas 3–15. Sin este paso, el resto del plan está bloqueado por AJ-03.

- [ ] **Step 1: Detenerse y pedir aprobación explícita a dirección**

No editar nada hasta que el propietario confirme por escrito la aprobación de ADR-008. La aprobación debe cubrir las tres decisiones que el ADR deja pendientes en su §8: estado del ADR, fila en `INDICE-DOCUMENTACION-VIGENTE.md` y entrada `KH-10` en `ROADMAP.md`.

- [ ] **Step 2: Cambiar el estado del ADR**

Reemplazar la línea 3 del ADR:

```markdown
- **Estado:** **Aprobado** el `2026-12-04` por Arquitectura / Dirección. `AJ-03` satisfecho: autoriza `KH-10.1`, `KH-10.2` y `KH-10.3`. `KH-10.4` queda fuera (cada marca con su propio ciclo spec → plan).
```

- [ ] **Step 3: Registrar la entrada KH-10 en el roadmap**

Añadir al final de la sección de épicas de `ROADMAP.md` (después de `KH-09`), copiando el formato de la fila vecina:

```markdown
| `KH-10` | Direccionamiento por actor, anclas de sitio y roles funcionales de aliado | `ADR-008` | `Propuesto` → `En curso` | `KH-10.1` roles en `app_reservas` · `KH-10.2` actor y anclas en `app_formacion` · `KH-10.3` vinculación en `app_iwage` |
```

- [ ] **Step 4: Fijar la fila en el índice de documentación vigente**

Añadir la fila de ADR-008 en la tabla de `INDICE-DOCUMENTACION-VIGENTE.md` con estado `Aprobado` y fecha, junto a las de ADR-006 y ADR-007.

- [ ] **Step 5: Verificar consistencia**

Run: `cd /home/ubuntu/negocio/data/app_formacion && grep -rn "ADR-008" docs/kh-00/ROADMAP.md docs/kh-00/INDICE-DOCUMENTACION-VIGENTE.md docs/kh-00/CHANGELOG.md && grep -n "^\- \*\*Estado" docs/kh-00/adr/ADR-008-direccionamiento-por-actor-anclas-sitio-y-roles-aliado-kh10.md`
Expected: ADR-008 citado en los tres documentos y el estado `Aprobado` visible.

- [ ] **Step 6: Commit**

```bash
git add docs/kh-00/
git commit -m "docs(kh-10): acepta ADR-008 y registra la epica en roadmap e indice"
```

---

### Task 3: Catálogos normativos en `VOCABULARIO-Y-ESTADOS.md` con test de consistencia

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/VOCABULARIO-Y-ESTADOS.md` — **las secciones 6 y 7 ya están redactadas en el árbol de trabajo, sin commitear** (se escribieron al cerrar el diseño). Esta tarea las deja bajo test, no las escribe de nuevo.
- Test: `/home/ubuntu/negocio/data/app_formacion/tests/kh10-vocabulario-normativo.test.mjs`

**Interfaces:**
- Produces: `## 6. Actores, Roles y Momentos del Recorrido` (`### ROLES_ALIADO`, `### ACTORES_OBJETIVO`, `### STAGES_JOURNEY`) y `## 7. Anclas de Sitio` (`### ANCLAS_SITIO`), todos los valores en backtick. El Task 7 exige que `kh-domain-core.mjs` coincida con este documento.

- [ ] **Step 1: Escribir el test del documento**

El test lee el documento contra los valores **inline**, no importando `kh-domain-core.mjs`: en este punto del plan los catálogos de código aún no existen (los crea el Task 7) y una tarea no puede quedar en rojo por depender de la siguiente. El Task 7 fija el otro lado del contrato con `assert.deepEqual` sobre las mismas listas.

```js
// tests/kh10-vocabulario-normativo.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const doc = readFileSync(fileURLToPath(new URL('../docs/kh-00/VOCABULARIO-Y-ESTADOS.md', import.meta.url)), 'utf8');

const ROLES_ALIADO = ['titular', 'operador', 'anfitrion_guia', 'proveedor'];
const ACTORES_OBJETIVO = ['cliente', 'titular', 'operador', 'anfitrion_guia', 'proveedor'];
const STAGES_JOURNEY = ['tramo_inicio', 'tramo_operacion', 'tramo_decisiones', 'tramo_colectivo', 'tramo_continuidad'];
const ANCLAS_SITIO = [
  'hospeda/propietarios', 'hospeda/propietarios/modelo-alianzas', 'hospeda/propietarios/valoracion', 'hospeda/alojamientos', 'hospeda/ayuda',
  'naturaleza/se-anfitrion', 'naturaleza/anfitriones', 'naturaleza/experiencias', 'naturaleza/programas', 'naturaleza/ayuda',
  'tierras/comprar', 'tierras/vender', 'tierras/vender/recursos', 'tierras/protocolo-vap', 'tierras/territorio', 'tierras/lab', 'tierras/propiedades',
  'cafe/proveedores', 'cafe/menu', 'cafe/visitantes', 'cafe/recetas',
  'meliponas/polinizacion', 'meliponas/tienda', 'meliponas/proyectos',
  'granja/visitas', 'granja/servicios', 'granja/subsistemas', 'granja/tienda',
];

// Lee SOLO el cuerpo de la seccion pedida. El resto del documento menciona claves en prosa
// (`marca/seccion` como formato, `hospeda/alojamientos/[slug]` como contraejemplo,
// `meliponas/trazabilidad` como exclusion documentada) y contaría como falso positivo.
function seccion(nombre) {
  const lineas = doc.split('\n');
  const i = lineas.findIndex((l) => l.trim() === `### ${nombre}`);
  assert.notEqual(i, -1, `falta la seccion ### ${nombre}`);
  const cuerpo = [];
  for (let j = i + 1; j < lineas.length; j++) {
    if (/^#{1,6}\s/.test(lineas[j]) || lineas[j].trim() === '---') break;
    cuerpo.push(lineas[j]);
  }
  return cuerpo;
}

const backticks = (l) => [...l.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

// Valores de catalogo = los backticks de los bullets. Una clave declarada solo en prosa no cuenta,
// y un valor movido de seccion tampoco: cada catalogo se compara contra su propia lista.
function valoresDeBullets(nombre) {
  return seccion(nombre).filter((l) => l.startsWith('- ')).flatMap(backticks);
}

function clavesDeTabla(nombre) {
  return seccion(nombre).filter((l) => l.startsWith('| ') && !l.startsWith('|---')).flatMap(backticks);
}

for (const [nombre, valores] of Object.entries({ ROLES_ALIADO, ACTORES_OBJETIVO, STAGES_JOURNEY })) {
  test(`${nombre} declara exactamente sus valores, y solo los suyos`, () => {
    assert.deepEqual(valoresDeBullets(nombre), valores);
  });
}

test('ANCLAS_SITIO declara las veintiocho claves de la tabla y exclue la inexistente', () => {
  const claves = clavesDeTabla('ANCLAS_SITIO');
  assert.equal(claves.length, 28, `la tabla declara ${claves.length} claves, no 28`);
  assert.deepEqual([...claves].sort(), [...ANCLAS_SITIO].sort());
  assert.ok(!claves.includes('meliponas/trazabilidad'), 'meliponas/trazabilidad no existe como pagina');
});

test('las secciones 6 y 7 existen con su numeracion de nivel dos', () => {
  assert.match(doc, /^## 6\. Actores, Roles y Momentos del Recorrido/m);
  assert.match(doc, /^## 7\. Anclas de Sitio/m);
});
```

- [ ] **Step 2: Correr para ver qué falta**

Run: `cd /home/ubuntu/negocio/data/app_formacion && node --test tests/kh10-vocabulario-normativo.test.mjs`
Expected: PASS o FAIL según el borrador. Si falla, el mensaje dice exactamente qué subtítulo o qué valor en backtick falta — ese es el trabajo del Step 3.

- [ ] **Step 3: Completar el borrador del vocabulario**

Las secciones ya están redactadas en el árbol de trabajo (el documento pasó de 110 a 171 líneas). Ajustar lo que el test señale. No usar un `grep` para contar claves: devuelve 30 porque el documento también menciona `marca/seccion` como formato de la clave y explica que `meliponas/trazabilidad` está **excluida** por no existir como página. El test es la autoridad.

Estructura esperada: `## 6. Actores, Roles y Momentos del Recorrido` con `### ROLES_ALIADO`, `### ACTORES_OBJETIVO`, `### STAGES_JOURNEY`, y `## 7. Anclas de Sitio` con `### ANCLAS_SITIO`.

Corrección de fondo en la frase de apertura de la sección 6: dice «Tres catálogos que se excluyen entre sí por semántica», y es falsa tal cual — `ACTORES_OBJETIVO` contiene los cuatro valores de `ROLES_ALIADO`. Además justifica con `contextos_uso`/`momentos_necesidad`, que no son ninguno de los tres. Reemplazar por la versión cierta: tres ejes distintos (identidad de aliado, audiencia del recurso, momento del recorrido), con `ACTORES_OBJETIVO` = `ROLES_ALIADO` + `cliente`, y esos dos sin confundirse con `contextos_uso`/`momentos_necesidad`. Un documento canónico que afirma una disyunción inexistente es exactamente lo que invita a un agente futuro a «reconciliar» catálogos que no se reconcilian.

- [ ] **Step 4: No tocar `kh-domain-core.mjs` en esta tarea**

Este test es verde solo con el documento: no importa código. La otra mitad del contrato la fija el Task 7, que compara las listas exportadas de `kh-domain-core.mjs` con los mismos valores literales. Así ninguna tarea queda en rojo esperando a la siguiente.

- [ ] **Step 5: Correr para verlo pasar y commit**

Run: `node --test tests/kh10-vocabulario-normativo.test.mjs`
Expected: PASS (5 tests).

```bash
git add docs/kh-00/VOCABULARIO-Y-ESTADOS.md tests/kh10-vocabulario-normativo.test.mjs
git commit -m "docs(kh-10): declara los cuatro catalogos normativos y su test de consistencia"
```

---

### Task 4: Catálogo `ROLES_ALIADO` y derivación pura en `app_reservas`

**Files:**
- Create: `/home/ubuntu/negocio/data/app_reservas/src/lib/roles-aliado.mjs`
- Test: `/home/ubuntu/negocio/data/app_reservas/tests/roles-aliado.test.mjs`

**Interfaces:**
- Produces: `ROLES_ALIADO` (array congelado), `normalizarRoles(entrada): string[]`, `derivarRoles({ tipo, origenes, mismoLiquidador }): { roles: string[], pendiente: boolean }`. Consumen: Task 5 (guards), Task 6 (script de backfill), Task 11 (endpoint de lectura).
- Formato `.mjs` deliberado y con precedente en el repo: `src/lib/` ya tiene nueve módulos puros en `.mjs` (`alojamientos-paquetes.mjs`, `liquidaciones-core.mjs`, `formacion-outbox-core.mjs`, `cac-metrics.mjs`…) que `node --test` importa directo, sin `loader` ni `strip-types` — ver `tests/alojamientos-paquetes.test.mjs:3`. Un `.ts` no sería importable por la suite.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/roles-aliado.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLES_ALIADO, normalizarRoles, derivarRoles } from '../src/lib/roles-aliado.mjs';

test('el catalogo tiene los cuatro roles funcionales y no incluye cliente', () => {
  assert.deepEqual([...ROLES_ALIADO], ['titular', 'operador', 'anfitrion_guia', 'proveedor']);
  assert.deepEqual(normalizarRoles(['cliente']), [], 'cliente no es un rol de aliado');
});

test('normalizarRoles dedupa, recorta y descarta valores fuera de catalogo', () => {
  assert.deepEqual(normalizarRoles([' titular ', 'titular', 'fantasma', null]), ['titular']);
  assert.deepEqual(normalizarRoles('no-es-arreglo'), []);
  assert.deepEqual(normalizarRoles(undefined), []);
});

test('derivarRoles mapea los tipos no comodines sin consultar origenes', () => {
  assert.deepEqual(derivarRoles({ tipo: 'anfitrion', origenes: [] }), { roles: ['anfitrion_guia'], pendiente: false });
  assert.deepEqual(derivarRoles({ tipo: 'proveedor', origenes: [] }), { roles: ['proveedor'], pendiente: false });
  assert.deepEqual(derivarRoles({ tipo: 'operador', origenes: [] }), { roles: ['operador'], pendiente: false });
});

test('el comodin se resuelve por origen y marca pendiente si no tiene origenes', () => {
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_gestion'] }), { roles: ['titular'], pendiente: false });
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_naturaleza'] }), { roles: ['anfitrion_guia'], pendiente: false });
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: [] }), { roles: [], pendiente: true });
});

test('un titular que no se liquida solo no recibe operador', () => {
  assert.deepEqual(derivarRoles({ tipo: 'operador', origenes: [], mismoLiquidador: true }).roles, ['operador']);
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_tierras'], mismoLiquidador: true }), { roles: ['titular', 'operador'], pendiente: false });
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_tierras'], mismoLiquidador: false }), { roles: ['titular'], pendiente: false });
});

test('el catalogo esta congelado', () => {
  assert.ok(Object.isFrozen(ROLES_ALIADO));
});

test('los origenes se acumulan y el orden de entrada no cambia el resultado', () => {
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_naturaleza', 'iwage_tierras'] }), { roles: ['titular', 'anfitrion_guia'], pendiente: false });
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_tierras', 'iwage_naturaleza'] }).roles, ['titular', 'anfitrion_guia']);
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: [' iwage_gestion ', 'iwage_gestion'] }).roles, ['titular'], 'recorta y dedupa');
});

test('iwage_hospeda es la misma marca que iwage_gestion', () => {
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_hospeda'] }), { roles: ['titular'], pendiente: false });
});

test('un origen permitido pero de marca de operacion propia queda pendiente', () => {
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_cafe'] }), { roles: [], pendiente: true });
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_granja', 'iwage_meliponas'] }), { roles: [], pendiente: true });
});

test('un tipo fuera del vocabulario o una llamada sin argumentos queda pendiente', () => {
  assert.deepEqual(derivarRoles({ tipo: 'cliente', origenes: ['iwage_gestion'] }), { roles: [], pendiente: true });
  assert.deepEqual(derivarRoles({} ), { roles: [], pendiente: true });
});

test('el operador extra solo lo gana el titular', () => {
  assert.deepEqual(derivarRoles({ tipo: 'aliado', origenes: ['iwage_naturaleza'], mismoLiquidador: true }), { roles: ['anfitrion_guia'], pendiente: false });
  assert.deepEqual(derivarRoles({ tipo: 'anfitrion', origenes: ['iwage_tierras'], mismoLiquidador: true }), { roles: ['anfitrion_guia'], pendiente: false });
});
```

- [ ] **Step 2: Correr para verlos fallar**

Run: `cd /home/ubuntu/negocio/data/app_reservas && node --test tests/roles-aliado.test.mjs`
Expected: FAIL — `Cannot find module '../src/lib/roles-aliado.mjs'`.

- [ ] **Step 3: Implementar el módulo**

```js
// src/lib/roles-aliado.mjs
export const ROLES_ALIADO = Object.freeze(['titular', 'operador', 'anfitrion_guia', 'proveedor']);
const SET = new Set(ROLES_ALIADO);

const TIPO_A_ROL = { anfitrion: 'anfitrion_guia', proveedor: 'proveedor', operador: 'operador' };
// `iwage_hospeda` es alias de marca de `iwage_gestion`: ORIGEN_META (portal-ui.ts:12-24) les da
// idéntico label/imagen/URL y el spec §2 los declara mapeados (reservas-sync.ts:86).
const COMODIN_POR_ORIGEN = { iwage_gestion: 'titular', iwage_hospeda: 'titular', iwage_tierras: 'titular', iwage_naturaleza: 'anfitrion_guia' };
const ORDEN_ROL = new Map(ROLES_ALIADO.map((r, i) => [r, i]));

export function normalizarRoles(entrada) {
  if (!Array.isArray(entrada)) return [];
  return [...new Set(entrada.map((r) => String(r || '').trim()).filter((r) => SET.has(r)))];
}

export function derivarRoles({ tipo, origenes = [], mismoLiquidador = false } = {}) {
  const directo = TIPO_A_ROL[tipo];
  if (directo) return { roles: [directo], pendiente: false };
  if (tipo !== 'aliado') return { roles: [], pendiente: true };

  // Acumulables, no excluyentes (spec §4.1): un aliado con recursos de dos marcas recibe los dos
  // roles. Se ordena por posicion del catalogo para que el backfill del Task 6 sea reproducibile
  // sin depender del orden del array `json` que devuelve Strapi.
  const roles = normalizarRoles(origenes.map((o) => COMODIN_POR_ORIGEN[String(o || '').trim()]));
  if (roles.length === 0) return { roles: [], pendiente: true };
  if (roles.includes('titular') && mismoLiquidador) roles.push('operador');
  return { roles: roles.sort((a, b) => ORDEN_ROL.get(a) - ORDEN_ROL.get(b)), pendiente: false };
}
```

- [ ] **Step 4: Correr para verlos pasar**

Run: `node --test tests/roles-aliado.test.mjs`
Expected: PASS (11 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/roles-aliado.mjs tests/roles-aliado.test.mjs
git commit -m "feat(aliados): catalogo ROLES_ALIADO y derivacion pura para KH-10.1"
```

---

### Task 5: Campo `roles` en `aliado` y validación en el admin de Reservas

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_reservas/strapi/src/api/aliado/content-types/aliado/schema.json` (nuevo atributo junto a `metadata`, L61-63)
- Modify: `/home/ubuntu/negocio/data/app_reservas/src/pages/api/admin/aliados/index.ts` (guard POST, junto a L77)
- Modify: `/home/ubuntu/negocio/data/app_reservas/src/pages/api/admin/aliados/[id].ts` (guard PUT, junto a L42-47)
- Test: `/home/ubuntu/negocio/data/app_reservas/tests/admin-aliados-roles.test.mjs`

**Interfaces:**
- Consumes: `normalizarRoles(entrada): string[]` del Task 4. La validación es por comparación de longitudes (`crudos.length !== roles.length`): todo valor fuera de `ROLES_ALIADO` lo descarta `normalizarRoles`, así que la ruta no importa el catálogo directamente. No existe `esRolAliado`: ese helper se eliminó del Task 4 por YAGNI.
- Produces: `aliado.roles: string[]` (default `[]`) persistido por el admin. Lo consumen el backfill (Task 6) y el endpoint de lectura (Task 11).

- [ ] **Step 1: Añadir el atributo al schema**

En `schema.json`, dentro de `attributes`, después de `metadata`:

```json
    "roles": {
      "type": "json",
      "default": []
    }
```

`tipo` queda intacto (L22-32). `draftAndPublish` sigue en `false`.

- [ ] **Step 2: Escribir el test que falla**

```js
// tests/admin-aliados-roles.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');
const schema = JSON.parse(lee('strapi/src/api/aliado/content-types/aliado/schema.json'));

test('aliado declara roles aditivo y conserva tipo intacto', () => {
  assert.equal(schema.attributes.roles.type, 'json');
  assert.deepEqual(schema.attributes.roles.default, []);
  assert.notEqual(schema.attributes.roles.required, true, 'roles no puede ser obligatorio: [] es estado legal');
  assert.equal(schema.options.draftAndPublish, false, 'KH-10 no cambia el ciclo de publicacion');
  assert.deepEqual(schema.attributes.tipo.enum, ['operador', 'aliado', 'anfitrion', 'proveedor']);
});

// (ruta, llamada que escribe, regex que prueba que el payload persiste roles)
const CONTRATO = [
  ['src/pages/api/admin/aliados/index.ts', 'strapiCreate', /strapiCreate<any>\('aliados',\s*\{[\s\S]*?\broles,/],
  ['src/pages/api/admin/aliados/[id].ts', 'strapiUpdate', /patch\.roles\s*=\s*roles/],
];

for (const [ruta, llamada, persiste] of CONTRATO) {
  test(`${ruta} valida roles contra el catalogo antes de escribir`, () => {
    const src = lee(ruta);
    assert.match(src, /from '.*roles-aliado/);
    assert.match(src, /normalizarRoles/);
    assert.match(src, /Roles de aliado inválidos/);
    assert.match(src, /!Array\.isArray\(body\.roles\)/, 'un payload no-array no debe borrarselo en silencio');
    assert.match(src, persiste, 'el guard valida pero el payload nunca persiste roles');
    const escribe = src.indexOf(llamada + '<'); // la llamada genérica (`strapiCreate<any>`), no la línea de import
    assert.ok(escribe > -1, `no existe la llamada ${llamada}`);
    assert.ok(src.indexOf('Roles de aliado inválidos') < escribe, 'el guard debe rechazar antes de escribir');
  });
}
```

- [ ] **Step 3: Correr para verlos fallar**

Run: `node --test tests/admin-aliados-roles.test.mjs`
Expected: FAIL en los tres tests (schema sin `roles`, rutas sin validación).

- [ ] **Step 4: Importar con ruta relativa**

`app_reservas` define el alias `@/*` en `tsconfig.json:7-9`, pero **todas** las rutas de `src/pages/api/admin/aliados/` importan con relativo (`[id].ts:3-8`: `import { invalidateCache, strapiFetch, strapiUpdate } from '../../../../lib/strapi';`). Seguir el patrón del archivo, no el alias:

```ts
import { normalizarRoles } from '../../../../lib/roles-aliado.mjs';
```

- [ ] **Step 5: Validar en el POST**

En `index.ts`, el payload se construye inline en `strapiCreate<any>('aliados', {…})` (L113-121) — no hay objeto intermedio. Calcular el rol junto a `origenes` (L88) y validarlo antes del `try`:

```ts
  const origenes = normalizarOrigenes(body.origenes);

  if (body.roles !== undefined && !Array.isArray(body.roles)) {
    return json({ error: 'Roles de aliado inválidos.' }, 400);
  }
  const crudos = Array.isArray(body.roles) ? body.roles : [];
  const roles = normalizarRoles(crudos);
  if (crudos.length !== roles.length) {
    return json({ error: 'Roles de aliado inválidos.' }, 400);
  }
```

y agregar `roles,` a la literal de `strapiCreate`, junto a `origenes,`.

- [ ] **Step 6: Validar en el PUT**

En `[id].ts`, replicar sobre `patch` (el objeto que se construye campo por campo desde L36, mismo estilo que el bloque de `origenes` en L48-53):

```ts
    if (body.roles !== undefined) {
      if (!Array.isArray(body.roles)) {
        return json({ error: 'Roles de aliado inválidos.' }, 400);
      }
      const crudos = body.roles;
      const roles = normalizarRoles(crudos);
      if (crudos.length !== roles.length) {
        return json({ error: 'Roles de aliado inválidos.' }, 400);
      }
      patch.roles = roles;
    }
```

Un payload `roles: 'titular'` (no-array) debe rechazarse, no tratarse como vacio: en el PUT la version corta del guard lo convertia en `patch.roles = []` y **borraba** los roles almacenados. El `default: []` del schema solo aplica al crear, asi que una fila anterior a esta migracion lee `roles: null`; quien lea el campo debe envolver con `Array.isArray` como ya hacen `src/pages/api/portal/recursos.ts:46` y `[id].ts`.

En un PUT, omitir `roles` debe dejarlo intacto: por eso aquí sí va condicionado a `body.roles !== undefined`, y en el POST no.

- [ ] **Step 7: Correr la suite focal de Reservas**

Run: `node --test tests/admin-aliados-roles.test.mjs tests/roles-aliado.test.mjs tests/portal-ui.test.mjs tests/admin-recursos-sync.test.mjs`
Expected: PASS. `portal-ui` y `admin-recursos-sync` son dos de los seis archivos del acta del piloto: demuestran que `tipo` no sufrió regresión.

- [ ] **Step 8: Commit**

```bash
git add strapi/src/api/aliado/content-types/aliado/schema.json src/pages/api/admin/aliados/index.ts "src/pages/api/admin/aliados/[id].ts" tests/admin-aliados-roles.test.mjs
git commit -m "feat(aliados): campo roles validado en el admin, coexistiendo con tipo"
```

---

### Task 6: Script de backfill determinista con `dry-run`

**Files:**
- Create: `/home/ubuntu/negocio/data/app_reservas/scripts/backfill-roles-aliado.mjs`
- Modify: `/home/ubuntu/negocio/data/app_reservas/src/lib/roles-aliado.mjs` (una línea: exportar `ORIGENES_MAPEADOS` junto a `COMODIN_POR_ORIGEN`, L7)
- Test: extensiones en `/home/ubuntu/negocio/data/app_reservas/tests/roles-aliado.test.mjs`

**Interfaces:**
- Consumes: `derivarRoles` (Task 4), REST de Strapi con `STRAPI_TOKEN` (patrón de `scripts/seed-catalogo.mjs:13`), relación `aliado.recursos` → `recurso-reservable.origen` (enum en `recurso-reservable/schema.json:40-55`) y `liquidacion-aliado.aliado`.
- Produce: `aliado.roles` poblado y `aliado.metadata.clasificacion_pendiente = true` donde no se pudo derivar, con camino de vuelta a `false`. Exporta `traerTodos`, `planificarBackfill`, `cuerpoBackfill`, `ejecutar` para que el gate del dry-run sea comportamental, no textual.
- **Topes del servidor (arreglo C1).** `strapi/config/api.ts` fija `maxLimit: 100` y **clampa en silencio** cualquier `pagination[pageSize]` mayor: el `pageSize=200/1000` de la primera versión pedía 200 aliados y recibía 100, el script descartaba `meta.pagination` y planificaba solo la página 1 para siempre — con el riesgo de escribir `clasificacion_pendiente: true` en un aliado cuyos recursos caen después de la fila 100. Toda lectura va por `traerTodos`, que pagina hasta `pageCount` y **revienta** si las filas recolectadas no cuadran con `meta.pagination.total`.
- **El dry-run se prueba por comportamiento (arreglo I1).** La versión anterior garantizaba "no escribe" con `process.exit(0)` antes del bucle de `PUT`; borrar esa línea dejaba la suite 14/14 verde porque `indexOf` devuelve `-1` y `-1 < índice` se cumple. Ahora el CLI es fino y `ejecutar({ aplicar })` es una función inyectable: quitar la puerta hace rojo el test de `aplicar: false`.
- **Idempotencia real (arreglos I2, I3, M5).** `cuerpoBackfill(cambio, aliado)` devuelve `null` cuando no hay nada que escribir —así un `--apply` repetido no re-PUTea aliados ya clasificados—, hace read-modify-write del `metadata` con el guard de la casa (`typeof === 'object' && !Array.isArray`, como `src/pages/api/admin/alojamientos/llegadas.ts:143-146`) para no pisar un `json` ilegible, y **borra** la clave cuando el aliado deja de estar pendiente: `clasificacion_pendiente` existe solo mientras está pendiente.
- **Orígenes sin mapa (arreglo I4).** `planificarBackfill` registra `sinMapa` por cambio leyendo `ORIGENES_MAPEADOS` desde `roles-aliado.mjs` (fuente única; no duplicar el set en el script) y el reporte los imprime, para que "quedó pendiente" se distinga de "quedó pendiente porque el origen no tiene comodín".
- **Límite documentado (no es defecto).** El `--apply` se corta con `process.exit(1)` si algo falló. `process.exit` no garantiza el flush de `stdout` cuando está redirigido a archivo o tubería, así que las últimas líneas del reporte pueden no aparecer en el `tee` del propietario. Es cosmético y nunca afecta datos; se dice en el reporte del Task 15 y no se compensa con esperas artificiales.

- [ ] **Step 1: Decidir el predicado de `mismoLiquidador` antes de escribir código**

ADR-008 §3.3 regla 4 dice que un `titular` recibe además `operador` "solo si Reservas registra que él mismo liquida". La única entidad disponible es `liquidacion-aliado` (atributos: `periodo`, `aliado`, `total_bruto`, `comision`, `neto`, `estado`, `referencia_pago`, `pagada_en`), que modela **la liquidación que Iwagé le hace al aliado**, no que el aliado se liquide solo. Interpretar "existe una liquidación" como "se liquida a sí mismo" invertiría el sentido.

**Este plan aplica el criterio conservador:** `mismoLiquidador = false` siempre, de modo que el backfill no añade `operador` a ningún `titular`. Es reversible por omisión (un rol de menos solo deja de mostrar contenido). Se documenta como decisión abierta en el reporte del Task 15. No se inventa un campo nuevo para satisfacer la regla.

- [ ] **Step 2: Escribir los tests (fallan los cuatro)**

Anexar a `tests/roles-aliado.test.mjs`. `readFileSync` y `fileURLToPath` ya están importados arriba (los añadió la Tarea 6 en su primera versión); si no, agréguelos.

```js
// Task 6: script de backfill. Se anexa aqui para no alterar los 11 tests anteriores.
const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');
const { planificarBackfill, cuerpoBackfill, traerTodos, ejecutar } = await import('../scripts/backfill-roles-aliado.mjs');

test('planificarBackfill solo toca aliados con roles vacios y reporta origenes sin mapa', () => {
  const plan = planificarBackfill([
    { id: 1, documentId: 'a1', tipo: 'anfitrion', roles: null },
    { id: 2, documentId: 'a2', tipo: 'aliado', roles: [] },
    { id: 3, documentId: 'a3', tipo: 'proveedor', roles: ['proveedor'] },
    { id: 4, documentId: 'a4', tipo: 'aliado', roles: [] },
  ], { origenesPorAliado: { a1: ['iwage_granja'], a2: ['iwage_tierras', 'iwage_complementos'], a3: [], a4: ['iwage_granja'] } });
  assert.deepEqual(plan.cambios, [
    { id: 1, documentId: 'a1', roles: ['anfitrion_guia'], pendiente: false, sinMapa: ['iwage_granja'] },
    { id: 2, documentId: 'a2', roles: ['titular'], pendiente: false, sinMapa: ['iwage_complementos'] },
    { id: 4, documentId: 'a4', roles: [], pendiente: true, sinMapa: ['iwage_granja'] },
  ]);
  assert.equal(plan.omitidos, 1);
});

test('traerTodos paga hasta pageCount porque maxLimit=100 clampa el pageSize', async () => {
  const rutas = [];
  const total = 237;
  const api = async (path) => {
    rutas.push(path);
    const page = Number((path.match(/pagination\[page\]=(\d+)/) || [])[1] || 1);
    const desde = (page - 1) * 100;
    return {
      data: Array.from({ length: Math.min(100, total - desde) }, (_, i) => ({ documentId: `f${desde + i}` })),
      meta: { pagination: { page, pageCount: 3, total } },
    };
  };
  const filas = await traerTodos(api, 'aliados');
  assert.equal(filas.length, 237);
  assert.equal(rutas.length, 3);
  assert.ok(rutas.every((r) => r.includes('pagination[pageSize]=100')), 'nunca pedir mas de maxLimit');
});

test('traerTodos lanza si el servidor entrega menos filas que el total que declara', async () => {
  const api = async () => ({ data: [{ documentId: 'f1' }], meta: { pagination: { page: 1, pageCount: 1, total: 40 } } });
  await assert.rejects(() => traerTodos(api, 'aliados'), /leidas 1 de 40/);
});

test('cuerpoBackfill preserva metadata, limpia el flag y no reescribe lo igual', () => {
  const pendiente = { documentId: 'a2', roles: [], pendiente: true, sinMapa: ['iwage_granja'] };
  assert.deepEqual(
    cuerpoBackfill(pendiente, { roles: [], metadata: { nota: 'x' } }),
    { data: { roles: [], metadata: { nota: 'x', clasificacion_pendiente: true } } },
  );
  assert.deepEqual(cuerpoBackfill(pendiente, { roles: null }), { data: { roles: [], metadata: { clasificacion_pendiente: true } } });
  const claro = { documentId: 'a2', roles: ['titular'], pendiente: false };
  assert.deepEqual(
    cuerpoBackfill(claro, { roles: [], metadata: { nota: 'x', clasificacion_pendiente: true } }),
    { data: { roles: ['titular'], metadata: { nota: 'x' } } },
    'el flag debe poder volver a false',
  );
  assert.equal(cuerpoBackfill(claro, { roles: ['titular'], metadata: {} }), null, 'nada que escribir: no hay re-PUT');
  assert.deepEqual(cuerpoBackfill(claro, { roles: [], metadata: 'corrupto' }), { data: { roles: ['titular'] } }, 'un metadata no-objeto no se pisa');
});

test('ejecutar no escribe sin aplicar y con aplicar escribe por documentId', async () => {
  const api = async (path) => path.startsWith('/api/aliados')
    ? { data: [{ id: 7, documentId: 'a7', tipo: 'aliado', roles: [], metadata: { nota: 'x' } }], meta: { pagination: { page: 1, pageCount: 1, total: 1 } } }
    : { data: [{ origen: 'iwage_tierras', aliado: { documentId: 'a7' } }], meta: { pagination: { page: 1, pageCount: 1, total: 1 } } };
  const llamadas = [];
  const escribir = async (documentId, body) => { llamadas.push([documentId, body]); return true; };
  const log = [];
  const dry = await ejecutar({ api, escribir, aplicar: false, log: (m) => log.push(m) });
  assert.equal(llamadas.length, 0, 'el dry-run no toca la escritura');
  assert.deepEqual(dry.cambios.map((c) => c.documentId), ['a7']);
  assert.match(log[0], /^DRY-RUN: 1 cambios, 0 ya poblados, 0 pendientes/);
  const mojado = await ejecutar({ api, escribir, aplicar: true, log: () => {} });
  assert.deepEqual(llamadas, [['a7', { data: { roles: ['titular'] } }]]);
  assert.equal(mojado.escritos, 1);
  assert.deepEqual(mojado.fallos, []);
});

test('el backfill escribe por documentId, como todos los scripts del repo', () => {
  const src = lee('scripts/backfill-roles-aliado.mjs');
  assert.match(src, /\/api\/aliados\/\$\{documentId\}/, 'el PUT debe dirigirse al documentId');
  assert.doesNotMatch(src, /\/api\/aliados\/\$\{(?:c\.id|id)\}/, 'Strapi 5 no resuelve PUT por id numerico');
});

test('el bloque CLI esta protegido por el guard estricto y exige token', () => {
  const src = lee('scripts/backfill-roles-aliado.mjs');
  assert.match(src, /import\.meta\.url === pathToFileURL\(process\.argv\[1\]/, 'guard estricto: importar el modulo no ejecuta nada');
  assert.match(src, /STRAPI_TOKEN es obligatorio/);
  assert.match(src, /aplicar: process\.argv\.includes\('--apply'\)/);
});

test('ORIGENES_MAPEADOS es la fuente unica del catalogo de origenes', async () => {
  const { ORIGENES_MAPEADOS } = await import('../src/lib/roles-aliado.mjs');
  assert.deepEqual([...ORIGENES_MAPEADOS].sort(), ['iwage_gestion', 'iwage_hospeda', 'iwage_naturaleza', 'iwage_tierras']);
});
```

- [ ] **Step 3: Correr para verlo fallar**

Run: `node --test tests/roles-aliado.test.mjs`
Expected: FAIL — los ocho tests nuevos caen: el script no existe (`ERR_MODULE_NOT_FOUND` en el `await import`) y `ORIGENES_MAPEADOS` no está exportado. Los 11 tests de la Tarea 4 siguen verdes.

- [ ] **Step 4: Exportar el catálogo de orígenes y escribir el script**

Primero, en `src/lib/roles-aliado.mjs`, una línea después de la definición de `COMODIN_POR_ORIGEN` (L7). Es aditivo: no cambia el comportamiento de `derivarRoles` ni los 11 tests de la Tarea 4.

```js
export const ORIGENES_MAPEADOS = Object.freeze(Object.keys(COMODIN_POR_ORIGEN));
```

Luego el script completo:

```js
// scripts/backfill-roles-aliado.mjs
// KH-10.1: derivacion idempotente de aliado.roles desde tipo y origen de sus recursos.
// Uso: node scripts/backfill-roles-aliado.mjs            (dry-run, no escribe)
//      node scripts/backfill-roles-aliado.mjs --apply    (escribe)
import { pathToFileURL } from 'node:url';
import { derivarRoles, ORIGENES_MAPEADOS } from '../src/lib/roles-aliado.mjs';

// 1337 es el Strapi de marca_personal (medido con docker ps); reservas vive en 127.0.0.1:1339 y en
// staging en 1352 (docker-compose.staging.yml:41,:58). Un default errado corre el dry-run, y con
// --apply escribe, contra la instancia equivocada si nadie exporto STRAPI_URL.
const BASE = (process.env.STRAPI_URL || 'http://127.0.0.1:1339').replace(/\/+$/, '');
const TOKEN = process.env.STRAPI_TOKEN;
// El destino se imprime antes del primer fetch, no al final del reporte: si el token apunta al Strapi
// equivocado hay que saberlo en la primera linea, no despues de reescribir roles en el proyecto vecino.
// Va despues del guard de token (:108 del archivo) y antes del primer fetch (:124).
console.log(`[backfill-roles] destino: ${BASE} modo: ${process.argv.includes('--apply') ? 'APPLY' : 'dry-run'}`);
// strapi/config/api.ts fija maxLimit: 100 y clampa en silencio cualquier pageSize mayor.
const PAGE_SIZE = 100;

export async function traerTodos(api, coleccion, extra = '') {
  const filas = [];
  let page = 1;
  let pageCount = 1;
  let total = 0;
  do {
    const res = await api(`/api/${coleccion}?pagination[pageSize]=${PAGE_SIZE}&pagination[page]=${page}${extra}`);
    const meta = res?.meta?.pagination || {};
    filas.push(...(res?.data || []));
    total = Number(meta.total ?? filas.length);
    pageCount = Number(meta.pageCount ?? 1);
    page += 1;
  } while (page <= pageCount);
  if (filas.length !== total) {
    throw new Error(`${coleccion}: leidas ${filas.length} de ${total} filas. Revisar la paginacion.`);
  }
  return filas;
}

export function planificarBackfill(aliados, { origenesPorAliado }) {
  const cambios = [];
  let omitidos = 0;
  for (const a of aliados) {
    if (Array.isArray(a.roles) && a.roles.length) { omitidos += 1; continue; }
    const origenes = origenesPorAliado[a.documentId] || [];
    const { roles, pendiente } = derivarRoles({ tipo: a.tipo, origenes, mismoLiquidador: false });
    cambios.push({
      id: a.id,
      documentId: a.documentId,
      roles,
      pendiente,
      sinMapa: origenes.filter((o) => !ORIGENES_MAPEADOS.includes(o)),
    });
  }
  return { cambios, omitidos };
}

// PUT reemplaza la columna `json` completa: hay que leer-modificar-escribir.
export function cuerpoBackfill(cambio, aliado) {
  const bruto = aliado?.metadata;
  const editable = bruto === undefined || bruto === null || (typeof bruto === 'object' && !Array.isArray(bruto));
  const base = editable ? (bruto || {}) : {};
  const rolesAntes = Array.isArray(aliado?.roles) ? aliado.roles : [];
  const mismoRoles = rolesAntes.length === cambio.roles.length && rolesAntes.every((r, i) => r === cambio.roles[i]);
  if (mismoRoles && (base.clasificacion_pendiente === true) === cambio.pendiente) return null;
  const data = { roles: cambio.roles };
  if (cambio.pendiente) data.metadata = { ...base, clasificacion_pendiente: true };
  else if (editable && base.clasificacion_pendiente !== undefined) {
    data.metadata = { ...base };
    delete data.metadata.clasificacion_pendiente;
  }
  return { data };
}

export async function ejecutar({ api, escribir, aplicar, log = console.log }) {
  const aliados = await traerTodos(api, 'aliados');
  // ADR-008 §3.3: los roles se derivan de los recursos ACTIVOS. Forma de query string porque aqui la URL
  // se arma a mano; no copiar la forma de objeto de disponibles.ts:30, que habla con el cliente de Strapi.
  const recursos = await traerTodos(api, 'recursos-reservables', '&populate[0]=aliado&filters[activo][$eq]=true');
  const porAliado = {};
  for (const r of recursos) {
    const id = r?.aliado?.documentId;
    if (!id || !r?.origen) continue;
    (porAliado[id] ||= new Set()).add(r.origen);
  }
  const { cambios, omitidos } = planificarBackfill(aliados, {
    origenesPorAliado: Object.fromEntries(Object.entries(porAliado).map(([k, v]) => [k, [...v]])),
  });
  const pendientes = cambios.filter((c) => c.pendiente);
  const sinMapa = [...new Set(cambios.flatMap((c) => c.sinMapa))];
  log(`${aplicar ? 'APLICANDO' : 'DRY-RUN'}: ${cambios.length} cambios, ${omitidos} ya poblados, ${pendientes.length} pendientes`);
  for (const c of pendientes) log(`  pendiente  ${c.documentId} (id ${c.id})  sin mapa: ${c.sinMapa.join(', ') || 'ninguno'}`);
  if (sinMapa.length) log(`  origenes sin comodin: ${sinMapa.join(', ')}`);
  if (!aplicar) return { cambios, omitidos, escritos: 0, fallos: [] };

  let escritos = 0;
  const fallos = [];
  for (const cambio of cambios) {
    const cuerpo = cuerpoBackfill(cambio, aliados.find((a) => a.documentId === cambio.documentId));
    if (!cuerpo) continue;
    try {
      if (await escribir(cambio.documentId, cuerpo)) escritos += 1;
      else fallos.push(`${cambio.documentId} -> PUT rechazado`);
    } catch (err) {
      fallos.push(`${cambio.documentId} -> ${err?.message || err}`);
    }
  }
  log(`backfill: ${escritos} escritos, ${fallos.length} fallidos`);
  for (const f of fallos) log(`  fallo  ${f}`);
  return { cambios, omitidos, escritos, fallos };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!TOKEN) { console.error('STRAPI_TOKEN es obligatorio'); process.exit(1); }
  async function api(path) {
    const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    return res.json();
  }
  const escribir = async (documentId, body) => {
    const res = await fetch(`${BASE}/api/aliados/${documentId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok;
  };
  const { fallos } = await ejecutar({ api, escribir, aplicar: process.argv.includes('--apply') });
  if (fallos.length) process.exit(1);
}
```

- [ ] **Step 5: Correr el test, la suite y comprobar que el gate muta**

Run: `node --test tests/roles-aliado.test.mjs && npm test`
Expected: `19 pass / 0 fail` en el archivo (11 de la Tarea 4 + 8 de esta) y `npm test` sin regresiones sobre el baseline de la Tarea 1.

Comprobar que el gate del dry-run es real, no textual: comentar `if (!aplicar) return { cambios, omitidos, escritos: 0, fallos: [] };` y correr `node --test tests/roles-aliado.test.mjs`. Debe poner rojo `ejecutar no escribe sin aplicar`. Descomentar y volver a verde. Reportar el resultado de las dos corridas.

- [ ] **Step 6: Entregar el dry-run al propietario (no ejecutarlo desde el plan)**

Run (lo corre el propietario, con token de staging): `STRAPI_TOKEN=… node scripts/backfill-roles-aliado.mjs` (solo dry-run)
Expected: conteo de cambios y de `pendientes de clasificacion`. Revisar la salida con el propietario. **No** correr `--apply` sin su visto bueno explícito: escribe datos.

Y tampoco el dry-run desde una tarea de este plan: pide `STRAPI_TOKEN` y lee aliados reales de una instancia viva. Desde aquí no se distingue `formacion_staging` de producción, así que el comando se entrega escrito y la evidencia es la prueba unitaria de `planificarBackfill` más la salida que produzca el propietario. El gate global de "nada toca la red sin el propietario" está en Global Constraints.

La auditoría que exige ADR-008 §3.3 regla 5 (asiento en `registro-editorial`) **no** se implementa aquí: la colección vive en `app_formacion` y no hay puente cross-app en esa dirección. La evidencia de esta ejecución es la salida del script más el documento del Task 15. Ver "Decisiones que solo puede tomar el propietario" §4.

Hechos del enum que evitan una falsa alarma: `recurso-reservable.origen` (`strapi/src/api/recurso-reservable/content-types/recurso-reservable/schema.json:40-55`) **no** contiene `iwage_hospeda`; los recursos de la marca Hospeda llevan `iwage_gestion` (`src/lib/portal-ui.ts:15-24` les da idéntico label/imagen/URL). También aparecen `iwage_complementos`, `marca_personal`, `espacios_plus` y `formacion_aliado`, que quedan sin mapa a propósito: no son marcas con aliado titular, así que producen `pendiente: true` y el script los reporta, no los clasifica.

- [ ] **Step 7: Commit**

```bash
git add scripts/backfill-roles-aliado.mjs src/lib/roles-aliado.mjs tests/roles-aliado.test.mjs
git commit -m "feat(aliados): backfill determinista de roles con dry-run"
```

Si la primera versión ya está commiteada (ronda de arreglo), el mensaje del commit nuevo es `fix(aliados): paginacion, idempotencia y gate real del dry-run en el backfill`.

---

### Task 7: Catálogos y validación en `kh-domain-core.mjs` (app_formacion)

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_formacion/src/lib/kh-domain-core.mjs` (catálogos junto a `CONTEXTOS_USO` L53; `validatePedagogicalMetadata` L291-316, bloque `contextos_uso` L303-307)
- Modify: `/home/ubuntu/negocio/data/app_formacion/src/lib/kh-domain-core.d.mts` (cuatro líneas: declarar los catálogos nuevos en la superficie TypeScript)
- Test: `/home/ubuntu/negocio/data/app_formacion/tests/kh10-actores-anclas.test.mjs`
- Modify: `/home/ubuntu/negocio/data/app_formacion/tests/kh10-vocabulario-normativo.test.mjs` (los cuatro arrays literales de L9-16 pasan a importarse del módulo)

**Interfaces:**
- Consumes: el registro `ANCLAS_SITIO` fijado en el Task 3.
- Produces: `ACTORES_OBJETIVO`, `ANCLAS_SITIO`, `STAGES_JOURNEY`, `ROLES_ALIADO` exportados; `validatePedagogicalMetadata(meta)` extiende su contrato devolviendo `{ ok: false, error: '…fuera de catálogo' }` también para los dos campos nuevos. Estilo preservado: **diagnósticos, nunca excepciones**.
- **Un solo lugar para los valores canónicos.** Antes de este Task, el test de vocabulario comparaba el documento contra cuatro arrays literales suyos; así lo único que probaba era "el documento se repa a sí mismo". Aquí el módulo pasa a ser la fuente en código y el test de vocabulario importa de él: la comparación queda documento ⇄ código, que es la que puede romperse de verdad (un `cliente` añadido a `ROLES_ALIADO`, un ancla renombrada, una clave movida de sección). Los literales del Task 3 se borran en este commit, no se duplican una tercera vez.
- **Orden obligatorio.** El test de vocabulario compara los tres catálogos de bullets en orden literal; `kh-domain-core.mjs` debe exportarlos con esa misma ordenación (`ACTORES_OBJETIVO` empieza en `cliente`). `ANCLAS_SITIO` se compara ordenada, así que su orden interna es libre.
- Los arrays se exportan **sin** `Object.freeze`: `app_formacion` los filtra y proyecta, y un `.sort()`/`.reverse()` en sitio sobre un array congelado lanza en modo estricto. Quien los consuma (Tasks 9, 10, 13, 14) copia antes de mutar.
- `STAGES_JOURNEY` y `ROLES_ALIADO` se declaran **sin consumidor en este plan** a propósito: son la promoción del `stage_key` de `microleccion-contextual` y el reflejo del catálogo de Reservas que exige ADR-008 §3.1. Migrar `microleccion-contextual` a usarlos es trabajo de otro ciclo. No borrarlos por "código muerto" ni añadirles un filtro que el ADR no pide.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/kh10-actores-anclas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTORES_OBJETIVO, ANCLAS_SITIO, ROLES_ALIADO, STAGES_JOURNEY, validatePedagogicalMetadata,
} from '../src/lib/kh-domain-core.mjs';

test('los catalogos KH-10 tienen la forma y las relaciones del vocabulario', () => {
  assert.equal(ROLES_ALIADO.includes('cliente'), false, 'cliente no es rol de aliado: es usuario del portal');
  assert.equal(ACTORES_OBJETIVO[0], 'cliente', 'ACTORES_OBJETIVO = cliente + los cuatro roles');
  assert.equal(ACTORES_OBJETIVO.length, 5);
  for (const r of ROLES_ALIADO) assert.ok(ACTORES_OBJETIVO.includes(r), 'ACTORES_OBJETIVO contiene a ROLES_ALIADO');
  assert.equal(ROLES_ALIADO.length, 4);
  assert.equal(STAGES_JOURNEY.length, 5);
  assert.equal(ANCLAS_SITIO.length, 28);
  assert.equal(ANCLAS_SITIO.includes('meliponas/trazabilidad'), false);
  for (const a of ANCLAS_SITIO) assert.equal(a.includes('['), false, 'ningun ancla puede ser dinamica');
});

test('validatePedagogicalMetadata acepta listas validas y vacias', () => {
  assert.deepEqual(validatePedagogicalMetadata({}), { ok: true });
  assert.equal(validatePedagogicalMetadata({ actores_objetivo: ['titular', 'cliente'] }).ok, true);
  assert.equal(validatePedagogicalMetadata({ anclas_sitio: ['cafe/proveedores'] }).ok, true);
  assert.equal(validatePedagogicalMetadata({ actores_objetivo: [], anclas_sitio: null }).ok, true, 'vacio = recurso sin audiencia declarada');
});

test('rechaza valores fuera de catalogo con diagnostico, sin lanzar', () => {
  assert.match(validatePedagogicalMetadata({ actores_objetivo: ['inversor'] }).error, /actores_objetivo/);
  assert.match(validatePedagogicalMetadata({ anclas_sitio: ['hospeda/alojamientos/sin-arco'] }).error, /anclas_sitio/);
  assert.match(validatePedagogicalMetadata({ anclas_sitio: ['hospeda/alojamientos/[slug]'] }).error, /anclas_sitio/);
  assert.equal(validatePedagogicalMetadata({ actores_objetivo: 'titular' }).ok, false, 'un scalar no es lista');
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `cd /home/ubuntu/negocio/data/app_formacion && node --test tests/kh10-actores-anclas.test.mjs`
Expected: FAIL — exportaciones inexistentes.

- [ ] **Step 3: Añadir los catálogos**

Junto a `CONTEXTOS_USO` (L53), en el mismo formato de una línea:

```js
export const ROLES_ALIADO = ['titular', 'operador', 'anfitrion_guia', 'proveedor'];
export const ACTORES_OBJETIVO = ['cliente', 'titular', 'operador', 'anfitrion_guia', 'proveedor'];
export const STAGES_JOURNEY = ['tramo_inicio', 'tramo_operacion', 'tramo_decisiones', 'tramo_colectivo', 'tramo_continuidad'];
export const ANCLAS_SITIO = [
  'hospeda/propietarios', 'hospeda/propietarios/modelo-alianzas', 'hospeda/propietarios/valoracion', 'hospeda/alojamientos', 'hospeda/ayuda',
  'naturaleza/se-anfitrion', 'naturaleza/anfitriones', 'naturaleza/experiencias', 'naturaleza/programas', 'naturaleza/ayuda',
  'tierras/comprar', 'tierras/vender', 'tierras/vender/recursos', 'tierras/protocolo-vap', 'tierras/territorio', 'tierras/lab', 'tierras/propiedades',
  'cafe/proveedores', 'cafe/menu', 'cafe/visitantes', 'cafe/recetas',
  'meliponas/polinizacion', 'meliponas/tienda', 'meliponas/proyectos',
  'granja/visitas', 'granja/servicios', 'granja/subsistemas', 'granja/tienda',
];
```

- [ ] **Step 3b: Declarar los cuatro catálogos en la superficie TypeScript**

`src/lib/kh-domain-core.d.mts` es el espejo tipado del módulo: declara uno a uno los exportables reales (`MOMENTOS_NECESIDAD` L10, `CONTEXTOS_USO` L11) y los hermanos guardan paridad exacta (`kh-catalog-core` 15/15, `kh-aliados-core` 14/14, `private-storage` 8/8). Sin estas cuatro líneas, cualquier `.ts` que importe los catálogos —y `src/lib/kh-catalog-loader.ts:2`, `src/lib/kh-resource-loader.ts:1`, `src/pages/api/operacion/recursos/index.ts:7` ya importan de este módulo— cae en `TS2305: has no exported member`, un error que `npm test` no ve (es `.mjs`) y que `astro build` tampoco typechequea: aparece tarde y en otro repo.

Junto a `CONTEXTOS_USO` (L11), en el formato existente:

```ts
export declare const ROLES_ALIADO: readonly string[];
export declare const ACTORES_OBJETIVO: readonly string[];
export declare const STAGES_JOURNEY: readonly string[];
export declare const ANCLAS_SITIO: readonly string[];
```

`readonly string[]` y no `string[]`: declara el contrato de "no mutar en sitio" que ya rige a los consumidores (copiar antes de `.sort()`), sin imponer el `Object.freeze` que este plan descartó.

- [ ] **Step 4: Extender la validación con el estilo existente**

Dentro de `validatePedagogicalMetadata`, inmediatamente después del bloque de `contextos_uso` (L303-307):

```js
  const fueraDeCatalogo = (valores, catalogo) =>
    !Array.isArray(valores) || valores.some((x) => !catalogo.includes(x));

  if (meta.actores_objetivo !== undefined && meta.actores_objetivo !== null) {
    if (fueraDeCatalogo(meta.actores_objetivo, ACTORES_OBJETIVO)) {
      return { ok: false, error: 'actores_objetivo contiene valores fuera de catálogo' };
    }
  }

  if (meta.anclas_sitio !== undefined && meta.anclas_sitio !== null) {
    if (fueraDeCatalogo(meta.anclas_sitio, ANCLAS_SITIO)) {
      return { ok: false, error: 'anclas_sitio contiene valores fuera de catálogo' };
    }
  }
```

- [ ] **Step 5: Atar el test de vocabulario al módulo (borrar los literales del Task 3)**

En `tests/kh10-vocabulario-normativo.test.mjs`, las cuatro constantes declaradas en L9-16 se sustituyen por una importación desde el módulo. Las funciones de extracción (`seccion`, `backticks`, `valoresDeBullets`, `clavesDeTabla`) y los tres `test(...)` quedan **exactamente igual**: lo único que cambia es de dónde salen los arrays comparados.

```js
// se borran los cuatro arrays literales (L9-16) y se reemplazan por:
import {
  ACTORES_OBJETIVO, ANCLAS_SITIO, ROLES_ALIADO, STAGES_JOURNEY,
} from '../src/lib/kh-domain-core.mjs';
```

Con esto la comparación deja de ser "documento contra una copia del documento" y pasa a ser documento ⇄ código: si `kh-domain-core.mjs` añade `cliente` a `ROLES_ALIADO`, reordena un catálogo de bullets o renombrar una ancla, este test se pone rojo. Si alguien edita el vocabulario sin editar el módulo, también. Los literales canónicos dejan de estar duplicados en tres archivos.

- [ ] **Step 6: Confirmar que las 28 claves resuelven a página**

Verificado por escrito este plan y vuelto a verificar en disco el 2026-12-04: las 28 claves existen como `src/pages/<clave>.astro` o `src/pages/<clave>/index.astro` en `app_iwage` (comprobación con salida vacía), y `meliponas/trazabilidad` **no** tiene ruta. Repetir la comprobación antes de cerrar, porque el registro se congela en dos lugares:

Run (desde `/home/ubuntu/negocio/data/app_iwage`):
```bash
for p in $(grep -oE "'(hospeda|naturaleza|tierras|cafe|meliponas|granja)/[a-z/-]+'" /home/ubuntu/negocio/data/app_formacion/src/lib/kh-domain-core.mjs | tr -d "'" | sort -u); do [ -f "src/pages/$p.astro" ] || [ -f "src/pages/$p/index.astro" ] || echo "FALTA $p"; done
```
Expected: salida vacía. Si aparece alguna, quitar la clave de `ANCLAS_SITIO`, ajustar el `28` de los dos tests y del vocabulario, y dejar constancia en el commit.

- [ ] **Step 7: Correr los dos tests y la suite**

Run: `cd /home/ubuntu/negocio/data/app_formacion && node --test tests/kh10-actores-anclas.test.mjs tests/kh10-vocabulario-normativo.test.mjs && npm test`
Expected: PASS en los dos (3 tests nuevos + los 5 del vocabulario, ahora contra el módulo) y `npm test` sin regresiones sobre el baseline de la Tarea 1. Si el test de vocabulario falla por **orden**, el culpable es el orden de exportación en `kh-domain-core.mjs`, no el documento: el documento es la fuente normativa.

- [ ] **Step 8: Commit (solo `app_formacion`)**

```bash
git add src/lib/kh-domain-core.mjs src/lib/kh-domain-core.d.mts tests/kh10-actores-anclas.test.mjs tests/kh10-vocabulario-normativo.test.mjs
git commit -m "feat(kh-10): catalogos de actor, anclas y stages con validacion de diagnosticos"
```

Si la primera versión ya está commiteada (ronda de arreglo), el commit nuevo es `chore(kh-10): declara los catalogos en la superficie d.mts` y puede llevar consigo el test de la lista vacía.

---

### Task 8: Campos `actores_objetivo` y `anclas_sitio` en `recurso-conocimiento`

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_formacion/strapi/src/api/recurso-conocimiento/content-types/recurso-conocimiento/schema.json` (después de `contextos_uso`, que cierra en L144; `momentos_necesidad` abre en L139, `draftAndPublish: true` en L11)
- Modify: `/home/ubuntu/negocio/data/app_formacion/tests/kh10-actores-anclas.test.mjs` (anexos del Task 7)
- Verificar sin modificar: `/home/ubuntu/negocio/data/app_formacion/tests/kh-schemas-strapi.test.mjs` (contrato de existencia, estilo L24-27 — no enumera atributos, así que no se rompe)

**Interfaces:**
- Produces: dos atributos `json` con `default: []` legibles por `projectPublicResource` (Task 9) y por el editor (Task 10).

- [ ] **Step 1: Añadir la aserción de schema**

Anexar a `tests/kh10-actores-anclas.test.mjs`. El `readFileSync` va **integrado en la lista de imports que ya abre el archivo** (Task 7 lo deja con `node:test`, `node:assert/strict` y el módulo), no como un segundo `import` suelto a mitad del fichero:

```js
import { readFileSync } from 'node:fs';
const recurso = JSON.parse(readFileSync(new URL('../strapi/src/api/recurso-conocimiento/content-types/recurso-conocimiento/schema.json', import.meta.url), 'utf8'));

test('recurso-conocimiento declara los dos campos aditivos con default vacio', () => {
  assert.equal(recurso.attributes.actores_objetivo.type, 'json');
  assert.deepEqual(recurso.attributes.actores_objetivo.default, []);
  assert.equal(recurso.attributes.anclas_sitio.type, 'json');
  assert.deepEqual(recurso.attributes.anclas_sitio.default, []);
  assert.equal(recurso.attributes.actores_objetivo.required, undefined, 'lista vacia es estado legal: sin ancla = visible solo en la vitrina de marca');
  assert.equal(recurso.attributes.anclas_sitio.required, undefined, 'igual: un recurso sin ancla no puede ser ineditable');
  assert.equal(recurso.options.draftAndPublish, true, 'KH-10 no cambia el ciclo de publicacion de Formacion');
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/kh10-actores-anclas.test.mjs`
Expected: FAIL — `Cannot read properties of undefined (reading 'type')`.

- [ ] **Step 3: Editar el schema**

Después de `"contextos_uso": { "type": "json" }`:

```json
    "actores_objetivo": {
      "type": "json",
      "default": []
    },
    "anclas_sitio": {
      "type": "json",
      "default": []
    },
```

No se toca `options` (sigue `{"draftAndPublish": true}`) ni se agregan relaciones.

- [ ] **Step 4: Confirmar que el contrato de schemas no enumera atributos exhaustivamente**

Verificado en disco: `tests/kh-schemas-strapi.test.mjs` usa aserciones de existencia (`assert.ok(recurso.attributes.momentos_necesidad)`), no una lista exhaustiva, así que **no** se rompe con dos atributos nuevos y **no** hay que tocarlo.

Run: `node --test tests/kh-schemas-strapi.test.mjs`
Expected: PASS sin cambios. Si falla, es otra cosa (leer el mensaje antes de tocar nada) — no borrar ni debilitar aserciones existentes para hacerlo pasar. No añadir aquí asserts duplicados de los del Step 1: la forma de los dos campos nuevos se prueba una sola vez.

- [ ] **Step 5: Correr y commitear**

```bash
node --test tests/kh10-actores-anclas.test.mjs tests/kh-schemas-strapi.test.mjs
git add strapi/src/api/recurso-conocimiento/content-types/recurso-conocimiento/schema.json tests/kh10-actores-anclas.test.mjs
git commit -m "feat(kh-10): campos actores_objetivo y anclas_sitio en recurso-conocimiento"
```

Este repo **no** tiene `strapi/types/generated/`: no hay tipos generados que commitear (a diferencia de `app_reservas`, donde el watcher de Strapi sí regenera `contentTypes.d.ts`). Si `git status --short` muestra un directorio `strapi/types/` recién creado, no stagear: reportarlo.

El atributo nuevo es aditivo y `default: []`; en un entorno controlado Strapi aplica el esquema al reiniciar. Reiniciar la instancia viva **no** es parte de esta tarea ni de este plan: lo decide el propietario (ADR-008 autoriza KH-10 solo en staging).

---

### Task 9: Proyección, facetas y filtros `actor` / `ancla` en el catálogo público

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_formacion/src/lib/kh-catalog-core.mjs:312-316` (proyección), `:399-402` (facetas), `:409-433` (filtro)
- Modify: `/home/ubuntu/negocio/data/app_formacion/src/pages/api/public/recursos/index.ts:29-41`
- Test: extensiones en `/home/ubuntu/negocio/data/app_formacion/tests/kh10-actores-anclas.test.mjs`

**Interfaces:**
- Consumes: los atributos del Task 8.
- Produces: en el ítem proyectado, `actoresObjetivo: string[]` y `anclasSitio: string[]`; en `facets`, `actores` y `anclas` con la forma `{value,label,count}[]`; parámetros de query `actor` y `ancla` aceptados por la ruta. Lo consume el Task 13, que es el único cliente HTTP de esta ruta; el Task 14 consume al Task 13, no la API directamente.

- [ ] **Step 1: Escribir el test de comportamiento del filtro**

Copiando el estilo de `tests/kh04-catalog-collections-ui.test.mjs:125-130` (filtro sobre ítems proyectados, no sobre HTTP):

```js
import { filterPublicResources, buildCatalogFacets } from '../src/lib/kh-catalog-core.mjs';

const recursoBase = (extra) => ({
  slug: 'x', titulo: 't', marca: { slug: 'iwage_cafe' },
  momentosNecesidad: [], contextosUso: [], objetivosAplicacion: [], competenciasTags: [],
  actoresObjetivo: [], anclasSitio: [], ...extra,
});

test('el filtro actor usa interseccion, no concatenacion', () => {
  const items = [
    recursoBase({ slug: 'a', actoresObjetivo: ['titular'], anclasSitio: ['cafe/proveedores'] }),
    recursoBase({ slug: 'b', actoresObjetivo: ['cliente'], anclasSitio: ['cafe/menu'] }),
    recursoBase({ slug: 'c', actoresObjetivo: ['titular', 'cliente'], anclasSitio: [] }),
  ];
  assert.deepEqual(filterPublicResources(items, { actor: 'titular' }).map((i) => i.slug), ['a', 'c']);
  assert.deepEqual(filterPublicResources(items, { ancla: 'cafe/proveedores' }).map((i) => i.slug), ['a']);
  assert.deepEqual(filterPublicResources(items, { actor: 'titular', ancla: 'cafe/proveedores' }).map((i) => i.slug), ['a']);
  assert.deepEqual(filterPublicResources(items, { actor: 'titular', marca: 'iwage_naturaleza' }), [], 'marca y actor se intersecan');
});

test('las facetas nuevas exponen conteos por actor y ancla', () => {
  const facets = buildCatalogFacets([recursoBase({ actoresObjetivo: ['titular'], anclasSitio: ['cafe/proveedores'] })]);
  assert.deepEqual(facets.actores.map((f) => [f.value, f.count]), [['titular', 1]]);
  assert.deepEqual(facets.anclas.map((f) => [f.value, f.count]), [['cafe/proveedores', 1]]);
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/kh10-actores-anclas.test.mjs`
Expected: FAIL — `facets.actores` es `undefined` y el filtro no reconoce `actor`.

- [ ] **Step 3: Proyectar los campos**

En `projectPublicResource`, después de `contextosUso` (L313):

```js
    actoresObjetivo: cleanStringArray(recurso.actores_objetivo),
    anclasSitio: cleanStringArray(recurso.anclas_sitio),
```

- [ ] **Step 4: Facetas**

En `buildCatalogFacets`, después de `contextos` (L400):

```js
    actores: countMap((i) => i.actoresObjetivo || [], (v) => v),
    anclas: countMap((i) => i.anclasSitio || [], (v) => v),
```

- [ ] **Step 5: Filtro**

En `filterPublicResources`, junto a `contexto` (L419) y L431:

```js
  const actor = clean('actor');
  const ancla = clean('ancla');
```

```js
    if (actor && !(item.actoresObjetivo || []).includes(actor)) return false;
    if (ancla && !(item.anclasSitio || []).includes(ancla)) return false;
```

Un `ancla` inexistente devuelve lista vacía en la API; el rechazo de la clave inválida ocurre en la **escritura** (Task 7 y 10), que es donde ADR-008 §4.2 exige error de validación.

- [ ] **Step 6: Params en la ruta pública**

En `src/pages/api/public/recursos/index.ts`, agregar en el objeto de L29-41:

```ts
      actor: url.searchParams.get('actor') || '',
      ancla: url.searchParams.get('ancla') || '',
```

Y cortar por `limit` antes de serializar, porque el consumidor del sitio (`fetchRecursosPorAncla`, Task 13) lo envía y hoy la ruta devuelve todo el filtro:

```ts
    const limite = Math.max(0, Math.min(50, Number(url.searchParams.get('limit')) || 0));
    const pagina = limite > 0 ? filtered.slice(0, limite) : filtered;
```

Serializer `pagina` en el campo `items`, dejando `total: filtered.length` y `totalCatalogo: items.length` intactos — el conteo sigue siendo el de la intersección completa, no el de la página.

Anexar al test:

```js
test('el param limit corta la pagina sin alterar el total', () => {
  const items = Array.from({ length: 5 }, (_, i) => recursoBase({ slug: `s${i}` }));
  const filtered = filterPublicResources(items, {});
  assert.deepEqual(filtered.slice(0, 2).map((i) => i.slug), ['s0', 's1']);
  assert.equal(filtered.length, 5, 'el total Reportado sigue siendo la interseccion completa');
});
```

- [ ] **Step 7: Confirmar el contrato de estado editorial (ya satisfecho)**

`loadPublicCatalog()` filtra en `/home/ubuntu/negocio/data/app_formacion/src/lib/kh-catalog-loader.ts:84`:

```ts
      if (!r || !['publicado', 'en_actualizacion'].includes(r.estado_editorial || 'borrador')) return false;
```

Es literalmente el contrato de ADR-008 §3.5, así que no hay nada que cambiar. Fijarlo con un test de contrato para que una edición futura del loader no rompa el gate en silencio:

Anexar a `tests/kh10-actores-anclas.test.mjs`:

```js
const loader = readFileSync(new URL('../src/lib/kh-catalog-loader.ts', import.meta.url), 'utf8');

test('el catalogo publico expone solo publicado y en_actualizacion', () => {
  assert.match(loader, /\['publicado', 'en_actualizacion'\]\.includes\(r\.estado_editorial \|\| 'borrador'\)/);
  assert.match(loader, /\['publicado', 'en_actualizacion'\]\.includes\(rawRecurso\.estado_editorial \|\| 'borrador'\)/, 'el mismo gate esta escrito dos veces (L84 y L160): anclar las dos, o una edicion futura afloja solo una');
});
```

Verificado en disco: `kh-catalog-loader.ts:84` y `:160` contienen literalmente esas dos expresiones. El filtro del Task 9 no toca el estado editorial — lo ancla.

- [ ] **Step 8: Suite completa y commit**

```bash
node --test tests/kh10-actores-anclas.test.mjs && npm test
git add src/lib/kh-catalog-core.mjs src/pages/api/public/recursos/index.ts tests/kh10-actores-anclas.test.mjs
git commit -m "feat(kh-10): filtros actor y ancla con facetas en el catalogo publico"
```

---

### Task 10: Edición por checkboxes en el panel de operación

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_formacion/src/pages/operacion/recursos/[slug].astro` (sets de estado L107-108, bloque de checkboxes L234-244, envío L700-718)
- Modify: `/home/ubuntu/negocio/data/app_formacion/src/pages/api/operacion/recursos/index.ts` (validación L155-158, passthrough L262)
- Test: `/home/ubuntu/negocio/data/app_formacion/tests/kh10-editor-actores.test.mjs`

**Interfaces:**
- Consumes: `ACTORES_OBJETIVO`, `ANCLAS_SITIO` y `validatePedagogicalMetadata` (Task 7); capacidad `EDIT_RESOURCE_DRAFT` yaassertada en `api/operacion/recursos/index.ts:198`.
- Produce: formulario que envía `actores_objetivo[]` y `anclas_sitio[]` y backend que responde 400 ante valores fuera de catálogo.

- [ ] **Step 1: Escribir el test que falla**

```js
// tests/kh10-editor-actores.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('el panel expone dos grupos de checkboxes nuevos', () => {
  const ui = lee('src/pages/operacion/recursos/[slug].astro');
  assert.match(ui, /name="actores_objetivo"/);
  assert.match(ui, /name="anclas_sitio"/);
  assert.match(ui, /ACTORES_OBJETIVO\.map/);
  assert.match(ui, /ANCLAS_SITIO\.map/);
});

test('el envio incluye ambos campos como listas', () => {
  const ui = lee('src/pages/operacion/recursos/[slug].astro');
  assert.match(ui, /actores_objetivo: fd\.getAll\('actores_objetivo'\)/);
  assert.match(ui, /anclas_sitio: fd\.getAll\('anclas_sitio'\)/);
});

test('la api valida y hace passthrough de los dos campos', () => {
  const api = lee('src/pages/api/operacion/recursos/index.ts');
  assert.match(api, /actores_objetivo: body\.actores_objetivo/);
  assert.match(api, /anclas_sitio: body\.anclas_sitio/);
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/kh10-editor-actores.test.mjs`
Expected: FAIL — ninguno de los seis patrones existe.

- [ ] **Step 3: Añadir los sets de estado actual**

Junto a `contextosActuales` (L107-108):

```ts
const actoresActuales = new Set(Array.isArray(rec.actores_objetivo) ? rec.actores_objetivo : []);
const anclasActuales = new Set(Array.isArray(rec.anclas_sitio) ? rec.anclas_sitio : []);
```

- [ ] **Step 4: Añadir los dos bloques de checkboxes**

Después del bloque de `Contextos de uso` (L234-244), replicando su marcación exacta:

```astro
          <div>
            <span class="font-semibold text-slate-700 block mb-1">Actores objetivo</span>
            <div class="flex flex-wrap gap-2">
              {ACTORES_OBJETIVO.map((actor) => (
                <label class="flex items-center gap-1">
                  <input type="checkbox" name="actores_objetivo" value={actor} checked={actoresActuales.has(actor)} />
                  <span class="text-sm">{actor}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <span class="font-semibold text-slate-700 block mb-1">Anclas de sitio</span>
            <div class="flex flex-wrap gap-2">
              {ANCLAS_SITIO.map((ancla) => (
                <label class="flex items-center gap-1">
                  <input type="checkbox" name="anclas_sitio" value={ancla} checked={anclasActuales.has(ancla)} />
                  <span class="text-xs font-mono">{ancla}</span>
                </label>
              ))}
            </div>
          </div>
```

- [ ] **Step 5: Importar los catálogos en la página**

La página ya importa desde `'../../../lib/kh-domain-core.mjs'` (la lista cierra en L16; **no** es `../../lib` — el archivo vive bajo `src/pages/operacion/recursos/`, así que son tres niveles). Agregar `ACTORES_OBJETIVO, ANCLAS_SITIO` a esa importación existente.

- [ ] **Step 6: Enviar los valores**

En el objeto que se construye con `fd.getAll(...)` (L700-718), junto a `contextos_uso`:

```ts
              actores_objetivo: fd.getAll('actores_objetivo'),
              anclas_sitio: fd.getAll('anclas_sitio'),
```

- [ ] **Step 7: Passthrough validado en la API**

En `src/pages/api/operacion/recursos/index.ts`, junto a L262:

```ts
        actores_objetivo: body.actores_objetivo !== undefined ? body.actores_objetivo : undefined,
        anclas_sitio: body.anclas_sitio !== undefined ? body.anclas_sitio : undefined,
```

La validación ya cubre estos campos porque `validatePedagogicalMetadata(body)` corre antes (L155-158) y devuelve 400; no duplicar el chequeo.

- [ ] **Step 8: Verificar sin compilar (el build es paso del propietario, no de esta tarea)**

**No ejecutar `npm run build` ni `astro build` en este repo.** `package.json` define `start` como `node ./dist/server/entry.mjs` y hay procesos SSR vivos leyendo ese `dist/`; además `prebuild` (`scripts/copy-katex.mjs`) escribe dentro del árbol. Reconstruir aquí es un efecto sobre el sistema compartido, no una verificación local.

Run: `node --test tests/kh10-editor-actores.test.mjs tests/kh10-actores-anclas.test.mjs && npm test`
Expected: todo verde. La página debe degradar aunque Strapi no responda: los sets nuevos usan `Array.isArray` igual que `momentosActuales`/`contextosActuales` (L107-108), y el `try/catch` de L100-106 ya deja los catálogos vacíos.

Si se quiere un gate de compilación, es del propietario en ventana de mantenimiento: `cd /home/ubuntu/negocio/data/app_formacion && npm run build`. Dejar esa frase en el reporte, no ejecutarla.

- [ ] **Step 9: Commit**

```bash
git add "src/pages/operacion/recursos/[slug].astro" src/pages/api/operacion/recursos/index.ts tests/kh10-editor-actores.test.mjs
git commit -m "feat(kh-10): edicion de actores y anclas en el panel de operacion"
```

---

### Task 11: Lectura de roles bajo el guard de sincronización (app_reservas)

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_reservas/src/middleware.ts:190-195` (allowlist de rutas de servicio)
- Create: `/home/ubuntu/negocio/data/app_reservas/src/pages/api/admin/aliados/roles.ts`
- Test: `/home/ubuntu/negocio/data/app_reservas/tests/admin-aliados-roles-lectura.test.mjs`

**Interfaces:**
- Consumes: el guard `x-sync-token` **ya existente** en `src/middleware.ts:196-208` (`RESERVAS_SYNC_TOKEN || SYNC_TOKEN`, `timingSafeEqual`, devuelve `401` con `{ error: 'Token de sincronización inválido' }` si no coincide), y `strapiFetch<T>(contentType, opts = {}, cacheKey?, ttl = 60)` de `src/lib/strapi.ts:111` (lanza en `:130` si `!res.ok`). Verificado en disco el 2026-12-04.
- Produce: `GET /api/admin/aliados/roles?aliado=<documentId>` → `{ ok: true, aliado: string, roles: string[] }`; `401` desde el middleware sin token válido; `404` si el aliado no existe. Lo consume el Task 12.

- [ ] **Step 1: Registrar la ruta en el allowlist del middleware**

Sin este paso la ruta cae en `if (!isPublic)` (`middleware.ts:210`) y exige cookie de sesión: el reconciliador recibiría 401. Añadir la ruta a la lista de `src/middleware.ts:190-195`:

```ts
  if (
    pathname === '/api/admin/recursos/sync'
    || pathname === '/api/admin/alojamientos/validar-bloqueo'
    || pathname === '/api/admin/alojamientos/llegadas'
    || pathname === '/api/admin/formacion-outbox-status'
    || pathname === '/api/admin/aliados/roles'
  ) {
```

El handler **no** reimplementa la comparación de token: un segundo `timingSafeEqual` en la ruta es superficie de error sin beneficio, porque el middleware ya corta antes.

- [ ] **Step 2: Escribir el test que falla**

```js
// tests/admin-aliados-roles-lectura.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('el middleware protege la lectura de roles con el token de sincronizacion', () => {
  assert.match(lee('src/middleware.ts'), /pathname === '\/api\/admin\/aliados\/roles'/);
});

test('la ruta reutiliza el guard y no reimplementa la comparacion', () => {
  const src = lee('src/pages/api/admin/aliados/roles.ts');
  assert.match(src, /normalizarRoles/);
  assert.match(src, /strapiFetch<any>\('aliados'/);
  assert.doesNotMatch(src, /timingSafeEqual/, 'la autenticacion pertenece al middleware');
});

test('nunca expone datos personales ni el campo tipo', () => {
  const src = lee('src/pages/api/admin/aliados/roles.ts');
  assert.doesNotMatch(src, /email|telefono|nombre/);
});
```

- [ ] **Step 3: Correr para verlo fallar**

Run: `cd /home/ubuntu/negocio/data/app_reservas && node --test tests/admin-aliados-roles-lectura.test.mjs`
Expected: FAIL — ENOENT de la ruta y `pathname` ausente en el middleware.

- [ ] **Step 4: Implementar la ruta**

```ts
// src/pages/api/admin/aliados/roles.ts
import type { APIRoute } from 'astro';
import { strapiFetch } from '../../../../lib/strapi';
import { normalizarRoles } from '../../../../lib/roles-aliado.mjs';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const GET: APIRoute = async ({ url }) => {
  const aliadoId = (url.searchParams.get('aliado') || '').trim();
  if (!aliadoId) return json({ ok: false, error: 'falta_aliado' }, 400);

  try {
    const res = await strapiFetch<any>('aliados', {
      filters: { documentId: { $eq: aliadoId } },
      fields: ['documentId', 'roles'],
      pagination: { pageSize: 1 },
    });
    const aliado = res.data?.[0];
    if (!aliado) return json({ ok: false, error: 'aliado_no_encontrado' }, 404);
    return json({ ok: true, aliado: aliado.documentId, roles: normalizarRoles(aliado.roles) });
  } catch (err: any) {
    return json({ ok: false, error: err?.message || 'No se pudo consultar el aliado.' }, 500);
  }
};
```

`fields: ['documentId','roles']` limita la proyección en el origen, y `Cache-Control: no-store` es deliberado: el reflejo debe ver el rol vigente, no una foto cacheada. No se pasa `cacheKey` a `strapiFetch` por la misma razón.

- [ ] **Step 5: Correr y commit**

```bash
node --test tests/admin-aliados-roles-lectura.test.mjs tests/admin-aliados-roles.test.mjs
git add src/middleware.ts src/pages/api/admin/aliados/roles.ts tests/admin-aliados-roles-lectura.test.mjs
git commit -m "feat(aliados): lectura de roles bajo el guard de sincronizacion existente"
```

---

### Task 12: Reflejo `marca-origen.aliado_roles` con reconciliador inbound (app_formacion)

**Files:**
- Modify: `/home/ubuntu/negocio/data/app_formacion/strapi/src/api/marca-origen/content-types/marca-origen/schema.json` (después de `reservas_aliado_id`, L50-52)
- Create: `/home/ubuntu/negocio/data/app_formacion/src/lib/roles-reflejo.ts`
- Test: `/home/ubuntu/negocio/data/app_formacion/tests/kh10-roles-reflejo.test.mjs`

**Interfaces:**
- Consumes: `GET /api/admin/aliados/roles` (Task 11); `strapiFetch<T>(endpoint, query)` y `strapiUpdate(endpoint, documentId, data)` de `src/lib/strapi.ts:66,118` — este último ya envuelve `{ data }` internamente, **no** envolverlo de nuevo. Endpoints en plural: `marcas-origen`.
- Config: reutiliza `RESERVAS_API_URL` (default `http://reservas_app:4326`) y `RESERVAS_SYNC_TOKEN`, ambos ya en `.env.example:5,7` y ya usados por `reservas-sync.ts:9,11`. **No se añade ninguna variable nueva.**
- Produce: `sincronizarRolesAliado(): Promise<{ actualizados: number, omitidos: number, sinConfig: boolean, error: string | null }>`, la única exportación. `reflejarRolesEnMarca` y `normalizarRoles` quedan como funciones locales del módulo. La función **nunca lanza**. `error` es la primera razón del lote — la lectura de `marcas-origen` caida, un `HTTP 404`/`400`/`500` del endpoint del Task 11, o una excepción de red por aliado — y solo `null` cuando se pudo mirar todo. Superficie real del endpoint (verificada en el review del Task 11): `200 | 400 falta_aliado | 401 | 404 | 500`; el `401` lo devuelve el middleware de Reservas y el resto el handler.
- **El módulo se ejecuta en Node, no lo lee Vite.** Este test es el primer `.ts` de `app_formacion` que `node --test` **importa para ejecutarlo** (los demás, como `kh05-studio-rubric-cert.test.mjs:35-36`, lo leen como texto). Node resuelve ESM literal: todo import relativo propio del módulo lleva extensión explícita — `from './strapi.ts'`, no `from './strapi'` — o el test muere en `ERR_MODULE_NOT_FOUND` antes de llegar a la aserción. Precedente en la casa: `app_reservas/tests/cors.test.mjs:3` importa `'../src/lib/cors.ts'`. Verificado en este harness: Node 22.23.4 estila tipos sin flags (`node --experimental-strip-types` y por defecto), así que el `.ts` se puede ejecutar; y `src/lib/strapi.ts` no tiene imports relativos propios ni usa `astro:*`, por eso es seguro importarlo.
- **`$ne: null` no filtra nada (medido).** `appendQueryParams` (`src/lib/strapi.ts:33`) abre con `if (value === undefined || value === null) return;`, así que el operador se descarta en silencio: `buildStrapiQuery({ filters: { reservas_aliado_id: { $ne: null } }, pagination: { pageSize: 200 } })` devuelve **`?pagination[pageSize]=200`** a secas. Con `$notNull: true` devuelve `?filters[reservas_aliado_id][$notNull]=true`. Usar el primero traería **todas** las marcas, incluidas las desvinculadas. **Corregido tras el review (I1):** la pérdida de datos que esta línea prometía evitar **no existe** — el guard `if (!aliadoId) { omitidos += 1; continue; }` (`roles-reflejo.ts:38`) devuelve antes de consultar y antes de escribir, así que una marca desvinculada nunca se pisa. El costo real de `$ne: null` es de telemetría: el lote entero se paga (una lectura y una comparación por cada marca de la tabla) y `omitidos` se infla hasta dejar de significar «marcas vinculadas que no pude reflejar». `$notNull` sigue siendo el filtro correcto por eso, no por seguridad de datos; y la línea que sí protege los datos es L38, que ahora tiene prueba propia (Step 2, prueba 7).
- **Techo de paginación propio (agravado por el review final, I4 — arreglo en cola, ver `final-held-app_formacion.md`):** `app_formacion/strapi/config/api.ts:4` es `defaultLimit: 50, maxLimit: 200, withCount: true`, así que `pageSize: 200` no se clampa (a diferencia de Reservas, donde `maxLimit: 100` sí clampa — ver Task 6) — pero **es exactamente el techo**: el reconciliador pide una sola página y no hay bucle, de modo que con más de 200 marcas el resto deja de reconciliarse en silencio y para siempre. No es un «algún día»: hoy son 6 filas y el defecto ya está en el código. Dos cosas que este plan decía mal y están corregidas aquí: (a) `traerTodos` **no existe** en `app_formacion/src` — vive en `app_reservas/scripts/backfill-roles-aliado.mjs:15` (la línea se movió al documentar el default de puerto) —, el patrón propio del repo es el bucle `if (page >= (batch.meta?.pagination?.pageCount ?? 1)) break;` de `src/pages/api/mi-aprendizaje/licencias.ts:224`; (b) el timeout que corta un barrido largo no es el `AbortSignal` de 4 s por marca ni los `proxy_read_timeout 300s` de `nginx.conf:98,:112` (esos son de `location ^~ /admin` y de `location ~ ^/(content-manager|upload|i18n|email)`): `POST /api/operacion/sync-reservas` cae en `location /` (`nginx.conf:139`), sin timeout explícito, o sea el default de **60 s**. Remedios: bucle por `pageCount`, chunks de ~5 con `Promise.allSettled` conservando `primerFallo`/`continue`, y comparar las listas ordenando (`[...a].sort().join('|')`) para que un cambio de orden no dispare un `PUT` ni renueve `sincronizado_reservas_roles_at` en cada barrido.
- **Orden:** esta tarea consume el endpoint del Task 11. Si el Task 11 no está en `main`, las llamadas a `/api/admin/aliados/roles` devuelven 401/404 y el lote entero cae a `omitidos`: no es un defecto del reconciliador, es que falta la otra mitad.

- [ ] **Step 1: Añadir los atributos al schema de `marca-origen`**

```json
    "aliado_roles": {
      "type": "json",
      "default": []
    },
    "sincronizado_reservas_roles_at": {
      "type": "datetime"
    },
```

`reservas_aliado_id` (L50-52) y el índice `marcas_origen(reservas_aliado_id)` ya existen; no se agrega ninguno.

- [ ] **Step 2: Escribir el test que falla**

```js
// tests/kh10-roles-reflejo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const marcaSchema = JSON.parse(readFileSync(fileURLToPath(new URL('../strapi/src/api/marca-origen/content-types/marca-origen/schema.json', import.meta.url)), 'utf8'));

test('marca-origen declara el reflejo y su sello de sincronizacion', () => {
  assert.equal(marcaSchema.attributes.aliado_roles.type, 'json');
  assert.deepEqual(marcaSchema.attributes.aliado_roles.default, []);
  assert.equal(marcaSchema.attributes.sincronizado_reservas_roles_at.type, 'datetime');
});

test('sin configuracion de Reservas no hay escritura', async () => {
  const { sincronizarRolesAliado } = await import('../src/lib/roles-reflejo.ts');
  const original = { ...process.env };
  const redOriginal = globalThis.fetch;
  process.env.RESERVAS_API_URL = '';
  process.env.RESERVAS_SYNC_TOKEN = '';
  globalThis.fetch = async () => { throw new Error('Este test no puede tocar la red'); };
  try {
    assert.deepEqual(await sincronizarRolesAliado(), { actualizados: 0, omitidos: 0, sinConfig: true, error: null });
  } finally {
    globalThis.fetch = redOriginal;
    for (const k of ['RESERVAS_API_URL', 'RESERVAS_SYNC_TOKEN']) {
      if (original[k] === undefined) delete process.env[k]; else process.env[k] = original[k];
    }
  }
});

test('un fallo de red degrada a omitidos y deja la razon en error', async () => {
  const { sincronizarRolesAliado } = await import('../src/lib/roles-reflejo.ts');
  const original = globalThis.fetch;
  const llamadas = [];
  process.env.RESERVAS_API_URL = 'http://reservas.local';
  process.env.RESERVAS_SYNC_TOKEN = 't';
  globalThis.fetch = async (u, o) => {
    llamadas.push({ u: String(u), token: o?.headers?.['X-Sync-Token'] });
    if (String(u).includes('marcas-origen')) return Response.json({ data: [{ documentId: 'm1', reservas_aliado_id: 'a1' }] });
    throw new Error('caido');
  };
  try {
    const res = await sincronizarRolesAliado();
    assert.equal(res.sinConfig, false);
    assert.equal(res.omitidos, 1);
    assert.equal(res.actualizados, 0);
    assert.equal(res.error, 'caido', 'el motivo del omitido tiene que verse: sin esto un puente sin desplegar se lee como "no habia nada que reflejar"');
  } finally {
    globalThis.fetch = original;
    delete process.env.RESERVAS_API_URL;
    delete process.env.RESERVAS_SYNC_TOKEN;
  }
  assert.ok(llamadas.some((l) => l.u.includes('/api/admin/aliados/roles') && l.token === 't'));
});

test('si la lectura de marcas falla, el reconciliador no lanza y lo dice', async () => {
  const { sincronizarRolesAliado } = await import('../src/lib/roles-reflejo.ts');
  const original = globalThis.fetch;
  const otrasLlamadas = [];
  process.env.RESERVAS_API_URL = 'http://reservas.local';
  process.env.RESERVAS_SYNC_TOKEN = 't';
  globalThis.fetch = async (u) => {
    if (String(u).includes('marcas-origen')) return new Response('servicio no disponible', { status: 503 });
    otrasLlamadas.push(String(u));
    throw new Error('con las marcas caidas no debe llamarse a nadie');
  };
  try {
    const res = await sincronizarRolesAliado();
    assert.equal(res.sinConfig, false);
    assert.equal(res.actualizados, 0);
    assert.equal(res.omitidos, 0);
    assert.match(String(res.error), /503/, 'el fallo tiene que ser visible: sin error no se distingue "nada que reflejar" de "no pude mirar"');
    assert.deepEqual(otrasLlamadas, [], 'una lectura de marcas caida no escribe ni consulta aliados');
  } finally {
    globalThis.fetch = original;
    delete process.env.RESERVAS_API_URL;
    delete process.env.RESERVAS_SYNC_TOKEN;
  }
});

test('el lote feliz filtra con $notNull, escribe una vez y solo guarda claves del catalogo', async () => {
  const { sincronizarRolesAliado } = await import('../src/lib/roles-reflejo.ts');
  const original = globalThis.fetch;
  const llamadas = [];
  process.env.RESERVAS_API_URL = 'http://reservas.local';
  process.env.RESERVAS_SYNC_TOKEN = 't';
  globalThis.fetch = async (u, o) => {
    const url = decodeURIComponent(String(u));
    llamadas.push({ url, metodo: o?.method, cuerpo: o?.body });
    if (o?.method === 'PUT') return Response.json({ data: {} });
    if (url.includes('marcas-origen')) return Response.json({ data: [{ documentId: 'm1', reservas_aliado_id: 'a1', aliado_roles: [] }] });
    if (url.includes('/api/admin/aliados/roles')) return Response.json({ ok: true, aliado: 'a1', roles: ['titular', 'inexistente'] });
    throw new Error('llamada inesperada');
  };
  try {
    const res = await sincronizarRolesAliado();
    assert.match(llamadas[0].url, /filters\[reservas_aliado_id\]\[\$notNull\]=true/, 'con $ne:null appendQueryParams (:33) descarta el filtro y vienen TODAS las marcas: la tabla entera se lee y omitidos deja de significar nada (las desvinculadas no se pisan gracias al guard de :38, no gracias al filtro)');
    const escritura = llamadas.find((l) => l.metodo === 'PUT');
    assert.ok(escritura, 'un rol nuevo tiene que escribirse');
    assert.match(escritura.url, /\/api\/marcas-origen\/m1$/, 'la escritura va al documentId de la marca');
    const data = JSON.parse(escritura.cuerpo).data;
    assert.deepEqual(data.aliado_roles, ['titular'], 'normalizarRoles filtra: inexistente no entra al reflejo');
    assert.match(data.sincronizado_reservas_roles_at, /^\d{4}-\d{2}-\d{2}T\d{2}:/, 'el sello es fecha-hora ISO');
    assert.equal(res.actualizados, 1);
    assert.equal(res.omitidos, 0);
    assert.equal(res.error, null);
  } finally {
    globalThis.fetch = original;
    delete process.env.RESERVAS_API_URL;
    delete process.env.RESERVAS_SYNC_TOKEN;
  }
});

test('un 500 del endpoint de roles se cuenta como omitido y se ve en error', async () => {
  const { sincronizarRolesAliado } = await import('../src/lib/roles-reflejo.ts');
  const original = globalThis.fetch;
  const llamadas = [];
  process.env.RESERVAS_API_URL = 'http://reservas.local';
  process.env.RESERVAS_SYNC_TOKEN = 't';
  globalThis.fetch = async (u, o) => {
    llamadas.push({ url: String(u), metodo: o?.method });
    if (o?.method !== 'PUT' && String(u).includes('marcas-origen')) return Response.json({ data: [{ documentId: 'm2', reservas_aliado_id: 'a2', aliado_roles: [] }] });
    return new Response('no', { status: 500 });
  };
  try {
    const res = await sincronizarRolesAliado();
    assert.equal(res.actualizados, 0);
    assert.equal(res.omitidos, 1);
    assert.equal(res.error, 'HTTP 500', 'sin la rama !res.ok el cuerpo no-JSON daria un mensaje de parseo, no el estado real');
    assert.ok(!llamadas.some((l) => l.metodo === 'PUT'), 'un 500 nunca escribe');
  } finally {
    globalThis.fetch = original;
    delete process.env.RESERVAS_API_URL;
    delete process.env.RESERVAS_SYNC_TOKEN;
  }
});

// Prueba 7 (review I2/I3): un solo lote con varias marcas mata de golpe lo que seis pruebas de una sola
// marca no pueden ver: el guard de :38 (la linea que REALMENTE protege los datos), `primerFallo ||=`
// contra `=`, y `continue` contra `break`. Lo que hace falta, verificado por re-review con fixtures
// reordenados (write-first, 404/500 intercambiados, alfabetico: los tres kills sobreviven): DOS fallos
// DISTINTOS dentro del lote y al menos una marca DESPUES del primero. El orden particular no es
// carga — quien reordena no debilita la prueba.
test('un lote mixto omite la marca sin aliado sin tocarla, sigue tras los fallos y guarda el primer error', async () => {
  const { sincronizarRolesAliado } = await import('../src/lib/roles-reflejo.ts');
  const original = globalThis.fetch;
  const llamadas = [];
  process.env.RESERVAS_API_URL = 'http://reservas.local';
  process.env.RESERVAS_SYNC_TOKEN = 't';
  const marcas = [
    { documentId: 'm_null', reservas_aliado_id: null, aliado_roles: ['titular'] },
    { documentId: 'm_sync', reservas_aliado_id: 'a2', aliado_roles: ['titular'] },
    { documentId: 'm_404', reservas_aliado_id: 'a3', aliado_roles: ['titular'] },
    { documentId: 'm_500', reservas_aliado_id: 'a4', aliado_roles: [] },
    { documentId: 'm_write', reservas_aliado_id: 'a5', aliado_roles: [] },
  ];
  globalThis.fetch = async (u, o) => {
    const url = decodeURIComponent(String(u));
    llamadas.push({ url, metodo: o?.method, cuerpo: o?.body });
    if (o?.method === 'PUT') return Response.json({ data: {} });
    if (url.includes('marcas-origen')) return Response.json({ data: marcas });
    if (url.includes('aliado=null') || url.includes('aliado=undefined')) return Response.json({ ok: true, roles: [] });
    if (url.includes('aliado=a2')) return Response.json({ ok: true, roles: ['titular'] });
    if (url.includes('aliado=a3')) return new Response('no', { status: 404 });
    if (url.includes('aliado=a4')) return new Response('no', { status: 500 });
    if (url.includes('aliado=a5')) return Response.json({ ok: true, roles: ['operador'] });
    throw new Error('llamada inesperada: ' + url);
  };
  try {
    const res = await sincronizarRolesAliado();
    assert.deepEqual(res, { actualizados: 1, omitidos: 4, sinConfig: false, error: 'HTTP 404' },
      'los cuatro numeros a la vez: sin el guard de :38 m_null se escribe, con `=` en vez de `||=` error dice HTTP 500, y con `break` en vez de `continue` m_write nunca se escribe');
    const put = llamadas.filter((l) => l.metodo === 'PUT').map((l) => l.url);
    assert.deepEqual(put.length, 1, 'una sola escritura por lote');
    assert.match(put[0], /\/api\/marcas-origen\/m_write$/, 'la unica escritura es la marca que cambio');
    assert.ok(!put.some((p) => p.includes('m_null')), 'la marca desvinculada conserva sus roles: esa es la proteccion real, no el filtro');
    assert.ok(!llamadas.some((l) => /aliado=(null|undefined)/.test(l.url)), 'sin aliado no se consulta a Reservas');
    assert.deepEqual(JSON.parse(llamadas.find((l) => l.metodo === 'PUT').cuerpo).data.aliado_roles, ['operador']);
  } finally {
    globalThis.fetch = original;
    delete process.env.RESERVAS_API_URL;
    delete process.env.RESERVAS_SYNC_TOKEN;
  }
});
```

- [ ] **Step 3: Correr para verlo fallar**

Run: `cd /home/ubuntu/negocio/data/app_formacion && node --test tests/kh10-roles-reflejo.test.mjs`
Expected: FAIL — schema sin los atributos y módulo inexistente. Son **7** pruebas en el archivo; al final la suite debe marcar **118** (111 en el BASE de esta tarea + 7).

Las pruebas de más no son relleno: el lote feliz y el `HTTP 500` matan los cuatro mutantes que la primera versión del brief dejaba vivos (escribir como no-op, dejar pasar claves fuera de `ROLES_ALIADO`, borrar la rama `!res.ok`, y `$ne: null`), y la prueba 7 mata los tres que quedaban después del review: borrar el guard `!aliadoId` de L38, convertir `primerFallo ||=` en `=`, y convertir `continue` en `break`. Los tres son invisibles mientras cada prueba alimente **una sola** marca — de ahí que la 7 sea un lote de cinco con orden deliberado.

- [ ] **Step 4: Implementar el reconciliador**

```ts
// src/lib/roles-reflejo.ts
import { ROLES_ALIADO } from './kh-domain-core.mjs';
import { strapiFetch, strapiUpdate } from './strapi.ts';

function normalizarRoles(entrada: unknown): string[] {
  if (!Array.isArray(entrada)) return [];
  return [...new Set(entrada.map((r) => String(r || '').trim()).filter((r) => ROLES_ALIADO.includes(r)))];
}

async function reflejarRolesEnMarca(documentId: string, roles: string[]): Promise<void> {
  await strapiUpdate('marcas-origen', documentId, {
    aliado_roles: roles,
    sincronizado_reservas_roles_at: new Date().toISOString(),
  });
}

export async function sincronizarRolesAliado(): Promise<{ actualizados: number; omitidos: number; sinConfig: boolean; error: string | null }> {
  const base = (process.env.RESERVAS_API_URL || 'http://reservas_app:4326').replace(/\/+$/, '');
  const token = (process.env.RESERVAS_SYNC_TOKEN || '').trim();
  if (!token) return { actualizados: 0, omitidos: 0, sinConfig: true, error: null };

  let marcas: { data?: Array<{ documentId: string; reservas_aliado_id?: string | null; aliado_roles?: unknown }> };
  try {
    marcas = await strapiFetch<{ documentId: string; reservas_aliado_id?: string | null; aliado_roles?: unknown }>('marcas-origen', {
      filters: { reservas_aliado_id: { $notNull: true } },
      pagination: { pageSize: 200 },
    });
  } catch (err: any) {
    return { actualizados: 0, omitidos: 0, sinConfig: false, error: err?.message || 'No se pudieron leer las marcas.' };
  }

  let actualizados = 0;
  let omitidos = 0;

  for (const marca of marcas.data || []) {
    const aliadoId = marca?.reservas_aliado_id;
    if (!aliadoId) { omitidos += 1; continue; }
    try {
      const res = await fetch(`${base}/api/admin/aliados/roles?aliado=${encodeURIComponent(aliadoId)}`, {
        headers: { 'X-Sync-Token': token },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) { omitidos += 1; primerFallo ||= `HTTP ${res.status}`; continue; }
      const json: any = await res.json();
      const roles = normalizarRoles(json?.roles);
      if (normalizarRoles(marca.aliado_roles).join('|') === roles.join('|')) { omitidos += 1; continue; }
      await reflejarRolesEnMarca(marca.documentId, roles);
      actualizados += 1;
    } catch (err: any) {
      omitidos += 1;
      primerFallo ||= err?.message || 'fallo de red';
    }
  }

  return { actualizados, omitidos, sinConfig: false, error: primerFallo ?? null };
}
```

Declarar `let primerFallo: string | null = null;` junto a `actualizados` y `omitidos`. `error` pasa a ser **la primera razón del lote**: la lectura de marcas caida, o el primer `HTTP 404` / `HTTP 500` / excepción de red por aliado. No pisa un error previo (por eso `||=`), y `omitidos` sigue contando igual.

El cuarto campo, `error`, existe por una razón medible: `strapiFetch` **lanza** cuando Strapi responde `!ok` (`src/lib/strapi.ts:74-77`). Sin el `try/catch`, una lectura fallida de `marcas-origen` convertiría en `500` una sincronización de recursos que ya terminó bien, y el operador perdería el resultado del lote. Y el `HTTP 404` por aliado importa tanto como la lectura: **la ruta del Task 11 está inerte hasta que el propietario reconstruya `app_reservas`** (los procesos vivos sirven `dist/server/entry.mjs`, donde hoy hay 0 ocurrencias de `aliados/roles`), así que el primer lote real devolverá `omitidos = marcas vinculadas` sin más. `{0, 6, sinConfig: false}` sin `error` se lee «no había nada que reflejar»; con `error: "HTTP 404"` se lee «el puente no está desplegado todavía». `error` es lo que separa *nada que hacer* de *no pude mirar*.

`RESERVAS_API_URL` y `RESERVAS_SYNC_TOKEN` se leen **dentro de la función**, no a nivel de módulo como `reservas-sync.ts:9-11`: el reconciliador se dispara desde una ruta ya viva y debe respetar el valor del entorno en el momento de la llamada, que además es lo que hace testeable el camino `sinConfig`.

El `catch` por ítem es el mismo tolerante del patrón saliente: un aliado ilegible no detiene el lote.

- [ ] **Step 5: Exponer la ejecución**

Añadir la invocación a la ruta de sincronización que ya se usa para el puente, `src/pages/api/operacion/sync-reservas.ts`, **solo en la rama global**. El import va en la lista de arriba, con la profundidad que ya usan sus vecinos (`auth` en L3, `kh-resource-loader` en L5, `operacion-recursos-auth` en L6):

```ts
import { sincronizarRolesAliado } from '../../../lib/roles-reflejo';
```

Sin extensión: aquí lo resuelve Vite al compilar, no Node al ejecutar un test — al revés que dentro de `roles-reflejo.ts`, que sí lleva `'./strapi.ts'` por la razón apuntada en Interfaces.

Verificado en disco el 2026-12-04: el handler tiene **dos** caminos de éxito y la ubicación importa. El primero es `if (recursoSlug) { ... return json(result, ...) }` (L47-52, sincroniza UN recurso). El segundo es el lote global:

```ts
  try {
    const result = await syncAllFormacionToReservas();
    const roles = await sincronizarRolesAliado();
    return json({ ...result, roles }, result.ok ? 200 : 207);
  } catch (err: any) {
    return json({ ok: false, error: err?.message || 'Error sincronizando con Reservas' }, 500);
  }
```

Sustituir ese bloque por el de arriba — la invocación entra en el `try` existente, después de `syncAllFormacionToReservas()`, y el campo `roles` se añade esparciendo `result` (que ya es objeto: la ruta devuelve `result.ok`). No ponerla en la rama `recursoSlug`: el reflejo es un barrido por marca, y dispararlo desde el botón de un solo recurso haría una llamada salida por cada marca vinculada en cada reintento puntual. `sincronizarRolesAliado` no lanza (los fallos salen por `error`), así que no cambia el código de estado del lote.

No se crea ruta nueva ni cron nuevo: KH-10.2 dispara el reflejo con el mismo mecanismo que mueve los recursos.

- [ ] **Step 6: Correr la suite y commit**

```bash
node --test tests/kh10-roles-reflejo.test.mjs && npm test
git add strapi/src/api/marca-origen/content-types/marca-origen/schema.json src/lib/roles-reflejo.ts src/pages/api/operacion/sync-reservas.ts tests/kh10-roles-reflejo.test.mjs
git commit -m "feat(kh-10): reflejo sincronizado de roles de aliado en marca-origen"
```

---

### Task 13: `formacion-anclas.ts` en app_iwage

**Files:**
- Create: `/home/ubuntu/negocio/data/app_iwage/src/lib/formacion-anclas.ts`
- Test: `/home/ubuntu/negocio/data/app_iwage/tests/formacion-anclas.test.mjs`

**Interfaces:**
- Consumes: `GET /api/public/recursos?ancla=…&actor=…` (Task 9). **`marca` se quitó tras el review final (C1):** la clave de ancla ya codifica el destino y `filterPublicResources` (`app_formacion/src/lib/kh-catalog-core.mjs:430`) descarta todo lo de otra marca cuando `marca` viene poblado, lo que borra de la página el núcleo transversal que las invariantes 1 y 4 de ADR-008 §4 (líneas 96 y 99) mandan mostrar en las marcas hermanas. `iwageBrandToFormacionSlug` (`src/lib/formacion-hub.ts:26`) sigue existiendo para las rutas de marca del hub; este módulo ya no la importa.
- Produces: `ANCLAS_SITIO: readonly string[]`, `claveDeRuta(path: string): string | null`, `fetchRecursosPorAncla(clave: string, actor?: string, limit?: number): Promise<RecursoFormacionAncla[]>` que degrada a `[]`. Lo consume el Task 14. El contrato de `/api/public/recursos` **no** expide `url` (`projectPublicResource` devuelve `slug`, `titulo`, `resumen`, `tipoRecurso`), así que el enlace siempre se construye con `urlFormacionPrograma(slug)`.

- [ ] **Step 1: Escribir el test que falla**

Copiando el patrón de stub de `tests/heroes-resilencia.test.mjs:134-161` (stub de `globalThis.fetch`, captura de `signal`, restauración en `finally`):

```js
// tests/formacion-anclas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const carga = () => import('../src/lib/formacion-anclas.ts');

test('claveDeRuta normaliza y solo conoce el registro', async () => {
  const { claveDeRuta, ANCLAS_SITIO } = await carga();
  assert.equal(claveDeRuta('/cafe/proveedores'), 'cafe/proveedores');
  assert.equal(claveDeRuta('/cafe/proveedores/'), 'cafe/proveedores');
  assert.equal(claveDeRuta('/cafe/proveedores?utm=x'), 'cafe/proveedores');
  assert.equal(claveDeRuta('/hospeda/alojamientos/casa-fina'), null, 'ruta dinamica no es ancla');
  assert.equal(claveDeRuta('/meliponas/trazabilidad'), null, 'no existe como pagina');
  assert.equal(ANCLAS_SITIO.length, 28);
});

test('fetchRecursosPorAncla degrada a vacio y usa timeout', async () => {
  const { fetchRecursosPorAncla } = await carga();
  const original = globalThis.fetch;
  const seen = [];
  try {
    globalThis.fetch = async (u, o) => { seen.push({ u: String(u), signal: o?.signal }); return new Response('{}', { status: 500 }); };
    assert.deepEqual(await fetchRecursosPorAncla('cafe/proveedores'), []);

    globalThis.fetch = async (u, o) => { seen.push({ u: String(u), signal: o?.signal }); throw new Error('red'); };
    assert.deepEqual(await fetchRecursosPorAncla('cafe/menu', 'cliente'), []);

    globalThis.fetch = async (u, o) => { seen.push({ u: String(u), signal: o?.signal }); return Response.json({ items: [{ slug: 'a', titulo: 'T', resumen: 'R' }] }); };
    const items = await fetchRecursosPorAncla('cafe/recetas', 'titular', 3);
    assert.deepEqual(items.map((i) => i.slug), ['a']);
  } finally { globalThis.fetch = original; }

  assert.match(seen[2].u, /ancla=cafe%2Frecetas/);
  assert.match(seen[2].u, /actor=titular/);
  assert.ok(!seen.some((s) => s.u.includes('marca=')), 'ninguna llamada lleva marca (ADR-008 §4, invariantes 1 y 4): es sobre las TRES llamadas porque las paginas llaman sin actor; un pin de una sola URL deja verde un marca= condicionado a !actor');
  assert.ok(seen.every((s) => s.signal), 'toda llamada lleva senal de timeout');
});

test('un limit sucio no puede pedir el catalogo entero', async () => {
  const { fetchRecursosPorAncla } = await carga();
  const original = globalThis.fetch;
  const vistos = [];
  try {
    globalThis.fetch = async (u) => { vistos.push(decodeURIComponent(String(u))); return Response.json({ items: [] }); };
    const casos = [[NaN, 3], [Infinity, 3], [-2, 1], [2.7, 2], [99, 6], [undefined, 3]];
    for (const [entrada] of casos) await fetchRecursosPorAncla('cafe/menu', '', entrada);
    casos.forEach(([entrada, esperado], i) => assert.match(vistos[i], new RegExp(`[?&]limit=${esperado}(&|$)`), `limit=${String(entrada)} dio ${vistos[i]}`));
  } finally { globalThis.fetch = original; }
  // Regla: lo no finito (NaN, Infinity) se trata como "no informado" y cae al default 3; lo finito se piso
  // a entero y se recorta a 1..6. El mutante que esto mata es `limit: String(limit)` sin clamp — con NaN el
  // endpoint ve Number('NaN'), NaN > 0 es false, y la ruta responde el catalogo SIN recortar (index.ts:47,
  // hasta 250 tarjetas dentro de un bloque pensado para tres).
});

test('un 500 con cuerpo util deglada a vacio, y el timeout es un timeout real', async () => {
  const { fetchRecursosPorAncla, TIMEOUT_MS } = await carga();
  const original = globalThis.fetch;
  const originalTimeout = AbortSignal.timeout;
  const ms = [];
  let senalVista = null;
  try {
    AbortSignal.timeout = (n) => { ms.push(n); senalVista = new AbortController().signal; return senalVista; };
    globalThis.fetch = async () => Response.json({ items: [{ slug: 'fuga', titulo: 'F' }], total: 1 }, { status: 500 });
    assert.deepEqual(await fetchRecursosPorAncla('cafe/menu'), [], 'sin la rama !res.ok un 500 con cuerpo json filtraria items');
    assert.equal(TIMEOUT_MS, 2500, 'el presupuesto anclado es 2500 ms: comparar ms contra la propia constante es autorreferente y sigue verde si alguien la sube');
    assert.deepEqual(ms, [TIMEOUT_MS], 'AbortSignal.timeout(TIMEOUT_MS): un AbortController() jamas corta la llamada');
  } finally {
    globalThis.fetch = original;
    AbortSignal.timeout = originalTimeout;
  }
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/formacion-anclas.test.mjs`
Expected: FAIL — módulo inexistente.

- [ ] **Step 3: Implementar el lib**

```ts
// src/lib/formacion-anclas.ts
export const ANCLAS_SITIO = [
  'hospeda/propietarios', 'hospeda/propietarios/modelo-alianzas', 'hospeda/propietarios/valoracion', 'hospeda/alojamientos', 'hospeda/ayuda',
  'naturaleza/se-anfitrion', 'naturaleza/anfitriones', 'naturaleza/experiencias', 'naturaleza/programas', 'naturaleza/ayuda',
  'tierras/comprar', 'tierras/vender', 'tierras/vender/recursos', 'tierras/protocolo-vap', 'tierras/territorio', 'tierras/lab', 'tierras/propiedades',
  'cafe/proveedores', 'cafe/menu', 'cafe/visitantes', 'cafe/recetas',
  'meliponas/polinizacion', 'meliponas/tienda', 'meliponas/proyectos',
  'granja/visitas', 'granja/servicios', 'granja/subsistemas', 'granja/tienda',
] as const;

const ANCLAS = new Set<string>(ANCLAS_SITIO);

export interface RecursoFormacionAncla {
  slug: string;
  titulo: string;
  resumen?: string | null;
  tipoRecurso?: string | null;
}

export function claveDeRuta(path: string): string | null {
  const limpio = String(path || '').split('?')[0].split('#')[0].replace(/\/+$/, '').replace(/^\//, '');
  return ANCLAS.has(limpio) ? limpio : null;
}

// Presupuesto de timeout, extraido del literal para que el contrato ancle el valor en uso.
export const TIMEOUT_MS = 2500;

export async function fetchRecursosPorAncla(
  clave: string,
  actor = '',
  limit = 3,
): Promise<RecursoFormacionAncla[]> {
  const base = (process.env.FORMACION_API_URL || 'http://formacion_app:80').replace(/\/+$/, '');
  // Un limit no finito llegaba al endpoint como 'NaN': Number('NaN') es NaN, NaN > 0 es false y la ruta
  // devuelve el catalogo sin recortar. El default de la firma no protege de un caller que pase NaN o 2.7.
  const limitFinito = Number.isFinite(limit) ? Math.floor(limit) : 3;
  const pedido = Math.max(1, Math.min(6, limitFinito));
  // Sin marca: la clave de ancla ya es la direccion (ver Interfaces). Con marca, kh-catalog-core.mjs:430
  // descarta el nucleo transversal y la pagina muestra menos de lo que el editor etiqueto.
  const params = new URLSearchParams({ ancla: clave, limit: String(pedido) });
  if (actor) params.set('actor', actor);
  try {
    const res = await fetch(`${base}/api/public/recursos?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return [];
    const json: any = await res.json();
    // El enlace del bloque es /p/<slug>: una pieza sin slug (o solo espacios) es un enlace muerto que ademas
    // le suprime el banner a la pagina, porque el bloque se monta si hay elementos. Se filtra y se recorta.
    const crudos = Array.isArray(json?.items) ? json.items : [];
    return crudos.filter((r: any) => r && typeof r.slug === 'string' && r.slug.trim()).slice(0, pedido);
  } catch {
    return [];
  }
}
```

Mismos valores que `fetchProgramasMarcaFormacion` (`formacion-hub.ts:44-61`): env `FORMACION_API_URL`, default `http://formacion_app:80`, timeout 2500 ms, degradado silencioso a `[]`.

- [ ] **Step 4: Correr para verlo pasar**

Run: `node --test tests/formacion-anclas.test.mjs`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/formacion-anclas.ts tests/formacion-anclas.test.mjs
git commit -m "feat(formacion): lib de anclas pagina-recurso con degradado silencioso"
```

---

### Task 14: `FormacionParaPagina.astro` y regla de supresión del banner

**Files:**
- Create: `/home/ubuntu/negocio/data/app_iwage/src/components/brand/FormacionParaPagina.astro`
- Modify: `src/pages/cafe/recetas.astro:125`, `src/pages/naturaleza/programas/index.astro:93`, `src/pages/tierras/protocolo-vap.astro:105` (las tres donde hoy coinciden banner y ancla)
- Test: `/home/ubuntu/negocio/data/app_iwage/tests/formacion-para-pagina.test.mjs`

**Interfaces:**
- Consumes: `fetchRecursosPorAncla`, `claveDeRuta`, `RecursoFormacionAncla` (Task 13) y `urlFormacionPrograma` de `src/lib/formacion-hub.ts:36`.
- Produce: componente con props `{ recursos: RecursoFormacionAncla[]; titulo?: string }`. La **página** es la única que consulta: así la decisión de suprimir el banner y lo que renderiza el bloque salen de la misma llamada, no de dos.

- [ ] **Step 1: Escribir el test que falla**

`@astrojs/compiler-rs` es el parser ya usado en `tests/granja-home-puertas.test.mjs:6,11`:

```js
// tests/formacion-para-pagina.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '@astrojs/compiler-rs';

const lee = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8');

test('FormacionParaPagina parsea y solo depende de la prop recursos', () => {
  const c = lee('src/components/brand/FormacionParaPagina.astro');
  assert.deepEqual(parse(c).diagnostics, []);
  assert.match(c, /recursos: RecursoFormacionAncla\[\]/);
  assert.match(c, /urlFormacionPrograma/);
  assert.doesNotMatch(c, /fetchRecursosPorAncla/, 'la pagina consulta, el componente no');
});

test('cada pagina consulta una vez y condiciona banner y bloque al mismo resultado', () => {
  for (const p of ['src/pages/cafe/recetas.astro', 'src/pages/naturaleza/programas/index.astro', 'src/pages/tierras/protocolo-vap.astro']) {
    const s = lee(p);
    assert.equal((s.match(/fetchRecursosPorAncla\(/g) || []).length, 1, `${p} duplica la consulta`);
    assert.match(s, /recursosAncla\.length > 0 \?/, `${p} no suprime el banner con contenido`);
    assert.match(s, /<FormacionParaPagina recursos=\{recursosAncla\}/, `${p} no pasa los recursos resueltos`);
    assert.match(s, /: <FormacionMarcaBanner/, `${p} pierde el acceso a formacion ante fallo de la API`);
  }
});
```

- [ ] **Step 2: Correr para verlo fallar**

Run: `node --test tests/formacion-para-pagina.test.mjs`
Expected: FAIL — ENOENT del componente y las tres páginas sin ninguno de los cuatro patrones.

- [ ] **Step 3: Implementar el componente**

Clases tomadas de `FormacionMarcaBanner.astro` (`border-border bg-brand-muted/40`, `text-brand`, `text-text-primary`, `text-text-secondary`, `iwage-card-grid`, `rounded-2xl border border-border bg-white shadow-xs`) para que el bloque contextual sea el mismo sistema visual:

```astro
---
import Icon from '@/components/shared/Icon.astro';
import { urlFormacionPrograma } from '@/lib/formacion-hub';
import type { RecursoFormacionAncla } from '@/lib/formacion-anclas';

interface Props {
  recursos: RecursoFormacionAncla[];
  titulo?: string;
}

const { recursos, titulo = 'Formación para lo que estás leyendo' } = Astro.props;
---

{recursos.length > 0 && (
  <section class="border-t border-border bg-brand-muted/40 py-14">
    <div class="mx-auto max-w-7xl px-6">
      <p class="font-mono text-xs font-bold uppercase tracking-widest text-brand mb-2">
        Formación Hub · Iwagé
      </p>
      <h2 class="text-2xl md:text-3xl font-bold text-text-primary">{titulo}</h2>
      <div class="iwage-card-grid mt-8">
        {recursos.map((r) => (
          <article class="rounded-2xl border border-border bg-white p-5 flex flex-col justify-between gap-4 shadow-xs">
            <div>
              {r.tipoRecurso && (
                <span class="rounded-full bg-brand-muted px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  {r.tipoRecurso}
                </span>
              )}
              <h3 class="mt-2 text-base font-bold text-text-primary">{r.titulo}</h3>
              {r.resumen && (
                <p class="mt-2 text-xs text-text-secondary line-clamp-3 leading-relaxed">
                  {r.resumen}
                </p>
              )}
            </div>
            <a
              href={urlFormacionPrograma(r.slug)}
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-between pt-3 border-t border-border/60 text-xs font-bold text-brand hover:underline"
            >
              Abrir recurso
              <Icon name="arrow-right" class="w-3.5 h-3.5" />
            </a>
          </article>
        ))}
      </div>
    </div>
  </section>
)}
```

Con `recursos = []` el componente no emite nada: ni estado vacío prometido ni enlace roto. **Corrección de cita (verificado el 2026-12-05):** el spec `2026-12-01-ia-journeys-iwage-design.md` **no tiene §5.3** — su §5 es la home matriz y no tiene subsecciones. La autoridad real de esta regla son dos textos propios: la restricción de degradación de este plan (línea 27: «ante fallo o timeout, `FormacionParaPagina` no renderiza nada (ni estado vacío, ni enlace roto) y `FormacionMarcaBanner` permanece») y el diagnóstico de redundancia del spec (§1, línea 13: bloques duplicados y cinco puntos de CTA que se canibalizan), que es lo que motiva no acumular banner y bloque contextual en la misma página.

- [ ] **Step 4: Regla de supresión en cada página**

En cada una de las tres páginas, el frontmatter pide el bloque y decide:

```astro
---
import FormacionParaPagina from '@/components/brand/FormacionParaPagina.astro';
import { fetchRecursosPorAncla, claveDeRuta } from '@/lib/formacion-anclas';

const ancla = claveDeRuta('/cafe/recetas');
const recursosAncla = ancla ? await fetchRecursosPorAncla(ancla) : [];
---
```

y en el template, en el punto donde hoy está `<FormacionMarcaBanner … />` (p. ej. `cafe/recetas.astro:125`):

```astro
{recursosAncla.length > 0 ? <FormacionParaPagina recursos={recursosAncla} /> : <FormacionMarcaBanner brandSlug="cafe" />}
```

Conservar en cada página el `brandSlug` que ya tenía su banner (`cafe`, `naturaleza`, `tierras`) y colocar la expresión en el mismo lugar del template, sin mover secciones vecinas. Si la API falla, `recursosAncla` es `[]` por el degradado del Task 13 y el banner queda renderizado: la página no pierde el acceso a formación.

- [ ] **Step 5: Confirmar que no se montó de más**

Run: `grep -rln "FormacionParaPagina" src/pages | wc -l`
Expected: `3`. El resto del registro se monta en KH-10.3.2 (fuera de este plan) o en el siguiente ciclo de contenido; el ADR no exige las 28 de golpe.

- [ ] **Step 6: Suite y commit**

La verificación con la API de formación caída se hace en el Task 15 Step 4 con el servidor de desarrollo (nunca `astro build`), que es donde corresponde el gate.

```bash
node --test tests/formacion-para-pagina.test.mjs tests/formacion-anclas.test.mjs && npm test
git add src/components/brand/FormacionParaPagina.astro src/pages/cafe/recetas.astro src/pages/naturaleza/programas/index.astro src/pages/tierras/protocolo-vap.astro tests/formacion-para-pagina.test.mjs
git commit -m "feat(formacion): bloque formativo por pagina con supresion condicional del banner"
```

---

### Task 15: Gate KH-10 — verificación cruzada y evidencia

**Files:**
- Create: `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/GATE-KH-10-EVIDENCIAS.md` (mismo formato que `GATE-KH-01…09-EVIDENCIAS.md`)
- Modify: `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/CONTRATOS-API-VIGENTES.md` (sección 2.1, dos bullets nuevos — Step 7b)
- Modify: `/home/ubuntu/negocio/data/app_formacion/docs/kh-00/INDICE-DOCUMENTACION-VIGENTE.md` (una fila nueva en el registro maestro — Step 7c)

`docs/kh-00/05-especificacion-contratos-api.md` **no se toca**: es nivel 6 (histórico) según el índice, y su encabezado ya remite al documento vigente.

**Interfaces:**
- Consumes: todo lo anterior.
- Produce: el documento de evidencia exigido por ADR-008 §6.5.

- [ ] **Step 1: Suites de los tres repos**

```bash
cd /home/ubuntu/negocio/data/app_reservas && npm test
cd /home/ubuntu/negocio/data/app_formacion && npm test
npm test
```
Expected: los tres repositorios en verde. Las dos fallas de `tests/polizas-operacion.test.mjs` que el baseline del Task 1 admitía quedaron resueltas en `app_iwage 68f7a66`: no eran ajenas al reloj, eran un fixture dependiente de la hora (`vigente_hasta` fijado a la fecha de `start` cuando la ventana dura 3 h, rojo solo entre 21:00 y 23:59 UTC). Si reaparecen, es este fixture y no KH-10.

- [ ] **Step 2: Suite focal del acta en Reservas**

Run: `cd /home/ubuntu/negocio/data/app_reservas && node --test tests/kh06-shared-availability.test.mjs tests/admin-recursos-sync.test.mjs tests/disponibilidad-cache.test.mjs tests/formacion-mi-biblioteca.test.mjs tests/portal-ui.test.mjs tests/formacion-outbox.test.mjs`
Expected: verde — son los 6 archivos que el acta del 2026-12-03 declara como foco. Corregido en disco el 2026-12-04: `tests/formacion-enrollment-outbox.test.mjs` **no existe**; ese nombre es el de la prueba dentro de `tests/formacion-outbox.test.mjs` (`formacion-enrollment-outbox detecta recursos de formación, firma HMAC y genera SSO válido`). El hermano `tests/formacion-outbox-kh03.test.mjs` (4 pruebas de guardrail de preventa y reintentos) no está en el acta; añadirlo es decisión del propietario, no de esta tarea.

- [ ] **Step 3: Pruebas específicas exigidas por el ADR**

Verificar que existen y pasan: intersección actor × marca × ancla (Task 9), rechazo de clave de ancla inexistente (Task 7), aislamiento de aliado de dos marcas — esta última requiere un test nuevo:

```js
// anexar a tests/kh10-actores-anclas.test.mjs
test('un aliado de dos marcas recibe el nucleo una vez y los dos bloques propios', () => {
  const nucleo = recursoBase({ slug: 'nucleo', marca: { slug: 'iwage_cafe' }, actoresObjetivo: ['titular', 'operador', 'anfitrion_guia', 'proveedor'], anclasSitio: ['hospeda/propietarios', 'naturaleza/anfitriones'] });
  const bloqueHospeda = recursoBase({ slug: 'hospeda-bloque', marca: { slug: 'iwage_hospeda' }, actoresObjetivo: ['titular'], anclasSitio: ['hospeda/propietarios'] });
  const bloqueNaturaleza = recursoBase({ slug: 'nat-bloque', marca: { slug: 'iwage_naturaleza' }, actoresObjetivo: ['anfitrion_guia'], anclasSitio: ['naturaleza/anfitriones'] });
  const items = [nucleo, bloqueHospeda, bloqueNaturaleza];
  const enHospeda = filterPublicResources(items, { ancla: 'hospeda/propietarios' }).map((i) => i.slug);
  const enNaturaleza = filterPublicResources(items, { ancla: 'naturaleza/anfitriones' }).map((i) => i.slug);
  assert.ok(enHospeda.includes('nucleo') && enNaturaleza.includes('nucleo'), 'el nucleo resuelve en ambas anclas siendo un solo recurso');
  assert.equal(enHospeda.filter((s) => s === 'nucleo').length, 1, 'el nucleo no se duplica');
});
```

- [ ] **Step 4: Degradado verificado con la API de formación caída**

**No `astro build`.** Este sitio se sirve con `node ./dist/server/entry.mjs` y hay procesos vivos leyendo `dist/`: reconstruir es un efecto sobre producción, no una verificación. El gate se hace con el servidor de desarrollo, que no escribe `dist/` y renderiza la página en cada request (mismo modo SSR que producción).

Run: `ss -ltn | grep -E ':432[0-9]'` — Expected en esta estación (medido 2026-12-05): **cinco puertos ocupados**, `4321` (`iwage_web`, `127.0.0.1:4321->80/tcp`), `4323`, `4326` (`reservas_web`), `4328` (`formacion_web`), `4329` (`biocorral-app`). El `4321` de Astro está tomado por el contenedor productivo del propio sitio, así que el servidor de desarrollo va a caer en `4322` por diseño, no por excepción: los `curl` de este paso se escriben contra `4322`.

**Corregido al medir (afirmación falsa mía número seis):** esta fila decía `ss -ltn '(sport = :4321)'` y "Expected: sin oyentes". Las dos cosas son malas. La forma entre paréntesis errora en este build de iproute2 (`Error: an inet prefix is expected rather than "(sport"`; la variante sin paréntesis sí funciona), y el puerto no está libre: es el contenedor vivo. Ninguna verificación de este plan debe prometer un puerto vacío en esta máquina.

Antes de dar el control por bueno, confirmar que nada enruta al puerto del dev: `grep -rn "4322" /etc/nginx` y `grep -rln "4322" ~/negocio --include="*.conf"` deben no devolver nada (medido el 2026-12-05: vacío). Si algo apuntara ahí, no detener ni reutilizar servidores ajenos y reportar en vez de correr el paso.

Si `4322` también estuviera tomado, usar el puerto que Astro asigne real, leerlo de `astro dev status`, y ajustarlo en los `curl` y en el acta.

**Por qué este paso necesita dos mitades.** El degradado a secas es vacío: el default de `formacionBaseUrl()` es `http://formacion_app:80` (`src/lib/formacion-anclas.ts:34`), un nombre que solo resuelve dentro de la red de Docker, así que desde el host el banner ya aparece aunque nadie averíe la API. Sin un control positivo que demuestre que el bloque **sí** aparece cuando hay datos, `0` y `1` no prueban nada. Se corre primero el control y después la caída, con el mismo servidor.

El stub escucha en `127.0.0.1` y no toca Strapi ni ningún servicio vivo: es un servidor local de respuesta fija, coherente con la restricción global de no tocar la red.

Run: escribir `/tmp/stub-formacion.mjs` con este contenido exacto:

```js
import { createServer } from 'node:http';
const items = [{ slug: 'pilotes-de-prueba', titulo: 'Pilote de prueba', resumen: 'r', marca: { slug: 'iwage_cafe' }, anclasSitio: ['cafe/recetas'], estadoDisponibilidadVisible: 'disponible' }];
createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/api/public/recursos') { res.writeHead(404).end('{}'); return; }
  const ancla = u.searchParams.get('ancla');
  const picked = ancla ? items.filter((i) => i.anclasSitio.includes(ancla)) : items;
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ ok: true, total: picked.length, totalCatalogo: items.length, items: picked, facets: {} }));
}).listen(8099, '127.0.0.1', () => console.log('stub listo en 8099'));
```

Run: `astro dev status` antes de arrancar. `astro dev --background` **reutiliza el servidor ya registrado** en lugar de levantar uno nuevo con el entorno pedido —es comportamiento documentado en `AGENTS.md` de este repo: "if the dev server is already running, this command returns the information of the current running dev server"—, así que un residuo de sesión previa convierte el control positivo en una medición del entorno equivocado: el `FORMACION_API_URL` del residuo no es el del comando. Si hay uno, identificarlo antes de tocarlo —`readlink /proc/<pid>/cwd` debe ser este repo y `ps -o args= -p <pid>` debe decir `astro dev` (nunca `node ./dist/server/entry.mjs`: esos cinco son producción y no se detienen bajo ninguna circunstancia)— y solo entonces detenerlo con `astro dev stop`, dejando constancia en el acta de qué pid, cuánto llevaba vivo y por qué se paró. Si el proceso no es claramente un dev server de este repo, no pararlo: reportar y correr el paso en otro puerto.

Run: `node /tmp/stub-formacion.mjs &` (debe quedar corriendo; se mata al final del paso).

Run: `FORMACION_API_URL=http://127.0.0.1:8099 astro dev --background && sleep 3 && astro dev status && curl -s http://localhost:4321/cafe/recetas | grep -c "Abrir recurso"`
Expected: `1` — el bloque contextual se renderiza cuando la API responde. Verificar además `curl -s http://localhost:4321/cafe/recetas | grep -c "/p/pilotes-de-prueba"` = `1`: el enlace se construye con el `slug` que devolvió la API, no con `id` ni `documentId`. El `href` completo es absoluto (`https://formacion.iwage.co/p/<slug>`, `src/lib/formacion-hub.ts:1,37`), por eso el `grep` busca solo el sufijo y no `href="/p/…`. Una tarjeta emite exactamente un ancla (`FormacionParaPagina.astro:38-46`), así que con un solo item los dos conteos son `1`.

Si el control positivo da `0`, **no seguir**: hay un problema de cableado (el nombre de la variable de entorno, el puerto, o que `claveDeRuta('/cafe/recetas')` no devuelve `cafe/recetas`) y el gate no puede firmar degradación sin haber firmado primero funcionamiento.

Run: `FORMACION_API_URL=http://127.0.0.1:9 astro dev --background && sleep 3 && curl -s -o /dev/null -w "%{http_code}\n" http://localhost:4321/cafe/recetas`
Expected: `200`. Luego, sobre el HTML servido:

Run: `curl -s http://localhost:4321/cafe/recetas | grep -c "Abrir recurso"` y `curl -s http://localhost:4321/cafe/recetas | grep -c "Ver todos los procesos de formación"`
Expected: `0` y `1`. `Abrir recurso` es el enlace del bloque contextual (no aparece en el banner), y la segunda cadena es el CTA del banner. Con la API caída el bloque no emite nada y el banner queda: ni estado vacío, ni enlace roto.

Si el `grep -c` devuelve `0` para ambos, sospechar primero de la página vacía (el dev server no levantó o el puerto es otro) antes de dar el gate por bueno.

Run: `astro dev stop` (obligatorio aunque el paso anterior haya fallado) y `kill` del stub. Borrar `/tmp/stub-formacion.mjs`.

- [ ] **Step 5: Backfill sin pendientes ocultos**

Run (el propietario, en staging): `STRAPI_TOKEN=… node scripts/backfill-roles-aliado.mjs` (dry-run, sin `--apply`)
Expected: la primera línea de salida dice `destino: http://127.0.0.1:1339` — el default del archivo, corregido en este mismo arreglo porque apuntaba a `1337`, el puerto de otro Strapi, y en la máquina del desarrollador ese puerto está escuchando (verificación en local: una vuelta completa sobre `1337` reescribió los roles del proyecto vecino; `1339` no expone API). No se redirige la salida a `tail`: el `console.log` de destino va al inicio del reporte y un `tail` lo ocultaría. Cada cambio con `roles: []` aparece reportado como `pendiente`. Cero aliados con roles vacíos sin `clasificacion_pendiente`. La evidencia de este paso es la salida completa que pegue el propietario, entorno y fecha incluidos; el plan no ejecuta el script.

- [ ] **Step 6: Cero reseñas de Hospeda en el contrato público**

**Lo ejecuta el propietario, en staging, después de desplegar.** Este paso apunta a `formacion.iwage.co` en producción: desde esta estación no se ejecuta (regla del plan: ningún script ni comando de verificación toca la red sin el propietario) y además sería falso, porque el filtro `ancla` aún no está desplegado — ADR-008 autoriza KH-10 solo en staging y `AJ-05` reserva producción para un acta de promoción aparte. Un `curl` hoy devolvería el catálogo sin filtrar y el `grep -ci "reseña"` contaría lo que el filtro debería excluir.

Run (staging del propietario): `curl -s "https://<staging-formacion>/api/public/recursos?ancla=hospeda/propietarios" | grep -ci "reseña"`
Expected: `0`. **Sin `marca` en el `curl`**, corregido el 2026-12-05 en la misma pasada que sacó `marca` de la lib: `marca` es igualdad exacta sobre `item.marca?.slug` (`src/lib/kh-catalog-core.mjs:430`), así que un valor que no coincida con el que guarda el espejo devuelve lista vacía y el `grep` cuenta `0` **por la razón equivocada** — un falso verde que aprobaría el paso aunque el filtro `ancla` no estuviera desplegado. Lo que realmente saca una reseña del contrato público es el filtro `ancla` —una reseña no lleva `hospeda/propietarios` en `anclas_sitio` (`:439`)— y el estado editorial `status: 'published'` del loader (`src/lib/kh-catalog-loader.ts:26`). Por eso la evidencia útil no es solo el número: el propietario pega también `?ancla=hospeda/propietarios&limit=3` sin filtrar y revisa que los tres títulos sean de Hospeda, no reseñas.

`disponibilidad_comercial: pausada` **no** elimina el recurso: `selectPrimaryOffer` (`src/lib/kh-catalog-core.mjs:155-163`) conserva la oferta no-preventa como `nonPresale[0]`, y la fila sigue proyectando con `estadoDisponibilidadVisible` derivada (`:340`). Si `reseña` aparece, el sospechoso es el etiquetado `anclas_sitio` del recurso (Tarea 10), no la disponibilidad comercial. La evidencia que va a `GATE-KH-10-EVIDENCIAS.md` es la salida que pegue el propietario con entorno y fecha; en tanto no llegue, el paso queda registrado como **pendiente del propietario**, no como pasado.

- [ ] **Step 7: Escribir el documento de evidencia**

Crear `GATE-KH-10-EVIDENCIAS.md` con la estructura medida en `GATE-KH-09-EVIDENCIAS.md` (61 líneas, mismo esqueleto que 01…08):

- **Cabecera** con tres campos: `- **Versión / Checkpoint:** \`0.4.2-kh10\` (**Gate \`KH-10\` …**, bajo [\`ADR-008\`](./adr/ADR-008-direccionamiento-por-actor-anclas-sitio-y-roles-aliado-kh10.md))`, `- **Fecha de cierre técnico:** \`AAAA-MM-DD\`` y `- **Estado:** …— SIN DESPLIEGUE A PRODUCCIÓN`. El **`Estado` describe lo que este acta realmente verificó**, no lo que el ADR llegaría a exigir: mientras las filas de backfill, cero reseñas y regresiones `KH-01/05/06/07/08/09` digan `Pendiente`, escribir `VALIDADO EN STAGING` sería un acta falsa. La forma correcta en este ciclo es `VERIFICACIÓN LOCAL COMPLETA Y STAGING PENDIENTE (…qué se midió; qué falta…) — SIN DESPLIEGUE A PRODUCCIÓN`, con un párrafo que diga por qué no dice `VALIDADO EN STAGING`. El acta queda lista para que el propietario cambie esa línea cuando pegue su salida, que es el acto que cierra el gate. El documento lleva el sufijo `-kh10`; la fila del índice (Step 7c) lleva solo `0.4.2`. Esa disparidad es la convención vigente: GATE-KH-09 se titula `0.3.1-kh09` y su fila dice `0.3.1`.
- **§1 Alcance Implementado** con una subsección por `KH-10.1`, `KH-10.2`, `KH-10.3` (y la nota de que `KH-10.4` quedó fuera del ciclo por el propio ADR-008).
- **§2 Evidencias de Pruebas** como tabla `| Repositorio / Entorno | Verificación ejecutada | Resultado observado |`, una fila por repo (`app_reservas`, `app_formacion`, `app_iwage`) con el comando y el conteo real, más una fila por regresión pedida (`KH-01/05/06/07/08/09` en `formacion_staging`) y una fila para el degradado del Step 4. Entorno, comando exacto, salida observada y fecha en cada fila.
- **§3 Aislamiento de Producción y Estado del Servidor**: los contenedores que no se tocaron (`formacion_web`, `formacion_strapi`, `reservas_web`, `reservas_strapi`), el hecho de que `dist/server/entry.mjs` aún no contiene las rutas nuevas (Tareas 11 y 12 inertes hasta que el propietario reconstruya), y que la promoción a producción es un acta aparte (AJ-05).

Los pasos 5 y 6 son del propietario: en el documento quedan como **pendientes con instrucción explícita**, no como pasados. Si la salida del propietario aún no llegó, la fila dice `Pendiente` con el comando que hay que correr; nunca se rellena con lo que se espera ver.

**Nada sin resolver en el documento commiteado:** la `AAAA-MM-DD` del encabezado y los conteos de §2 salen de medir en este paso (`git rev-parse HEAD` por repo y el `# pass` real de cada `npm test`), no de copiar el ejemplo. Antes de commitear: `grep -n "AAAA-MM-DD\|<sha\|<n>\|\.\.\." docs/kh-00/GATE-KH-10-EVIDENCIAS.md` no debe devolver nada.

- [ ] **Step 7b: Dejar el contrato público escrito como el código lo cumple**

**Dos defectos corregidos en el plan antes de despachar (verificados en disco el 2026-12-05):**

1. **El documento equivocado.** Esta fila ordenaba editar `05-especificacion-contratos-api.md` llamándolo "el documento normativo". No lo es. `INDICE-DOCUMENTACION-VIGENTE.md` §1 pone los `01-`…`07-` en el nivel **6** ("Documentación histórica de KH-00") y `CONTRATOS-API-VIGENTES.md` en el nivel **4** ("Contratos técnicos y especificaciones vigentes"); el arranque del propio doc histórico declara que la spec normativa "sustituye las definiciones preliminares de `05-especificacion-contratos-api.md` (conservado como referencia histórica de `KH-00`)". Alinear un registro histórico con el código de hoy sería falsificar el registro. El documento que hay que corregir es **`docs/kh-00/CONTRATOS-API-VIGENTES.md`, sección 2.1 (línea 19)**, que hoy lista los campos de respuesta pero **no documenta ningún query param**: los filtros `actor` y `ancla` que KH-10 entrega no tienen hogar normativo. `05-…` queda intacto.
2. **Dos parámetros que la ruta no lee.** La lista que este plan iba a dictar incluía `nivel` y `gratis`. Medido en `src/pages/api/public/recursos/index.ts:29-41` (las trece lecturas) y `src/lib/kh-catalog-core.mjs:414-427` (los trece `clean()` y sus doce comparaciones dentro del único `items.filter`): los filtros son `q`, `marca`, `categoria`, `tipo`, `modalidad`, `acceso`, `disponibilidad`, `momento`, `contexto`, `objetivo`, `ayuda`, `actor`, `ancla`, más `limit`. `nivel` y `gratis` no existen.

Insertar en `CONTRATOS-API-VIGENTES.md` debajo del bullet "**Campos clave por recurso:**" (línea 21) y antes del bullet "**Nunca** expone" (línea 22):

```md
- **Query params (base `KH-04`; `KH-10` añade `actor` y `ancla`):** `q` (búsqueda de texto sobre título, subtítulo, resumen, nombre de marca, nombre de categoría, etiqueta de tipo, `objetivosAplicacion` y `competenciasTags`), `marca` (slug de `marca-origen`), `categoria` (slug), `tipo` (una de las once claves de `tipo_recurso` en el orden del schema: `curso|programa_ruta|microleccion|guia|protocolo|formato|plano|kit_tecnico|taller|evento|actividad`, que son exactamente las llaves de `RESOURCE_TYPE_LABELS`), `modalidad` (`modalidadEntrega`), `acceso` (`condicionAcceso`), `disponibilidad` (`estadoDisponibilidadVisible`), `momento` (miembro de `momentosNecesidad`), `contexto` (miembro de `contextosUso`), `objetivo` (miembro de `objetivosAplicacion`), `ayuda` (`modalidadAyudaInmediata`), `actor` (una clave de `ACTORES_OBJETIVO`, miembro de `actoresObjetivo`, `KH-10`), `ancla` (una clave de `ANCLAS_SITIO` en forma `marca/pagina`, miembro de `anclasSitio`, `KH-10`). Más `limit`: entero `1..50`; ausente, no numérico, `0` o negativo se lee como "no informado" y devuelve el catálogo completo; no hay offset ni `page` porque la paginación no tiene consumidor. **No existen `nivel` ni `gratis` como filtros**: la elegibilidad de precio se lee en `ofertas[]`.
```

y el segundo bullet **en el mismo sitio**, inmediatamente debajo del primero:

**Afirmación falsa mía número siete, corregida al ejecutar:** esta fila decía "debajo de la muestra de respuesta". §2.1 **no tiene muestra de respuesta** —el único bloque ` ```json ` del documento está en la línea 45, dentro de §3, y describe otro contrato (adquisición y `release_readiness`). Las dos filas van dentro de §2.1, entre "**Campos clave por recurso:**" y "**Nunca** expone", que es donde viven las convenciones de esta ruta. Meter la forma de la respuesta en §3 la desvincularía del endpoint que describe.

```md
- **Forma de la respuesta `200` (`KH-10`):** `{ ok, total, totalCatalogo, items, facets }` — `total` = coincidencias tras los filtros (no la longitud de `items` cuando hay `limit`), `totalCatalogo` = tamaño del catálogo sin filtrar, `facets` con las doce llaves `marcas, categorias, tipos, modalidades, accesos, disponibilidades, momentos, contextos, actores, anclas, objetivos, ayudas`, cada una como `{ value, label, count }[]` ordenada por `count` descendente y `label` ascendente en `es`. Un valor de `actor` o `ancla` fuera de catálogo devuelve `200` con `items: []`, no `400`.
```

**Octava afirmación mía que el review desmontó (2026-12-05):** la lista de `tipo` que este plan dictaba tenía **diez** valores y omitía `microleccion`. Medido: `strapi/src/api/recurso-conocimiento/content-types/recurso-conocimiento/schema.json` → `tipo_recurso.enum` tiene **once**, y `RESOURCE_TYPE_LABELS` (`src/lib/kh-catalog-core.mjs:5-17`) tiene las mismas once llaves. Un contrato normativo que enumena un dominio cerrado y se deja un valor fuera es exactamente el tipo de error que este acta existe para impedir. La lista documentada debe salir del schema, en el orden del schema, nunca de memoria.

Lo mismo aplica al resto de listas de esa fila: `q` cubre ocho campos y están verificados en `kh-catalog-core.mjs:442-451` (`titulo, subtitulo, resumen, marca.nombre, categoria.nombre, tipoRecursoLabel, objetivosAplicacion[], competenciasTags[]`); las doce llaves de `facets` y los trece filtros, confirmados en el review independiente.

**Tres deslices de cita que el acta debe corregir al commitear:** (1) `.gitignore:2` solo es cierto en `app_iwage`; en `app_formacion` y `app_reservas` `dist/` está en la línea 6 — la prueba honesta es `git check-ignore -v dist/server/entry.mjs` en cada repo, no un número de línea. (2) La fila del backfill dice `formacion_staging` pero el comando corre en `app_reservas` contra el Strapi de Reservas: la etiqueta debe decir `app_reservas` / `reservas_staging`. (3) `tests/kh10-vocabulario-normativo.test.mjs:47` apunta a la segunda línea del test, que empieza en `:46`.

**Autoreferencia de HEAD:** el acta no puede citar su propio HEAD final, porque el commit del acta lo mueve. La forma correcta es `suite medida en <sha del commit de la prueba>` y una línea aparte que diga que los commits de este documento vienen después.

**El delta 19 → 20 del foco:** la atribución "no es atribuible a este ciclo" es cierta, pero el motivo no puede ser el historial de git: la línea base `8d26f85` es del `2026-12-04 22:00`, así que el `git log` no puede fechar nada anterior, y dos de los seis archivos tienen `mtime` del `2026-12-03`. Lo que sí sostiene la conclusión es que ninguna de las once tareas KH-10 tocó esos seis archivos (verificado contra la lista de archivos del ciclo) y que el conteo actual es `20/20`.

**Los `duration_ms` de §2 son de esta estación**, no un umbral: no reproducen entre corridas (medido `47731` donde el acta pegó `77999`). Deben ir con esa nota o fuera de la fila.

Verificado en disco el 2026-12-05: la ruta devuelve `total: filtered.length` junto a `items: pagina` (`index.ts:45-56`); `buildCatalogFacets` retorna las doce llaves listadas (`kh-catalog-core.mjs:388-410`) y `countMap` produce `{ value, label, count }` ordenado por `count` y luego `label` (`:383-385`); el recorte es `Math.max(0, Math.min(50, Number(limit) || 0))` (`index.ts:45`), de ahí que un `limit` sucio signifique "catálogo completo". El consumidor real de `limit` es `fetchRecursosPorAncla` (`app_iwage/src/lib/formacion-anclas.ts:39`), que ya lo envía sujetado a `1..6`, dentro de lo que esta fila documenta. Esta fila describe el código vigente y no cambia comportamiento: si alguien quiere `page`, eso es otra tarea con su propio consumidor.

- [ ] **Step 7c: Registrar el acta en el índice de documentos vigentes**

`INDICE-DOCUMENTACION-VIGENTE.md` tiene una fila por cada acta de gate (la última es "**Evidencias Cierre GATE-KH-09 (V3)**", línea 40, versión `0.3.1`). Un acta creada sin fila en el índice deja obsoleto el documento cuyo propósito declarado es "identificar inequívocamente … los documentos vigentes". Añadir la fila de `GATE-KH-10` inmediatamente debajo de la de `GATE-KH-09`, en la misma tabla, con:

- Versión **`0.4.2`** — la serie la fija la fila de ADR-008 (línea 51), que es `0.4.1`; el acta es el artefacto siguiente del mismo ciclo.
- Estado **`Pendiente`** mientras los Steps 5 y 6 no tengan salida pegada por el propietario. Nunca escribir `Validado en staging` sin esa evidencia: las filas anteriores solo dicen eso cuando el propietario ya la aportó.
- Propósito con las capacidades reales de KH-10: `actores_objetivo` y `anclas_sitio` en `recurso-conocimiento` (Tareas 8 y 10), filtros `actor`/`ancla` y sus facetas en `/api/public/recursos` (Tarea 9), `aliado.roles` en `app_reservas` como fuente de verdad con reflejo reconciliador en `marca-origen.aliado_roles` (Tareas 11 y 12), y el bloque contextual `FormacionParaPagina` en `app_iwage` con la regla de supresión del banner (Tareas 13 y 14).
- Ubicación [`GATE-KH-10-EVIDENCIAS.md`](./GATE-KH-10-EVIDENCIAS.md), "Documento que sustituye": `—`, Épica: `KH-10`, Responsable: `QA / Arquitectura / Dirección`.

No tocar las filas de `GATE-KH-01`…`GATE-KH-09` ni los stamps de versión de `CHANGELOG.md` ni de `VOCABULARIO-Y-ESTADOS.md:1`: eso sigue siendo decisión del propietario.

- [ ] **Step 8: Commit**

```bash
git add docs/kh-00/GATE-KH-10-EVIDENCIAS.md docs/kh-00/CONTRATOS-API-VIGENTES.md docs/kh-00/INDICE-DOCUMENTACION-VIGENTE.md
git commit -m "docs(kh-10): evidencia del gate KH-10 y contrato publico vigente actualizado"
```

---

## Verificado durante la escritura del plan

- **Las 28 claves de ancla resuelven a página** en `app_iwage`; `meliponas/trazabilidad` no tiene ruta y queda excluida, en contradicción con el spec §5.2.
- **`loadPublicCatalog()` ya cumple el contrato del ADR §3.5**: `kh-catalog-loader.ts:84` filtra `['publicado','en_actualizacion']`. No hay cambio, sí test de contrato (Task 9 Step 7).
- **`strapiUpdate(endpoint, documentId, data)`** (`app_formacion/src/lib/strapi.ts:118-136`) ya envuelve `{ data }`: no duplicar el envoltorio. `strapiFetch(endpoint, query)` es solo GET.
- **El guard `x-sync-token` de Reservas vive en un solo lugar**: `src/middleware.ts:190-208` (allowlist `190-195`, comparación `196-208`), una lista de rutas de servicio. No autenticar dentro del handler.
- **Sin variables de entorno nuevas**: `RESERVAS_API_URL` (default `http://reservas_app:4326`) y `RESERVAS_SYNC_TOKEN` ya existen en `app_formacion/.env.example:5,7` y las usa `reservas-sync.ts:9,11`.
- **`app_reservas` importa con relativo, no con alias** en sus rutas de API (`[id].ts:3-8`), aunque declare `@/*` en `tsconfig.json:7-9`. Y el patrón de lógica pura testeable es `.mjs` en `src/lib/` (nueve archivos previos).
- **`FormacionMarcaBanner.astro`** fija las tokens de diseño reutilizadas por el bloque contextual; `BrandFooter.astro:115-122` renderiza un enlace simple, no el banner — no hay nada que condicionar ahí.
- **`projectPublicResource` no expide `url`** — el enlace del bloque se construye con `urlFormacionPrograma(slug)`.
- **La premisa documental del spec §9 es falsa**: `PLAN-MAESTRO.md` no "termina en KH-09"; se detiene en sus secciones 17–18 sobre KH-01 y nunca se actualizó. La numeración `KH-10` sigue siendo correcta y no hay colisión de nombre, pero la corrección que el spec anticipa no aplica al Plan Maestro: la fila va en `ROADMAP.md` (Task 2 Step 3).

## Decisiones que solo puede tomar el propietario

Ninguna bloquea la ejecución de las Tareas 4–15 salvo la primera, que bloquea todo el código (AJ-03).

1. **Aprobación de ADR-008** — bloquea las Tareas 3–15 (AJ-03). El Task 2 es el punto de firma. Nada de código antes de eso.
2. **Regla 4 del backfill** — `liquidacion-aliado` modela la liquidación que Iwagé le hace al aliado, no que el aliado se autoliquide; no hay dato que exprese "se liquida él mismo". El plan aplica el criterio conservador `mismoLiquidador = false` (ningún `titular` recibe `operador` por derivación). Si dirección quiere la regla completa, hace falta una decisión de modelado en Reservas, no una tarea de este plan.
3. **Dirección del reflejo de roles** — el ADR §3.4 prescribe "reflejo sincronizado" pero el único patrón `sincronizado_reservas_*` existente es **saliente** (formación → reservas, `reservas-sync.ts:271-279`); no hay precedente entrante. El plan lo resuelve con pull desde formación hacia la ruta del Task 11, que es lo mínimo que cierra sin tocar el SSO HMAC. Si dirección prefiere push desde Reservas, cambian los Tasks 11 y 12 y el resto no se mueve.
4. **Auditoría del backfill en `registro-editorial`** — ADR-008 §3.3 regla 5 exige que la derivación "se audite en `registro-editorial`". Esa colección vive en `app_formacion` y el backfill en `app_reservas`: audiarlo implica una escritura cross-app que hoy no existe en ninguna dirección (el puente vigente mueve recursos, no bitácora editorial). El Task 6 deja la evidencia en la salida del script y en el documento del gate. Si dirección exige el asiento, hace falta una tarea de puente adicional.
5. **Cuántas anclas se montan en este ciclo** — el plan monta 3 de 28 (las páginas que hoy tienen banner y ancla simultáneos). El resto queda al ciclo de contenido de cada marca; el ADR no exige las 28 de golpe.
6. **La sección 6 y 7 del vocabulario ya están redactadas, sin commitear** — se escribieron al cerrar el diseño, antes de la aprobación del ADR. Están en el árbol de trabajo de `app_formacion` (`docs/kh-00/VOCABULARIO-Y-ESTADOS.md`, 110 → 171 líneas). Si la aprobación del Task 2 no llega, ese borrador se revierte; no se commitea nada de KH-10 sin ella.
7. **Dos fallas preexistentes** en `tests/polizas-operacion.test.mjs` — **resueltas fuera de-plan en `app_iwage 68f7a66`**, no son decisión pendiente. La causa no era ajena al reloj: el fixture fijaba `vigente_hasta` a la fecha de `start` mientras la ventana dura 3 h, y `dentroDeVigencia` corta por fecha, así que dos pruebas fallaban solo entre 21:00 y 23:59 UTC. Simulado hora por hora: el fixture viejo falla 21Z/22Z/23Z, el nuevo pasa las 24. Queda registrado porque el baseline del Task 1 las admitía como rojas y el gate de este task ya no debe esperarlas.
8. **`docs/kh-00/CONTRATOS-API-VIGENTES.md` §2.1 no documenta ningún query param de `/api/public/recursos`**, y el documento histórico `05-especificacion-contratos-api.md:23` describe otro contrato (`limit` con defecto 50, máximo 100, y `page`, más los filtros `nivel`/`gratis` que la ruta nunca leyó), mientras KH-10 fija en código: sin `limit` = catálogo completo, con `limit` = recorte duradero en 50, y sin offset. El Step 7b de este task escribe la fila en el documento **vigente** para que el contrato normado sea el que el código cumple; el histórico se deja intacto porque el índice lo clasifica como referencia de `KH-00`. No se cambia el código porque los consumidores actuales (dos scripts de staging y el bloque contextual del Task 13) dependen de recibir el catálogo entero cuando no piden `limit`.
