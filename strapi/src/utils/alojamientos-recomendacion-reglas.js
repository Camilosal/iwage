export function normalizeZona(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('es-CO');
}
export function aggregateDemand(events, { now = new Date(), days = 90 } = {}) {
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
  const index = new Map();

  for (const event of events || []) {
    const createdAt = Date.parse(event?.createdAt || '');
    const zonaKey = normalizeZona(event?.zona);
    const intentSlug = String(event?.intencion?.slug || '');
    if (!Number.isFinite(createdAt) || createdAt < cutoff || !zonaKey || !intentSlug) continue;

    const key = `${zonaKey}::${intentSlug}`;
    const current = index.get(key) || {
      zona: String(event.zona).trim(),
      zonaKey,
      intencionSlug: intentSlug,
      busquedas: 0,
    };
    current.busquedas += 1;
    index.set(key, current);
  }

  return index;
}

export function evaluarRecomendacion({
  demanda,
  aptitud,
  estadoVerificacion,
  senalesClave = [],
  senalesCertificadas = [],
  umbral = 20,
  maxSenalesPendientes = 3,
}) {
  const score = Number(aptitud);
  const claves = [...new Set((senalesClave || []).map(String).filter(Boolean))];
  const certificadas = new Set((senalesCertificadas || []).map(String));
  const pendientes = claves.filter((slug) => !certificadas.has(slug));

  if (Number(demanda?.busquedas || 0) < umbral) return { elegible: false, motivo: 'demanda-insuficiente', senalesPendientes: pendientes };
  if (estadoVerificacion !== 'verificada') return { elegible: false, motivo: 'aptitud-no-verificada', senalesPendientes: pendientes };
  if (!Number.isInteger(score) || score < 0 || score > 1) return { elegible: false, motivo: 'aptitud-fuera-de-rango', senalesPendientes: pendientes };
  if (pendientes.length > maxSenalesPendientes) return { elegible: false, motivo: 'demasiadas-senales-pendientes', senalesPendientes: pendientes };

  return {
    elegible: true,
    motivo: null,
    aptitudActual: score,
    aptitudPotencial: 3,
    senalesPendientes: pendientes,
  };
}

export function textoRecomendacion({ busquedas, zona, intencion, aptitudActual, senalesPendientes }) {
  const mejoras = senalesPendientes.length
    ? `Conviene evaluar estas señales: ${senalesPendientes.join(', ')}.`
    : 'Las señales clave ya están registradas; revisemos qué mejora concreta podría elevar su aptitud.';
  return `En los últimos 90 días se registraron ${busquedas} búsquedas de “${intencion}” en ${zona}. La aptitud verificada de este predio es ${aptitudActual}/3. ${mejoras} La inversión no se ha estimado; podemos revisarla antes de cotizar.`;
}
