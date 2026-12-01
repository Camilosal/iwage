export interface CompuertaExperienciaResultado {
  publicable: boolean;
  errores: string[];
}

function tieneSafetyContent(sc: unknown): boolean {
  if (!sc) return false;
  if (typeof sc === 'string') return sc.trim().length >= 5;
  if (typeof sc === 'object' && !Array.isArray(sc)) {
    return Object.values(sc as Record<string, unknown>).some((v) => typeof v === 'string' && v.trim().length >= 3);
  }
  if (Array.isArray(sc)) return sc.length > 0;
  return false;
}

function tieneResponsable(exp: Record<string, any>): boolean {
  if (Array.isArray(exp.anfitriones) && exp.anfitriones.length > 0) return true;
  if (Array.isArray(exp.anfitriones?.connect) && exp.anfitriones.connect.length > 0) return true;
  if (Array.isArray(exp.anfitriones_data) && exp.anfitriones_data.length > 0) return true;
  if (exp.anfitriones_data && typeof exp.anfitriones_data === 'object' && Object.keys(exp.anfitriones_data).length > 0) return true;
  if (typeof exp.etiquetas_personalizadas?.aliado === 'string' && exp.etiquetas_personalizadas.aliado.trim().length >= 2) return true;
  return false;
}

export function evaluarCompuertaExperiencia(exp: Record<string, any>): CompuertaExperienciaResultado {
  const errores: string[] = [];

  const tieneHero = Boolean(
    exp?.imagen_hero &&
      (typeof exp.imagen_hero === 'number' ||
        exp.imagen_hero.id ||
        exp.imagen_hero.url),
  );
  if (!tieneHero) errores.push('Falta imagen_hero de portada cargada en Media.');

  const resumen = typeof exp?.resumen === 'string' && exp.resumen.trim()
    ? exp.resumen.trim()
    : typeof exp?.seo_descripcion === 'string'
      ? exp.seo_descripcion.trim()
      : '';
  if (resumen.length < 5) errores.push('Falta resumen o descripción comercial.');

  if (!exp?.duracion || !String(exp.duracion).trim()) {
    errores.push('Falta especificar la duración de la experiencia.');
  }

  if (!exp?.cupo_maximo_desc || !String(exp.cupo_maximo_desc).trim()) {
    errores.push('Falta especificar el cupo máximo.');
  }

  if (!tieneSafetyContent(exp?.safety_content)) {
    errores.push('Falta protocolo de seguridad (safety_content).');
  }

  if (!tieneResponsable(exp)) {
    errores.push('Falta asignar un responsable/anfitrión o aliado operador.');
  }

  const estadoRevision = String(exp?.estado_revision || 'borrador');
  const verificadaPor = typeof exp?.verificada_por === 'string' ? exp.verificada_por.trim() : '';
  const aliadoRef = typeof exp?.etiquetas_personalizadas?.aliado === 'string' ? exp.etiquetas_personalizadas.aliado.trim() : '';

  if (estadoRevision !== 'aprobado') {
    errores.push('La experiencia debe tener estado_revision="aprobado" antes de publicarse.');
  } else if (verificadaPor.length < 2) {
    errores.push('La aprobación requiere identificar al validador (verificada_por).');
  } else if (aliadoRef && verificadaPor.toLowerCase() === aliadoRef.toLowerCase()) {
    errores.push('El validador que aprueba la experiencia debe ser distinto del aliado.');
  }

  return { publicable: errores.length === 0, errores };
}
