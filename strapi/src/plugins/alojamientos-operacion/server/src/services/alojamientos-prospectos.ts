import { normalizarProspectoAlojamiento, proponerAptitudesHipotesis } from '../../../../../utils/alojamientos-prospecto.mjs';

const PROPERTY_UID = 'api::propiedad-gestion.propiedad-gestion';
const INTENTION_UID = 'api::intencion.intencion';
const APTITUDE_UID = 'api::activo-intencion.activo-intencion';

/**
 * Creates or refreshes an unpublished prospect from owner-declared data.
 * Contact details are deliberately excluded; they stay in the central CRM.
 */
export async function guardarProspectoValoracion(strapi: any, input: any) {
  const prospect = normalizarProspectoAlojamiento(input);
  const hypotheses = proponerAptitudesHipotesis(prospect);
  const intentions = hypotheses.length
    ? await strapi.db.query(INTENTION_UID).findMany({
      where: { slug: { $in: hypotheses.map((item: any) => item.slug) }, activa: true },
      select: ['id', 'slug'],
      limit: 20,
    })
    : [];
  const intentionBySlug = new Map((intentions || []).map((item: any) => [item.slug, item]));
  if (hypotheses.some((item: any) => !intentionBySlug.has(item.slug))) {
    throw new Error('El catálogo de intenciones aún no está disponible.');
  }

  const data = {
    titulo: `Prospecto de alojamiento · ${prospect.municipio}`,
    slug: `prospecto-alojamiento-${prospect.folio}`,
    tipo_alojamiento: 'por_definir',
    modelo_alianza: 'por_definir',
    tipo_gestion: prospect.objetivo_gestion,
    capa_secundaria: null,
    dias_uso_propietario_mes: prospect.dias_uso_propietario_mes,
    estado: 'prospecto',
    publicado: false,
    es_destacado: false,
    ubicacion_municipio: prospect.municipio,
    area_hectareas: prospect.area_hectareas,
    aliado_reservas_document_id: null,
    ...(prospect.cuenta_propietario_hash ? { cuenta_propietario_hash: prospect.cuenta_propietario_hash } : {}),
    prospecto_referencia: prospect.folio,
    prospecto_detalle: {
      interes_capa_secundaria: prospect.interes_capa_secundaria,
      restricciones_propietario: prospect.restricciones_propietario,
      capacidades_predio: prospect.capacidades_predio,
      origen_datos: 'declaracion_propietario',
      estado_revision: 'pendiente_visita',
    },
  };

  const propertyQuery = strapi.db.query(PROPERTY_UID);
  let property = await propertyQuery.findOne({ where: { prospecto_referencia: prospect.folio } });
  if (property) {
    if (property.estado !== 'prospecto' || property.publicado || property.aliado_reservas_document_id) {
      throw new Error('Este folio ya no corresponde a un prospecto editable.');
    }
    await propertyQuery.update({ where: { id: property.id }, data });
    property = { ...property, ...data };
  } else {
    try {
      property = await propertyQuery.create({ data });
    } catch (error) {
      // A concurrent retry can win the unique folio constraint. Re-read and
      // update that same unpublished prospect instead of creating a duplicate.
      property = await propertyQuery.findOne({ where: { prospecto_referencia: prospect.folio } });
      if (!property) throw error;
      if (property.estado !== 'prospecto' || property.publicado || property.aliado_reservas_document_id) {
        throw new Error('Este folio ya no corresponde a un prospecto editable.');
      }
      await propertyQuery.update({ where: { id: property.id }, data });
      property = { ...property, ...data };
    }
  }

  const existingAptitudes = await strapi.db.query(APTITUDE_UID).findMany({
    where: { propiedad_gestion: { id: property.id } },
    populate: ['intencion'],
    limit: 100,
  });
  const proposedSlugs = new Set(hypotheses.map((item: any) => item.slug));

  // Refresh generated hypotheses without overwriting a staff verification.
  for (const previous of existingAptitudes || []) {
    if (previous.estado_verificacion === 'hipotesis' && !proposedSlugs.has(previous.intencion?.slug)) {
      await strapi.db.query(APTITUDE_UID).delete({ where: { id: previous.id } });
    }
  }

  for (const hypothesis of hypotheses) {
    const intention: any = intentionBySlug.get(hypothesis.slug);
    const existing = (existingAptitudes || []).find((item: any) => item.intencion?.slug === hypothesis.slug);
    if (existing && existing.estado_verificacion !== 'hipotesis') continue;
    const aptitudeData = {
      aptitud: hypothesis.aptitud,
      es_principal: false,
      es_secundaria: false,
      estado_verificacion: 'hipotesis',
      verificada_por: null,
      verificada_en: null,
      notas: `Hipótesis preliminar según capacidades declaradas: ${hypothesis.senales_declaradas.join(', ')}. Pendiente de visita y verificación.`,
      propiedad_gestion: property.id,
      intencion: intention.id,
    };
    if (existing) await strapi.db.query(APTITUDE_UID).update({ where: { id: existing.id }, data: aptitudeData });
    else await strapi.db.query(APTITUDE_UID).create({ data: aptitudeData });
  }

  return {
    folio: prospect.folio,
    slug: property.slug,
    estado: 'prospecto',
    publicado: false,
    aptitudesHipotesis: hypotheses.length,
  };
}
