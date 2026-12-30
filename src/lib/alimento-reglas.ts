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
      'Aroma limpio, color vivo y textura firme según la preparación',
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
    ok: [
      'Sólidos completamente sumergidos bajo el medio de conservación',
      'Aroma limpio, ácido o especiado según la receta',
    ],
    warn: [
      'Descenso del nivel de líquido: rellenar con medio fresco para cubrir',
      'Temperatura ambiente alta (>26 °C): vigilar antes o refrigerar',
    ],
    bad: [
      'Moho peludo de cualquier color sobre la superficie',
      'Olor fétido, viscosidad anormal o tapa abombada con mal olor',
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
      'Burbujas suaves o color uniforme',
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
    ok: [
      'Aroma limpio del cultivo que declara la ficha, nunca a podrido',
      'La textura y el color que describe la ficha aparecen dentro de su plazo',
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
// es el respaldo porque es el que cubre el riesgo que comparten las cuatro puertas (moho, olor, tapa).
// Una `cultivar` sin `cultivo` declarado cae en brotes, que es lo que decía antes de existir el campo;
// `tests/alimento-inocuidad.test.mjs` exige que las doce actuales lo declinen.
export function seguridadDePuerta(receta: Pick<Receta, 'puerta' | 'cultivo'>): { ok: string[]; warn: string[]; bad: string[] } {
  if (receta.puerta === 'cultivar') return SEGURIDAD_CULTIVO[receta.cultivo ?? 'brotes'];
  return SEGURIDAD_POR_PUERTA[receta.puerta] ?? SEGURIDAD_POR_PUERTA.conservar;
}

// Porcentajes de sal que el usuario puede elegir sin escribirlos. La temperatura de la calculadora
// recomienda uno de estos, pero la decisión final se toca acá y solo acá: la ficha ya no pinta botones
// de sal y el modal los genera desde el embed.
export const PRESETS_SAL = [2, 2.2, 2.5];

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

// Control e inocuidad salía de tres listas cruzadas impresas en tres cajas, y el mismo hecho se leía
// dos veces: chucrut tiene «Contiene bastante sodio.» en cuidar.senalesAlerta y repetido en
// inocuidad[0]. Esta función es la única dueña de la tarjeta: ordena por nivel, deja el texto más
// específico cuando uno cubre al otro y convierte el «Cómo resolverlo» de la receta en nota de su
// aspecto, no en una viñeta más.
export function aspectosDeControl(receta: Receta): AspectoControl[] {
  const generico = seguridadDePuerta(receta);
  const out: AspectoControl[] = [];

  const empujar = (nivel: AspectoControl['nivel'], crudo: string): AspectoControl | undefined => {
    const corte = crudo.search(REGEX_RESOLVERLO);
    const texto = (corte < 0 ? crudo : crudo.slice(0, corte)).trim();
    const nota = corte < 0 ? undefined : crudo.slice(corte).replace(REGEX_RESOLVERLO, '').trim();
    if (!texto) return undefined;
    for (const a of out) {
      if (a.nivel !== nivel) continue;
      const previo = normaAspecto(a.texto);
      const nuevo = normaAspecto(texto);
      if (previo === nuevo || previo.includes(nuevo)) return a;
      if (nuevo.includes(previo)) {
        a.texto = texto;
        if (nota) a.nota = nota;
        return a;
      }
    }
    const aspecto: AspectoControl = { nivel, texto, nota };
    out.push(aspecto);
    return aspecto;
  };

  if (receta.cuidar?.senalesOk) empujar('ok', receta.cuidar.senalesOk);
  for (const texto of generico.ok) empujar('ok', texto);

  if (receta.cuidar?.conservacion) empujar('vigilar', `Conservación: ${receta.cuidar.conservacion}`);
  for (const texto of generico.warn) empujar('vigilar', texto);

  if (receta.cuidar?.senalesAlerta) empujar('descartar', receta.cuidar.senalesAlerta);
  for (const texto of receta.inocuidad ?? []) {
    if (REGEX_RESOLVERLO_INICIO.test(texto)) {
      // «Cómo resolverlo: …» solo: es la continuación del aspecto que lo antecede en la ficha.
      const ultimo = [...out].reverse().find((a) => a.nivel === 'descartar' && !a.nota);
      if (ultimo) ultimo.nota = texto.replace(REGEX_RESOLVERLO, '').trim();
      continue;
    }
    empujar('descartar', texto);
  }
  for (const texto of generico.bad) empujar('descartar', texto);

  return out;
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

// Una decimal, coma decimal y sin ceros colgando: 0.5\u00d7 de 1000 g es \u00ab500\u00bb, no \u00ab500.0000000000001\u00bb.
export function fmt(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : String(Math.round(valor * 10) / 10).replace(/\.0$/, '').replace('.', ',');
}

// Fecha local en YYYY-MM-DD para el campo \u00abLote / fecha\u00bb del registro de lotes.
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
  disponibles: Array<{ slug: string; nombre: string }>,
): Array<{ slug: string; etiqueta: string; nombre: string }> {
  const nombres = new Map(disponibles.map((p) => [p.slug, p.nombre]));
  return (receta.productos ?? [])
    .filter((p) => nombres.has(p.slug))
    .map((p) => ({ slug: p.slug, etiqueta: p.etiqueta, nombre: nombres.get(p.slug)! }));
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
    presetsSal: PRESETS_SAL,
    presetsDulzor: PRESETS_DULZOR,
    // Las etiquetas viajan resueltas: cómo se llama cada factor lo decide `etiquetaDulzor` acá y el
    // cliente solo lo lee, en vez de repetir la regla en dos lenguajes.
    etiquetasDulzor: Object.fromEntries(PRESETS_DULZOR.map((f) => [f, etiquetaDulzor(f)])),
    catalogo: catalogoCompacto(recetas),
  };
}
