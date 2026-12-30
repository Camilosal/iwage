// tests/alimento-medios.test.mjs
// Preparaciones servía su material audiovisual dibujado en el fuente (STEP_SVGS) y eso es todo lo
// que la ficha puede mostrar hoy. Este módulo abre la puerta a una foto por receta y por paso,
// gestionable desde el panel, y estas pruebas fijan las tres cosas que hacen que eso sea seguro:
// que la clave sea derivable (nadie tiene que adivinarla), que una consulta cubra toda la página,
// y que cualquier fallo de Strapi deje la ficha exactamente como está hoy —con el piso SVG— en vez
// de un marco vacío.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const leer = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
// `src/lib/redis.ts` congela REDIS_URL al cargarse y en esta máquina hay un Redis vivo en 6379:
// sin esto, una entrada de otra corrida respondería desde la caché y el stub de fetch no se ejecutaría.
// Puerto enano ⇒ el breaker abre y cacheGet/cacheSet son no-op (mismo truco de tests/bitacora-query.test.mjs:93).
process.env.REDIS_URL = 'redis://127.0.0.1:1';
const carga = () => import('../src/lib/alimento-medios.ts');

// Strapi v5 responde `{ data: [{ attributes }] }` en v4 y `{ data: [{...}] }` en v5. Se prueba con
// la forma v5, que es la que produce este despliegue (strapiFetch tipifica StrapiResponse<T>).
function respuestaMedios(filas) {
  return Response.json({ data: filas, meta: { pagination: { total: filas.length, page: 1, pageSize: 100 } } });
}
const conFetch = async (fn, cuerpo) => {
  const original = globalThis.fetch;
  const vistos = [];
  try {
    globalThis.fetch = async (u, o) => { vistos.push(String(u)); return cuerpo(u, o); };
    const salida = await fn();
    return { salida, vistos };
  } finally {
    globalThis.fetch = original;
  }
};

const IMAGEN = {
  id: 7,
  url: '/uploads/yogur_a1b2c3.jpg',
  mime: 'image/webp',
  width: 1600,
  height: 1000,
  alternativeText: 'Tarro de yogur sobre mesa de madera',
  formats: {
    thumbnail: { url: '/uploads/thumb/yogur_a1b2c3.jpg', width: 156, height: 98 },
    small: { url: '/uploads/small/yogur_a1b2c3.jpg', width: 640, height: 400 },
    medium: { url: '/uploads/medium/yogur_a1b2c3.jpg', width: 1086, height: 679 },
  },
};

test('las claves se derivan de los ids, sin que nadie las escriba a mano', async () => {
  const { CLAVE, idDeVariante } = await carga();
  assert.equal(CLAVE.receta('yogur'), 'receta:yogur');
  assert.equal(CLAVE.paso('yogur', 1), 'paso:yogur#1');
  // La variante sin ficha propia es una receta a efectos de imagen: su clave vive en el espacio
  // `receta:` para heredar la lista blanca del content type y el piso local sin abrir un prefijo nuevo.
  assert.equal(idDeVariante('chucrut', 'Chucrut especiado'), 'chucrut-especiado');
  assert.equal(CLAVE.variante('chucrut', 'Chucrut especiado'), 'receta:chucrut-especiado');
  // Un título que ya nombra a la base no duplica el prefijo (y el archivo no se llama dos maneras).
  assert.equal(idDeVariante('chucrut', 'Chucrut'), 'chucrut');
});

test('solo hay claves para los huecos que pintan algo', async () => {
  const { CLAVE } = await carga();
  // Cuatro familias vivían acá sin consumidor: el drawer rutea con `ing:`/`her:`/`tec:`/`tip:` y no
  // pide fotos. Una clave nueva tiene que llegar con su hueco en la página y su fila en la descripción
  // del content type, o el panel invita a subir un material que no se ve.
  assert.deepEqual(Object.keys(CLAVE).sort(), ['paso', 'receta', 'variante']);
  const fichero = leer('../src/client/alimento-app.js');
  const prefijos = [...fichero.matchAll(/type === "(\w+)"/g)].map((m) => m[1]);
  assert.ok(prefijos.length >= 4, 'el drawer cambió de forma: hay que volver a mirar los espacios de nombres');
  for (const clave of ['receta:yogur', 'paso:yogur#1', 'receta:chucrut-especiado']) {
    const [prefijo] = clave.split(':');
    assert.ok(!prefijos.includes(prefijo), `la clave ${clave} colisiona con el ruteado del drawer`);
  }
});

test('cada receta y cada paso producen una clave válida y ninguna se repite', async () => {
  const { CLAVE, clavesDeReceta } = await carga();
  const FORMAS = /^(?:receta|paso):\S+$/;
  const DIR = fileURLToPath(new URL('../src/data/alimento/recetas/', import.meta.url));
  const recetas = readdirSync(DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(DIR + f, 'utf8')));
  const claves = recetas.flatMap((r) => clavesDeReceta(r));
  assert.ok(claves.length >= 124, `se esperaban los 124 huecos (26+98), hay ${claves.length}`);
  assert.deepEqual(claves.filter((c) => !FORMAS.test(c)), [], 'una clave con espacios o vacíos nunca la pide el panel');
  assert.deepEqual(claves.filter((c, i) => claves.indexOf(c) !== i).slice(0, 3), [], 'dos huecos comparten clave');
  // `clavesDeReceta` tiene que dar lo mismo que la enumeración explícita: si se desalinean, la ficha
  // pide unas claves y el CMS documenta otras.
  const yogur = recetas.find((r) => r.id === 'yogur');
  assert.deepEqual(clavesDeReceta(yogur), ['receta:yogur', ...yogur.pasos.map((_, i) => CLAVE.paso('yogur', i + 1))]);
});

test('sin claves no se le pregunta a Strapi', async () => {
  const { resolverMedios } = await carga();
  const { salida, vistos } = await conFetch(() => resolverMedios([]), () => respuestaMedios([]));
  assert.deepEqual(vistos, [], 'un filtro vacío trae TODAS las filas: hay que no pedir nada');
  assert.equal(salida.size, 0);
});

test('una sola consulta cubre toda la página, con el filtro y el populate correctos', async () => {
  const { resolverMedios } = await carga();
  const ENDPOINT = 'medios-preparacion'; // pluralName del content type: si cambia, revienta acá y en la guarda.
  const claves = ['receta:yogur', 'paso:yogur#1', 'paso:yogur#2'];
  const { salida, vistos } = await conFetch(
    () => resolverMedios(claves),
    () => respuestaMedios([{ clave: 'receta:yogur', imagen: IMAGEN }]),
  );
  assert.equal(vistos.length, 1, `se hicieron ${vistos.length} llamadas: la ficha de 5 huecos no puede costar 5 viajes`);
  const url = decodeURIComponent(vistos[0]);
  assert.ok(url.includes(`/api/${ENDPOINT}`), `el endpoint no es ${ENDPOINT}: ${url}`);
  for (const c of claves) assert.ok(url.includes(c), `la clave ${c} no entró en el filtro`);
  assert.match(url, /filters\[clave\]\[\$?in\]/, 'no se filtra por la lista de claves');
  assert.match(url, /populate\[\]=imagen/, 'sin populate el campo media no llega (C1)');
  assert.equal(salida.get('receta:yogur').url, IMAGEN.url);
});

test('degrada a mapa vacío sin dejar media rota (Strapi caído, 500 o relación sin poblar)', async () => {
  const { resolverMedios } = await carga();
  const sinRelacion = [{ clave: 'receta:yogur' }]; // 200 OK, campo ausente: el C1 de bitácora.
  for (const cuerpo of [
    () => new Response('{"error":"x"}', { status: 500 }),
    () => { throw new Error('red cortada'); },
    () => respuestaMedios(sinRelacion),
    () => new Response('no json', { status: 200 }),
  ]) {
    const { salida } = await conFetch(() => resolverMedios(['receta:yogur']), cuerpo);
    assert.equal(salida.size, 0, 'debe volver piso SVG, no un <img> sin src ni un marco vacío');
  }
});

test('se descartan las filas sin clave, sin imagen pintable y con duplicados', async () => {
  const { resolverMedios } = await carga();
  const filas = [
    { clave: 'receta:kefir', imagen: { ...IMAGEN, url: '//x.co/a.jpg' } }, // tercero: no es material propio
    { imagen: IMAGEN }, // sin clave: no hay forma de casarla con un hueco
    { clave: 'paso:kefir#1', imagen: null },
    { clave: 'receta:yogur', imagen: { ...IMAGEN, url: '/uploads/primera.jpg' } },
    { clave: 'receta:yogur', imagen: { ...IMAGEN, url: '/uploads/segunda.jpg' } },
  ];
  const { salida } = await conFetch(
    () => resolverMedios(['receta:kefir', 'receta:yogur', 'paso:kefir#1']),
    () => respuestaMedios(filas),
  );
  assert.deepEqual([...salida.keys()], ['receta:yogur']);
  assert.equal(salida.get('receta:yogur').url, '/uploads/primera.jpg', 'la segunda fila gana: el orden del CMS no es contractivo');
});

test('la foto lleva geometría y tamaño ligero, y se cae si no los tiene', async () => {
  const { fotoDe } = await carga();
  const foto = fotoDe(IMAGEN);
  assert.equal(foto.width, 1600);
  assert.equal(foto.height, 1000);
  assert.equal(foto.alt, 'Tarro de yogur sobre mesa de madera');
  assert.ok(foto.srcset.includes(IMAGEN.formats.thumbnail.url), 'el srcset debe ofrecer los formatos para no bajar el original');
  // Sin ancho/alto el <img> no puede reservar caja: la ficha salta al pintar (CLS) y eso se evita
  // cediéndole el slot al piso SVG.
  const { width, height, ...sinGeometria } = IMAGEN;
  assert.equal(fotoDe(sinGeometria), null);
  assert.equal(fotoDe(undefined), null);
  assert.equal(fotoDe({ url: '/uploads/a.jpg', width: 10 }), null);
});

test('atributosImg nunca emite alt vacío ni hueco sin foto', async () => {
  const { fotoDe, atributosImg } = await carga();
  const foto = fotoDe({ ...IMAGEN, alternativeText: null });
  assert.equal(foto.alt, '', 'sin alternativeText en Strapi el hueco llega sin texto, no con uno inventado');
  const sinTexto = atributosImg(foto, { slot: 'mini', altBase: 'Paso 3: escurrir' });
  assert.equal(sinTexto.alt, 'Paso 3: escurrir', 'un media sin alternativeText no puede quedar mudo para lector de pantalla');
  assert.equal(atributosImg(null, { slot: 'portada', altBase: 'Yogur' }), null);
  const portada = atributosImg(fotoDe(IMAGEN), { slot: 'portada', altBase: 'Yogur' });
  assert.equal(portada.width, 1600);
  assert.equal(portada.height, 1000);
  assert.equal(portada.decoding, 'async');
  assert.ok(portada.sizes, 'srcset sin sizes carga el tamaño equivocado en móvil');
});

test('la ficha pide las claves de su receta y conserva el piso SVG cuando no hay foto', () => {
  const ficha = leer('../src/pages/granja/preparaciones/receta/[id].astro');
  assert.match(ficha, /import \{[^}]*resolverMedios[^}]*\} from '@\/lib\/alimento-medios'/);
  assert.match(ficha, /clavesDeReceta\(receta\)/, 'la ficha no pide las claves de la receta que muestra');
  // Las variantes con ficha propia se sirven con la clave de esa receta; las que son puro delta piden
  // la suya, y el piso local tiene que recibirlas o la imagen de la variante no existe.
  assert.match(ficha, /idDeVariante\(receta\.id, v\.titulo\)/, 'la ficha dejó de derivar la clave de sus variantes');
  assert.match(ficha, /var-media/, 'la ficha no pinta la imagen de la variante');
  assert.match(ficha, /medios\.get\(/, 'la ficha no consulta el mapa de medios');
  // El piso es el contrato de regresión: si mañana Strapi responde mal, la ficha sigue igual que hoy.
  assert.match(ficha, /fotoPaso \?\s*\(/, 'el paso dejó de tener dos ramas (foto | piso SVG)');
  assert.match(ficha, /STEP_SVGS\[pickStepIcon\(st\)\]/, 'se perdió el piso SVG del paso');
  assert.match(ficha, /set:html=\{icono\}/, 'el piso SVG del paso ya no se renderiza');
  // La clave de la portada tiene que estar en el DOM cuando NO hay foto: es el momento en que alguien
  // abre el panel para crear la fila. Si se cuelga del `<figure>`, desaparece justo entonces.
  assert.match(ficha, /<section[^>]*recipe-hero[^>]*data-clave=\{CLAVE\.receta\(receta\.id\)\}/,
    'la clave de la portada dejó de estar en el contenedor que siempre se pinta');
  assert.doesNotMatch(ficha, /<figure class="recipe-media" data-clave/, 'la clave vuelve a vivir dentro del condicional');
});

test('el content type existe, es único por clave y está habilitado para lectura pública', () => {
  const schema = JSON.parse(leer('../strapi/src/api/medio-preparacion/content-types/medio-preparacion/schema.json'));
  assert.equal(schema.info.singularName, 'medio-preparacion');
  assert.equal(schema.options.draftAndPublish, false, 'sin flujo de publicación el filtro status=published no aplica');
  assert.equal(schema.attributes.clave.required, true);
  assert.equal(schema.attributes.clave.unique, true, 'dos filas con la misma clave harían que el orden del CMS decida la foto');
  assert.equal(schema.attributes.imagen.type, 'media');
  assert.equal(schema.attributes.imagen.multiple, false);
  assert.deepEqual(schema.attributes.imagen.allowedTypes, ['images']);
  assert.match(leer('../strapi/src/index.ts'), /'medio-preparacion'/, 'fuera de PUBLIC_APIS el endpoint responde 403 sin token');
});

test('el lote de portadas sube lo versionado y clava la clave como el lector', () => {
  const lote = leer('../scripts/publicar-portadas.mjs');
  // Un solo codificador: si el lote de Strapi volviera a recortar por su cuenta, el CMS y el piso
  // local servirían dos imágenes distintas de la misma receta y nadie sabría cuál ganó.
  assert.doesNotMatch(lote, /sharp/, 'el lote vuelve a codificar: la geometría vive en preparar-portadas.mjs');
  assert.match(lote, /join\(RAIZ, 'public\/images\/preparaciones\/portada'\)/, 'el lote no toma los archivos versionados');

  // La clave la deriva el script del propio dataset. Si se escribe a mano, o si se lee de una lista
  // aparte, un id renombrado deja una fila huérfana que el lector ya no va a pedir.
  assert.match(lote, /`receta:\$\{o\.id\}`/, 'el lote escribe la clave distinta a CLAVE.receta()');
  assert.match(lote, /join\(RAIZ, 'src\/data\/alimento\/recetas'\)/, 'el lote deja de tomar los ids del dataset');
  // Un solo dueño del listado de portadas: si el que recorta y el que sube derivaran los nombres por su
  // cuenta, el CMS y el piso local servirían dos juegos distintos para la misma ficha.
  assert.match(lote, /portadasDeDataset/, 'el lote vuelve a inventariar las portadas a mano');
  assert.match(leer('../scripts/preparar-portadas.mjs'), /portadasDeDataset/, 'el recorte vuelve a inventariar a mano');
  // Idempotencia: reabrir el lote no puede volver a subir 26 archivos ni pisar una portada ya corregida.
  assert.match(lote, /!FORZAR/, 'el lote vuelve a sobrescribir una clave que ya tiene imagen');
  // El token entra por entorno: `seed-experimentos-via-api.mjs` dejó uno escrito en el fuente y así
  // queda en la historia de git para siempre.
  assert.match(lote, /process\.env\.STRAPI_TOKEN/, 'el token no entra por entorno');
  assert.doesNotMatch(lote, /['"][0-9a-f]{40,}['"]/, 'hay un token escrito en el script');
});

// ── Piso local de portadas ──────────────────────────────────────────────────────────────
// La geometría está escrita en tres lados que no se ven entre sí: el hueco (CSS), el que recorta
// (preparar-portadas.mjs) y el que arma las URLs (alimento-medios.ts). Cuatro guardas los atan, y la
// última mira los archivos reales: un número acordado con un webp que no existe da una <img> rota.
const cajaDeCss = () => {
  const css = leer('../src/styles/preparaciones.css');
  const caja = css.match(/\.recipe-media\s*\{[^}]*aspect-ratio:\s*(\d+)\s*\/\s*(\d+)/);
  assert.ok(caja, 'no se encuentra la caja de .recipe-media en el CSS');
  return Number(caja[1]) / Number(caja[2]);
};

test('la proporción del hueco, del codificador y del lector son el mismo número', async () => {
  const razon = cajaDeCss();
  const codificador = leer('../scripts/preparar-portadas.mjs');
  const delCodificador = codificador.match(/export const RAZON = (\d+) \/ (\d+)/);
  assert.ok(delCodificador, 'preparar-portadas.mjs dejó de declarar su razón de aspecto');
  assert.equal(Number(delCodificador[1]) / Number(delCodificador[2]), razon,
    'el recorte cambia de proporción y el hueco no: object-fit: cover se come la lámina botánica');
  const lector = leer('../src/lib/alimento-medios.ts');
  const delLector = lector.match(/const RAZON_PORTADA = (\d+) \/ (\d+)/);
  assert.ok(delLector, 'alimento-medios.ts dejó de declarar RAZON_PORTADA');
  assert.equal(Number(delLector[1]) / Number(delLector[2]), razon,
    'el alto que anuncia el srcset no es el alto del archivo');
});

test('los anchos del piso local son los anchos que el codificador escribe', async () => {
  const anchos = (fuente, bloque) => {
    const m = fuente.match(bloque);
    assert.ok(m, `no se encuentra ${bloque} en el fuente`);
    return [...m[0].matchAll(/ancho:\s*(\d+)/g)].map((x) => Number(x[1]));
  };
  const delCodificador = anchos(leer('../scripts/preparar-portadas.mjs'), /const FORMATOS = \[[\s\S]*?\];/);
  const delLector = anchos(leer('../src/lib/alimento-medios.ts'), /const FORMATOS_PORTADA = \[[\s\S]*?\] as const;/);
  assert.deepEqual(delLector, delCodificador, 'el lector pide un ancho que nadie recorta: 404 en el srcset');
  assert.ok(delCodificador.length >= 3, 'sin escalera responsive el srcset es una sola opción');
});

test('fotoLocal arma la misma forma que fotoDe y solo para claves de receta', async () => {
  const { fotoLocal } = await carga();
  assert.equal(fotoLocal('paso:yogur#1', 'Paso 1'), null, 'un paso no tiene activo versionado: hay que pedirlo al CMS');
  assert.equal(fotoLocal('receta:', 'sin id'), null);
  assert.equal(fotoLocal('tip:tip-ajo-10', 'Tip'), null, 'el espacio de nombres del drawer no es una clave de medio');
  const foto = fotoLocal('receta:yogur', 'Yogur casero');
  assert.equal(foto.width, 1000);
  assert.equal(foto.height, 625, '16:10 de 1000 px');
  assert.equal(foto.alt, 'Yogur casero', 'el alt del piso sale del título del JSON');
  assert.equal(foto.srcPorSlot.portada, '/images/preparaciones/portada/yogur-1000.webp');
  assert.equal(foto.srcPorSlot.tarjeta, '/images/preparaciones/portada/yogur-500.webp',
    'la tarjeta mide ~240px: pedirle large sería 4x lo que se pinta');
  assert.match(foto.srcset, /yogur-750\.webp 750w/, 'sin srcset el navegador baja el de 1000 al móvil');
});

test('los 84 webp versionados existen y miden lo que declara el lector', async () => {
  const { fotoLocal, CLAVE, portadasDeDataset } = await carga();
  const sharp = (await import('sharp')).default;
  const dir = fileURLToPath(new URL('../src/data/alimento/recetas/', import.meta.url));
  // Recetas y variantes sin ficha propia: la variante pide su portada con el mismo mecanismo que la
  // base, así que un archivo que falta es un <img> roto en la ficha, no un hueco teórico.
  const ids = portadasDeDataset(
    readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(dir + f, 'utf8'))),
  ).map((p) => p.id);
  const razon = cajaDeCss();
  const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
  const rotos = [];
  for (const id of ids) {
    const foto = fotoLocal(CLAVE.receta(id), id);
    // Se recorre el srcset, no el objeto: es la lista que el navegador va a pedir, y cada entrada
    // lleva su propio ancho escrito junto a la URL.
    const opciones = foto.srcset.split(',').map((s) => {
      const [url, descriptor] = s.trim().split(' ');
      return { url, ancho: Number(descriptor.replace('w', '')) };
    });
    for (const slot of Object.values(foto.srcPorSlot)) {
      if (!opciones.some((o) => o.url === slot)) rotos.push(`${id}: el slot pide ${slot} y no está en el srcset`);
    }
    for (const { url, ancho } of opciones) {
      try {
        const meta = await sharp(publicDir + url.slice(1)).metadata();
        // 1 px de tolerancia: Math.round sobre la razón no cae justo en entero para todos los anchos.
        if (meta.width !== ancho || Math.abs(meta.height - ancho / razon) > 1) {
          rotos.push(`${url} mide ${meta.width}x${meta.height} y se anuncia ${ancho}w a 16:10`);
        }
      } catch (e) {
        rotos.push(`${url}: ${e.code ?? e.message.slice(0, 40)}`);
      }
    }
  }
  assert.deepEqual(rotos, [], 'el srcset anuncia archivos que no están en el repo o miden otro cuadro');
});

test('el piso local se siembra solo para las claves pedidas y el CMS lo pisa', async () => {
  const { resolverMedios } = await carga();
  const locales = [{ id: 'yogur', titulo: 'Yogur' }, { id: 'kefir', titulo: 'Kéfir' }];
  // Solo se pide yogur: kefir no puede colarse al mapa y hacer que la página enlaze una foto sin hueco.
  const { salida } = await conFetch(
    () => resolverMedios(['receta:yogur'], locales),
    () => respuestaMedios([]),
  );
  assert.deepEqual([...salida.keys()], ['receta:yogur']);
  assert.equal(salida.get('receta:yogur').url, '/images/preparaciones/portada/yogur-1000.webp');

  // El CMS gana: si el curador sube una foto mejor, pisa el piso sin tocar código.
  const { salida: conCms } = await conFetch(
    () => resolverMedios(['receta:yogur', 'receta:kefir'], locales),
    () => respuestaMedios([{ clave: 'receta:yogur', imagen: IMAGEN }]),
  );
  assert.equal(conCms.get('receta:yogur').url, IMAGEN.url, 'Strapi dejó de mandar sobre el archivo versionado');
  assert.equal(conCms.get('receta:kefir').url, '/images/preparaciones/portada/kefir-1000.webp',
    'una fila del CMS borra el piso de las recetas que no tiene');

  // Strapi caído no puede llevarse las portadas: el catálogo seguiría siendo lista de texto.
  const { salida: caido } = await conFetch(
    () => resolverMedios(['receta:yogur'], locales),
    () => { throw new Error('red cortada'); },
  );
  assert.equal(caido.get('receta:yogur').url, '/images/preparaciones/portada/yogur-1000.webp');
});

test('el catálogo recicla la portada de la ficha en la tarjeta', () => {
  const catalogo = leer('../src/pages/granja/preparaciones/index.astro');
  const css = leer('../src/styles/preparaciones.css');
  assert.match(catalogo, /resolverMedios\(RECETAS\.map\(\(r\) => CLAVE\.receta\(r\.id\)\), RECETAS\)/,
    'el catálogo dejó de pedir sus propias claves o de pasar el piso local');
  assert.match(catalogo, /slot: 'tarjeta'/, 'la tarjeta pide otro slot y se lleva el de 1000px');
  assert.match(catalogo, /<img class="recipe-card-media" \{\.\.\.foto\} \/>/, 'la tarjeta no pinta la portada');
  assert.match(catalogo, /\{foto && <img/, 'un <img> sin foto dentro de la tarjeta es un marco vacío');
  // La caja vive en el CSS, no en el atributo width del <img>: sin aspect-ratio la grilla salta.
  assert.match(css, /\.prep-app \.recipe-card-media\s*\{[^}]*aspect-ratio:\s*(\d+)\s*\/\s*(\d+)/);
  assert.match(css, /\.prep-app \.recipe-card-media\s*\{[^}]*object-fit:\s*cover/);
});

test('la ficha anuncia su portada como og:image y la pinta al lado del título', () => {
  const ficha = leer('../src/pages/granja/preparaciones/receta/[id].astro');
  // `ogImageDe()` resuelve contra el origen de la marca, pero solo si le llega algo: sin el slot
  // portada, el social card de la receta sería el hero genérico de granja.
  assert.match(ficha, /ogImage=\{medios\.get\(CLAVE\.receta\(receta\.id\)\)\?\.srcPorSlot\.portada\}/,
    'la ficha dejó de pasarle su portada al og:image');
  // La portada es hermana del bloque de texto: si vuelve a ser hija, `.recipe-hero-main` (max-width
  // 640px) le roba ancho a la imagen y el hero se desbalancea en 1440. Se mide por cierres: entre la
  // apertura de main y el figure tienen que cerrarse eyebrow, chips-row y la propia main.
  const desde = ficha.indexOf('class="recipe-hero-main"');
  const hasta = ficha.indexOf('<figure class="recipe-media">');
  assert.ok(desde > 0 && hasta > desde, 'la ficha dejó de tener main y figure en este orden');
  const cierres = (ficha.slice(desde, hasta).match(/<\/div>/g) ?? []).length;
  assert.ok(cierres >= 3, `solo ${cierres} </div> antes del figure: la portada volvió a vivir dentro del bloque de texto`);
});
