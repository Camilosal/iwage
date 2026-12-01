export interface CompuertaAlojamientoCheck {
  clave: string;
  label: string;
  ok: boolean;
  detalle?: string;
}

export interface CompuertaAlojamientoResultado {
  publicable: boolean;
  errores: string[];
  checks: CompuertaAlojamientoCheck[];
}

const UN_ANO_MS = 365 * 24 * 60 * 60 * 1000;

function esFechaFresca(isoOrDate: unknown, nowMs: number): boolean {
  if (!isoOrDate) return false;
  const parsed = Date.parse(String(isoOrDate));
  if (!Number.isFinite(parsed)) return false;
  return parsed <= nowMs + 60_000 && nowMs - parsed < UN_ANO_MS;
}

function esEvidenciaValida(senal: any): boolean {
  if (senal?.evidencia && (senal.evidencia.id || senal.evidencia.url)) return true;
  if (typeof senal?.evidencia === 'number' && senal.evidencia > 0) return true;
  if (typeof senal?.evidencia_url === 'string' && /^https:\/\/\S+/i.test(senal.evidencia_url.trim())) return true;
  return false;
}

export function evaluarCompuertaAlojamiento(params: {
  property: Record<string, any>;
  aptitudes: Array<Record<string, any>>;
  senales: Array<Record<string, any>>;
  now?: Date;
}): CompuertaAlojamientoResultado {
  const { property, aptitudes, senales, now = new Date() } = params;
  const nowMs = now.getTime();
  const hoyYmd = now.toISOString().slice(0, 10);

  const intencionesValidas = (aptitudes || []).filter(
    (a) =>
      a?.estado_verificacion === 'verificada' &&
      Number(a?.aptitud) >= 2 &&
      esFechaFresca(a?.verificada_en, nowMs),
  );
  const intencionOk = intencionesValidas.length >= 1;

  const senalesValidas = (senales || []).filter(
    (s) =>
      s?.estado === 'certificada' &&
      esEvidenciaValida(s) &&
      esFechaFresca(s?.medida_en, nowMs),
  );
  const senalOk = senalesValidas.length >= 1;

  const tienePortada = Boolean(
    property?.imagen_principal &&
      (typeof property.imagen_principal === 'number' ||
        property.imagen_principal.id ||
        property.imagen_principal.url),
  );
  const tieneMunicipio = Boolean(typeof property?.ubicacion_municipio === 'string' && property.ubicacion_municipio.trim().length >= 2);
  const tieneCapacidad = Number.isInteger(Number(property?.capacidad_huespedes)) && Number(property.capacidad_huespedes) >= 1;
  const fichaOk = tienePortada && tieneMunicipio && tieneCapacidad;

  const rntEstado = String(property?.rnt_estado || 'pendiente').trim();
  let rntOk = true;
  let rntDetalle = 'Opcional por ahora';
  if (rntEstado === 'vigente') {
    const rntNum = typeof property?.rnt_numero === 'string' ? property.rnt_numero.trim() : '';
    const rntHasta = typeof property?.rnt_vigente_hasta === 'string' ? property.rnt_vigente_hasta.trim() : '';
    if (!rntNum) {
      rntOk = false;
      rntDetalle = 'RNT marcado como vigente sin número RNT';
    } else if (!rntHasta || !/^\d{4}-\d{2}-\d{2}$/.test(rntHasta) || rntHasta < hoyYmd) {
      rntOk = false;
      rntDetalle = 'RNT marcado como vigente con fecha vencida o ausente';
    } else {
      rntDetalle = `Vigente #${rntNum} hasta ${rntHasta}`;
    }
  }

  const verificadaPor = typeof property?.verificada_por === 'string' ? property.verificada_por.trim() : '';
  const aliadoRef = typeof property?.aliado_reservas_document_id === 'string' ? property.aliado_reservas_document_id.trim() : '';
  const estadoRevision = String(property?.estado_revision || 'borrador');
  const moderadorDistinto = Boolean(
    verificadaPor.length >= 2 &&
      (!aliadoRef || verificadaPor.toLowerCase() !== aliadoRef.toLowerCase()),
  );
  const moderacionOk = estadoRevision === 'aprobado' && moderadorDistinto;

  const checks: CompuertaAlojamientoCheck[] = [
    {
      clave: 'intencion',
      label: '≥1 intención verificada (aptitud ≥ 2, < 1 año)',
      ok: intencionOk,
      detalle: intencionOk ? `${intencionesValidas.length} verificada(s)` : 'Falta intención verificada vigente',
    },
    {
      clave: 'senal',
      label: '≥1 señal clave certificada con evidencia (< 1 año)',
      ok: senalOk,
      detalle: senalOk ? `${senalesValidas.length} certificada(s)` : 'Falta señal certificada con evidencia y fecha vigente',
    },
    {
      clave: 'ficha_basica',
      label: 'Portada real, municipio y capacidad ≥ 1',
      ok: fichaOk,
      detalle: [
        !tienePortada ? 'falta imagen_principal' : null,
        !tieneMunicipio ? 'falta ubicacion_municipio' : null,
        !tieneCapacidad ? 'capacidad_huespedes < 1' : null,
      ].filter(Boolean).join(', ') || 'Completo',
    },
    {
      clave: 'rnt',
      label: 'Coherencia RNT (opcional si no es vigente)',
      ok: rntOk,
      detalle: rntDetalle,
    },
    {
      clave: 'moderacion_simple',
      label: 'Aprobación de un validador distinto del aliado',
      ok: moderacionOk,
      detalle: moderacionOk ? `Aprobado por ${verificadaPor}` : `estado_revision=${estadoRevision}, verificada_por=${verificadaPor || 'vacío'}`,
    },
  ];

  const errores = checks.filter((c) => !c.ok).map((c) => `${c.label}: ${c.detalle}`);
  return { publicable: errores.length === 0, errores, checks };
}
