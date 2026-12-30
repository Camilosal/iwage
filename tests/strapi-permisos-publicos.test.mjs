/**
 * D9 · G7 — lo que el sitio lee sin token tiene que estar autorizado por `bootstrap`.
 *
 * El front solo manda `Authorization` si el entorno define `STRAPI_API_TOKEN` (`src/lib/strapi.ts:8`
 * y `:136-137`). Medido en el despliegue: `iwage_web` **sí** lo define, así que hoy las páginas no
 * piden como rol Public y esta puerta no se nota. Lo que guarda este teste es el otro camino —el de
 * cualquier entorno sin la variable, el de un dev local, el de un token rotado o fuera del env—, que
 * es un camino real: cuando se abrió G7 estaba cerrado y daba 403. Que producción fuera por token es
 * justamente el dato que D8 no midió y lo que dejó ocho láminas jubilables en el tree.
 *
 * Por el camino sin token la lista `PUBLIC_APIS` de `strapi/src/index.ts` decide qué colecciones se
 * pueden consultar; para las que admiten borrador, sus controladores además fijan `status=published`.
 * La cobertura se rompió dos veces por la misma razón —`experimento` y `historia-visitante` se
 * crearon y nadie las agregó— y el costo no fue un 403 en el panel: fueron dos superficies del café
 * pintando relleno versionado en `src/` en lugar del dato de Strapi.
 *
 * Cinco guardas, cada una con sus dientes:
 *
 *  1. **Ningún content-type queda afuera.** Todo directorio real de `strapi/src/api/` tiene que
 *     estar en `PUBLIC_APIS`. Estuvo rojo desde que se crearon `experimento` e `historia-visitante`
 *     hasta D9.
 *  2. **Ninguna entrada de `PUBLIC_APIS` está muerta.** Al sacarla de la lista no pasa nada, pero
 *     quedarse mintiendo sobre qué existe sí: `articulo` llevaba meses nombrando un content-type que
 *     no está ni en `src/api` ni como tabla, y sus dos filas huérfanas en `up_permissions` hacían ver
 *     el mecanismo más sano de lo que estaba (el sync de Strapi las recolectó al recrear el
 *     contenedor; la cuenta quedó 50 + 4 − 2 = 52).
 *  3. **El `action` que arma el código es el que la BD acepta.** La plantilla es
 *     `api::<nombre>.<nombre>.<acción>` y `nombre` es el `info.singularName` del schema, no el
 *     nombre de la carpeta: si alguien declara un content-type cuyo `singularName`
 *     no coincida, el bootstrap inserta un permiso que ninguna ruta mira y el 403 sobrevive verde.
 *  4. **Todo endpoint que el sitio nombra resuelve a un content-type publicado a Public.** Esta es
 *     la que hubiese agarrado el 403 sin leer el runbook: se extraen los literales de
 *     `strapiFetch/strapiSingle/fetchAllSlugs/ENDPOINT` en `src/` y se casan contra
 *     `singularName`/`pluralName`. `seo-landings` es la única excepción declarada, y es otro
 *     problema medido: no hay content-type (404, no 403), así que la puerta pública no lo arregla.
 *  5. **El content-type tiene API.** Con `schema.json` solo, Strapi sincroniza la tabla y el
 *     bootstrap otorga los permisos, pero no queda ninguna ruta montada: 404 con todo lo demás
 *     verde. Se exige el trío `routes`/`controllers`/`services` y que el router de cada API pública
 *     declare una ruta para su propio UID. Esta es la que faltaba el 2026-12-30 y solo se vio al
 *     medir el `curl` del despliegue.
 *
 * No hay red en estos tests: el 403 → 200 se midió a mano contra el contenedor y quedó consignado
 * en `docs/superpowers/runbooks/2026-09-25-gates-de-medios.md`, puerta G7.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = new URL('..', import.meta.url).pathname;
const INDEX_STRAPI = join(RAIZ, 'strapi', 'src', 'index.ts');
const DIR_API = join(RAIZ, 'strapi', 'src', 'api');

const fuente = (p) => readFileSync(p, 'utf8');

// ── 1. La lista declarada en el bootstrap ────────────────────────────────────
function publicApis() {
  const m = fuente(INDEX_STRAPI).match(/const PUBLIC_APIS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(m, 'no se encontró `const PUBLIC_APIS = [` en strapi/src/index.ts');
  return [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]);
}

function privateApis() {
  const m = fuente(INDEX_STRAPI).match(/const PRIVATE_APIS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(m, 'no se encontró `const PRIVATE_APIS = [` en strapi/src/index.ts');
  return [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]);
}

// ── 2. Los content-types reales, leídos del schema (no del nombre de carpeta) ─
function contentTypes() {
  const out = new Map();
  for (const carpeta of readdirSync(DIR_API).sort()) {
    const schema = join(DIR_API, carpeta, 'content-types', carpeta, 'schema.json');
    if (!existsSync(schema)) continue;
    const s = JSON.parse(fuente(schema));
    out.set(carpeta, {
      singular: s.info.singularName,
      plural: s.info.pluralName,
      kind: s.kind,
    });
  }
  assert.ok(out.size >= 20, `el censo de content-types se encogió: ${out.size}`);
  return out;
}

const APIS = publicApis();
const CTS = contentTypes();

// Regresión nombrada, para que el día que alguien saque una de estas dos la falla se lea sola:
// son las dos que quedaron afuera cuando se crearon los content-types (puerta G7 del runbook), y
// las ocho láminas de relleno que D8 no jubilaba porque creía que ese 403 era lo que se veía en
// producción.
test('experimento e historia-visitante están declaradas a Público', () => {
  for (const api of ['experimento', 'historia-visitante']) {
    assert.ok(APIS.includes(api), `PUBLIC_APIS perdió '${api}': la superficie vuelve a 403`);
  }
});

test('todo content-type está declarado como público o privado, sin solapamientos', () => {
  const privadas = privateApis();
  const solapadas = APIS.filter((api) => privadas.includes(api));
  assert.deepEqual(solapadas, [], `APIs expuestas y privadas al mismo tiempo: ${solapadas.join(', ')}`);
  const declaradas = new Set([...APIS, ...privadas]);
  const afuera = [...CTS.keys()].filter((c) => !declaradas.has(c));
  assert.deepEqual(
    afuera,
    [],
    `content-types sin clasificación de acceso: ${afuera.join(', ')}`,
  );
});

test('ninguna entrada de acceso nombra un content-type que no existe', () => {
  const muertas = [...APIS, ...privateApis()].filter((a) => !CTS.has(a));
  assert.deepEqual(muertas, [], `entradas sin content-type en strapi/src/api: ${muertas.join(', ')}`);
});

test('el nombre de cada API coincide con su singularName', () => {
  // La plantilla del código, replicada acá a propósito: si el `singularName` del schema no es el
  // nombre que la lista usa, el `action` insertado no corresponde a ninguna ruta y el 403 sigue.
  const malas = [...APIS, ...privateApis()].filter((a) => CTS.get(a)?.singular !== a);
  assert.deepEqual(malas, [], `singularName distinto del nombre declarado: ${malas.join(', ')}`);
});

test('el bootstrap solo otorga permisos find y findOne a APIs públicas', () => {
  const fuenteIndex = fuente(INDEX_STRAPI);
  assert.match(
    fuenteIndex,
    /`api::\$\{api\}\.\$\{api\}\.\$\{action\}`/,
    'bootstrap dejó de armar el action con la plantilla api::<nombre>.<nombre>.<acción>',
  );
  assert.match(
    fuenteIndex,
    /\[\s*'find'\s*,\s*'findOne'\s*\]/,
    'bootstrap dejó de otorgar find y findOne',
  );
});

test('todo content-type trae router, controller y service', () => {
  // Un `schema.json` basta para que Strapi cree la tabla y para que el bootstrap otorgue los
  // permisos, pero NO registra rutas: el endpoint responde 404 con los permisos puestos y esta
  // puerta verde. Medido el 2026-12-30 al publicar `medio-preparacion`: `up_permissions` tenía
  // find y findOne enlazados al rol Public, `medios_preparacion` existía, y
  // `curl /api/medios-preparacion` daba 404 mientras `/api/bitacoras` daba 200. Es la variante de
  // la que habla el encabezado: el 403 se veía, el 404 no lo veía nadie.
  const incompletos = [];
  for (const carpeta of CTS.keys()) {
    for (const capa of ['routes', 'controllers', 'services']) {
      if (!existsSync(join(DIR_API, carpeta, capa, `${carpeta}.ts`))) incompletos.push(`${carpeta}/${capa}`);
    }
  }
  assert.deepEqual(incompletos, [], `content-types sin API montada (404): ${incompletos.join(', ')}`);
});

test('toda API pública tiene una ruta que resuelva el endpoint que llama el sitio', () => {
  // Archivos hay en los 47; lo que se comprueba acá es que declaren rutas propias. `bolsa-poliza`
  // responde `routes: []` y `poliza-emitida` monta un POST distinto: ambos son privados y correctos.
  // Un `routes: []` en una API de `PUBLIC_APIS`, en cambio, es la 404 de arriba con permisos puestos.
  const sinRuta = [];
  for (const api of APIS) {
    const archivo = join(DIR_API, api, 'routes', `${api}.ts`);
    const texto = existsSync(archivo) ? fuente(archivo) : '';
    const core = new RegExp(`createCoreRouter\\(\\s*'api::${api}\\.${api}'`);
    if (!core.test(texto) && !/path:\s*['"]\//.test(texto)) sinRuta.push(api);
  }
  assert.deepEqual(sinRuta, [], `APIs públicas sin ninguna ruta montada: ${sinRuta.join(', ')}`);
});

test('las APIs con borrador/publicación fijan status=published en consultas anónimas', () => {
  const conBorrador = [...CTS.entries()].filter(([carpeta]) => {
    const schema = JSON.parse(fuente(join(DIR_API, carpeta, 'content-types', carpeta, 'schema.json')));
    return schema.options?.draftAndPublish === true;
  });
  const sinFiltro = [];

  for (const [carpeta] of conBorrador) {
    const controller = join(DIR_API, carpeta, 'controllers', `${carpeta}.ts`);
    if (!existsSync(controller)) {
      sinFiltro.push(`${carpeta} (sin controlador)`);
      continue;
    }
    const texto = fuente(controller);
    if (!texto.includes('forcePublishedForAnonymous(ctx)')
      || !/async find\(ctx/.test(texto)
      || !/async findOne\(ctx/.test(texto)) {
      sinFiltro.push(carpeta);
    }
  }

  assert.deepEqual(
    sinFiltro,
    [],
    `las rutas anónimas pueden solicitar borradores de: ${sinFiltro.join(', ')}`,
  );
  assert.match(
    fuente(join(RAIZ, 'strapi', 'src', 'utils', 'public-published.ts')),
    /query\.status\s*=\s*'published'/,
    'el filtro de API pública debe reemplazar el status solicitado por published',
  );
});

test('los alojamientos no publicados quedan fuera de la API pública y la referencia de oferente es privada', () => {
  const controller = fuente(join(DIR_API, 'propiedad-gestion', 'controllers', 'propiedad-gestion.ts'));
  const schema = JSON.parse(fuente(join(DIR_API, 'propiedad-gestion', 'content-types', 'propiedad-gestion', 'schema.json')));
  assert.match(controller, /forcePublicPropertyForAnonymous\(ctx\)/);
  assert.match(controller, /async find\(ctx/);
  assert.match(controller, /async findOne\(ctx/);
  assert.equal(schema.attributes.aliado_reservas_document_id.private, true);
});

test('las reglas públicas de gastos de cierre solo exponen reglas activas y campos aprobados', () => {
  const controller = fuente(join(DIR_API, 'regla-gasto-cierre', 'controllers', 'regla-gasto-cierre.ts'));
  const helper = fuente(join(RAIZ, 'strapi', 'src', 'utils', 'public-published.ts'));
  assert.match(controller, /forcePublicReglaGastoCierreForAnonymous\(ctx\)/);
  assert.equal((controller.match(/forcePublicReglaGastoCierreForAnonymous\(ctx\)/g) || []).length, 2);
  assert.match(helper, /estado:\s*\{\s*\$eq:\s*'activa'\s*\}/);
  assert.match(helper, /query\.fields\s*=\s*\[/);
  assert.match(helper, /fuente_normativa:\s*\{/);
  assert.doesNotMatch(helper, /'pruebas_caso'/);
});

// ── 3. Los endpoints que el sitio nombra, extraídos de src/ ──────────────────
/**
 * Excepciones DECLARADAS: endpoint nombrado en `src/` que no resuelve a ningún content-type. No
 * se "arreglan" acá, se nombran. `seo-landings` lo llaman dos veces
 * `src/pages/tierras/landing/[slug].astro` y no existe `api::seo-landing` ni tabla: el `fetch`
 * toma 404 (no 403), la página cae en su vacío y la puerta G7 no tiene nada que ver — lo que hace
 * falta es un content-type o borrar la ruta, y eso es decisión de contenido del dueño.
 */
const SIN_CONTENT_TYPE = new Set(['seo-landings']);

test('los endpoints públicos usados por el sitio están abiertos y los internos siguen privados', () => {
  const nombrados = new Set();
  const Patrones = [
    /strapi(?:Fetch|Single)(?:<[^>]*>)?\(\s*'([a-z0-9-]+)'/g,
    /fetchAllSlugs\(\s*'([a-z0-9-]+)'/g,
    /const ENDPOINT\s*=\s*'([a-z0-9-]+)'/g,
  ];

  const archivos = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|astro)$/.test(e.name)) archivos.push(p);
    }
  };
  walk(join(RAIZ, 'src'));

  for (const f of archivos) {
    const texto = fuente(f);
    for (const re of Patrones) {
      for (const m of texto.matchAll(re)) nombrados.add(m[1]);
    }
  }

  assert.ok(nombrados.size >= 20, `se esperaban ≥20 endpoints nombrados, hay ${nombrados.size}`);

  // endpoint -> carpeta, por singularName o pluralName (los dos son rutas reales en Strapi 5)
  const porEndpoint = new Map();
  for (const [carpeta, ct] of CTS.entries()) {
    porEndpoint.set(ct.singular, carpeta);
    porEndpoint.set(ct.plural, carpeta);
  }

  const huerfanos = [...nombrados]
    .filter((e) => !porEndpoint.has(e) && !SIN_CONTENT_TYPE.has(e))
    .sort();
  assert.deepEqual(huerfanos, [], `endpoints sin content-type: ${huerfanos.join(', ')}`);

  // Las lecturas públicas deben estar abiertas. Las fichas de aptitud y señales se leen solo
  // desde el servidor con STRAPI_API_TOKEN y deben seguir cerradas al rol anónimo.
  const cerrados = [...nombrados]
    .filter((e) => porEndpoint.has(e))
    .filter((e) => !APIS.includes(porEndpoint.get(e)) && !privateApis().includes(porEndpoint.get(e)))
    .sort();
  assert.deepEqual(cerrados, [], `endpoints leídos por el sitio sin permiso Público: ${cerrados.join(', ')}`);
});
