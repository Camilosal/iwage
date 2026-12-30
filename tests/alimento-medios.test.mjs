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
  const { CLAVE } = await carga();
  assert.equal(CLAVE.receta('yogur'), 'receta:yogur');
  assert.equal(CLAVE.paso('yogur', 1), 'paso:yogur#1');
  assert.equal(CLAVE.ingrediente('ing-agua'), 'ingrediente:ing-agua');
  assert.equal(CLAVE.herramienta('her-balanza'), 'herramienta:her-balanza');
  assert.equal(CLAVE.tecnica('tec-calor'), 'tecnica:tec-calor');
  assert.equal(CLAVE.tip('tip-ajo-10'), 'tip:tip-ajo-10');
});

test('cada entidad del dataset produce una clave válida y ninguna se repite', async () => {
  const { CLAVE, clavesDeReceta } = await carga();
  const FORMAS = /^(?:receta|paso|ingrediente|herramienta|tecnica|tip):\S+$/;
  const carpeta = (nombre) => {
    const dir = fileURLToPath(new URL(`../src/data/alimento/${nombre}/`, import.meta.url));
    return readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => {
        const j = JSON.parse(readFileSync(dir + f, 'utf8'));
        return Array.isArray(j) ? j : [j];
      });
  };
  const claves = [];
  for (const r of carpeta('recetas')) claves.push(...clavesDeReceta(r));
  for (const [nombre, fn] of [['ingredientes', CLAVE.ingrediente], ['herramientas', CLAVE.herramienta],
    ['tecnicas', CLAVE.tecnica], ['tips', CLAVE.tip]]) {
    for (const e of carpeta(nombre)) claves.push(fn(e.id));
  }
  assert.ok(claves.length >= 230, `se esperaban los 230 huecos (26+98+44+27+21+14), hay ${claves.length}`);
  assert.deepEqual(claves.filter((c) => !FORMAS.test(c)), [], 'una clave con espacios o vacíos nunca la pide el panel');
  assert.deepEqual(claves.filter((c, i) => claves.indexOf(c) !== i).slice(0, 3), [], 'dos entidades comparten clave');
  // `clavesDeReceta` tiene que dar lo mismo que la enumeración explícita: si se desalinean, la ficha
  // pide unas claves y el CMS documenta otras.
  const yogur = carpeta('recetas').find((r) => r.id === 'yogur');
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

test('el lote de portadas recorta a la caja del hueco y clava la clave como el lector', () => {
  const lote = leer('../scripts/publicar-portadas.mjs');
  // El recorte tiene que ser la caja del CSS, no un número que alguien crea bonito: si
  // `.recipe-media` cambia de proporción y el script no, `object-fit: cover` vuelve a comerse la
  // lámina botánica que va de fondo en la portada.
  const css = leer('../src/styles/preparaciones.css');
  const caja = css.match(/\.recipe-media\s*\{[^}]*aspect-ratio:\s*(\d+)\s*\/\s*(\d+)/);
  assert.ok(caja, 'no se encuentra la caja de .recipe-media en el CSS');
  const ancho = Number(lote.match(/const ANCHO = (\d+)/)[1]);
  const alto = Number(lote.match(/const ALTO = (\d+)/)[1]);
  assert.equal(ancho / alto, Number(caja[1]) / Number(caja[2]), `el recorte ${ancho}x${alto} no es la caja ${caja[1]}/${caja[2]}`);

  // La clave la deriva el script del propio dataset. Si se escribe a mano, o si se lee de una lista
  // aparte, un id renombrado deja una fila huérfana que el lector ya no va a pedir.
  assert.match(lote, /`receta:\$\{r\.id\}`/, 'el lote escribe la clave distinta a CLAVE.receta()');
  assert.match(lote, /join\(RAIZ, 'src\/data\/alimento\/recetas'\)/, 'el lote deja de tomar los ids del dataset');
  // Idempotencia: reabrir el lote no puede volver a subir 26 archivos ni pisar una portada ya corregida.
  assert.match(lote, /!FORZAR/, 'el lote vuelve a sobrescribir una clave que ya tiene imagen');
  // El token entra por entorno: `seed-experimentos-via-api.mjs` dejó uno escrito en el fuente y así
  // queda en la historia de git para siempre.
  assert.match(lote, /process\.env\.STRAPI_TOKEN/, 'el token no entra por entorno');
  assert.doesNotMatch(lote, /['"][0-9a-f]{40,}['"]/, 'hay un token escrito en el script');
});
