type SeedStrapi = { db: { query: (uid: string) => { findOne: (args: unknown) => Promise<any>; create: (args: unknown) => Promise<any> } }; log: { info: (message: string) => void; warn: (message: string) => void } };

export const INTENCIONES = [
  { slug: 'desaparecer', nombre_huesped: 'Desaparecer un fin de semana', descripcion_corta: 'Silencio, privacidad y nada que resolver', orden: 1, senales_clave: ['distancia_vecino_m', 'ruido_db', 'acceso_independiente'] },
  { slug: 'pareja', nombre_huesped: 'Escapada en pareja', descripcion_corta: 'Un lugar para ustedes dos', orden: 2, senales_clave: ['acceso_independiente', 'distancia_vecino_m', 'zona_intima'] },
  { slug: 'naturaleza', nombre_huesped: 'Respirar naturaleza', descripcion_corta: 'Aves, senderos y agua cerca', orden: 3, senales_clave: ['aves_documentadas', 'senderos_propios', 'fuente_agua'] },
  { slug: 'experiencia', nombre_huesped: 'Vivir una experiencia', descripcion_corta: 'Retiros, talleres y rutas con anfitriones locales', orden: 4, senales_clave: ['paquetes_activos', 'aliados_disponibles'] },
  { slug: 'celebrar', nombre_huesped: 'Celebrar con los míos', descripcion_corta: 'Espacio, mesa larga y tranquilidad', orden: 5, senales_clave: ['aforo_max', 'parqueo_vehiculos', 'zona_social'] },
  { slug: 'trabajar', nombre_huesped: 'Trabajar con vista', descripcion_corta: 'Internet verificado y silencio', orden: 6, senales_clave: ['mbps_bajada', 'escritorio', 'enchufes'] },
  { slug: 'explorar', nombre_huesped: 'Explorar el Tolima', descripcion_corta: 'Un punto de partida bien ubicado', orden: 7, senales_clave: ['minutos_a_atractivos', 'ruta_sugerida'] },
  { slug: 'probar_finca', nombre_huesped: 'Probar la vida de finca', descripcion_corta: 'Cosecha, café y campo de verdad', orden: 8, senales_clave: ['produccion_activa', 'actividades_participativas'] },
].map((item) => ({
  ...item,
  icono: ({ desaparecer: 'moon', pareja: 'heart', naturaleza: 'leaf', experiencia: 'sparkles', celebrar: 'party-popper', trabajar: 'laptop', explorar: 'map', probar_finca: 'sprout' } as Record<string, string>)[item.slug],
  activa: true,
}));

export const SENALES = [
  ['distancia_vecino_m', 'Distancia al vecino más cercano', 'numerico', 'm'],
  ['ruido_db', 'Ruido ambiental', 'numerico', 'dB'],
  ['acceso_independiente', 'Acceso independiente', 'booleano', ''],
  ['zona_intima', 'Zona de privacidad', 'booleano', ''],
  ['aves_documentadas', 'Aves documentadas', 'booleano', ''],
  ['senderos_propios', 'Senderos propios', 'booleano', ''],
  ['fuente_agua', 'Fuente de agua cercana', 'booleano', ''],
  ['aforo_max', 'Aforo máximo', 'numerico', 'personas'],
  ['parqueo_vehiculos', 'Cupos de parqueo', 'numerico', 'vehículos'],
  ['zona_social', 'Zona social habilitada', 'booleano', ''],
  ['mbps_bajada', 'Velocidad de descarga medida', 'numerico', 'Mbps'],
  ['escritorio', 'Puesto de trabajo', 'booleano', ''],
  ['enchufes', 'Tomas eléctricas accesibles', 'numerico', 'unidades'],
  ['minutos_a_atractivos', 'Tiempo a atractivos cercanos', 'numerico', 'min'],
  ['ruta_sugerida', 'Ruta local sugerida', 'enum', ''],
  ['produccion_activa', 'Producción agropecuaria activa', 'booleano', ''],
  ['actividades_participativas', 'Actividades participativas disponibles', 'booleano', ''],
  ['apto_ninos', 'Apto para niños', 'booleano', ''],
  ['acepta_mascotas', 'Acepta mascotas', 'booleano', ''],
  ['piscina_protegida', 'Piscina con protección', 'booleano', ''],
  ['cobertura_movil', 'Cobertura de telefonía móvil', 'booleano', ''],
  ['paquetes_activos', 'Paquetes activos para la estadía', 'numerico', 'paquetes'],
  ['aliados_disponibles', 'Aliados disponibles para experiencias', 'numerico', 'aliados'],
  ['altitud_msnm', 'Altitud sobre el nivel del mar', 'numerico', 'm s. n. m.'],
  ['especies_aves_registradas', 'Especies de aves registradas', 'numerico', 'especies'],
  ['distancia_zonas_comunes_m', 'Distancia a zonas comunes', 'numerico', 'm'],
  ['empleos_locales', 'Empleos locales verificados', 'numerico', 'empleos'],
].map(([slug, nombre, tipo, unidad]) => ({ slug, nombre, tipo, unidad, icono: slug, intenciones_relevantes: INTENCIONES.filter((i) => i.senales_clave.includes(slug)).map((i) => i.slug), activa: true }));

async function createMissing(strapi: SeedStrapi, uid: string, rows: Array<Record<string, unknown>>): Promise<number> {
  let created = 0;
  for (const data of rows) {
    const existing = await strapi.db.query(uid).findOne({ where: { slug: data.slug } });
    if (!existing) {
      await strapi.db.query(uid).create({ data });
      created += 1;
    }
  }
  return created;
}

/** Seed append-only, keyed by stable slugs; never overwrites editorial changes. */
export async function seedAlojamientosCatalogos(strapi: SeedStrapi): Promise<void> {
  try {
    const intenciones = await createMissing(strapi, 'api::intencion.intencion', INTENCIONES);
    const senales = await createMissing(strapi, 'api::senal.senal', SENALES);
    if (intenciones || senales) strapi.log.info(`[alojamientos] Catálogos iniciales agregados: ${intenciones} intenciones, ${senales} señales`);
  } catch (error) {
    strapi.log.warn(`[alojamientos] No se pudieron sembrar catálogos: ${(error as Error).message}`);
  }
}
