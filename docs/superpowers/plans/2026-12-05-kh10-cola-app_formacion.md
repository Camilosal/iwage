# KH-10 — Cola de arreglo contenida: los 2 ítems de `app_formacion`

Copia durable de un hallazgo del review final de la rama KH-10 que quedó sin ejecutar. Documento normativo del plan: `docs/superpowers/plans/2026-12-04-kh10-actores-anclas-sitio.md`; la evidencia de las corridas está en `app_formacion/docs/kh-00/GATE-KH-10-EVIDENCIAS.md`. Los dos ítems son de `app_formacion` y ninguno toca los cinco archivos KH-10 de ese repo, hoy limpios.

**Por qué está contenida y no despachada:** otra sesión activa tiene 43 entradas sucias ajenas a KH-10 en `/home/ubuntu/negocio/data/app_formacion` (medido `2026-12-05` con `git status --porcelain -uall | grep -v '\.qoder/'`; eran 23 al empezar). Un agente de este ciclo ya perdió momentáneamente trabajo de esa sesión con un `git checkout`. Le prometí al propietario por escrito no escribir en ese repo hasta que él diga cómo coordinar. Este archivo existe para que, cuando lo diga, el despacho salga sin reinvestigar.

Verificado hoy: **ninguno de los archivos que hay que tocar está sucio** — `src/lib/roles-reflejo.ts` (último commit `f803eda`), `tests/kh10-roles-reflejo.test.mjs` (`0fd014d`), `tests/kh10-actores-anclas.test.mjs`. La colisión con la otra sesión es cero. Aun así el ejecutor debe re-verificar `git status --porcelain <ruta>` por archivo antes de editar, y commitear solo esas dos rutas (`git add` explícito; prohibido `add -A`, `checkout`, `restore`, `reset`, `stash`, `clean`).

## Ítem A — `src/lib/roles-reflejo.ts` (tres defectos en tres líneas)

Medido en el archivo: `:24-27` la lectura de marcas (`strapiFetch('marcas-origen', { filters: { reservas_aliado_id: { $notNull: true } }, pagination: { pageSize: 200 } })`), `:36` el `for (const marca of marcas.data || [])` secuencial, `:40-43` el `fetch` por marca con `AbortSignal.timeout(4000)`, `:44` y `:50-53` la semántica `omitidos += 1; primerFallo ||= …; continue`, `:47` la comparación, `:48` la escritura vía `reflejarRolesEnMarca`.

1. **Truncamiento silencioso.** `pageSize: 200` es exactamente el techo: `strapi/config/api.ts:4` fija `maxLimit: 200` (y `:5` `withCount: true`). No hay bucle, así que con más de 200 marcas el resto deja de reconciliarse **para siempre** y sin error.
   → Bucle `page = 1..pageCount` con el patrón propio del repo: `if (page >= (batch.meta?.pagination?.pageCount ?? 1)) break;`, que está en `src/pages/api/mi-aprendizaje/licencias.ts:224`. **No** usar `traerTodos` como modelo: ese símbolo no existe en `app_formacion/src` (vive en `app_reservas/scripts/backfill-roles-aliado.mjs:13`). Añadir `throw` (o `return { error }`, lo que ya haga el archivo para fallos de lectura en `:28-30`) si el acumulado no llega a `meta.pagination.total`.
   → Acumular en `todas: Marca[]` y recorrer `todas`, no `marcas.data`.
2. **Timeout de proxy.** El cuello no es el `AbortSignal` interno: `POST /api/operacion/sync-reservas` cae en `location /` de `nginx.conf:139`, que **no** declara `proxy_read_timeout`, o sea el default de 60 s. Los `300s` de `:98` y `:112` son de `location ^~ /admin` y `location ~ ^/(content-manager|upload|i18n|email)` y no aplican. Con 200 marcas × (GET ≤4 s + PUT) el barrido muere en el proxy a partir de ~15 marcas lentas.
   → Chunks de **5** marcas con `Promise.allSettled`, conservando exactamente la misma contabilidad: un rechazo o `!res.ok` suma `omitidos` y deja `primerFallo ||= …`, **nunca** interrumpe el resto del lote y **nunca** escribe por un upstream caído.
3. **Comparación orden-sensitive.** `:47` `normalizarRoles(marca.aliado_roles).join('|') === roles.join('|')`. `derivarRoles` del lado de Reservas no ordena. Consecuencias medidas: un cambio de orden sin cambio de contenido dispara un `PUT` innecesario, y un orden poblado a mano en formacion nunca se estabiliza — cada barrido reescribe y renueva `sincronizado_reservas_roles_at`, que es el sello que el propietario lee para saber si el puente vive.
   → `[...normalizarRoles(marca.aliado_roles)].sort().join('|') === [...roles].sort().join('|')`.

**Pruebas:** `tests/kh10-roles-reflejo.test.mjs`. Los pins de URL (`:98`, `:101`, `:170-177`) son `assert.match` sobre subcadenas, así que **sobreviven** agregar `pagination[page]=N` al URL; no los reescribas "por si acaso". Lo que sí hay que hacer: extender el `strapiFetch` falso para que devuelva `meta.pagination` con `pageCount: 2` y una segunda página, y añadir un caso de **dos páginas** que pruebe que la marca 201 se reconcilia (ese es el mutante del ítem 1). Un caso con `['a','b']` vs `['b','a']` que quede en `omitidos` prueba el ítem 3. Verificar solo por archivo: `node --test tests/kh10-roles-reflejo.test.mjs`. **No** `npm test` en este repo: la sesión concurrente añade 2 tests y el número que hay que leer es el del archivo.

## Ítem B — `tests/kh10-actores-anclas.test.mjs` (dos aserciones que no pueden fallar)

1. **`:108` es tautología**: `assert.deepEqual(proyectado.anclasSitio, proyectado.contextosUso, …)`. Ambos campos se proyectan del mismo arreglo `basura` del fixture (`:90-101`) por la misma función, así que la aserción se sigue de `:106` y `:107` y no puede romperse. El remedio que proponía el review final (comparar `anclasSitio` contra la literal `['cafe/menu','cafe/menu']`) **duplicaría `:106`**, que ya hace eso con `limpio`.
   → Reemplazar por un proyección con fixture propia que mate los mutantes reales (`.sort()` o un `Set` que deduplicara):
     ```js
     const orden = projectPublicResource({ recurso: { slug: 'orden', titulo: 't', anclas_sitio: ['cafe/menu', 'tierras/lab', 'cafe/menu'] } });
     assert.deepEqual(orden.anclasSitio, ['cafe/menu', 'tierras/lab', 'cafe/menu'], 'cleanStringArray conserva el orden de aparicion y no deduplica: un Set o un sort futuros rompen el etiquetado del editor');
     ```
2. **`:79-80` reimplementa el slice dentro del test**: `assert.deepEqual(filtered.slice(0, 2).map(…), ['s0','s1'])` prueba `Array.prototype.slice`, no el código de la rama (el recorte real vive en `src/pages/api/public/recursos/index.ts:47-48`, y su contrato ya está anclado por texto en `:77-81` de este mismo test).
   → Quitar el slice reimplementado y asertar contra las literales del fixture: `assert.deepEqual(filtered.map((i) => i.slug), ['s0','s1','s2','s3','s4'], 'filterPublicResources ignora limit: el recorte es de la ruta, no del filtro')`, y conservar `:80` (`filtered.length === 5`) que sí prueba que el total no se recorta. No extraigas `paginaDeRecursos` a `kh-catalog-core.mjs` para "testear lo real": eso es cambio de superficie para un Menor, y va en contra de la decisión de no ampliar el núcleo de campos sin ciclo propio.

Verificar: `node --test tests/kh10-actores-anclas.test.mjs` (baseline: 10 tests, 10 pass).

## Lo que el propietario reservó y no entra aquí

`astro build` y reinicio de los cinco procesos SSR vivos (hasta entonces las Rutas 11 y 12 de KH-10 siguen inertes en lo servido), el dry-run y el `--apply` del backfill, remote y push de `app_reservas`, canonicalización de BioCorral y sus 301, el sello de `VOCABULARIO-Y-ESTADOS.md:1` y las filas de `CHANGELOG.md`, y los Steps 5 y 6 del acta en staging.
