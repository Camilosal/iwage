import { SIMULADOR_URL, INTRANET_URL } from './tools';
import { meliponas } from './brands/meliponas';
import { urlMarca } from '../lib/brand-domains';
export const SITE = {
  name: 'Iwagé',
  tagline: 'Meliponario & Biotecnología Nativa',
  url: process.env.APP_URL || 'https://iwage.co',
  whatsapp: '+573026693366',
  email: 'info@iwage.co',
  instagram: '@iwage.meliponario',
  location: 'Corredor Ambalá, Ibagué, Tolima',
} as const;

export type NavChild = { label: string; href: string; external?: boolean };
export type NavItem = { label: string; href?: string; children?: NavChild[] };

// El grupo «Herramientas» se disolvió: su hoja (el panel) y la principal de trazabilidad ya no
// existen. Los dos accesos externos —Modelador e Intranet— viven ahora en «Recursos», que es lo
// que quedaba de ese menú una vez borradas las dos páginas internas.
//
// Estándar de «Ayuda»: dentro de la navegación de una marca, Ayuda apunta al centro de ayuda del
// propio subsitio (/meliponas/ayuda), no al hub genérico (/ayuda/). Las seis marcas tienen hoja
// propia y las seis configs de `src/config/brands/` ya lo cumplían; esta línea era la única que
// se salía. El hub genérico sigue siendo la puerta del ecosistema completo — desde /legal/ y desde
// el cierre «Guía de uso» de cada ayuda de marca, que son los dos sitios donde tiene sentido.
export const NAV_LINKS: NavItem[] = [
  { label: 'Tienda', href: urlMarca('meliponas', '/meliponas/tienda') },
  { label: 'Polinización', href: urlMarca('meliponas', '/meliponas/polinizacion') },
  { label: 'Proyectos', href: urlMarca('meliponas', '/meliponas/proyectos') },
  { label: 'I+D', href: urlMarca('meliponas', '/meliponas/investigacion') },
  {
    label: 'Recursos',
    href: urlMarca('meliponas', '/meliponas/bitacora'),
    children: [
      { label: 'Bitácora', href: urlMarca('meliponas', '/meliponas/bitacora') },
      { label: 'Quiénes Somos', href: urlMarca('meliponas', '/meliponas/nosotros') },
      { label: 'Ayuda', href: urlMarca('meliponas', '/meliponas/ayuda') },
      { label: 'Legal y Políticas', href: '/legal/' },
      { label: 'Contacto', href: urlMarca('meliponas', '/meliponas/contacto') },
      { label: 'Modelador Técnico Financiero ↗', href: SIMULADOR_URL, external: true },
      { label: 'Intranet de Planeación ↗', href: INTRANET_URL, external: true },
    ],
  },
];

// Flat list (dropdown children inlined) — used by the Footer
export const NAV_FLAT_LINKS: NavChild[] = NAV_LINKS.flatMap((item) =>
  item.children ? item.children : [{ label: item.label, href: item.href as string }],
);

export const SEO = {
  // `SEO.home` es la portada del Meliponario, no la del ecosistema (la única llamada está en
  // `src/pages/meliponas/index.astro:141`). Se lee de la configuración de marca en vez de
  // reescribirse: eran dos copias literales del mismo título y la misma descripción, y la
  // descripción vive además en el JSON-LD de la organización, en el pie de marca y en la tarjeta
  // del hub — editarlas por separado garantiza que algún día digan cosas distintas.
  home: {
    title: meliponas.seo.defaultTitle,
    description: meliponas.seo.defaultDescription,
  },
  tienda: {
    title: 'Tienda Iwagé · Miel Angelita · Cajas INPA y AF · Kits meliponicultura',
    description:
      'Consulta el catálogo de Iwagé Meliponario, las presentaciones, los precios y la disponibilidad por producto. Confirma entrega y condiciones de pago antes de finalizar tu pedido.',
  },
  polinizacion: {
    title: 'Polinización asistida con meliponas por cultivo · Iwagé',
    description:
      'Diseño e implementación de polinización asistida personalizada según cultivo, variedad, floración, colonias disponibles y manejo del predio.',
  },
  proyectos: {
    title: 'Implementación de proyectos con meliponas · Iwagé Meliponario',
    description:
      'Diseñamos e implementamos meliponarios educativos, sistemas para fincas productivas, experiencias de naturaleza y espacios residenciales.',
  },
  investigacion: {
    title: 'Investigación y Desarrollo en Meliponicultura · Iwagé',
    description:
      'Proyecto de investigación aplicada del Meliponario Iwagé. Sus líneas conectan biología, manejo, producción, viabilidad, transferencia y estándares con experimentos y evidencia documentada.',
  },
  trazabilidadMiel: {
    title: 'Información de miel por lote · Iwagé Meliponario',
    description:
      'La información de origen, manejo, análisis y conservación se publicará por lote cuando esté respaldada por registros verificables.',
  },
  trazabilidadCajas: {
    title: 'Información de cajas para meliponicultura · Iwagé',
    description:
      'La ficha de cada caja y cualquier dato de monitoreo o historial requieren registros verificables antes de su publicación.',
  },
  trazabilidadPolinizacion: {
    title: 'Protocolo interno de polinización · Iwagé Meliponario',
    description:
      'Diagnóstico del predio, revisión de colonias y seguimiento con variables y método acordados por escrito antes de iniciar el servicio.',
  },
  nosotros: {
    title: 'Nosotros · Historia y territorio · Iwagé Meliponario',
    description:
      'Un proyecto que nació de la observación del territorio, la identidad Pijao y el deseo de construir economía local sin extractivismo.',
  },
  contacto: {
    title: 'Contacto · Hablemos de tu proyecto · Iwagé',
    description:
      'Cuéntanos qué tienes en mente y qué necesitas resolver. El equipo revisará tu solicitud por el canal indicado.',
  },
} as const;
