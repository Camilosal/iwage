const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
const INTENTION_UID = 'api::intencion.intencion';
const APTITUDE_UID = 'api::activo-intencion.activo-intencion';
const MEASUREMENT_UID = 'api::activo-senal.activo-senal';
const RULE_UID = 'api::activo-regla.activo-regla';
const VERIFICATION_MAX_AGE_YEARS = 1;

type PublicSignal = {
  slug: string;
  nombre: string;
  valor: string;
  unidad: string | null;
  medida_en: string;
  evidencia_url: string;
};

type PublicIntention = {
  slug: string;
  nombre: string;
  aptitud: number;
  es_principal: boolean;
  es_secundaria: boolean;
};

type PublicPropertyDiscovery = {
  slug: string;
  es_demo: boolean;
  intenciones: PublicIntention[];
  senales_certificadas: PublicSignal[];
};

function fechaLimiteVerificacion(): Date {
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - VERIFICATION_MAX_AGE_YEARS);
  return cutoff;
}

function esReciente(value: unknown, cutoff: Date): boolean {
  if (typeof value !== 'string' && !(value instanceof Date)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date >= cutoff;
}

function valorMedido(measurement: any): string | null {
  if (measurement?.valor_numero !== null && measurement?.valor_numero !== undefined) return String(measurement.valor_numero);
  if (measurement?.valor_booleano !== null && measurement?.valor_booleano !== undefined) return measurement.valor_booleano ? 'Sí' : 'No';
  const text = typeof measurement?.valor_texto === 'string' ? measurement.valor_texto.trim() : '';
  return text || null;
}

function evidenciaPublica(measurement: any): string | null {
  const externalUrl = typeof measurement?.evidencia_url === 'string' ? measurement.evidencia_url.trim() : '';
  if (externalUrl) {
    try {
      if (new URL(externalUrl).protocol === 'https:') return externalUrl;
    } catch {
      return null;
    }
  }

  const mediaUrl = typeof measurement?.evidencia?.url === 'string' ? measurement.evidencia.url.trim() : '';
  if (mediaUrl.startsWith('/uploads/')) return mediaUrl;
  try {
    if (mediaUrl && new URL(mediaUrl).protocol === 'https:') return mediaUrl;
  } catch {
    return null;
  }
  return null;
}

function serializarSenal(measurement: any, cutoff: Date): PublicSignal | null {
  const signal = measurement?.senal;
  if (!signal?.slug || !signal?.nombre || !esReciente(measurement?.medida_en, cutoff)) return null;
  const value = valorMedido(measurement);
  const evidence = evidenciaPublica(measurement);
  if (value === null || !evidence) return null;

  return {
    slug: signal.slug,
    nombre: signal.nombre,
    valor: value,
    unidad: signal.unidad || null,
    medida_en: new Date(measurement.medida_en).toISOString(),
    evidencia_url: evidence,
  };
}

function clavesSenales(intention: any): string[] {
  if (!Array.isArray(intention?.senales_clave)) return [];
  const values: string[] = intention.senales_clave.filter((slug: unknown): slug is string =>
    typeof slug === 'string' && /^[a-z0-9_-]{1,100}$/.test(slug),
  );
  return [...new Set<string>(values)];
}

/**
 * Return only public matches: active, published properties with a recent verified
 * aptitude (>= 2) and at least one recent certified key signal with evidence.
 * Internal notes, verifier identity, and unverified measurements never leave Strapi.
 */
async function obtenerCoincidenciasPublicas(strapi: any, filters: { intencionSlug?: string; propiedadSlug?: string }): Promise<PublicPropertyDiscovery[]> {
  const cutoff = fechaLimiteVerificacion();
  const aptitudeWhere: Record<string, any> = {
    estado_verificacion: 'verificada',
    aptitud: { $gte: 2 },
    verificada_en: { $gte: cutoff.toISOString() },
    intencion: { activa: true },
    propiedad_gestion: { publicado: true, estado: 'activa' },
  };
  if (filters.intencionSlug) aptitudeWhere.intencion.slug = filters.intencionSlug;
  if (filters.propiedadSlug) aptitudeWhere.propiedad_gestion.slug = filters.propiedadSlug;

  const aptitudes = await strapi.db.query(APTITUDE_UID).findMany({
    where: aptitudeWhere,
    populate: ['intencion', 'propiedad_gestion'],
    limit: 5000,
  });
  const elegibles = (aptitudes || []).filter((aptitude: any) =>
    aptitude?.intencion?.activa === true
    && aptitude?.propiedad_gestion?.publicado === true
    && aptitude?.propiedad_gestion?.estado === 'activa'
    && Number(aptitude?.aptitud) >= 2
    && esReciente(aptitude?.verificada_en, cutoff)
    && clavesSenales(aptitude.intencion).length > 0,
  );
  if (elegibles.length === 0) return [];

  const propertyIds = [...new Set(elegibles.map((item: any) => Number(item.propiedad_gestion.id)).filter(Number.isFinite))];
  const signalSlugs = [...new Set(elegibles.flatMap((item: any) => clavesSenales(item.intencion)))];
  if (propertyIds.length === 0 || signalSlugs.length === 0) return [];

  const measurements = await strapi.db.query(MEASUREMENT_UID).findMany({
    where: {
      estado: 'certificada',
      medida_en: { $gte: cutoff.toISOString() },
      propiedad_gestion: { id: { $in: propertyIds } },
      senal: { activa: true, slug: { $in: signalSlugs } },
    },
    populate: ['propiedad_gestion', 'senal', 'evidencia'],
    limit: 10000,
  });

  const signalsByProperty = new Map<number, Map<string, PublicSignal>>();
  for (const measurement of measurements || []) {
    const propertyId = Number(measurement?.propiedad_gestion?.id);
    const signal = serializarSenal(measurement, cutoff);
    if (!Number.isFinite(propertyId) || !signal) continue;
    const propertySignals = signalsByProperty.get(propertyId) || new Map<string, PublicSignal>();
    propertySignals.set(signal.slug, signal);
    signalsByProperty.set(propertyId, propertySignals);
  }

  const candidates = new Map<number, PublicPropertyDiscovery>();
  const celebracionCandidates = new Set<number>();
  for (const aptitude of elegibles) {
    const property = aptitude.propiedad_gestion;
    const propertyId = Number(property.id);
    const keySignals = new Set(clavesSenales(aptitude.intencion));
    const matchingSignals = [...(signalsByProperty.get(propertyId)?.values() || [])]
      .filter((signal) => keySignals.has(signal.slug));
    if (matchingSignals.length === 0) continue;

    const item: PublicPropertyDiscovery = candidates.get(propertyId) || {
      slug: property.slug,
      es_demo: property.es_demo === true || String(property.slug || '').startsWith('demo-'),
      intenciones: [],
      senales_certificadas: [],
    };
    const intention: PublicIntention = {
      slug: aptitude.intencion.slug,
      nombre: aptitude.intencion.nombre_huesped,
      aptitud: Number(aptitude.aptitud),
      es_principal: aptitude.es_principal === true,
      es_secundaria: aptitude.es_secundaria === true,
    };
    if (!item.intenciones.some((existing) => existing.slug === intention.slug)) item.intenciones.push(intention);
    const signalsBySlug = new Map(item.senales_certificadas.map((signal) => [signal.slug, signal]));
    for (const signal of matchingSignals) signalsBySlug.set(signal.slug, signal);
    item.senales_certificadas = [...signalsBySlug.values()];
    candidates.set(propertyId, item);
    if (intention.slug === 'celebrar') celebracionCandidates.add(propertyId);
  }

  if (candidates.size === 0) return [];
  if (celebracionCandidates.size > 0) {
    const deniedCelebrations = await strapi.db.query(RULE_UID).findMany({
      where: {
        tipo: 'eventos',
        permitido: false,
        activa: true,
        propiedad_gestion: { id: { $in: [...celebracionCandidates] } },
      },
      populate: ['propiedad_gestion'],
      limit: 5000,
    });
    const blockedIds = new Set<number>();
    for (const rule of deniedCelebrations || []) {
      const id = Number(rule?.propiedad_gestion?.id);
      if (Number.isFinite(id)) blockedIds.add(id);
    }
    for (const id of blockedIds) {
      const item = candidates.get(id);
      if (!item) continue;
      item.intenciones = item.intenciones.filter((intention) => intention.slug !== 'celebrar');
      const stillMatchedSignals = new Set(item.intenciones.flatMap((intention) => {
        const source = elegibles.find((aptitude: any) => Number(aptitude.propiedad_gestion.id) === id && aptitude.intencion.slug === intention.slug);
        return source ? clavesSenales(source.intencion) : [];
      }));
      item.senales_certificadas = item.senales_certificadas.filter((signal) => stillMatchedSignals.has(signal.slug));
      if (item.intenciones.length === 0) candidates.delete(id);
    }
  }

  return [...candidates.values()]
    .filter((item) => item.intenciones.length > 0)
    .map((item) => ({
      ...item,
      intenciones: item.intenciones.sort((a, b) => Number(b.es_principal) - Number(a.es_principal) || b.aptitud - a.aptitud),
      senales_certificadas: item.senales_certificadas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug, 'es'));
}

export async function buscarAlojamientosPublicosPorIntencion(strapi: any, intentionSlug: string): Promise<PublicPropertyDiscovery[] | null> {
  if (!intentionSlug || intentionSlug.length > 100 || !/^[a-z0-9_-]+$/.test(intentionSlug)) return null;
  const intention = await strapi.db.query(INTENTION_UID).findOne({
    where: { slug: intentionSlug, activa: true },
    select: ['id', 'slug'],
  });
  if (!intention) return null;
  return obtenerCoincidenciasPublicas(strapi, { intencionSlug: intentionSlug });
}

export async function obtenerDescubrimientoPublicoAlojamiento(strapi: any, propertySlug: string): Promise<PublicPropertyDiscovery | null> {
  if (!propertySlug || propertySlug.length > 120 || !/^[a-zA-Z0-9_-]+$/.test(propertySlug)) return null;
  const property = await strapi.db.query(PROPERTY_UID).findOne({
    where: { slug: propertySlug, publicado: true, estado: 'activa' },
    select: ['id', 'slug', 'es_demo'],
  });
  if (!property) return null;
  const matches = await obtenerCoincidenciasPublicas(strapi, { propiedadSlug: propertySlug });
  const match = matches.find((item) => item.slug === propertySlug);
  return match || { slug: propertySlug, es_demo: property.es_demo === true || String(property.slug || '').startsWith('demo-'), intenciones: [], senales_certificadas: [] };
}
