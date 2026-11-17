const UID_BOLSA = 'api::bolsa-poliza.bolsa-poliza';
const UID_POLIZA = 'api::poliza-emitida.poliza-emitida';

export class PolizaError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'PolizaError';
    this.status = status;
  }
}

function fechaValida(value, label) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new PolizaError(400, `${label} debe ser una fecha y hora válidas.`);
  return timestamp;
}

export function validarSolicitudEmision(input) {
  const data = input && typeof input === 'object' ? input : {};
  const required = [
    ['bolsa_document_id', 'Debes indicar la bolsa de pólizas.'],
    ['reserva_referencia', 'Debes indicar la referencia de la reserva.'],
    ['actividad_referencia', 'Debes indicar la actividad reservada.'],
    ['actividad_codigo', 'Debes indicar el código de la actividad cubierta.'],
    ['numero_poliza', 'Debes indicar el número asignado por el asegurador.'],
    ['cobertura_desde', 'Debes indicar el inicio de cobertura.'],
    ['cobertura_hasta', 'Debes indicar el fin de cobertura.'],
  ];
  for (const [field, message] of required) {
    if (typeof data[field] !== 'string' || !data[field].trim()) throw new PolizaError(400, message);
  }

  const inicio = fechaValida(data.cobertura_desde, 'El inicio de cobertura');
  const fin = fechaValida(data.cobertura_hasta, 'El fin de cobertura');
  if (fin <= inicio) throw new PolizaError(400, 'El fin de cobertura debe ser posterior al inicio.');
  if (inicio < Date.now()) throw new PolizaError(400, 'La cobertura debe comenzar antes de iniciar la actividad.');

  return {
    bolsa_document_id: data.bolsa_document_id.trim(),
    reserva_referencia: data.reserva_referencia.trim(),
    actividad_referencia: data.actividad_referencia.trim(),
    actividad_codigo: data.actividad_codigo.trim(),
    numero_poliza: data.numero_poliza.trim(),
    cobertura_desde: new Date(inicio).toISOString(),
    cobertura_hasta: new Date(fin).toISOString(),
    referencia_certificado_privada: typeof data.referencia_certificado_privada === 'string'
      ? data.referencia_certificado_privada.trim() || null
      : null,
    propiedad_document_id: typeof data.propiedad_document_id === 'string'
      ? data.propiedad_document_id.trim() || null
      : null,
  };
}

function dentroDeVigencia(start, end, poolStart, poolEnd) {
  const windowStart = Date.parse(`${poolStart}T00:00:00.000Z`);
  const windowEnd = Date.parse(`${poolEnd}T23:59:59.999Z`);
  return Number.isFinite(windowStart) && Number.isFinite(windowEnd)
    && start >= windowStart && end <= windowEnd;
}

export function validarBolsaEmision(pool, input) {
  if (pool.estado !== 'activa') throw new PolizaError(409, 'La bolsa de pólizas no está activa.');
  if (!pool.aseguradora || !pool.producto || !pool.referencia_contrato_privada) {
    throw new PolizaError(409, 'La bolsa aún no tiene asegurador, producto y contrato verificados.');
  }
  if (!pool.condiciones?.trim() || !pool.exclusiones?.trim()) {
    throw new PolizaError(409, 'La bolsa requiere condiciones y exclusiones documentadas.');
  }
  if (!pool.vigente_desde || !pool.vigente_hasta) {
    throw new PolizaError(409, 'La vigencia de la bolsa no está completa.');
  }
  const activities = Array.isArray(pool.actividades_cubiertas) ? pool.actividades_cubiertas : [];
  if (!activities.includes(input.actividad_codigo)) {
    throw new PolizaError(409, 'La actividad no figura entre las coberturas confirmadas para esta bolsa.');
  }
  if (!dentroDeVigencia(Date.parse(input.cobertura_desde), Date.parse(input.cobertura_hasta), pool.vigente_desde, pool.vigente_hasta)) {
    throw new PolizaError(409, 'El período de la actividad excede la vigencia de la bolsa.');
  }
  if (!Number.isFinite(Number(pool.prima_por_unidad)) || Number(pool.prima_por_unidad) <= 0) {
    throw new PolizaError(409, 'La bolsa no tiene una prima válida por unidad.');
  }
}

export async function emitirPoliza(strapi, rawInput) {
  const input = validarSolicitudEmision(rawInput);
  return strapi.db.transaction(async ({ trx }) => {
    let pool = await strapi.db.query(UID_BOLSA).findOne({
      where: { documentId: input.bolsa_document_id },
      select: ['id', 'documentId'],
    });
    if (!pool) throw new PolizaError(404, 'No se encontró la bolsa indicada.');

    // Serializa emisiones para este lote y protege contra el consumo concurrente de la última unidad.
    await strapi.db.connection('bolsas_polizas')
      .where({ id: pool.id })
      .forUpdate()
      .transacting(trx)
      .first('id');

    pool = await strapi.db.query(UID_BOLSA).findOne({ where: { id: pool.id } });
    if (!pool) throw new PolizaError(404, 'La bolsa ya no está disponible.');

    const existing = await strapi.db.query(UID_POLIZA).findOne({
      where: { reserva_referencia: input.reserva_referencia },
      populate: ['bolsa_poliza'],
    });
    if (existing) {
      const sameIssue = existing.numero_poliza === input.numero_poliza
        && existing.bolsa_poliza?.id === pool.id
        && existing.actividad_referencia === input.actividad_referencia
        && new Date(existing.cobertura_desde).toISOString() === input.cobertura_desde
        && new Date(existing.cobertura_hasta).toISOString() === input.cobertura_hasta;
      if (!sameIssue) throw new PolizaError(409, 'La reserva ya tiene una emisión distinta registrada.');
      const issuedCount = await strapi.db.query(UID_POLIZA).count({
        where: { bolsa_poliza: { id: pool.id } },
      });
      return {
        reserva_referencia: existing.reserva_referencia,
        cobertura_desde: existing.cobertura_desde,
        cobertura_hasta: existing.cobertura_hasta,
        saldo_bolsa: Math.max(0, Number(pool.unidades_adquiridas) - issuedCount),
        reintentada: true,
      };
    }

    validarBolsaEmision(pool, input);
    const issuedCount = await strapi.db.query(UID_POLIZA).count({
      where: { bolsa_poliza: { id: pool.id } },
    });
    const acquired = Number(pool.unidades_adquiridas);
    if (!Number.isInteger(acquired) || acquired < 1) throw new PolizaError(409, 'La bolsa no tiene unidades adquiridas registradas.');
    if (issuedCount >= acquired) throw new PolizaError(409, 'La bolsa agotó las pólizas disponibles.');

    let propertyId;
    if (input.propiedad_document_id) {
      const property = await strapi.db.query('api::propiedad-gestion.propiedad-gestion').findOne({
        where: { documentId: input.propiedad_document_id },
        select: ['id'],
      });
      if (!property) throw new PolizaError(400, 'El alojamiento asociado no existe.');
      propertyId = property.id;
    }

    await strapi.db.query(UID_POLIZA).create({
      data: {
        reserva_referencia: input.reserva_referencia,
        actividad_referencia: input.actividad_referencia,
        numero_poliza: input.numero_poliza,
        emitida_en: new Date().toISOString(),
        cobertura_desde: input.cobertura_desde,
        cobertura_hasta: input.cobertura_hasta,
        prima_registrada: pool.prima_por_unidad,
        moneda: pool.moneda || 'COP',
        referencia_certificado_privada: input.referencia_certificado_privada,
        bolsa_poliza: pool.id,
        ...(propertyId ? { propiedad_gestion: propertyId } : {}),
      },
    });

    const remaining = acquired - issuedCount - 1;
    if (remaining === 0) {
      await strapi.db.query(UID_BOLSA).update({
        where: { id: pool.id },
        data: { estado: 'agotada' },
      });
    }

    return {
      reserva_referencia: input.reserva_referencia,
      cobertura_desde: input.cobertura_desde,
      cobertura_hasta: input.cobertura_hasta,
      saldo_bolsa: remaining,
      reintentada: false,
    };
  });
}
