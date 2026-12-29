/**
 * Parte pura del sitemap: el tipo, la lista estática y la derivación de los
 * índices de bitácora. Vive aparte de `sitemap.ts` para que `node --test`
 * pueda importarla --ese arrastra `./strapi` sin extensión, que el resolver de
 * Node no resuelve—.
 */
export interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

export interface SlugEntry {
  slug: string;
  marca?: string;
  categoria?: string;
  ambito?: 'granja' | 'meliponas' | 'compartido' | null;
  marca_canonica?: 'granja' | 'meliponas' | null;
  tipo_contenido?: string | null;
  ruta_canonica?: string | null;
  updatedAt?: string;
}

// Strapi aún puede devolver `gestion` en filas históricas; la URL pública ya es Hospeda.
export const MARCAS_BITACORA = new Set(['tierras', 'naturaleza', 'meliponas', 'cafe', 'hospeda', 'gestion', 'granja']);

// ── Páginas estáticas (rutas de src/pages sin parámetros) ──
// Los índices de bitácora NO están acá: los deriva `indicesDeBitacora()` desde
// las filas publicadas, que es lo único que sabe si una marca tiene contenido.
export const STATIC_PAGES: Array<[path: string, priority: number, changefreq: SitemapUrl['changefreq']]> = [
  // Hub
  ['/', 1.0, 'daily'],

  // Meliponas
  ['/meliponas/', 0.9, 'daily'],
  ['/meliponas/tienda', 0.9, 'daily'],
  ['/meliponas/polinizacion', 0.8, 'weekly'],
  ['/meliponas/proyectos', 0.8, 'weekly'],
  ['/meliponas/investigacion', 0.7, 'monthly'],
  ['/meliponas/proyectos/lineas/fincas-productivas', 0.7, 'monthly'],
  ['/meliponas/proyectos/lineas/paisajismo-residencial', 0.7, 'monthly'],
  ['/meliponas/proyectos/lineas/prae-educativo', 0.7, 'monthly'],
  ['/meliponas/proyectos/lineas/turismo-naturaleza', 0.7, 'monthly'],
  // Las tres hojas de estándar suben a 0.7: eran nietas de un hub, y ahora son la única
  // trazabilidad publicada — su entrada vive en /meliponas/investigacion.
  ['/meliponas/trazabilidad/cajas', 0.7, 'monthly'],
  ['/meliponas/trazabilidad/miel', 0.7, 'monthly'],
  ['/meliponas/trazabilidad/polinizacion', 0.7, 'monthly'],
  ['/meliponas/nosotros', 0.6, 'monthly'],
  ['/meliponas/ayuda', 0.5, 'monthly'],
  ['/meliponas/contacto', 0.6, 'monthly'],

  // Café
  ['/cafe/', 0.9, 'daily'],
  ['/cafe/menu', 0.8, 'weekly'],
  ['/cafe/recetas', 0.7, 'weekly'],
  ['/cafe/proveedores', 0.7, 'weekly'],
  ['/cafe/visitantes', 0.6, 'monthly'],
  ['/cafe/nosotros', 0.6, 'monthly'],
  ['/cafe/ayuda', 0.5, 'monthly'],
  ['/cafe/contacto', 0.6, 'monthly'],

  // Tierras
  ['/tierras/', 0.9, 'daily'],
  ['/tierras/propiedades', 0.9, 'daily'],
  ['/tierras/comprar', 0.7, 'monthly'],
  ['/tierras/vender', 0.7, 'monthly'],
  ['/tierras/vender/recursos', 0.7, 'monthly'],
  ['/tierras/territorio', 0.7, 'monthly'],
  ['/tierras/protocolo-vap', 0.7, 'monthly'],
  ['/tierras/lab', 0.6, 'monthly'],
  ['/tierras/perfiles', 0.7, 'monthly'],
  ['/tierras/herramientas/gastos-de-cierre', 0.6, 'monthly'],
  ['/tierras/herramientas/evaluacion-vap', 0.6, 'monthly'],
  ['/tierras/herramientas/explorador-escenarios', 0.6, 'monthly'],
  ['/tierras/nosotros', 0.6, 'monthly'],
  ['/tierras/ayuda', 0.5, 'monthly'],
  ['/tierras/contacto', 0.6, 'monthly'],

  // Naturaleza
  ['/naturaleza/', 0.9, 'daily'],
  ['/naturaleza/experiencias', 0.9, 'daily'],
  ['/naturaleza/anfitriones', 0.8, 'weekly'],
  ['/naturaleza/programas', 0.8, 'weekly'],
  ['/naturaleza/se-anfitrion', 0.7, 'monthly'],
  ['/naturaleza/impacto', 0.6, 'monthly'],
  ['/naturaleza/nosotros', 0.6, 'monthly'],
  ['/naturaleza/ayuda', 0.5, 'monthly'],
  ['/naturaleza/contacto', 0.6, 'monthly'],

  // Hospeda
  ['/hospeda/', 0.9, 'daily'],
  ['/hospeda/alojamientos', 0.8, 'weekly'],
  ['/hospeda/experiencias', 0.7, 'weekly'],
  ['/hospeda/propietarios', 0.7, 'monthly'],
  ['/hospeda/propietarios/valoracion', 0.7, 'monthly'],
  ['/hospeda/propietarios/modelo-alianzas', 0.6, 'monthly'],
  ['/hospeda/propietarios/renta-corta', 0.6, 'monthly'],
  ['/hospeda/propietarios/finca-productiva', 0.6, 'monthly'],
  ['/hospeda/propietarios/segunda-residencia', 0.6, 'monthly'],
  ['/hospeda/propietarios/operacion-turistica', 0.6, 'monthly'],
  ['/hospeda/nosotros', 0.6, 'monthly'],
  ['/hospeda/ayuda', 0.5, 'monthly'],
  ['/hospeda/contacto', 0.6, 'monthly'],

  // Granja
  ['/granja/', 0.9, 'daily'],
  ['/granja/laboratorio', 0.8, 'weekly'],
  ['/granja/subsistemas', 0.8, 'weekly'],
  // Las fichas de subsistema conservan sus rutas históricas.
  ['/granja/sistema/agroecosistema-productivo', 0.7, 'monthly'],
  ['/granja/sistema/bioarquitectura', 0.7, 'monthly'],
  ['/granja/sistema/biorefineria-domestica', 0.7, 'monthly'],
  ['/granja/sistema/energia', 0.7, 'monthly'],
  ['/granja/sistema/gemelo-digital', 0.7, 'monthly'],
  ['/granja/sistema/gestion-hidrica', 0.7, 'monthly'],
  ['/granja/servicios', 0.7, 'monthly'],
  ['/granja/tienda', 0.9, 'daily'],
  ['/granja/visitas', 0.8, 'weekly'],
  ['/granja/experimentos', 0.8, 'daily'],
  ['/granja/proyectos', 0.8, 'weekly'],
  ['/granja/nosotros', 0.6, 'monthly'],
  ['/granja/ayuda', 0.5, 'monthly'],
  ['/granja/contacto', 0.6, 'monthly'],

  // Ayuda global
  ['/ayuda/', 0.5, 'monthly'],
  ['/ayuda/usuarios/', 0.4, 'monthly'],
  ['/ayuda/usuarios/explorar-plataforma', 0.4, 'monthly'],
  ['/ayuda/usuarios/marcas', 0.4, 'monthly'],
  ['/ayuda/usuarios/tienda', 0.4, 'monthly'],
  ['/ayuda/usuarios/carrito', 0.4, 'monthly'],
  ['/ayuda/usuarios/pedidos', 0.4, 'monthly'],
  ['/ayuda/usuarios/reservas', 0.4, 'monthly'],
  ['/ayuda/usuarios/herramientas', 0.4, 'monthly'],
  ['/ayuda/usuarios/mi-cuenta', 0.4, 'monthly'],
  ['/ayuda/equipo/', 0.3, 'monthly'],
  ['/ayuda/equipo/configuracion', 0.3, 'monthly'],
  ['/ayuda/equipo/contenido-tipos', 0.3, 'monthly'],
  ['/ayuda/equipo/gestion-reservas', 0.3, 'monthly'],
  ['/ayuda/equipo/ordenes', 0.3, 'monthly'],
  ['/ayuda/equipo/pagos', 0.3, 'monthly'],
  ['/ayuda/equipo/portal-aliados', 0.3, 'monthly'],
  ['/ayuda/equipo/reservas-admin', 0.3, 'monthly'],
  ['/ayuda/equipo/sincronizacion', 0.3, 'monthly'],
  ['/ayuda/equipo/strapi-cms', 0.3, 'monthly'],

  // Legal: solo el índice, porque `legal/_layout.astro:54` sirve las 5 hojas con
  // `noindex, follow`; declararlas sería pedirle a Google que las rastree para
  // que las descarte y llenar el informe de cobertura de "enviado y excluido".
  ['/legal/', 0.3, 'yearly'],
];

/**
 * Una URL de índice por marca que tenga filas publicadas, con el `updatedAt`
 * más reciente de esa marca como `lastmod`. Las marcas sin contenido no emiten:
 * su `/bitacora` sale `noindex, follow` y declararlo sería una señal cruzada.
 */
export function indicesDeBitacora(entries: SlugEntry[]): SitemapUrl[] {
  const marcas = new Set<string>();
  const ultima = new Map<string, string>();

  for (const e of entries) {
    if (!e.marca || !MARCAS_BITACORA.has(e.marca)) continue;
    const marcaPublica = e.marca === 'gestion' ? 'hospeda' : e.marca;
    marcas.add(marcaPublica);
    if (!e.updatedAt) continue;
    const actual = ultima.get(marcaPublica);
    if (!actual || e.updatedAt > actual) ultima.set(marcaPublica, e.updatedAt);
  }

  return [...marcas].map((marca) => ({
    loc: `/${marca}/bitacora`,
    lastmod: ultima.get(marca)?.slice(0, 10),
    changefreq: 'daily' as const,
    priority: 0.8,
  }));
}

/**
 * Preparaciones (`/granja/preparaciones`) sale de datos locales, no de Strapi: la sección,
 * las guías de inocuidad y una URL por receta. Las recetas son contenido estable — cambian
 * cuando se siembra el recetario, no cuando alguien comenta — por eso `monthly` y no `daily`.
 */
export function urlsPreparaciones(recetas: Array<{ id: string }>): SitemapUrl[] {
  return [
    { loc: '/granja/preparaciones', priority: 0.8, changefreq: 'weekly' },
    { loc: '/granja/preparaciones/guias', priority: 0.6, changefreq: 'monthly' },
    ...recetas.map((r) => ({
      loc: `/granja/preparaciones/receta/${r.id}`,
      priority: 0.7,
      changefreq: 'monthly' as const,
    })),
  ];
}

/**
 * Versión de la clave con que el XML del sitemap se cachea en Redis.
 *
 * `src/pages/sitemap.xml.ts` guarda el documento completo y el Redis es un contenedor aparte,
 * así que un `docker compose build` NO limpia la clave: medido el 2026-09-24, el origen seguía
 * sirviendo 185 URLs con las 5 hojas de `/legal` que el código había dejado de declarar cinco
 * horas antes. Cada vez que cambie la lógica de `collectSitemapUrls` se sube este número y el
 * proceso nuevo escribe en una clave que todavía nadie pobló. La v1 (sin sufijo) quedó
 * envenenada en producción y no se vuelve a leer.
 */
export const VERSION_SITEMAP = 16;

export function claveSitemap(): string {
  return `sitemap:xml:v${VERSION_SITEMAP}`;
}
