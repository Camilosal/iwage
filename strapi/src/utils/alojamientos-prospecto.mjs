const OBJETIVOS = new Set(['renta_corta', 'finca_productiva', 'segunda_residencia', 'operacion_turistica']);
const CAPACIDADES = new Set(['internet', 'agua', 'piscina', 'cultivos', 'senderos', 'vista', 'zona_social', 'parqueo']);
const RESTRICCIONES = new Set(['eventos', 'mascotas', 'grupos_grandes', 'una_noche', 'menores']);
const INTERESES_CAPA = new Set(['si', 'no', 'conversar']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function listaPermitida(value, allowed, field) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new Error(`${field} debe ser una lista.`);
  const normalized = [...new Set(value)];
  if (normalized.some((item) => typeof item !== 'string' || !allowed.has(item))) {
    throw new Error(`${field} contiene una opción no reconocida.`);
  }
  return normalized;
}

/**
 * Normalizes declarations from the owner form. These values are not verified
 * measurements and must remain private until an on-site review.
 */
export function normalizarProspectoAlojamiento(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('La solicitud no tiene un formato válido.');

  const folio = String(input.folio || '').trim();
  if (!UUID.test(folio)) throw new Error('El folio de valoración no es válido.');

  const municipio = String(input.municipio || '').trim().replace(/\s+/g, ' ');
  if (!municipio || municipio.length > 120) throw new Error('Indica una zona de hasta 120 caracteres.');

  const areaRaw = String(input.area_aproximada ?? '').trim().replace(',', '.');
  const area = Number(areaRaw);
  if (!/^\d{1,5}(?:\.\d{1,2})?$/.test(areaRaw) || !Number.isFinite(area) || area <= 0) {
    throw new Error('El área aproximada debe ser un número mayor que cero.');
  }
  const unidad = input.area_unidad;
  if (unidad !== 'ha' && unidad !== 'm2') throw new Error('La unidad del área no es válida.');

  const objetivo = String(input.objetivo_gestion || '');
  if (!OBJETIVOS.has(objetivo)) throw new Error('El objetivo de gestión no es válido.');

  let diasUso = null;
  if (input.dias_uso_mes !== undefined && input.dias_uso_mes !== null && input.dias_uso_mes !== '') {
    const rawDays = String(input.dias_uso_mes).trim();
    const parsed = Number(rawDays);
    if (!/^\d{1,2}$/.test(rawDays) || !Number.isInteger(parsed) || parsed < 0 || parsed > 31) {
      throw new Error('Los días de uso del propietario deben estar entre 0 y 31.');
    }
    diasUso = parsed;
  }

  const interesCapa = input.interes_capa_secundaria || null;
  if (interesCapa !== null && !INTERESES_CAPA.has(interesCapa)) throw new Error('El interés en una capa secundaria no es válido.');

  let cuentaPropietarioHash = null;
  if (input.cuenta_propietario_hash !== undefined && input.cuenta_propietario_hash !== null && input.cuenta_propietario_hash !== '') {
    const hashRaw = String(input.cuenta_propietario_hash).trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(hashRaw)) throw new Error('El hash de cuenta del propietario no es válido.');
    cuentaPropietarioHash = hashRaw;
  }

  return {
    folio,
    municipio,
    area_hectareas: Number((unidad === 'ha' ? area : area / 10000).toFixed(6)),
    objetivo_gestion: objetivo,
    dias_uso_propietario_mes: diasUso,
    interes_capa_secundaria: interesCapa,
    restricciones_propietario: listaPermitida(input.restricciones_propietario, RESTRICCIONES, 'Las restricciones'),
    capacidades_predio: listaPermitida(input.capacidades_predio, CAPACIDADES, 'Los recursos declarados'),
    ...(cuentaPropietarioHash ? { cuenta_propietario_hash: cuentaPropietarioHash } : {}),
  };
}

/**
 * Provides a preliminary hypothesis only from declared capabilities.
 * The result is never a verified signal and must not be used for publication.
 */
export function proponerAptitudesHipotesis(prospecto) {
  const declared = new Set(prospecto.capacidades_predio || []);
  const restricted = new Set(prospecto.restricciones_propietario || []);
  const candidates = [
    { slug: 'naturaleza', signals: ['agua', 'senderos', 'vista'] },
    { slug: 'experiencia', signals: ['cultivos', 'senderos'] },
    { slug: 'celebrar', signals: ['zona_social', 'parqueo'] },
    { slug: 'trabajar', signals: ['internet'] },
    { slug: 'probar_finca', signals: ['cultivos'] },
  ];

  return candidates.flatMap(({ slug, signals }) => {
    if (slug === 'celebrar' && restricted.has('eventos')) return [];
    const matched = signals.filter((signal) => declared.has(signal));
    if (!matched.length) return [];
    return [{ slug, aptitud: Math.min(3, matched.length), estado_verificacion: 'hipotesis', senales_declaradas: matched }];
  });
}
