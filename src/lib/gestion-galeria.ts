import type { MediaItem } from './media.ts';

export type AmbitoGaleria =
  | 'alojamiento'
  | 'tierras'
  | 'experiencia'
  | 'paquete'
  | 'anfitrion';

export type CategoriaGaleriaSlug =
  | 'aerea'
  | 'alojamiento'
  | 'entorno'
  | 'zonas_comunes'
  | 'gente_experiencia'
  | 'predio'
  | 'agua_cultivos'
  | 'planos'
  | 'escenario'
  | 'actividad'
  | 'saberes'
  | 'mesa'
  | 'anfitriones'
  | 'itinerario'
  | 'experiencias'
  | 'retrato'
  | 'oficio'
  | 'encuentros'
  | 'otros';

export interface CategoriaGaleriaMeta {
  slug: CategoriaGaleriaSlug;
  titulo: string;
  subtitulo: string;
  etiquetaDefault: string;
}

interface ReglaCategoria {
  slug: CategoriaGaleriaSlug;
  patterns: readonly RegExp[];
}

interface PerfilGaleria {
  categorias: readonly CategoriaGaleriaMeta[];
  reglas: readonly ReglaCategoria[];
  tituloFallback: string;
  etiquetaPrincipalDefault: string;
  categoriaPrincipalSlug: CategoriaGaleriaSlug;
}

export interface FotoGaleriaCategorizada {
  index: number;
  url: string;
  alt: string;
  etiqueta: string;
  descripcion: string;
  categoria: CategoriaGaleriaSlug;
  categoriaTitulo: string;
  esPrincipal: boolean;
}

export interface CategoriaGaleriaResumen {
  slug: CategoriaGaleriaSlug;
  titulo: string;
  subtitulo: string;
  count: number;
  coverUrl: string;
  coverAlt: string;
  etiquetas: string[];
  fotos: FotoGaleriaCategorizada[];
}

export interface GaleriaCategorizadaResult {
  fotos: FotoGaleriaCategorizada[];
  categorias: CategoriaGaleriaResumen[];
}

export const CATEGORIAS_GALERIA: readonly CategoriaGaleriaMeta[] = [
  {
    slug: 'aerea',
    titulo: 'Vista aérea y llegada',
    subtitulo: 'Emplazamiento en la montaña, paisaje general y llegada al predio.',
    etiquetaDefault: 'Aérea',
  },
  {
    slug: 'alojamiento',
    titulo: 'Alojamiento',
    subtitulo: 'Exterior, interior, descanso, baño y detalles propios de tu unidad.',
    etiquetaDefault: 'Alojamiento',
  },
  {
    slug: 'entorno',
    titulo: 'Entorno natural',
    subtitulo: 'Bosque de niebla, quebradas, senderos y paisajes del lugar.',
    etiquetaDefault: 'Entorno',
  },
  {
    slug: 'zonas_comunes',
    titulo: 'Zonas comunes y mesa',
    subtitulo: 'Fogatero, comedor rural, zonas de descanso y espacios compartidos.',
    etiquetaDefault: 'Zonas comunes',
  },
  {
    slug: 'gente_experiencia',
    titulo: 'Gente y experiencias',
    subtitulo: 'Anfitriones en territorio, cocina local y actividades en la zona.',
    etiquetaDefault: 'Experiencias',
  },
  {
    slug: 'otros',
    titulo: 'Más detalles',
    subtitulo: 'Otras fotografías verificadas registradas en la ficha.',
    etiquetaDefault: 'Galería',
  },
] as const;

const PERFIL_POR_AMBITO: Record<AmbitoGaleria, PerfilGaleria> = {
  alojamiento: {
    categorias: CATEGORIAS_GALERIA,
    tituloFallback: 'Alojamiento',
    etiquetaPrincipalDefault: 'Aérea',
    categoriaPrincipalSlug: 'aerea',
    reglas: [
      {
        slug: 'aerea',
        patterns: [
          /\baere[ao]\b/,
          /\bpanoramic[ao]\b/,
          /\bdron[e]?\b/,
          /\bportada\b/,
          /\bhero\b/,
          /\bvista general\b/,
          /\bllegada\b/,
        ],
      },
      {
        slug: 'alojamiento',
        patterns: [
          /\bdomo exterior\b/,
          /\bdomo interior\b/,
          /\balojamiento\b/,
          /\bdomo\b/,
          /\bcaban[a]?\b/,
          /\bhabitaci[o]?n\b/,
          /\bdormitorio\b/,
          /\bcuarto\b/,
          /\bcama\b/,
          /\bbano\b/,
          /\bducha\b/,
          /\bterraza\b/,
          /\bdeck\b/,
          /\bcenital\b/,
          /\bexterior\b/,
          /\binterior\b/,
          /\bjacuzzi\b/,
        ],
      },
      {
        slug: 'entorno',
        patterns: [
          /\bentorno\b/,
          /\bnaturaleza\b/,
          /\bbosque\b/,
          /\bcascada\b/,
          /\bquebrada\b/,
          /\bsendero\b/,
          /\brio\b/,
          /\bmontana\b/,
          /\bniebla\b/,
          /\bmirador\b/,
          /\bcafetal\b/,
          /\baves\b/,
        ],
      },
      {
        slug: 'zonas_comunes',
        patterns: [
          /\bzonas? comun(?:es)?\b/,
          /\bfogatero\b/,
          /\bfogata\b/,
          /\bcocina\b/,
          /\bmesa\b/,
          /\bcomedor\b/,
          /\brestaurante\b/,
          /\bhamaca\b/,
          /\bsala\b/,
          /\bpiscina\b/,
          /\bareas? social/,
        ],
      },
      {
        slug: 'gente_experiencia',
        patterns: [
          /\bgente real\b/,
          /\bgente\b/,
          /\banfitri[o]?n(?:a|es)?\b/,
          /\bguia\b/,
          /\bexperiencia\b/,
          /\bactividad(?:es)?\b/,
          /\btaller\b/,
          /\bcosecha\b/,
          /\bavistamiento\b/,
        ],
      },
    ],
  },
  tierras: {
    tituloFallback: 'Propiedad rural',
    etiquetaPrincipalDefault: 'Aérea',
    categoriaPrincipalSlug: 'aerea',
    categorias: [
      {
        slug: 'aerea',
        titulo: 'Vista aérea y linderos',
        subtitulo: 'Topografía general, linderos, relieve y contexto veredal del predio.',
        etiquetaDefault: 'Aérea',
      },
      {
        slug: 'predio',
        titulo: 'Construcciones y casa',
        subtitulo: 'Casa principal, beneficiadero, cabañas, interiores e infraestructura existente.',
        etiquetaDefault: 'Casa y predio',
      },
      {
        slug: 'agua_cultivos',
        titulo: 'Agua, suelo y cultivos',
        subtitulo: 'Nacederos, quebradas, cafetales, cultivos productivos y coberturas vegetales.',
        etiquetaDefault: 'Agua y cultivo',
      },
      {
        slug: 'entorno',
        titulo: 'Vías, acceso y entorno',
        subtitulo: 'Camino de llegada, servidumbres, vecindario y vistas desde la finca.',
        etiquetaDefault: 'Acceso y entorno',
      },
      {
        slug: 'planos',
        titulo: 'Planos y levantamiento',
        subtitulo: 'Planos de ubicación, esquemas de aprovechamiento y soportes gráficos.',
        etiquetaDefault: 'Planos',
      },
      {
        slug: 'otros',
        titulo: 'Más detalles del predio',
        subtitulo: 'Otras fotografías verificadas de la propiedad.',
        etiquetaDefault: 'Galería',
      },
    ],
    reglas: [
      {
        slug: 'planos',
        patterns: [/\bplanos?\b/, /\bmapa\b/, /\bcroquis\b/, /\blevantamiento\b/, /\bcatastr/, /\bpoligono\b/],
      },
      {
        slug: 'aerea',
        patterns: [
          /\baere[ao]\b/,
          /\bpanoramic[ao]\b/,
          /\bdron[e]?\b/,
          /\blinder[oa]?s?\b/,
          /\blote\b/,
          /\bterreno\b/,
          /\btopograf/,
          /\brelieve\b/,
          /\bvalle\b/,
          /\bportada\b/,
          /\bhero\b/,
        ],
      },
      {
        slug: 'predio',
        patterns: [
          /\bcasa\b/,
          /\bcabana\b/,
          /\bconstrucci[o]?n/,
          /\bfachada\b/,
          /\binterior\b/,
          /\bexterior\b/,
          /\bhabitaci[o]?n/,
          /\bcuarto\b/,
          /\bbano\b/,
          /\bcocina\b/,
          /\bbodega\b/,
          /\bkiosko\b/,
          /\bterraza\b/,
          /\bbeneficiadero\b/,
          /\bpredio\b/,
        ],
      },
      {
        slug: 'agua_cultivos',
        patterns: [
          /\bagua\b/,
          /\bquebrada\b/,
          /\bnacedero\b/,
          /\bnacimiento\b/,
          /\brio\b/,
          /\blago\b/,
          /\breservorio\b/,
          /\bcafetal\b/,
          /\bcafe\b/,
          /\bcultivo\b/,
          /\bpotrero\b/,
          /\bbosque\b/,
          /\bguadua\b/,
          /\bsuelo\b/,
          /\bsiembra\b/,
          /\bhuerta\b/,
        ],
      },
      {
        slug: 'entorno',
        patterns: [
          /\bvia\b/,
          /\bacceso\b/,
          /\bcarretera\b/,
          /\bcamino\b/,
          /\bentrada\b/,
          /\bporton\b/,
          /\bentorno\b/,
          /\bpaisaje\b/,
          /\bmirador\b/,
          /\bmontana\b/,
          /\bvereda\b/,
        ],
      },
    ],
  },
  experiencia: {
    tituloFallback: 'Experiencia en territorio',
    etiquetaPrincipalDefault: 'Territorio',
    categoriaPrincipalSlug: 'escenario',
    categorias: [
      {
        slug: 'escenario',
        titulo: 'Territorio y ruta',
        subtitulo: 'Senderos, bosque de niebla, miradores y puntos emblemáticos del recorrido.',
        etiquetaDefault: 'Territorio',
      },
      {
        slug: 'actividad',
        titulo: 'Vivencia y recorrido',
        subtitulo: 'Momentos en movimiento, paradas sensoriales y dinámica de la ruta.',
        etiquetaDefault: 'Vivencia',
      },
      {
        slug: 'saberes',
        titulo: 'Taller y saberes locales',
        subtitulo: 'Oficios campesinos, botánica, café de especialidad e historias del lugar.',
        etiquetaDefault: 'Saberes',
      },
      {
        slug: 'mesa',
        titulo: 'Mesa e hidratación',
        subtitulo: 'Gastronomía de montaña, preparaciones locales e infusiones del viaje.',
        etiquetaDefault: 'Mesa local',
      },
      {
        slug: 'anfitriones',
        titulo: 'Guías y grupo',
        subtitulo: 'Anfitriones que te acompañan y vivencias compartidas en el camino.',
        etiquetaDefault: 'Anfitrión',
      },
      {
        slug: 'otros',
        titulo: 'Más momentos',
        subtitulo: 'Postales adicionales de esta experiencia.',
        etiquetaDefault: 'Galería',
      },
    ],
    reglas: [
      {
        slug: 'escenario',
        patterns: [
          /\baere[ao]\b/,
          /\bpanoramic[ao]\b/,
          /\bescenario\b/,
          /\bterritorio\b/,
          /\bpaisaje\b/,
          /\bbosque\b/,
          /\bniebla\b/,
          /\bmontana\b/,
          /\bmirador\b/,
          /\bcascada\b/,
          /\bquebrada\b/,
          /\brio\b/,
          /\bsendero\b/,
          /\bruta\b/,
          /\bportada\b/,
          /\bhero\b/,
        ],
      },
      {
        slug: 'saberes',
        patterns: [
          /\bsaber(?:es)?\b/,
          /\btaller\b/,
          /\bmedicin/,
          /\bjardin\b/,
          /\bhuerta\b/,
          /\bplanta/,
          /\bcafe\b/,
          /\bcataci[o]?n\b/,
          /\bcosecha\b/,
          /\boficio\b/,
          /\britual\b/,
          /\bherbolaria\b/,
        ],
      },
      {
        slug: 'mesa',
        patterns: [
          /\bmesa\b/,
          /\balmuerzo\b/,
          /\bdesayuno\b/,
          /\brefrigerio\b/,
          /\bcomida\b/,
          /\bcocina\b/,
          /\bfogon\b/,
          /\binfusi[o]?n\b/,
          /\bdegustaci[o]?n\b/,
        ],
      },
      {
        slug: 'anfitriones',
        patterns: [/\banfitri[o]?n(?:a|es)?\b/, /\bguia\b/, /\bmaestr[oa]\b/, /\bfamilia\b/, /\bequipo\b/],
      },
      {
        slug: 'actividad',
        patterns: [
          /\bactividad\b/,
          /\bvivencia\b/,
          /\brecorrido\b/,
          /\bcaminata\b/,
          /\bavistamiento\b/,
          /\baventura\b/,
          /\bgrupo\b/,
          /\bexploraci[o]?n\b/,
        ],
      },
    ],
  },
  paquete: {
    tituloFallback: 'Programa multi-día',
    etiquetaPrincipalDefault: 'Ruta',
    categoriaPrincipalSlug: 'itinerario',
    categorias: [
      {
        slug: 'itinerario',
        titulo: 'Ruta del programa',
        subtitulo: 'Escenarios principales, traslados y paisaje a lo largo de la travesía.',
        etiquetaDefault: 'Itinerario',
      },
      {
        slug: 'experiencias',
        titulo: 'Experiencias incluidas',
        subtitulo: 'Actividades guiadas, talleres y recorridos integrados en el paquete.',
        etiquetaDefault: 'Experiencias',
      },
      {
        slug: 'alojamiento',
        titulo: 'Estancia y descanso',
        subtitulo: 'Espacios donde duermes y descansas entre jornada y jornada.',
        etiquetaDefault: 'Estancia',
      },
      {
        slug: 'mesa',
        titulo: 'Alimentación y fogón',
        subtitulo: 'Desayunos, almuerzos rurales y espacios para compartir la mesa.',
        etiquetaDefault: 'Mesa',
      },
      {
        slug: 'otros',
        titulo: 'Más detalles',
        subtitulo: 'Otras imágenes del programa.',
        etiquetaDefault: 'Galería',
      },
    ],
    reglas: [
      {
        slug: 'itinerario',
        patterns: [
          /\bitinerario\b/,
          /\bruta\b/,
          /\bpanoramic[ao]\b/,
          /\baere[ao]\b/,
          /\bmontana\b/,
          /\bsendero\b/,
          /\bportada\b/,
          /\bhero\b/,
        ],
      },
      {
        slug: 'alojamiento',
        patterns: [/\balojamiento\b/, /\bestancia\b/, /\bdomo\b/, /\bcabana\b/, /\bhabitaci[o]?n\b/, /\bdescanso\b/, /\bglamping\b/],
      },
      {
        slug: 'mesa',
        patterns: [/\bmesa\b/, /\bdesayuno\b/, /\balmuerzo\b/, /\bcena\b/, /\bcomida\b/, /\bcocina\b/, /\bfogatero\b/],
      },
      {
        slug: 'experiencias',
        patterns: [/\bexperiencia\b/, /\btaller\b/, /\bcosecha\b/, /\bavistamiento\b/, /\bcaminata\b/, /\bactividad\b/],
      },
    ],
  },
  anfitrion: {
    tituloFallback: 'Anfitrión en territorio',
    etiquetaPrincipalDefault: 'En territorio',
    categoriaPrincipalSlug: 'retrato',
    categorias: [
      {
        slug: 'retrato',
        titulo: 'Anfitrión en territorio',
        subtitulo: 'Quién te recibe, su familia y el rostro cotidiano de la hospitalidad.',
        etiquetaDefault: 'En territorio',
      },
      {
        slug: 'oficio',
        titulo: 'Saberes, finca y oficio',
        subtitulo: 'Su trabajo diario en cultivo, botánica, cocina tradicional o conservación.',
        etiquetaDefault: 'Oficio y saber',
      },
      {
        slug: 'entorno',
        titulo: 'Bosque, agua y vereda',
        subtitulo: 'El territorio que cuida y recorre junto a cada visitante.',
        etiquetaDefault: 'Territorio',
      },
      {
        slug: 'encuentros',
        titulo: 'Grupos y vivencias',
        subtitulo: 'Encuentros reales con visitantes compartiendo ruta, conversación y mesa.',
        etiquetaDefault: 'Encuentros',
      },
      {
        slug: 'otros',
        titulo: 'Más fotografías',
        subtitulo: 'Otras postales en su territorio.',
        etiquetaDefault: 'Galería',
      },
    ],
    reglas: [
      {
        slug: 'retrato',
        patterns: [/\bretrato\b/, /\bperfil\b/, /\banfitri[o]?n(?:a|es)?\b/, /\bequipo\b/, /\bfamilia\b/, /\bportada\b/, /\bhero\b/],
      },
      {
        slug: 'oficio',
        patterns: [/\boficio\b/, /\bsaber(?:es)?\b/, /\bfinca\b/, /\bcafe\b/, /\btaller\b/, /\bhuerta\b/, /\bplanta/, /\bmedicin/, /\bcosecha\b/],
      },
      {
        slug: 'encuentros',
        patterns: [/\bencuentro\b/, /\bgrupo\b/, /\bvisitante\b/, /\bexperiencia\b/, /\bcompartir\b/, /\bmesa\b/],
      },
      {
        slug: 'entorno',
        patterns: [/\bbosque\b/, /\bmontana\b/, /\bsendero\b/, /\bquebrada\b/, /\bcascada\b/, /\bentorno\b/, /\bpaisaje\b/, /\bvereda\b/],
      },
    ],
  },
};

function foldText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function normalizarClaveUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  try {
    const parsed = new URL(clean, 'https://local.invalid');
    if (parsed.pathname.startsWith('/uploads/')) {
      return parsed.pathname.toLowerCase();
    }
    const prefix = parsed.hostname === 'local.invalid' ? '' : parsed.origin;
    return `${prefix}${parsed.pathname}`.toLowerCase();
  } catch {
    return clean.split('?')[0].split('#')[0].toLowerCase();
  }
}

function limpiarEtiquetaDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (/^a[eé]rea\s*\/\s*hero$/i.test(trimmed) || /^hero$/i.test(trimmed)) {
    return 'Aérea';
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function parsearCaptionGaleria(rawCaption?: string | null): {
  etiquetaExplicita: string | null;
  descripcion: string;
} {
  const text = (rawCaption || '').trim();
  if (!text) return { etiquetaExplicita: null, descripcion: '' };

  const bracketMatch = /^\[([^\]]{2,36})\]\s*(.*)$/.exec(text);
  if (bracketMatch) {
    return {
      etiquetaExplicita: limpiarEtiquetaDisplay(bracketMatch[1]),
      descripcion: bracketMatch[2].trim(),
    };
  }

  const colonMatch = /^([^:]{2,36}):\s+(.+)$/.exec(text);
  if (colonMatch && !/^https?$/i.test(colonMatch[1].trim())) {
    return {
      etiquetaExplicita: limpiarEtiquetaDisplay(colonMatch[1]),
      descripcion: colonMatch[2].trim(),
    };
  }

  return { etiquetaExplicita: null, descripcion: text };
}

function clasificarPorTexto(text: string, reglas: readonly ReglaCategoria[]): CategoriaGaleriaSlug | null {
  const folded = foldText(text);
  if (!folded) return null;
  for (const regla of reglas) {
    if (regla.patterns.some((re) => re.test(folded))) {
      return regla.slug;
    }
  }
  return null;
}

/**
 * Extrae elementos audiovisuales no fotográficos de un listado `MediaItem[]` para
 * delegar su renderizado exclusivamente en `MediaGallery.astro`.
 */
export function extraerMediosNoImagen(media?: MediaItem[] | null): MediaItem[] {
  const vistos = new Set<string>();
  const out: MediaItem[] = [];
  for (const item of media || []) {
    if (!item || !item.url || !item.kind || item.kind === 'imagen') continue;
    const clave = normalizarClaveUrl(item.url);
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);
    out.push(item);
  }
  return out;
}

/**
 * Construye la galería deduplicada y categorizada al estilo Photo Tour (Airbnb / GlampingHub)
 * combinando portada (`imagen_principal`) y galería. Prioriza etiquetas explícitas en `caption`
 * sobre heurísticas de `alt` y nombre de archivo, adaptado a cada dominio del ecosistema.
 */
export function construirGaleriaCategorizada(input: {
  ambito?: AmbitoGaleria;
  titulo?: string | null;
  imagen_principal?: MediaItem | null;
  galeria?: MediaItem[] | null;
}): GaleriaCategorizadaResult {
  const ambito: AmbitoGaleria = input.ambito || 'alojamiento';
  const perfil = PERFIL_POR_AMBITO[ambito];
  const metaPorSlug = new Map<CategoriaGaleriaSlug, CategoriaGaleriaMeta>(
    perfil.categorias.map((c) => [c.slug, c]),
  );

  const titulo = (input.titulo || perfil.tituloFallback).trim();
  const candidatos: Array<{ item: MediaItem; esPrincipal: boolean }> = [];

  if (input.imagen_principal && input.imagen_principal.url) {
    candidatos.push({ item: input.imagen_principal, esPrincipal: true });
  }
  for (const item of input.galeria || []) {
    if (item && item.url) {
      candidatos.push({ item, esPrincipal: false });
    }
  }

  const dedup = new Map<string, { item: MediaItem; esPrincipal: boolean }>();
  for (const cand of candidatos) {
    if (cand.item.kind && cand.item.kind !== 'imagen') continue;
    const key = normalizarClaveUrl(cand.item.url);
    if (!key) continue;
    const existing = dedup.get(key);
    if (!existing) {
      dedup.set(key, { item: { ...cand.item }, esPrincipal: cand.esPrincipal });
    } else {
      existing.esPrincipal = existing.esPrincipal || cand.esPrincipal;
      if (!existing.item.caption && cand.item.caption) existing.item.caption = cand.item.caption;
      if (!existing.item.alt && cand.item.alt) existing.item.alt = cand.item.alt;
    }
  }

  const fotos: FotoGaleriaCategorizada[] = [];
  let idx = 0;

  for (const { item, esPrincipal } of dedup.values()) {
    const parsed = parsearCaptionGaleria(item.caption);
    const filenameHint = item.url.split('/').pop()?.replace(/[_-]+/g, ' ') || '';

    const catExplicita = parsed.etiquetaExplicita
      ? clasificarPorTexto(parsed.etiquetaExplicita, perfil.reglas)
      : null;
    const catInferida =
      catExplicita ||
      clasificarPorTexto(`${parsed.descripcion} ${item.alt || ''} ${filenameHint}`, perfil.reglas) ||
      (esPrincipal ? perfil.categoriaPrincipalSlug : 'otros');

    const meta = metaPorSlug.get(catInferida) || perfil.categorias[perfil.categorias.length - 1];
    const etiqueta =
      parsed.etiquetaExplicita ||
      (esPrincipal && meta.slug === perfil.categoriaPrincipalSlug
        ? perfil.etiquetaPrincipalDefault
        : meta.etiquetaDefault);
    const descripcion = parsed.descripcion || (item.alt || '').trim() || `${titulo} · ${etiqueta}`;
    const alt = (item.alt || '').trim() || `${titulo} — ${descripcion}`;

    fotos.push({
      index: idx,
      url: item.url,
      alt,
      etiqueta,
      descripcion,
      categoria: meta.slug,
      categoriaTitulo: meta.titulo,
      esPrincipal,
    });
    idx += 1;
  }

  const categorias: CategoriaGaleriaResumen[] = [];
  for (const meta of perfil.categorias) {
    const fotosCat = fotos.filter((f) => f.categoria === meta.slug);
    if (fotosCat.length === 0) continue;
    const etiquetas = Array.from(new Set(fotosCat.map((f) => f.etiqueta)));
    categorias.push({
      slug: meta.slug,
      titulo: meta.titulo,
      subtitulo: meta.subtitulo,
      count: fotosCat.length,
      coverUrl: fotosCat[0].url,
      coverAlt: fotosCat[0].alt,
      etiquetas,
      fotos: fotosCat,
    });
  }

  return { fotos, categorias };
}
