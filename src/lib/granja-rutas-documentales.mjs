/** Redirige únicamente si el proyecto publicado corresponde al destino declarado. */
export function destinoDocumental(ficha, proyecto) {
  if (!ficha?.tipo_contenido || ficha.tipo_contenido === 'experimento') return null;
  const destinosDirectos = {
    'gemelo-digital-granja': '/granja/sistema/gemelo-digital',
    'bioarquitectura': '/granja/sistema/bioarquitectura',
    'marco-regulatorio-sistema-autosustentable': '/granja/bitacora',
    'modelo-financiero-granja-peri-urbana': '/granja/proyectos',
    'definicion-y-viabilidad-del-sistema': '/granja/#organismo',
  };
  // El ancla #organismo vive ahora en /granja/subsistemas/. Las fichas del CMS
  // siguen declarando la ruta canónica histórica hasta su actualización manual.
  const destinosRemapeados = {
    '/granja/#organismo': '/granja/subsistemas#organismo',
  };
  if (ficha.slug && destinosDirectos[ficha.slug] === ficha.ruta_canonica) return destinosRemapeados[ficha.ruta_canonica] || ficha.ruta_canonica;
  if (!proyecto?.slug) return null;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(proyecto.slug)) return null;
  const destino = `/granja/proyectos/${proyecto.slug}`;
  return ficha.ruta_canonica === destino ? destino : null;
}
