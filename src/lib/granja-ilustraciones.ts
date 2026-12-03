/**
 * Retrato ilustrado de cada proyecto y experimento de la cartera. La clave es el slug
 * de Strapi; son assets del repo en public/images/ilustraciones/, no Strapi: contenido
 * atado al código, no editorial (mismo criterio que IMAGEN_SUBSISTEMA). Se usan solo
 * cuando la entidad no tiene imagen propia, antes del fallback genérico hero-granja.
 */
export const ILUSTRACION_PROYECTO: Record<string, string> = {
  'uso-eficiente-agua-produccion-agricola': '/images/ilustraciones/proy-uso-eficiente-agua-produccion-agricola.webp',
  'abastecimiento-energetico-autonomo': '/images/ilustraciones/proy-abastecimiento-energetico-autonomo.webp',
  'recuperacion-nutrientes-compostaje': '/images/ilustraciones/proy-recuperacion-nutrientes-compostaje.webp',
  'bioconversion-mosca-soldado-negra': '/images/ilustraciones/proy-bioconversion-mosca-soldado-negra.webp',
  'meliponario-iwage': '/images/ilustraciones/proy-meliponario-iwage.webp',
  'produccion-avicola-eficiente': '/images/ilustraciones/proy-produccion-avicola-eficiente.webp',
  'huerta-intensiva-pequena-escala': '/images/ilustraciones/proy-huerta-intensiva-pequena-escala.webp',
  'integracion-aves-cultivos-compostaje': '/images/ilustraciones/proy-integracion-aves-cultivos-compostaje.webp',
  'agroforesteria-productiva-biodiversidad': '/images/ilustraciones/proy-agroforesteria-productiva-biodiversidad.webp',
  'modelo-iwage': '/images/ilustraciones/proy-modelo-iwage.webp',
};

export const ILUSTRACION_EXPERIMENTO: Record<string, string> = {
  'metodologia-gobernanza-cartera-iwage': '/images/ilustraciones/exp-metodologia-gobernanza-cartera-iwage.webp',
  'participacion-alianzas-reciprocidad-iwage': '/images/ilustraciones/exp-participacion-alianzas-reciprocidad-iwage.webp',
  'demanda-transferencia-soluciones-iwage': '/images/ilustraciones/exp-demanda-transferencia-soluciones-iwage.webp',
  'viabilidad-financiera-fases-modelo-iwage': '/images/ilustraciones/exp-viabilidad-financiera-fases-modelo-iwage.webp',
  'matriz-legal-regulatoria-modelo-iwage': '/images/ilustraciones/exp-matriz-legal-regulatoria-modelo-iwage.webp',
  'caracterizacion-tecnica-modelo-iwage': '/images/ilustraciones/exp-caracterizacion-tecnica-modelo-iwage.webp',
  'linea-base-tecnico-economica-unidad-avicola': '/images/ilustraciones/exp-linea-base-tecnico-economica-unidad-avicola.webp',
  'comparacion-manejo-por-cama-huerta': '/images/ilustraciones/exp-comparacion-manejo-por-cama-huerta.webp',
  'implementacion-acompanada-otros-predios': '/images/ilustraciones/exp-implementacion-acompanada-otros-predios.webp',
  'division-establecimiento-colonias': '/images/ilustraciones/exp-division-establecimiento-colonias.webp',
  'viabilidad-economica-productos-servicios-meliponario': '/images/ilustraciones/exp-viabilidad-economica-productos-servicios-meliponario.webp',
  'cosecha-trazabilidad-conservacion-miel': '/images/ilustraciones/exp-cosecha-trazabilidad-conservacion-miel.webp',
  'comparacion-funcional-cajas-inpa-af': '/images/ilustraciones/exp-comparacion-funcional-cajas-inpa-af.webp',
  'estabilidad-manejo-colonias-meliponario': '/images/ilustraciones/exp-estabilidad-manejo-colonias-meliponario.webp',
};

export function ilustracionProyecto(slug?: string | null): string | undefined {
  return slug ? ILUSTRACION_PROYECTO[slug] : undefined;
}

export function ilustracionExperimento(slug?: string | null): string | undefined {
  return slug ? ILUSTRACION_EXPERIMENTO[slug] : undefined;
}

export const ILUSTRACION_BITACORA: Record<string, string> = {
  'como-se-deben-documentar-los-experimentos': '/images/ilustraciones/bit-documentar-experimentos.webp',
  'los-sistemas-de-la-granja-autosustentable-definicion-estructura-y-componentes': '/images/ilustraciones/bit-sistemas-granja.webp',
  'que-es-realmente-una-granja-autosustentable': '/images/ilustraciones/bit-que-es-granja.webp',
  'que-es-un-experimento-en-una-granja-autosustentable': '/images/ilustraciones/bit-que-es-experimento.webp',
  'reglamento-laboratorio-vivo': '/images/ilustraciones/bit-reglamento-laboratorio.webp',
};

export function ilustracionBitacora(slug?: string | null): string | undefined {
  return slug ? ILUSTRACION_BITACORA[slug] : undefined;
}
