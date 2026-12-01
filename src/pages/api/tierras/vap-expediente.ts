import type { APIRoute } from 'astro';
import { timingSafeEqual } from 'node:crypto';
import {
  aprobarFichaPropietarioVapBridge,
  consultarExpedienteVap,
  emitirDictamenVapBridge,
  quitarSoporteVapBridge,
  registrarCargaDocumentalVapBridge,
  responderAjustesPropietarioVapBridge,
  solicitarAjustesPropietarioVapBridge,
  subirSoporteVapBridge,
  validarCompletitudVapBridge,
  validarFichaInicialVapBridge,
  vencerEvaluacionesVapBridge,
  verificarTokenAsistenciaVerificadorVap,
  VapBridgeError,
  type ExpedienteVapDetalle,
} from '../../../lib/tierras-vap-bridge.ts';
import { invalidarCachePropiedadVap } from '../../../lib/tierras.ts';
import {
  buscarContactoLeadPorFolio,
  notificarHabilitacionEtapa2Vap,
} from '../../../lib/tierras-vap-notificacion.ts';

async function sincronizarBonoAmigoReservas(
  data: ExpedienteVapDetalle | null,
  folioRef: string,
  ownerEmailRaw?: unknown,
  ownerNombreRaw?: unknown,
): Promise<boolean> {
  const bono = data?.bono_amigo || data?.aprobacion_propietario?.bono_amigo;
  const codigoBono = typeof bono?.codigo === 'string' ? bono.codigo.trim() : '';
  const reservasUrl = (process.env.RESERVAS_API_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.IWAGE_VAP_API_TOKEN || '').trim();
  if (!codigoBono || !reservasUrl || !token) return false;

  let email =
    typeof ownerEmailRaw === 'string' && ownerEmailRaw.includes('@')
      ? ownerEmailRaw.trim().toLowerCase()
      : '';
  let nombre = typeof ownerNombreRaw === 'string' ? ownerNombreRaw.trim() : '';
  if (!email) {
    const lead = await buscarContactoLeadPorFolio(folioRef).catch(() => null);
    if (lead?.email) email = lead.email.trim().toLowerCase();
    if (!nombre && lead?.nombre) nombre = lead.nombre.trim();
  }
  if (!email || !email.includes('@')) return false;

  try {
    const res = await fetch(`${reservasUrl}/api/codigos/emitir-bono-vap`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Vap-Token': token,
      },
      body: JSON.stringify({
        codigo: codigoBono,
        codigo_vap: data?.codigo_vap || folioRef,
        email_aportante: email,
        nombre_aportante: nombre || data?.actores?.documentacion_cargada_por || 'Propietario Iwagé',
        beneficio: bono?.beneficio,
        valor_cop: bono?.valor_cop ?? 50000,
      }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const REF_RE = /^[a-zA-Z0-9_-]{8,80}$/;
const CODIGO_VAP_O_ID_RE = /^(?:VAP-[A-Z0-9-]+|\d+)$/i;
const MIME_ARCHIVOS_VAP = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ACCIONES_OPERADOR = new Set([
  'validar_ficha_inicial',
  'validar_completitud',
  'reenviar_notificacion_etapa2',
  'registrar_documentacion_operador',
  'solicitar_ajustes_propietario',
  'emitir_dictamen',
  'vencer_expiradas',
]);

async function emitirAvisoEtapa2(
  expediente: ExpedienteVapDetalle,
  body: Record<string, any>,
  url?: URL,
) {
  const baseUrl =
    process.env.APP_URL ||
    (url?.origin && !url.origin.includes('localhost') && !url.origin.includes('127.0.0.1')
      ? url.origin
      : 'https://iwage.co');

  return await notificarHabilitacionEtapa2Vap({
    expediente,
    email: typeof body.notificar_email === 'string' ? body.notificar_email : undefined,
    whatsapp: typeof body.notificar_whatsapp === 'string' ? body.notificar_whatsapp : undefined,
    nombre: typeof body.notificar_nombre === 'string' ? body.notificar_nombre : undefined,
    baseUrl,
  });
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function autorizarOperador(request: Request | undefined, body: Record<string, unknown>): boolean {
  const opToken = (process.env.IWAGE_VAP_OPERATOR_TOKEN || '').trim();
  const expected = opToken || (process.env.IWAGE_VAP_API_TOKEN || '').trim();
  const headerKey =
    request?.headers?.get('x-vap-operator-key') ||
    request?.headers?.get('X-Vap-Operator-Key') ||
    '';
  const bodyKey = typeof body.operator_key === 'string' ? body.operator_key.trim() : '';
  const provided = headerKey.trim() || bodyKey;

  if (!expected || !provided) return false;
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return (
    expectedBuffer.length === providedBuffer.length &&
    timingSafeEqual(expectedBuffer, providedBuffer)
  );
}

function responderError(error: unknown, fallback: string): Response {
  if (error instanceof VapBridgeError) {
    return jsonResponse({ error: error.message }, error.status);
  }
  const message = error instanceof Error && error.message ? error.message : fallback;
  const isClientError = /folio|código|codigo|obligatori|valid|bloquead|segregaci|identidad|SIU|cobertura|ajuste|subsan|aprob|DIVIPOLA|negativo|supera/i.test(message);
  return jsonResponse({ error: message }, isClientError ? 400 : 503);
}

function resolverAsistenciaVerificador(
  request: Request | undefined,
  body: Record<string, unknown>,
  ref: string,
): { activo: true; actor: string } | null {
  const headerToken =
    request?.headers?.get('x-vap-assistant-token') ||
    request?.headers?.get('X-Vap-Assistant-Token') ||
    '';
  const bodyToken = typeof body.vtok === 'string' ? body.vtok : typeof body.assistant_token === 'string' ? body.assistant_token : '';
  const verified = verificarTokenAsistenciaVerificadorVap(headerToken || bodyToken, ref);
  if (verified) {
    return { activo: true, actor: verified.actor };
  }
  if (autorizarOperador(request, body) && body.modo_llenado === 'verificador') {
    const actorOp =
      typeof body.actor_verificador === 'string' && body.actor_verificador.trim().length >= 3
        ? body.actor_verificador.trim().slice(0, 120)
        : typeof body.responsable_carga === 'string' && body.responsable_carga.trim().length >= 3
          ? body.responsable_carga.trim().slice(0, 120)
          : 'Verificador VAP';
    return { activo: true, actor: actorOp };
  }
  return null;
}

export const GET: APIRoute = async ({ request, url }) => {
  const ref = String(
    url.searchParams.get('folio') ||
      url.searchParams.get('codigo') ||
      url.searchParams.get('ref') ||
      '',
  ).trim();

  if (!ref || !REF_RE.test(ref)) {
    return jsonResponse(
      { error: 'Indica un folio o código VAP válido (?folio=... o ?codigo=...).' },
      400,
    );
  }

  const esOperador = autorizarOperador(request, {});
  const vtokUrl = url.searchParams.get('vtok') || '';
  const asistencia = resolverAsistenciaVerificador(request, { vtok: vtokUrl, modo_llenado: 'verificador' }, ref);
  const puedeLeerOperador = esOperador || Boolean(asistencia);

  if (!puedeLeerOperador && CODIGO_VAP_O_ID_RE.test(ref)) {
    return jsonResponse(
      {
        error:
          'Para consultar el expediente como propietario debes indicar el folio privado (?folio=...). El código VAP requiere credencial de operador.',
      },
      403,
    );
  }

  try {
    const data = await consultarExpedienteVap(ref, {
      scope: puedeLeerOperador ? 'operador' : 'propietario',
    });
    if (!data) {
      return jsonResponse({ error: 'No se encontró el expediente VAP solicitado.' }, 404);
    }
    const sanitized = esOperador ? data : { ...data, notas_internas: null };
    return jsonResponse(
      {
        data: sanitized,
        ...(asistencia
          ? {
              asistencia_verificador: {
                activo: true,
                actor: asistencia.actor,
                origen: 'cuenta_verificador',
              },
            }
          : {}),
      },
      200,
    );
  } catch (error) {
    return responderError(error, 'No se pudo consultar el expediente VAP.');
  }
};

export const POST: APIRoute = async ({ request, url }) => {
  const contentType = (request.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('multipart/form-data')) {
    try {
      const formData = await request.formData();
      const accionForm = String(formData.get('accion') || 'subir_soporte_propietario').trim();
      const ref = String(
        formData.get('ref') || formData.get('folio') || formData.get('codigo_vap') || '',
      ).trim();
      const responsableCarga = String(
        formData.get('responsable_carga') || formData.get('responsableCarga') || '',
      ).trim();
      const opKeyForm = String(formData.get('operator_key') || '').trim();

      if (!ref || !REF_RE.test(ref)) {
        return jsonResponse({ error: 'Debes indicar el folio del expediente VAP.' }, 400);
      }
      if (responsableCarga.length < 3) {
        return jsonResponse(
          { error: 'Indica el nombre de quien adjunta los archivos de soporte (mínimo 3 caracteres).' },
          400,
        );
      }

      const vtokForm = String(formData.get('vtok') || '').trim();
      const asistencia = resolverAsistenciaVerificador(
        request,
        {
          vtok: vtokForm,
          operator_key: opKeyForm,
          modo_llenado: String(formData.get('modo_llenado') || ''),
          actor_verificador: String(formData.get('actor_verificador') || responsableCarga),
        },
        ref,
      );

      const esModoOperador = accionForm === 'subir_soporte_operador' || Boolean(asistencia);
      if (accionForm === 'subir_soporte_operador') {
        if (!autorizarOperador(request, { operator_key: opKeyForm }) && !asistencia) {
          return jsonResponse({ error: 'Credencial de operador o revisor VAP inválida o faltante.' }, 401);
        }
      } else {
        if (accionForm !== 'subir_soporte_propietario') {
          return jsonResponse({ error: 'Acción multipart VAP no reconocida.' }, 400);
        }
        if (!asistencia && CODIGO_VAP_O_ID_RE.test(ref)) {
          return jsonResponse(
            {
              error:
                'La carga de archivos de propietario exige el folio privado del expediente; no se admite código VAP público.',
            },
            403,
          );
        }
      }

      const archivos = [...formData.getAll('files'), ...formData.getAll('file')].filter(
        (item): item is File => typeof item === 'object' && item !== null && typeof (item as File).arrayBuffer === 'function',
      );
      if (archivos.length === 0 || archivos.length > 5) {
        return jsonResponse({ error: 'Adjunta entre 1 y 5 archivos (PDF, JPG, PNG o WebP).' }, 400);
      }
      for (const file of archivos) {
        if (!MIME_ARCHIVOS_VAP.has(file.type.toLowerCase())) {
          return jsonResponse({ error: 'Solo se permiten archivos PDF, JPG, PNG o WebP.' }, 400);
        }
        if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
          return jsonResponse({ error: 'Cada archivo debe pesar entre 1 byte y 10 MB.' }, 400);
        }
      }

      const outForm = new FormData();
      const actorEfectivo = asistencia ? asistencia.actor : responsableCarga;
      outForm.append('responsable_carga', actorEfectivo);
      outForm.append('modo_actor', esModoOperador ? 'operador' : 'propietario');
      outForm.append('origen_registro', esModoOperador ? 'cuenta_verificador' : 'cuenta_usuario');
      outForm.append('actor_registro', actorEfectivo);
      for (const extraKey of ['item_clave', 'sop_tipo', 'sop_ref', 'sop_fecha', 'sop_entidad']) {
        const extraVal = formData.get(extraKey);
        if (typeof extraVal === 'string' && extraVal.trim()) {
          outForm.append(extraKey, extraVal.trim().slice(0, 120));
        }
      }
      const notasForm = formData.get('notas');
      if (typeof notasForm === 'string' && notasForm.trim()) {
        outForm.append('notas', notasForm.trim().slice(0, 600));
      }
      for (const file of archivos) {
        outForm.append('files', file, file.name);
      }

      const data = await subirSoporteVapBridge(ref, outForm);
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    } catch (error) {
      return responderError(error, 'No se pudieron subir los archivos de soporte VAP.');
    }
  }

  let body: Record<string, any>;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Cuerpo JSON inválido.' }, 400);
  }

  const accion = typeof body?.accion === 'string' ? body.accion.trim() : '';

  try {
    if (accion === 'vencer_expiradas') {
      if (!autorizarOperador(request, body)) {
        return jsonResponse({ error: 'Credencial de operador o revisor VAP inválida o faltante.' }, 401);
      }
      const data = await vencerEvaluacionesVapBridge();
      const cache_invalidada = data?.total_vencidas
        ? await invalidarCachePropiedadVap(data.slugs_propiedades)
        : { claves_eliminadas: 0, patrones: [] as string[] };
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    const ref = String(body?.ref || body?.folio || body?.codigo_vap || body?.codigo || '').trim();
    if (!ref || !REF_RE.test(ref)) {
      return jsonResponse({ error: 'Debes indicar el folio o código VAP del expediente.' }, 400);
    }

    if (accion === 'cargar_soportes_propietario') {
      const asistencia = resolverAsistenciaVerificador(request, body, ref);
      if (!asistencia && CODIGO_VAP_O_ID_RE.test(ref)) {
        return jsonResponse(
          {
            error:
              'La carga documental de propietario exige el folio privado del expediente; no se admite código VAP público.',
          },
          403,
        );
      }
      const modoGuardado = body.modo_guardado === 'envio_final' ? 'envio_final' : 'borrador';
      const responsableBase = String(
        body.responsable_carga || body.responsableCarga || (modoGuardado === 'borrador' ? 'Propietario' : ''),
      ).trim();
      const responsableCarga = asistencia ? asistencia.actor : responsableBase;
      if (responsableCarga.length < 3) {
        return jsonResponse(
          { error: 'Indica el nombre de quien realiza la carga documental (mínimo 3 caracteres).' },
          400,
        );
      }

      const data = await registrarCargaDocumentalVapBridge(ref, {
        responsable_carga: responsableCarga,
        modo_actor: asistencia ? 'operador' : 'propietario',
        origen_registro: asistencia ? 'cuenta_verificador' : 'cuenta_usuario',
        actor_registro: asistencia ? asistencia.actor : responsableCarga,
        modo_guardado: modoGuardado,
        ultimo_paso_wizard: body.ultimo_paso_wizard,
        aspectos_evaluados: body.aspectos_evaluados,
        criterios_tecnicos: body.criterios_tecnicos,
        ficha_bloques: body.ficha_bloques,
        datos_privados_propietario: body.datos_privados_propietario,
        fase_actual: body.fase_actual,
        fecha_visita: body.fecha_visita,
        notas: body.notas,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      const bono_sincronizado_reservas =
        modoGuardado === 'envio_final'
          ? await sincronizarBonoAmigoReservas(data, ref, body.owner_email, responsableCarga)
          : false;
      return jsonResponse({ data, cache_invalidada, bono_sincronizado_reservas }, 200);
    }

    if (accion === 'quitar_soporte_propietario') {
      const asistencia = resolverAsistenciaVerificador(request, body, ref);
      if (!asistencia && CODIGO_VAP_O_ID_RE.test(ref)) {
        return jsonResponse(
          {
            error: 'Retirar archivos de soporte exige el folio privado del expediente.',
          },
          403,
        );
      }
      const data = await quitarSoporteVapBridge(ref, {
        responsable: asistencia
          ? asistencia.actor
          : String(body.responsable || body.responsable_carga || 'Propietario').trim(),
        item_clave: String(body.item_clave || '').trim(),
        archivo_id: Number(body.archivo_id),
        modo_actor: asistencia ? 'operador' : 'propietario',
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    if (accion === 'responder_ajustes_propietario') {
      if (CODIGO_VAP_O_ID_RE.test(ref)) {
        return jsonResponse(
          {
            error:
              'La subsanación de ajustes exige el folio privado del expediente; no se admite código VAP público.',
          },
          403,
        );
      }
      const responsable = String(
        body.responsable || body.responsable_carga || body.propietario_nombre || '',
      ).trim();
      if (responsable.length < 3) {
        return jsonResponse(
          { error: 'Indica el nombre de quien responde los ajustes (mínimo 3 caracteres).' },
          400,
        );
      }
      const data = await responderAjustesPropietarioVapBridge(ref, {
        responsable,
        respuestas_ajuste: body.respuestas_ajuste,
        ficha_bloques: body.ficha_bloques,
        datos_privados_propietario: body.datos_privados_propietario,
        notas: body.notas,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    if (accion === 'aprobar_ficha_propietario') {
      if (CODIGO_VAP_O_ID_RE.test(ref)) {
        return jsonResponse(
          {
            error:
              'La aprobación del propietario exige el folio privado del expediente; no se admite código VAP público.',
          },
          403,
        );
      }
      const propietarioNombre = String(
        body.propietario_nombre || body.aprobado_por_propietario_nombre || body.responsable_carga || '',
      ).trim();
      if (propietarioNombre.length < 3) {
        return jsonResponse(
          { error: 'Indica el nombre del propietario o representante que aprueba la ficha (mínimo 3 caracteres).' },
          400,
        );
      }
      const data = await aprobarFichaPropietarioVapBridge(ref, {
        propietario_nombre: propietarioNombre,
        autoriza_publicacion: body.autoriza_publicacion,
        aprueba_ficha_publica: body.aprueba_ficha_publica,
        aprueba_precio_comercial: body.aprueba_precio_comercial,
        precio_aprobado_cop: body.precio_aprobado_cop,
        observaciones_propietario: body.observaciones_propietario,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    if (!ACCIONES_OPERADOR.has(accion)) {
      return jsonResponse({ error: 'Acción VAP no reconocida.' }, 400);
    }

    if (!autorizarOperador(request, body)) {
      return jsonResponse({ error: 'Credencial de operador o revisor VAP inválida o faltante.' }, 401);
    }

    if (accion === 'validar_ficha_inicial') {
      const validador = String(body.validador || '').trim();
      if (validador.length < 3) {
        return jsonResponse(
          { error: 'Indica la identidad de quien valida la ficha inicial.' },
          400,
        );
      }
      const data = await validarFichaInicialVapBridge(ref, {
        validador,
        notas_internas: typeof body.notas_internas === 'string' ? body.notas_internas : undefined,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      const notificacion_etapa2 = data ? await emitirAvisoEtapa2(data, body, url) : null;
      return jsonResponse({ data, notificacion_etapa2, cache_invalidada }, 200);
    }

    if (accion === 'validar_completitud') {
      const validador = String(body.validador || '').trim();
      if (validador.length < 3) {
        return jsonResponse(
          { error: 'Indica la identidad de quien valida la completitud de la ficha.' },
          400,
        );
      }
      const data = await validarCompletitudVapBridge(ref, {
        validador,
        notas_internas: typeof body.notas_internas === 'string' ? body.notas_internas : undefined,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    if (accion === 'reenviar_notificacion_etapa2') {
      const data = await consultarExpedienteVap(ref);
      if (!data) {
        return jsonResponse({ error: 'No se encontró el expediente VAP solicitado.' }, 404);
      }
      if (data.carga_documental_habilitada !== true) {
        return jsonResponse(
          { error: 'La ficha inicial aún no ha sido validada; la Etapa 2 sigue bloqueada.' },
          400,
        );
      }
      const notificacion_etapa2 = await emitirAvisoEtapa2(data, body, url);
      return jsonResponse({ data, notificacion_etapa2 }, 200);
    }

    if (accion === 'registrar_documentacion_operador') {
      const responsableCarga = String(
        body.responsable_carga || body.responsableCarga || body.documentacion_cargada_por || '',
      ).trim();
      if (responsableCarga.length < 3) {
        return jsonResponse(
          { error: 'Indica el nombre del operador que registra la documentación VAP.' },
          400,
        );
      }
      const data = await registrarCargaDocumentalVapBridge(ref, {
        responsable_carga: responsableCarga,
        modo_actor: 'operador',
        aspectos_evaluados: body.aspectos_evaluados,
        criterios_tecnicos: body.criterios_tecnicos,
        ficha_bloques: body.ficha_bloques,
        datos_privados_propietario: body.datos_privados_propietario,
        archivos_soporte: body.archivos_soporte,
        fase_actual: body.fase_actual,
        estado_proceso: body.estado_proceso,
        fecha_visita: body.fecha_visita,
        notas_internas: body.notas_internas,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    if (accion === 'solicitar_ajustes_propietario') {
      const validador = String(body.validador || '').trim();
      if (validador.length < 3) {
        return jsonResponse(
          { error: 'Indica la identidad de quien solicita ajustes al propietario.' },
          400,
        );
      }
      const data = await solicitarAjustesPropietarioVapBridge(ref, {
        validador,
        solicitudes_ajuste: body.solicitudes_ajuste,
        notas_internas: typeof body.notas_internas === 'string' ? body.notas_internas : undefined,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    if (accion === 'emitir_dictamen') {
      const auditor = String(body.auditor || '').trim();
      if (auditor.length < 3) {
        return jsonResponse(
          { error: 'Indica el nombre del auditor independiente que emite el dictamen.' },
          400,
        );
      }
      const data = await emitirDictamenVapBridge(ref, {
        auditor,
        aprobado_por: typeof body.aprobado_por === 'string' && body.aprobado_por.trim() ? body.aprobado_por.trim() : auditor,
        entidad_revisora: body.entidad_revisora,
        conclusion_auditor: body.conclusion_auditor,
        nota_transparencia: body.nota_transparencia,
        fecha_visita: body.fecha_visita,
        fecha_aprobacion: body.fecha_aprobacion,
        fecha_vencimiento: body.fecha_vencimiento,
        publicado: body.publicado,
        publicar_propiedad: body.publicar_propiedad !== false,
        aspectos_evaluados: body.aspectos_evaluados,
        criterios_tecnicos: body.criterios_tecnicos,
      });
      const cache_invalidada = await invalidarCachePropiedadVap(
        (data?.propiedad as Record<string, any> | null)?.slug as string | undefined,
      );
      return jsonResponse({ data, cache_invalidada }, 200);
    }

    return jsonResponse({ error: 'Acción VAP no reconocida.' }, 400);
  } catch (error) {
    return responderError(error, 'No se pudo procesar la operación del expediente VAP.');
  }
};
