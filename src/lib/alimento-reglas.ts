import type {
  AspectoControl,
  FiltroCatalogo,
  Ingrediente,
  IngredienteRef,
  Receta,
  RecetaCompacta,
  Rendimiento,
  Tip,
  Tecnica,
  Variacion,
} from '../data/alimento/tipos.ts';

export const PUERTAS = [
  { id: 'todas', nombre: 'Todas', color: '#3F5E4D' },
  { id: 'cultivar', nombre: 'Cultivar', color: '#3F5E4D' },
  { id: 'activar', nombre: 'Activar y combinar', color: '#3E5C76' },
  { id: 'extraer', nombre: 'Extraer', color: '#8A5A22' },
  { id: 'conservar', nombre: 'Conservar', color: '#5D6660' },
] as const;

export const SEGURIDAD_POR_PUERTA: Record<string, { ok: string[]; warn: string[]; bad: string[] }> = {
  activar: {
    ok: [
      'Aroma limpio y color vivo, sin ranciedad ni fermentación no buscada',
      'Integración homogénea de grasas, cítricos o especias',
    ],
    warn: [
      'No sobrecalentar enzimas sensibles (ajo, mostaza, limón)',
      'Respetar tiempos de enfriado rápido (≤ 2 h) antes de refrigerar',
    ],
    bad: [
      'Olor rancio, agrio no deseado o presencia de moho',
      'Alimentos con almidón dejados toda la noche fuera de la nevera',
    ],
  },
  extraer: {
    ok: [
      'Aroma fresco característico de la planta/ingrediente',
      'Color natural estable y sedimentos finos al fondo',
    ],
    warn: [
      'Separación de fases o enturbiamiento leve: agitar o filtrar nuevamente',
      'Exposición a calor o luz directa: mover a lugar fresco y oscuro',
    ],
    bad: [
      'Moho visible en superficie o cuello del frasco',
      'Olor fermentado no deseado o rancio intenso',
    ],
  },
  conservar: {
    // Las tres recetas de esta puerta conservan en SECO (gomasio tostado, cáscara deshidratada,
    // jengibre en polvo): ninguna tiene un líquido que cubra nada. El piso hablaba de «sólidos
    // sumergidos bajo el medio de conservación» y de «rellenar con medio fresco», o sea le pedía al
    // lector cuidar un nivel de líquido que en estos frascos no existe. Lo que sí se puede comprobar
    // acá es humedad, grumos, ranciedad y moho.
    ok: [
      'Seco y suelto: sin grumos ni zonas húmedas dentro del envase',
      'Envase limpio, bien cerrado y guardado a oscuras',
    ],
    warn: [
      'Se apelmaza o se pega: volvió humedad al frasco, seca de nuevo y cierra mejor',
      'Guardado cerca de calor o luz directa: mueve a lugar fresco y oscuro',
    ],
    bad: [
      'Moho peludo de cualquier color sobre la superficie',
      'Olor a humedad podrida o a grasa rancia en semillas tostadas',
    ],
  },
};

// «Cultivar» son dos oficios que comparten verbo: germinar una semilla y mantener vivo un cultivo
// microbiano. El piso de la puerta era el de brotes, así que a chucrut, kéfir o tempeh les decía
// «pelitos blancos en la raíz» y «germinación lenta». La receta declara cuál cultiva; los dos pisos
// siguen siendo piso, no reemplazo: lo propio de cada ficha (`cuidar`, `inocuidad`) manda encima.
export const SEGURIDAD_CULTIVO: Record<'brotes' | 'fermento', { ok: string[]; warn: string[]; bad: string[] }> = {
  brotes: {
    ok: [
      'Aroma fresco a planta o tierra húmeda limpia',
      'Pelitos blancos finos en la raíz (pelos radiculares)',
      'Germinación pareja: la mayoría del grano o semilla sacó raíz dentro del plazo',
    ],
    warn: [
      'Superficie seca o germinación lenta: ajustar enjuagues o humedad',
      'Drenaje lento: inclinar el recipiente para evitar encharque',
    ],
    bad: [
      'Olor agrio, amoniacal o a humedad podrida',
      'Babosidad pegajosa o moho algodonoso gris/negro/verde',
    ],
  },
  fermento: {
    // Cada línea se comprueba contra un campo que la ficha de verdad tiene. Antes decía «la textura y
    // el color que describe la ficha», y `Receta` no tiene campo de textura ni de color: le pedíamos
    // al lector que cotejara contra algo que no publicamos. Lo que sí declaran las veintiséis fichas
    // es plazo (`tiempoTotal`), temperatura (`tempIdeal`), el cambio por fase (`transformacion`) y el
    // perfil (`perfilSabor`), así que el piso habla de esas cuatro cosas y de lo que se huele.
    ok: [
      'Aroma ácido limpio, nunca a podrido ni a amoníaco',
      'Dentro del plazo y la temperatura que declara la ficha',
    ],
    warn: [
      'Lejos de la temperatura que declara la ficha: el cultivo se duerme o se acelera',
      'Sin actividad en el plazo: revisar temperatura e inóculo antes de decidir',
    ],
    bad: [
      'Moho peludo verde o rosado, u olor a podrido o a amoníaco',
      'Sin el cambio que declara la ficha después de corregir lo anterior: no hay cultivo vivo',
    ],
  },
};

// El semáforo de la puerta es el piso: una receta sin `cuidar` igual tiene cuándo descartar. `conservar`
// es el respaldo porque su riesgo (moho y olor a podrido) es el que comparten las cuatro puertas.
// Una `cultivar` sin `cultivo` declarado cae en brotes, que es lo que decía antes de existir el campo;
// `tests/alimento-inocuidad.test.mjs` exige que las doce actuales lo declinen.
export function seguridadDePuerta(receta: Pick<Receta, 'puerta' | 'cultivo'>): { ok: string[]; warn: string[]; bad: string[] } {
  if (receta.puerta === 'cultivar') return SEGURIDAD_CULTIVO[receta.cultivo ?? 'brotes'];
  return SEGURIDAD_POR_PUERTA[receta.puerta] ?? SEGURIDAD_POR_PUERTA.conservar;
}

// El único porcentaje de sal que acepta la calculadora. Antes el modal ofrecía tres números a la vez
// (el campo, los chips 2 / 2,2 / 2,5 y el porcentaje de la calculadora libre) y no se sabía cuál mandaba
// — además chucrut declara 2,3 %, que no coincidía con ningún chip. Ahora hay UN campo, con su rango:
// 2 % es el piso por debajo del cual la lactofermentación no es segura y 5 % es lo que ya nadie
// fermenta en casa. La temperatura sigue recomendando dentro del rango, pero ya no imprime su propio
// porcentaje: empuja el del campo.
export const RANGO_SAL = { min: 2, max: 5, paso: 0.1 };

// Factores sobre la cantidad de edulcorante que declara la receta. Es preferencia de gusto sobre el
// dato de la ficha, no una dosis: por eso no hay número absoluto de azúcar en ningún lado.
export const PRESETS_DULZOR = [0.8, 1, 1.25];

export function etiquetaDulzor(factor: number): string {
  return factor < 1 ? 'Suave' : factor > 1 ? 'Intenso' : 'Estándar';
}

const normaAspecto = (texto: string): string =>
  normalizarBusqueda(texto).replace(/\s+/g, ' ').replace(/[.,;:\s]+$/, '').trim();

const REGEX_RESOLVERLO = /C[oó]mo resolverlo\s*:/i;
const REGEX_RESOLVERLO_INICIO = /^\s*C[oó]mo resolverlo\s*:/i;

// Una precaución de consumo habla de la PERSONA (sodio, alérgeno, lácteo, embarazo, alcohol); el
// semáforo habla del LOTE. Mezclarlas hacía que chucrut dijera «Contiene bastante sodio» debajo de un
// punto rojo de «Descartar», cuando nadie tira un frasco por ser salado. Solo sube al rojo lo que
// manda botar el producto explícitamente.
const VERBO_DESCARTE = /\b(descarta|desecha|bota|tir[áa] (?:lo|el)|no lo (?:comas|tomes))\b/i;

// Las fichas escriben la alerta y su arreglo como elementos vecinos de `inocuidad`
// («Contiene bastante sodio.» / «Cómo resolverlo: …»). La segunda NO resuelve la primera —en chucrut
// resuelve el nivel del líquido—, así que dejar de colgarla como nota ajena: cada «Cómo resolverlo»
// de estas veintiséis recetas ya trae problema y arreglo en la misma frase y se imprime sola.
function partirFrases(texto: string): string[] {
  return texto
    .split(/(?<=[.!?])\s+/)
    .map((f) => f.trim())
    .filter(Boolean);
}

export interface LineasFicha {
  descartar: string[];
  vigilar: string[];
  precauciones: string[];
}

// Dueña única de lo que la RECETA aporta al bloque de control. Sin ella, la ficha y el semáforo
// imprimirían dos veces el mismo hecho (`cuidar.senalesAlerta` e `inocuidad[0]` son idénticos en las
// veintiséis fichas) y el nivel de cada línea se decidiría en dos lados.
export function lineasDeLaFicha(receta: Receta): LineasFicha {
  const out: LineasFicha = { descartar: [], vigilar: [], precauciones: [] };
  const crudos = [receta.cuidar?.senalesAlerta, ...(receta.inocuidad ?? [])].filter(Boolean) as string[];

  // Deja el texto más específico cuando uno cubre al otro, en vez de imprimir los dos como reglas
  // distintas donde hay una.
  const empujarUnico = (lista: string[], texto: string): void => {
    const limpio = texto.trim();
    const nuevo = normaAspecto(limpio);
    if (!nuevo) return;
    for (let i = 0; i < lista.length; i += 1) {
      const previo = normaAspecto(lista[i]);
      if (previo === nuevo || previo.includes(nuevo)) return;
      if (nuevo.includes(previo)) {
        lista[i] = limpio;
        return;
      }
    }
    lista.push(limpio);
  };

  for (const crudo of crudos) {
    if (REGEX_RESOLVERLO_INICIO.test(crudo)) {
      empujarUnico(out.vigilar, crudo.replace(REGEX_RESOLVERLO, ''));
      continue;
    }
    for (const frase of partirFrases(crudo)) {
      const corte = frase.search(REGEX_RESOLVERLO);
      if (corte >= 0) {
        const cabeza = frase.slice(0, corte).trim();
        if (cabeza) empujarUnico(VERBO_DESCARTE.test(cabeza) ? out.descartar : out.precauciones, cabeza);
        empujarUnico(out.vigilar, frase.slice(corte).replace(REGEX_RESOLVERLO, ''));
        continue;
      }
      empujarUnico(VERBO_DESCARTE.test(frase) ? out.descartar : out.precauciones, frase);
    }
  }
  return out;
}

// Qué se gana preparándola: `cuidar.senalesOk` siempre fue una ventaja nutricional («aporta vitamina
// K», «reduce fitatos»), no una señal inspectiva. Bajo un punto verde de «Normal» se leía como un
// criterio para revisar el frasco, y nadie ve vitamina K mirando un tarro.
export function beneficioDeReceta(receta: Receta): string | undefined {
  return receta.cuidar?.senalesOk;
}

// Control e inocuidad: el piso lo pone la puerta —qué se mira en este tipo de preparación— y la ficha
// solo aporta lo que manda botar y cómo resolver lo reversible. Ordena por nivel y no repite el
// hecho entre la alerta de la receta y el semáforo.
export function aspectosDeControl(receta: Receta): AspectoControl[] {
  const generico = seguridadDePuerta(receta);
  const ficha = lineasDeLaFicha(receta);
  const out: AspectoControl[] = [];

  const empujar = (nivel: AspectoControl['nivel'], crudo: string): void => {
    const texto = crudo.trim();
    if (!texto) return;
    for (const a of out) {
      if (a.nivel !== nivel) continue;
      const previo = normaAspecto(a.texto);
      const nuevo = normaAspecto(texto);
      if (previo === nuevo || previo.includes(nuevo)) return;
      if (nuevo.includes(previo)) {
        a.texto = texto;
        return;
      }
    }
    out.push({ nivel, texto });
  };

  for (const texto of generico.ok) empujar('ok', texto);

  if (receta.cuidar?.conservacion) empujar('vigilar', `Conservación: ${receta.cuidar.conservacion}`);
  for (const texto of generico.warn) empujar('vigilar', texto);
  for (const texto of ficha.vigilar) empujar('vigilar', texto);

  for (const texto of generico.bad) empujar('descartar', texto);
  for (const texto of ficha.descartar) empujar('descartar', texto);

  return out;
}

export interface PanelControl {
  grupos: Array<{ nivel: AspectoControl['nivel']; aspectos: AspectoControl[] }>;
  precauciones: string[];
}

/**
 * Todo lo que la tarjeta de Control e inocuidad imprime, deduplicado entre sí.
 *
 * La tarjeta se imprime en un bloque por nivel —el título del grupo dice qué nivel es, así la etiqueta
 * deja de repetirse en cada viñeta— más las precauciones del comensal. Un nivel sin aspectos no se
 * imprime, así que no hay caja vacía.
 *
 * Las precauciones se filtran contra el semáforo y no al revés: `lineasDeLaFicha` reparte por verbo
 * («descarta», «tíralo») y una ficha que describe el moho sin imperativo cae en precauciones aunque el
 * piso de la puerta ya lo mandó botar. Imprimir los dos era la repetición que se volvió a colar por
 * otro lado. Si la ficha dice en más palabras lo que el piso dice en menos, el renglón del semáforo se
 * queda con el detalle de la ficha y la precaución desaparece; el nivel lo manda el piso, que es el
 * criterio con consecuencia sobre el frasco.
 */
export function panelDeControl(receta: Receta): PanelControl {
  const aspectos = aspectosDeControl(receta);
  const precauciones: string[] = [];
  for (const crudo of lineasDeLaFicha(receta).precauciones) {
    const texto = crudo.trim();
    const nuevo = normaAspecto(texto);
    if (!nuevo) continue;
    let dicho = false;
    for (const a of aspectos) {
      const previo = normaAspecto(a.texto);
      if (previo === nuevo || previo.includes(nuevo)) {
        dicho = true;
        break;
      }
      if (nuevo.includes(previo)) {
        a.texto = texto;
        dicho = true;
        break;
      }
    }
    if (!dicho) precauciones.push(texto);
  }
  return {
    grupos: (['ok', 'vigilar', 'descartar'] as const)
      .map((nivel) => ({ nivel, aspectos: aspectos.filter((a) => a.nivel === nivel) }))
      .filter((g) => g.aspectos.length > 0),
    precauciones,
  };
}


// El punto de color de la viñeta no puede ser el único que diga qué hacer: WCAG 1.4.1 y el nivel
// «descartar» es el único que puede costar un producto. Las palabras son cortas y las pone la regla,
// igual que los estados de lote, para que la ficha no invente su propia traducción del semáforo.
export const NIVEL_CONTROL: Record<AspectoControl['nivel'], string> = {
  ok: 'Normal',
  vigilar: 'Vigilar',
  descartar: 'Descartar',
};

export const ESTADOS_LOTE = {
  en_preparacion: { label: 'En preparación', cls: 'pill-amber' },
  completado: { label: 'Completado', cls: 'pill-sage' },
  descartado: { label: 'Descartado', cls: 'pill-danger' },
} as const;

export const ETIQUETAS_BITACORA = [
  'En su punto', 'Muy ácido', 'Suave', 'Crujiente',
  'Blando', 'Muy salado', 'Falto de sal', 'Con buen gas', 'Repetir',
] as const;

interface DiccionariosBusqueda {
  ingredientes: Record<string, Ingrediente>;
  tecnicas: Record<string, Tecnica>;
  tips: Record<string, Tip>;
}

export function normalizarBusqueda(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

// Una decimal, coma decimal y sin ceros colgando: 2,5 % de 1000 g es «25», no «25.000000000000004».
export function fmt(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : String(Math.round(valor * 10) / 10).replace(/\.0$/, '').replace('.', ',');
}

// Fecha local en YYYY-MM-DD para el campo «Lote / fecha» del registro de lotes.
export function fechaISO(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

function textoDeBusqueda(r: Receta, dicts: DiccionariosBusqueda): string {
  const ing = (r.ingredientes ?? []).map((i) => dicts.ingredientes[i.ref]?.titulo ?? '').join(' ');
  const tec = (r.tecnicas ?? []).map((id) => dicts.tecnicas[id]?.titulo ?? '').join(' ');
  const tip = (r.tips ?? []).map((id) => dicts.tips[id]?.titulo ?? '').join(' ');
  return `${r.titulo} ${r.subtitulo ?? ''} ${(r.objetivos ?? []).join(' ')} ${ing} ${tec} ${tip}`;
}

export function filtrarRecetas(
  recetas: Receta[],
  dicts: DiccionariosBusqueda,
  filtro: FiltroCatalogo,
): Receta[] {
  const q = normalizarBusqueda(filtro.q ?? '');
  return recetas.filter((r) => {
    if (filtro.puerta && filtro.puerta !== 'todas' && r.puerta !== filtro.puerta) return false;
    if (filtro.dificultad && filtro.dificultad !== 'todas' && r.dificultad !== filtro.dificultad) return false;
    if (filtro.evidencia && filtro.evidencia !== 'todas' && r.evidencia !== filtro.evidencia) return false;
    if (!q) return true;
    return normalizarBusqueda(textoDeBusqueda(r, dicts)).includes(q);
  });
}

const roundDecima = (valor: number): number => Math.round(valor * 10) / 10;

export function cantidadEscalada(
  entry: IngredienteRef,
  receta: Receta,
  escala: number,
  salPctOverride: number | null,
  dulzorFactor = 1,
): { cantidad: number; unidad: string } | { nota: string } {
  if (entry.cantidad == null) return { nota: entry.nota ?? 'Al gusto' };
  // La sal de una salmuera no escala lineal sobre la receta: depende del peso base y del
  // porcentaje vigente, que el usuario puede ajustar sin tocar la escala del lote.
  if (entry.ref === 'ing-sal' && receta.usaSalmuera && salPctOverride !== null) {
    const pct = salPctOverride ?? receta.salPct ?? 2.0;
    return { cantidad: (receta.basePesoG ?? 0) * escala * (pct / 100), unidad: entry.unidad ?? 'g' };
  }
  // El edulcorante declarado se mueve por gusto del comensal, sobre la cantidad de la ficha.
  if (entry.ref === receta.endulzante && dulzorFactor !== 1) {
    return { cantidad: roundDecima(entry.cantidad * escala * dulzorFactor), unidad: entry.unidad ?? 'g' };
  }
  return { cantidad: entry.cantidad * escala, unidad: entry.unidad ?? 'g' };
}

// Cuánto hay y a cuánto alcanza. La unidad sale del campo que la receta declaró (porcionG o
// porcionMl), nunca de leer `baseUnidad`: «1 litro» y «1,5 litros» son el mismo caso escrito de dos
// maneras. Sin porción numérica (ajo en dientes, microgreens en bandejas) `porciones` queda undefined
// y la ficha muestra la nota, no un número inventado. El espejo en el cliente es
// rendimientoCliente(), porque la capa interactiva no pasa por el bundler y no puede importar.
export function rendimiento(receta: Receta, escala = 1): Rendimiento {
  const cantidad = roundDecima((receta.basePesoG ?? 0) * escala);
  if (receta.sinDosis) return { cantidad, unidad: '', sinDosis: true };
  const porcion = receta.porcionG ?? receta.porcionMl;
  const unidad = receta.porcionG ? 'g' : receta.porcionMl ? 'ml' : '';
  const porciones = porcion && cantidad >= porcion ? Math.floor((receta.basePesoG ?? 0) * escala / porcion) : undefined;
  return { cantidad, unidad, porcion, porciones, sinDosis: false };
}

// La variante la declara solo la base; el viaje de vuelta se deriva. Así no existe la posibilidad de
// que chucrut diga «kimchi es mi variante» y kimchi calle, o que las dos se señalen entre sí.
export function variacionesDe(baseId: string, recetas: Receta[]): Variacion[] {
  return recetas.find((r) => r.id === baseId)?.variaciones ?? [];
}

export function baseDe(
  recetaId: string,
  recetas: Receta[],
): { baseId: string; variacion: Variacion } | undefined {
  for (const r of recetas) {
    const variacion = (r.variaciones ?? []).find((v) => v.recetaId === recetaId);
    if (variacion) return { baseId: r.id, variacion };
  }
  return undefined;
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
  disponibles: Array<{
    slug: string;
    nombre: string;
    precio?: number;
    presentacion?: string | null;
  }>,
): Array<{ slug: string; etiqueta: string; nombre: string; precio: number; presentacion: string | null }> {
  const porSlug = new Map(disponibles.map((p) => [p.slug, p]));
  return (receta.productos ?? [])
    .filter((p) => porSlug.has(p.slug))
    .map((p) => {
      const dato = porSlug.get(p.slug)!;
      return {
        slug: p.slug,
        etiqueta: p.etiqueta,
        nombre: dato.nombre,
        precio: Number(dato.precio) || 0,
        presentacion: dato.presentacion ?? null,
      };
    });
}

export interface InsumoDelLote {
  titulo: string;
  /** Producto de la tienda que lo provee. `undefined` = hay que traerlo de casa. */
  producto?: { slug: string; nombre: string; precio: number; presentacion?: string | null };
}

// Palabra que se puede buscar en el nombre de un producto: sin acentos, en minúscula y sin los
// determinantes que nombran la cantidad o el estado, no la cosa («1 cdta de», «fresco», «seca»).
const FALSA_SENAL = /^(?:el|la|los|las|un|una|de|del|al|y|o|con|sin|para|por|fresco|fresca|seco|seca|secos|entero|entera|molido|molida|en|a|sobre|porciones?)$/;

function senasDeInsumo(titulo: string): string[] {
  return normalizarBusqueda(titulo)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((p) => p.length >= 4 && !FALSA_SENAL.test(p));
}

// La lista de mercado del lote sale de los ingredientes de la receta, no de los productos que alguien
// alcanzó a declarar en `receta.productos` (solo seis de las veintiséis lo hacen): así la tarjeta
// «Consigue los insumos» viene llena por defecto y no depende de crear un lote.
//
// Un producto provee un insumo solo si la cosa es lo que el producto ES, no algo que menciona: se
// compara contra el cabezal del nombre, lo que va antes del primer conector (de/del/con/y/e/para).
// «Huevos de gallina feliz» vende huevos; «Jabón de miel y avena» vende jabón. Buscar también en los
// tags —como hacía esta función— devolvía relaciones inventadas contra el catálogo real de la granja:
// «Agua» con «Bálsamo de cera de abeja» por el tag `sin-agua`, «Soya seca» con «Vela de cera de soya»,
// «Bandeja con sustrato» con «Seta ostra fresca» por `sustrato-de-paja`. Prometer una existencia que
// el catálogo no tiene es peor que decir que hay que traer el insumo de casa.
function cabezalDeNombre(nombre: string): string {
  return normalizarBusqueda(nombre).split(/\s(?:de|del|con|y|e|para)\s/)[0];
}

export function insumosDelLote(
  receta: Receta,
  ingredientes: Record<string, { titulo?: string }>,
  disponibles: Array<{
    slug: string;
    nombre: string;
    precio?: number;
    presentacion?: string | null;
  }>,
): InsumoDelLote[] {
  const agujas = disponibles.map((p) => ({ p, texto: cabezalDeNombre(p.nombre) }));
  return (receta.ingredientes ?? [])
    .map((e) => {
      const titulo = ingredientes[e.ref]?.titulo ?? e.ref;
      const senas = senasDeInsumo(titulo);
      // La `s` final opcional cubre el plural regular («Huevo» encuentra a «Huevos de gallina feliz»);
      // las formas en -es («sal»/«sales») quedan fuera a propósito: adivinar raíces es otra fuente de
      // falsos positivos y acá el costo de acertar de más es prometer un producto que no existe.
      const hito = senas.length
        ? agujas.find(({ texto }) => senas.some((s) => new RegExp(`\\b${s}s?\\b`).test(texto)))
        : undefined;
      // El precio y la presentación viajan con el renglón: saber qué cuesta la sal y en qué viene es lo
      // que permite calibrar la mezcla (subir o bajar el porcentaje también es una decisión de costo).
      // Es el precio del producto entero, no el de la cantidad del lote: la suma de renglones no sería
      // el costo de la receta y por eso no se imprime.
      return hito
        ? {
            titulo,
            producto: {
              slug: hito.p.slug,
              nombre: hito.p.nombre,
              precio: Number(hito.p.precio) || 0,
              presentacion: hito.p.presentacion ?? null,
            },
          }
        : { titulo };
    })
    .filter((x, i, todos) => todos.findIndex((y) => y.titulo === x.titulo) === i);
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

// Lo que la capa cliente (src/client/alimento-app.js) lee del <script id="alimento-data">: catálogo compacto, puertas (colores
// del banner y los lotes) y estados de lote (etiquetas del modal). Los presets de sal viajan acá porque el
// modal los genera con innerHTML y la lista es decisión de la regla, no del JS. Las etiquetas de bitácora y el
// semáforo no van acá porque la ficha los pinta en el HTML; si el cliente deja de necesitar una
// clave, se quita del embed en vez de arrastrarla.
export function datosCliente(recetas: Receta[]): Record<string, unknown> {
  return {
    puertas: PUERTAS,
    estadosLote: ESTADOS_LOTE,
    rangoSal: RANGO_SAL,
    presetsDulzor: PRESETS_DULZOR,
    // Las etiquetas viajan resueltas: cómo se llama cada factor lo decide `etiquetaDulzor` acá y el
    // cliente solo lo lee, en vez de repetir la regla en dos lenguajes.
    etiquetasDulzor: Object.fromEntries(PRESETS_DULZOR.map((f) => [f, etiquetaDulzor(f)])),
    catalogo: catalogoCompacto(recetas),
  };
}
