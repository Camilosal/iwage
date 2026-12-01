import { randomUUID } from 'node:crypto';
import { leerYNormalizarFuente, type DatoNormalizado, type FuenteExterna } from './conectores';

const FUENTE_UID = 'api::integracion-externa.integracion-externa';
const DATO_UID = 'api::dato-externo.dato-externo';
const EJECUCION_UID = 'api::ejecucion-sincronizacion-externa.ejecucion-sincronizacion-externa';
const TABLA_FUENTES = 'integraciones_externas';
const MAX_FUENTES_POR_CICLO = 100;

export interface ResultadoSincronizacion {
  codigo: string;
  estado: 'correcta' | 'fallida' | 'ocupada';
  recibidos: number;
  insertados: number;
  actualizados: number;
  sin_cambio: number;
  error?: string;
}

function enteroEnv(nombre: string, fallback: number, min: number, max: number): number {
  const value = Number.parseInt(process.env[nombre] || '', 10);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function errorSeguro(error: unknown, fuente: FuenteExterna): string {
  let message = error instanceof Error ? error.message : 'Error desconocido';
  if (fuente.endpoint_url) message = message.split(fuente.endpoint_url).join('[endpoint]');
  message = message.replace(/https?:\/\/[^\s)]+/gi, '[url]');
  const secret = fuente.nombre_variable_secreta ? process.env[fuente.nombre_variable_secreta] : '';
  if (secret) message = message.split(secret).join('[credencial]');
  return message.replace(/[\r\n\t]+/g, ' ').slice(0, 500) || 'Error de sincronización';
}

function fechaProgramada(base: Date, minutos: number): string {
  const intervalo = Math.min(43_200, Math.max(15, Number(minutos) || 1_440));
  return new Date(base.getTime() + intervalo * 60_000).toISOString();
}

function validarFuente(fuente: FuenteExterna): void {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,79}$/.test(fuente.codigo || '') || !fuente.endpoint_url) {
    throw new Error('La fuente no tiene un código válido o un endpoint configurado');
  }
  if (!['json_api', 'csv_url', 'arcgis_feature_layer'].includes(fuente.tipo_conector)) throw new Error('El tipo de conector no está soportado');
  if (!Number.isInteger(Number(fuente.frecuencia_minutos)) || Number(fuente.frecuencia_minutos) < 15) {
    throw new Error('La frecuencia de sincronización debe ser de al menos 15 minutos');
  }
}

async function adquirirLease(strapi: any, fuente: FuenteExterna, token: string, now: Date): Promise<boolean> {
  const leaseMinutes = enteroEnv('EXTERNAL_DATA_LEASE_MINUTES', 30, 5, 120);
  const expires = new Date(now.getTime() + leaseMinutes * 60_000).toISOString();
  const count = await strapi.db.connection(TABLA_FUENTES)
    .where({ id: fuente.id })
    .andWhere((query: any) => query.whereNull('lease_expires_at').orWhere('lease_expires_at', '<', now.toISOString()))
    .update({ lease_token: token, lease_expires_at: expires, ultima_intentada: now.toISOString(), updated_at: now.toISOString() });
  return Number(count) > 0;
}

async function soltarLease(strapi: any, fuenteId: number, token: string): Promise<void> {
  await strapi.db.connection(TABLA_FUENTES)
    .where({ id: fuenteId, lease_token: token })
    .update({ lease_token: null, lease_expires_at: null, updated_at: new Date().toISOString() });
}

async function registrarFalla(strapi: any, fuente: FuenteExterna, ejecucionId: number | undefined, token: string, now: Date, error: unknown): Promise<ResultadoSincronizacion> {
  const safe = errorSeguro(error, fuente);
  const latest = await strapi.db.query(FUENTE_UID).findOne({ where: { id: fuente.id }, select: ['id', 'fallos_consecutivos', 'ultima_sincronizacion'] });
  const failures = Math.max(0, Number(latest?.fallos_consecutivos) || 0) + 1;
  const backoffMinutes = Math.min(1_440, 15 * (2 ** Math.min(10, failures - 1)));
  const finish = new Date();

  if (ejecucionId) {
    await strapi.db.query(EJECUCION_UID).update({
      where: { id: ejecucionId },
      data: { estado: 'fallida', finalizada_en: finish.toISOString(), resumen_error: safe },
    }).catch(() => undefined);
  }
  await strapi.db.query(FUENTE_UID).update({
    where: { id: fuente.id },
    data: {
      ultimo_estado: 'fallida',
      estado_integracion: latest?.ultima_sincronizacion ? 'conectada' : 'lista_para_prueba',
      ultimo_error_operativo: safe,
      fallos_consecutivos: failures,
      proxima_sincronizacion: new Date(now.getTime() + backoffMinutes * 60_000).toISOString(),
    },
  }).catch(() => undefined);
  await soltarLease(strapi, fuente.id, token).catch(() => undefined);

  strapi.log.error(`[datos-externos] Falló ${fuente.codigo}: ${safe}`);
  return { codigo: fuente.codigo, estado: 'fallida', recibidos: 0, insertados: 0, actualizados: 0, sin_cambio: 0, error: safe };
}

async function persistirCorte(
  strapi: any,
  fuente: FuenteExterna,
  registros: DatoNormalizado[],
  huella: string,
  ejecucionId: number,
  now: Date,
): Promise<Pick<ResultadoSincronizacion, 'insertados' | 'actualizados' | 'sin_cambio'>> {
  const actual = await strapi.db.query(DATO_UID).findMany({
    where: { integracion_externa: fuente.id, es_actual: true },
    select: ['id', 'clave_serie', 'clave_identidad', 'hash_valor'],
    limit: 50_000,
  });
  const currentBySeries = new Map<string, any>((actual || []).map((item: any) => [item.clave_serie, item]));
  let insertados = 0;
  let actualizados = 0;
  let sinCambio = 0;

  await strapi.db.transaction(async () => {
    await strapi.db.query(DATO_UID).updateMany({
      where: { integracion_externa: { id: fuente.id }, es_actual: true },
      data: { es_actual: false },
    });

    for (const record of registros) {
      const previous = currentBySeries.get(record.clave_serie);
      const existing = await strapi.db.query(DATO_UID).findOne({
        where: { integracion_externa: { id: fuente.id }, clave_identidad: record.clave_identidad },
        select: ['id'],
      });
      const data = { ...record, es_actual: true };
      if (existing) {
        await strapi.db.query(DATO_UID).update({ where: { id: existing.id }, data });
        if (previous?.clave_identidad === record.clave_identidad) sinCambio += 1;
        else actualizados += 1;
      } else {
        await strapi.db.query(DATO_UID).create({ data: { ...data, integracion_externa: fuente.id } });
        if (previous) actualizados += 1;
        else insertados += 1;
      }
    }

    const finishedAt = new Date();
    await strapi.db.query(EJECUCION_UID).update({
      where: { id: ejecucionId },
      data: {
        estado: 'correcta',
        finalizada_en: finishedAt.toISOString(),
        duracion_ms: Math.max(0, finishedAt.getTime() - now.getTime()),
        registros_recibidos: registros.length,
        registros_insertados: insertados,
        registros_actualizados: actualizados,
        registros_sin_cambio: sinCambio,
        huella_contenido: huella,
      },
    });
    await strapi.db.query(FUENTE_UID).update({
      where: { id: fuente.id },
      data: {
        ultimo_estado: 'correcta',
        estado_integracion: 'conectada',
        ultima_intentada: now.toISOString(),
        ultima_sincronizacion: finishedAt.toISOString(),
        proxima_sincronizacion: fechaProgramada(finishedAt, fuente.frecuencia_minutos),
        ultimo_error_operativo: null,
        fallos_consecutivos: 0,
      },
    });
  });

  return { insertados, actualizados, sin_cambio: sinCambio };
}

export async function sincronizarFuenteExterna(
  strapi: any,
  fuente: FuenteExterna,
  disparador: 'periodica' | 'manual',
  now = new Date(),
): Promise<ResultadoSincronizacion> {
  const leaseToken = randomUUID();
  let ejecucionId: number | undefined;
  let leaseAcquired = false;
  try {
    leaseAcquired = await adquirirLease(strapi, fuente, leaseToken, now);
    if (!leaseAcquired) return { codigo: fuente.codigo, estado: 'ocupada', recibidos: 0, insertados: 0, actualizados: 0, sin_cambio: 0 };

    const run = await strapi.db.query(EJECUCION_UID).create({
      data: {
        codigo: `SYNC-${randomUUID()}`,
        disparador,
        estado: 'en_curso',
        iniciada_en: now.toISOString(),
        integracion_externa: fuente.id,
      },
    });
    ejecucionId = run.id;
    if (ejecucionId === undefined) throw new Error('No se pudo crear el registro de sincronización');
    validarFuente(fuente);
    const snapshot = await leerYNormalizarFuente(fuente, now);
    const counts = await persistirCorte(strapi, fuente, snapshot.registros, snapshot.huella, ejecucionId, now);
    await soltarLease(strapi, fuente.id, leaseToken).catch(() => {
      strapi.log.warn(`[datos-externos] El lease de ${fuente.codigo} vencerá automáticamente.`);
    });
    leaseAcquired = false;
    strapi.log.info(`[datos-externos] ${fuente.codigo}: ${snapshot.registros.length} filas, ${counts.insertados} nuevas, ${counts.actualizados} revisadas, ${counts.sin_cambio} sin cambio`);
    return {
      codigo: fuente.codigo,
      estado: 'correcta',
      recibidos: snapshot.registros.length,
      ...counts,
    };
  } catch (error) {
    return registrarFalla(strapi, fuente, ejecucionId, leaseToken, now, error);
  } finally {
    if (leaseAcquired) await soltarLease(strapi, fuente.id, leaseToken).catch(() => undefined);
  }
}

export async function sincronizarFuentesVencidas(strapi: any, now = new Date()): Promise<ResultadoSincronizacion[]> {
  const rawFlag = process.env.FF_EXTERNAL_DATA_SYNC;
  const flag = rawFlag?.trim().toLowerCase();
  const enabled = flag === undefined || flag === '' || ['true', '1', 'yes', 'on'].includes(flag);
  if (!enabled) return [];
  const fuentes = await strapi.db.query(FUENTE_UID).findMany({
    where: { activa: true },
    select: [
      'id', 'codigo', 'nombre', 'tipo_conector', 'endpoint_url', 'configuracion',
      'nombre_variable_secreta', 'cabecera_secreta', 'prefijo_secreto',
      'frecuencia_minutos', 'vigencia_horas', 'publicar_datos', 'proxima_sincronizacion',
    ],
    orderBy: { proxima_sincronizacion: 'asc' },
    limit: MAX_FUENTES_POR_CICLO,
  });
  const due = (fuentes || []).filter((fuente: any) => !fuente.proxima_sincronizacion || new Date(fuente.proxima_sincronizacion).getTime() <= now.getTime());
  const results: ResultadoSincronizacion[] = [];
  for (const fuente of due) results.push(await sincronizarFuenteExterna(strapi, fuente, 'periodica', now));
  return results;
}

export async function sincronizarFuentePorCodigo(strapi: any, codigo: string): Promise<ResultadoSincronizacion | null> {
  const fuente = await strapi.db.query(FUENTE_UID).findOne({
    where: { codigo, activa: true },
    select: [
      'id', 'codigo', 'nombre', 'tipo_conector', 'endpoint_url', 'configuracion',
      'nombre_variable_secreta', 'cabecera_secreta', 'prefijo_secreto',
      'frecuencia_minutos', 'vigencia_horas', 'publicar_datos',
    ],
  });
  if (!fuente) return null;
  return sincronizarFuenteExterna(strapi, fuente, 'manual');
}
