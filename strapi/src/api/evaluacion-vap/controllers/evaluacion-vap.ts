import { timingSafeEqual } from 'node:crypto';
import { factories } from '@strapi/strapi';
import { forcePublicEvaluacionVapForAnonymous } from '../../../utils/public-published';
import {
  adjuntarArchivosSoporteVap,
  emitirDictamenVap,
  listarBandejaEquipoVap,
  listarExpedientesPorCuenta,
  obtenerExpedientePorFolio,
  quitarSoporteItemVap,
  radicarFichaInicial,
  registrarAprobacionPropietario,
  registrarCargaDocumental,
  resolverActorStrapi,
  responderAjustesPropietario,
  solicitarAjustesPropietario,
  validarCompletitudVap,
  validarFichaInicial,
  vencerEvaluacionesVapExpiradas,
  vincularCuentaPropietario,
} from '../../../utils/tierras-vap-flujo';

declare const strapi: any;

function tokensMatch(expected: string, provided: string): boolean {
  if (!expected || !provided) return false;
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return (
    expectedBuffer.length === providedBuffer.length &&
    timingSafeEqual(expectedBuffer, providedBuffer)
  );
}

function hasAuthenticatedUser(ctx: any): boolean {
  const user = ctx?.state?.user;
  return Boolean(user && (user.id || user.email || user.username));
}

function requireVapBridgeOrAdmin(ctx: any, { permitirAdmin = true }: { permitirAdmin?: boolean } = {}): boolean {
  if (permitirAdmin && hasAuthenticatedUser(ctx)) {
    return true;
  }

  if (process.env.FF_TIERRAS_VAP_INSCRIPCION !== 'true') {
    ctx.status = 404;
    ctx.body = { error: { message: 'La operación de expedientes VAP está desactivada.' } };
    return false;
  }

  const expected = process.env.IWAGE_VAP_API_TOKEN || process.env.IWAGE_VALORACION_API_TOKEN || '';
  const provided = String(ctx.get?.('X-Vap-Token') || ctx.request?.header?.['x-vap-token'] || '');
  if (!tokensMatch(expected, provided)) {
    ctx.status = 401;
    ctx.body = { error: { message: 'No autorizado.' } };
    return false;
  }

  return true;
}

function responderErrorVap(ctx: any, error: any, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : fallbackMessage;
  if (/no se encontró/i.test(message)) {
    ctx.status = 404;
    ctx.body = { error: { message } };
    return;
  }
  const isValidation =
    error?.name === 'ApplicationError' ||
    /folio|municipio|tipo|área|area|título|titulo|etapa|valid|bloquead|segregación|segregacion|aspecto|sello|soporte|no puede|identidad|responsable|auditor|conclusión|transparencia|incompleta|igac|hídrico|hidrico|ronda|páramo|paramo|runap|cabida|tradición|tradicion|fisicoquímic|ph|orgánica|SIU|cobertura|ajuste|subsan|aprob|DIVIPOLA|negativo|supera/i.test(
      message
    );
  ctx.status = isValidation ? 400 : 503;
  ctx.body = { error: { message } };
}

export default factories.createCoreController('api::evaluacion-vap.evaluacion-vap' as any, ({ strapi: injectedStrapi }: any = {}) => ({
  async find(ctx: any) {
    forcePublicEvaluacionVapForAnonymous(ctx);
    return await super.find(ctx);
  },
  async findOne(ctx: any) {
    forcePublicEvaluacionVapForAnonymous(ctx);
    return await super.findOne(ctx);
  },
  async radicarFichaInicial(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx, { permitirAdmin: false })) return;
    try {
      const data = await radicarFichaInicial(injectedStrapi || strapi, ctx.request?.body || {});
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo radicar la ficha inicial VAP.');
    }
  },
  async obtenerExpediente(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      if (!ref) {
        ctx.status = 400;
        ctx.body = { error: { message: 'Debe indicarse el folio o código VAP del expediente.' } };
        return;
      }
      const soloFolio =
        !hasAuthenticatedUser(ctx) &&
        (ctx.query?.solo_folio === '1' ||
          ctx.query?.solo_folio === 'true' ||
          ctx.query?.scope === 'propietario');
      const ocultarNotas =
        !hasAuthenticatedUser(ctx) &&
        (soloFolio || ctx.query?.incluir_notas === '0' || ctx.query?.incluir_notas === 'false');
      const data = await obtenerExpedientePorFolio(injectedStrapi || strapi, ref, {
        soloPorFolio: soloFolio,
        incluirNotasInternas: !ocultarNotas,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo consultar el expediente VAP.');
    }
  },
  async validarFichaInicial(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const validador = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(body.validador || '');
      const data = await validarFichaInicial(injectedStrapi || strapi, ref, {
        validador,
        notas_internas: body.notas_internas,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo validar la ficha inicial del predio.');
    }
  },
  async registrarCargaDocumental(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const responsableCarga = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(
            body.responsable_carga ||
              body.responsableCarga ||
              body.documentacion_cargada_por ||
              ''
          );
      const data = await registrarCargaDocumental(injectedStrapi || strapi, ref, {
        responsableCarga,
        modo_actor: body.modo_actor === 'propietario' ? 'propietario' : 'operador',
        modo_guardado: body.modo_guardado === 'envio_final' ? 'envio_final' : 'borrador',
        ultimo_paso_wizard: body.ultimo_paso_wizard !== undefined ? Number(body.ultimo_paso_wizard) : undefined,
        ...(body.origen_registro === 'cuenta_verificador' || body.origen_registro === 'cuenta_usuario'
          ? { origen_registro: body.origen_registro }
          : {}),
        ...(typeof body.actor_registro === 'string' && body.actor_registro.trim()
          ? { actor_registro: body.actor_registro.trim() }
          : {}),
        aspectos_evaluados: body.aspectos_evaluados,
        criterios_tecnicos: body.criterios_tecnicos,
        ficha_bloques: body.ficha_bloques,
        datos_privados_propietario: body.datos_privados_propietario,
        archivos_soporte: body.archivos_soporte,
        fase_actual: body.fase_actual,
        estado_proceso: body.estado_proceso,
        fecha_visita: body.fecha_visita,
        notas_internas: body.notas_internas,
        notas: body.notas,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo registrar la carga documental VAP.');
    }
  },
  async emitirDictamen(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const actorAuth = hasAuthenticatedUser(ctx) ? resolverActorStrapi(ctx.state.user) : null;
      const auditor = actorAuth || String(body.auditor || '');
      const aprobado_por = actorAuth || String(body.aprobado_por || auditor);
      const data = await emitirDictamenVap(injectedStrapi || strapi, ref, {
        auditor,
        aprobado_por,
        entidad_revisora: body.entidad_revisora,
        conclusion_auditor: body.conclusion_auditor,
        nota_transparencia: body.nota_transparencia,
        fecha_visita: body.fecha_visita,
        fecha_aprobacion: body.fecha_aprobacion,
        fecha_vencimiento: body.fecha_vencimiento,
        publicado: body.publicado,
        publicar_propiedad: body.publicar_propiedad,
        aspectos_evaluados: body.aspectos_evaluados,
        criterios_tecnicos: body.criterios_tecnicos,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo emitir el dictamen y sello VAP.');
    }
  },
  async solicitarAjustes(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const validador = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(body.validador || '');
      const data = await solicitarAjustesPropietario(injectedStrapi || strapi, ref, {
        validador,
        solicitudes_ajuste: body.solicitudes_ajuste,
        notas_internas: body.notas_internas,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo registrar la solicitud de ajustes del propietario.');
    }
  },
  async responderAjustes(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const responsable = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(body.responsable || body.responsable_carga || body.propietario_nombre || '');
      const data = await responderAjustesPropietario(injectedStrapi || strapi, ref, {
        responsable,
        respuestas_ajuste: body.respuestas_ajuste,
        ficha_bloques: body.ficha_bloques,
        datos_privados_propietario: body.datos_privados_propietario,
        notas: body.notas,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo registrar la subsanación de ajustes del propietario.');
    }
  },
  async aprobarFichaPropietario(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const propietario_nombre = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(body.propietario_nombre || body.aprobado_por_propietario_nombre || '');
      const data = await registrarAprobacionPropietario(injectedStrapi || strapi, ref, {
        propietario_nombre,
        autoriza_publicacion: body.autoriza_publicacion,
        aprueba_ficha_publica: body.aprueba_ficha_publica,
        aprueba_precio_comercial: body.aprueba_precio_comercial,
        precio_aprobado_cop: body.precio_aprobado_cop,
        observaciones_propietario: body.observaciones_propietario,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo registrar la aprobación del propietario.');
    }
  },
  async subirSoporte(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    const strapiInst = injectedStrapi || strapi;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const modo_actor = body.modo_actor === 'propietario' ? 'propietario' : 'operador';
      const responsableCarga = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(
            body.responsable_carga ||
              body.responsableCarga ||
              body.documentacion_cargada_por ||
              ''
          ).trim();

      if (responsableCarga.length < 3) {
        ctx.status = 400;
        ctx.body = { error: { message: 'Debe indicarse quien carga el archivo de soporte (mínimo 3 caracteres).' } };
        return;
      }

      // Verificar compuerta Etapa 1 -> Etapa 2 antes de persistir archivos en la media library
      const previo = await obtenerExpedientePorFolio(strapiInst, ref, {
        soloPorFolio: modo_actor === 'propietario',
        incluirNotasInternas: false,
      });
      if (!previo.ficha_inicial_validada || !previo.carga_documental_habilitada) {
        ctx.status = 400;
        ctx.body = {
          error: {
            message: 'La carga de archivos está bloqueada hasta que se valide la ficha inicial del predio.',
          },
        };
        return;
      }
      if (previo.publicado || previo.estado_proceso === 'publicada') {
        ctx.status = 400;
        ctx.body = { error: { message: 'El expediente VAP ya fue dictaminado y publicado.' } };
        return;
      }

      const rawFiles = ctx.request?.files?.files || ctx.request?.files?.file;
      const fileList = Array.isArray(rawFiles) ? rawFiles : rawFiles ? [rawFiles] : [];
      if (fileList.length === 0) {
        ctx.status = 400;
        ctx.body = { error: { message: 'Debes adjuntar al menos un archivo PDF o imagen (JPG, PNG o WebP).' } };
        return;
      }

      const MIME_PERMITIDOS = new Set([
        'application/pdf',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
      ]);
      for (const file of fileList) {
        const mime = String(file?.mimetype || file?.type || '').toLowerCase();
        const size = Number(file?.size || 0);
        if (!MIME_PERMITIDOS.has(mime)) {
          ctx.status = 400;
          ctx.body = { error: { message: 'Solo se permiten archivos PDF, JPG, PNG o WebP.' } };
          return;
        }
        if (size <= 0 || size > 10 * 1024 * 1024) {
          ctx.status = 400;
          ctx.body = { error: { message: 'Cada archivo de soporte debe pesar entre 1 byte y 10 MB.' } };
          return;
        }
      }

      const uploadService = strapiInst?.plugin?.('upload')?.service?.('upload');
      if (!uploadService?.upload) {
        ctx.status = 503;
        ctx.body = { error: { message: 'El servicio de carga de archivos en Strapi no está disponible.' } };
        return;
      }

      const uploaded = await uploadService.upload({
        data: {},
        files: fileList.length === 1 ? fileList[0] : fileList,
      });
      const uploadedArr = Array.isArray(uploaded) ? uploaded : uploaded ? [uploaded] : [];
      const archivoIds = uploadedArr
        .map((item: any) => Number(item?.id))
        .filter((id: number) => Number.isInteger(id) && id > 0);
      const archivosMeta = uploadedArr
        .map((item: any) => ({
          id: Number(item?.id),
          name: typeof item?.name === 'string' ? item.name : null,
          url: typeof item?.url === 'string' ? item.url : null,
        }))
        .filter((item: any) => Number.isInteger(item.id) && item.id > 0);

      const data = await adjuntarArchivosSoporteVap(strapiInst, ref, {
        responsableCarga,
        modo_actor,
        ...(body.origen_registro === 'cuenta_verificador' || body.origen_registro === 'cuenta_usuario'
          ? { origen_registro: body.origen_registro }
          : {}),
        ...(typeof body.actor_registro === 'string' && body.actor_registro.trim()
          ? { actor_registro: body.actor_registro.trim() }
          : {}),
        archivoIds,
        archivosMeta,
        item_clave: typeof body.item_clave === 'string' ? body.item_clave : null,
        sop_tipo: typeof body.sop_tipo === 'string' ? body.sop_tipo : null,
        sop_ref: typeof body.sop_ref === 'string' ? body.sop_ref : null,
        sop_fecha: typeof body.sop_fecha === 'string' ? body.sop_fecha : null,
        sop_entidad: typeof body.sop_entidad === 'string' ? body.sop_entidad : null,
        notas: body.notas,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudieron adjuntar los archivos de soporte VAP.');
    }
  },
  async quitarSoporte(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const responsable = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(body.responsable || body.responsable_carga || 'Propietario');
      const data = await quitarSoporteItemVap(injectedStrapi || strapi, ref, {
        responsable,
        item_clave: String(body.item_clave || ''),
        archivo_id: Number(body.archivo_id),
        modo_actor: body.modo_actor === 'operador' ? 'operador' : 'propietario',
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo retirar el soporte del expediente.');
    }
  },
  async validarCompletitud(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const validador = hasAuthenticatedUser(ctx)
        ? resolverActorStrapi(ctx.state.user) || ''
        : String(body.validador || '');
      const data = await validarCompletitudVap(injectedStrapi || strapi, ref, {
        validador,
        notas_internas: body.notas_internas,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo validar la completitud de la ficha VAP.');
    }
  },
  async vencerExpiradas(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const data = await vencerEvaluacionesVapExpiradas(injectedStrapi || strapi);
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo ejecutar el barrido de vencimiento VAP.');
    }
  },
  async listarPorCuenta(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const cuentaHash = ctx.query?.cuenta_hash ?? ctx.request?.query?.cuenta_hash;
      const data = await listarExpedientesPorCuenta(injectedStrapi || strapi, cuentaHash);
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudieron consultar los expedientes de esta cuenta.');
    }
  },
  async vincularCuenta(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const ref = String(ctx.params?.ref || '').trim();
      const body = ctx.request?.body || {};
      const cuentaHash = body.cuenta_propietario_hash ?? body.cuenta_hash;
      const data = await vincularCuentaPropietario(injectedStrapi || strapi, ref, cuentaHash);
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo vincular el expediente a la cuenta.');
    }
  },
  async bandejaEquipo(ctx: any) {
    if (!requireVapBridgeOrAdmin(ctx)) return;
    try {
      const qObj = ctx.query || ctx.request?.query || {};
      const data = await listarBandejaEquipoVap(injectedStrapi || strapi, {
        filtro: typeof qObj.filtro === 'string' ? qObj.filtro : undefined,
        q: typeof qObj.q === 'string' ? qObj.q : undefined,
        limit: qObj.limit ? Number(qObj.limit) : undefined,
      });
      ctx.status = 200;
      ctx.body = { data };
    } catch (error: any) {
      responderErrorVap(ctx, error, 'No se pudo cargar la bandeja de expedientes VAP.');
    }
  },
}));
