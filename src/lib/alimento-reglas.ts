import type {
  FiltroCatalogo,
  Ingrediente,
  IngredienteRef,
  Receta,
  RecetaCompacta,
  Tip,
  Tecnica,
} from '../data/alimento/tipos.ts';

export const PUERTAS = [
  { id: 'todas', nombre: 'Todas', color: '#3F5E4D' },
  { id: 'cultivar', nombre: 'Cultivar', color: '#3F5E4D' },
  { id: 'activar', nombre: 'Activar y combinar', color: '#3E5C76' },
  { id: 'extraer', nombre: 'Extraer', color: '#8A5A22' },
  { id: 'conservar', nombre: 'Conservar', color: '#5D6660' },
] as const;

export const SEGURIDAD_POR_PUERTA: Record<string, { ok: string[]; warn: string[]; bad: string[] }> = {
  cultivar: {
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

export function cantidadEscalada(
  entry: IngredienteRef,
  receta: Receta,
  escala: number,
  salPctOverride: number | null,
): { cantidad: number; unidad: string } | { nota: string } {
  if (entry.cantidad == null) return { nota: entry.nota ?? 'Al gusto' };
  // La sal de una salmuera no escala lineal sobre la receta: depende del peso base y del
  // porcentaje vigente, que el usuario puede ajustar sin tocar la escala del lote.
  if (entry.ref === 'ing-sal' && receta.usaSalmuera && salPctOverride !== null) {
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
// del banner y los lotes) y estados de lote (etiquetas del modal). Las etiquetas de bitácora y el
// semáforo no van acá porque la ficha los pinta en el HTML; si el cliente deja de necesitar una
// clave, se quita del embed en vez de arrastrarla.
export function datosCliente(recetas: Receta[]): Record<string, unknown> {
  return {
    puertas: PUERTAS,
    estadosLote: ESTADOS_LOTE,
    catalogo: catalogoCompacto(recetas),
  };
}
