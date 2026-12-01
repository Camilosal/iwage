/**
 * Slugs del primer catálogo de pruebas editoriales. Su contenido histórico se
 * conserva en el CMS y el manifiesto, pero ya no se publica como experimento.
 * Cada ruta antigua apunta al destino canónico definido al migrar la cartera.
 */
export const DESTINOS_INICIALES_RECLASIFICADOS: Record<string, string> = {
  'meliponario-iwage': '/granja/proyectos/meliponario-iwage',
  'agroecosistema-productivo': '/granja/proyectos/huerta-intensiva-pequena-escala',
  'biorefineria-domestica': '/granja/proyectos/bioconversion-mosca-soldado-negra',
  'gestion-hidrica-ciclo-cerrado': '/granja/proyectos/uso-eficiente-agua-produccion-agricola',
  'sistema-solar-off-grid': '/granja/proyectos/abastecimiento-energetico-autonomo',
  'sistema-autosustentable-iwage': '/granja/proyectos/integracion-aves-cultivos-compostaje',
  'gemelo-digital-granja': '/granja/sistema/gemelo-digital',
  'bioarquitectura': '/granja/sistema/bioarquitectura',
  'marco-regulatorio-sistema-autosustentable': '/granja/bitacora',
  'modelo-financiero-granja-peri-urbana': '/granja/proyectos',
  'definicion-y-viabilidad-del-sistema': '/granja/subsistemas#organismo',
};

const slugsRetirados = new Set(Object.keys(DESTINOS_INICIALES_RECLASIFICADOS));

export function destinoInicialReclasificado(slug?: string | null): string | null {
  return slug ? DESTINOS_INICIALES_RECLASIFICADOS[slug] || null : null;
}

export function esExperimentoDeCartera(experimento: { slug?: string | null; tipo_contenido?: string | null } | null | undefined): boolean {
  return experimento?.tipo_contenido === 'experimento' && !!experimento.slug && !slugsRetirados.has(experimento.slug);
}
