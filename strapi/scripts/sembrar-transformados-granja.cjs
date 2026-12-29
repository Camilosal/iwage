/**
 * Siembra los transformados de la tienda de la Granja (velas, jabones, elaborados) y la línea de
 * setas como BORRADORES de Strapi. El nombre se quedó corto cuando entraron las setas: el seed es
 * uno solo porque comparte la mecánica (Document Service, idempotencia por slug, cero credenciales)
 * y así el catálogo completo de la campaña se revisa y se reproduce en un solo lugar.
 *
 * Por qué por Document Service y no por REST: los tokens de API disponibles sobre
 * iwage_strapi no tienen alcance de escritura en `api::producto.producto` (403 medido), y
 * crear por API REST con `publishedAt` publicaría de una vez. Aquí cada fila nace en
 * `status: 'draft'`, así que el ciclo es: sembrar → revisar precios y afirmaciones en el
 * admin → publicar lo que resista la revisión. El lifecycle de producto solo sincroniza con
 * app_reservas cuando existe versión publicada, así que un borrador no inventa recursos.
 *
 * Uso (dentro del contenedor, donde vive node_modules):
 *   docker compose cp data/app_iwage/strapi/scripts/sembrar-transformados-granja.cjs iwage_strapi:/app/sembrar-transformados-granja.cjs
 *   docker exec iwage_strapi node /app/sembrar-transformados-granja.cjs --dry-run
 *   docker exec iwage_strapi node /app/sembrar-transformados-granja.cjs
 *
 * Idempotente: si el slug ya existe en cualquier estado (borrador o publicado) se salta la
 * fila; nunca duplica ni sobrescribe trabajo ajeno.
 */

const UID = 'api::producto.producto';
const DRY_RUN = process.argv.includes('--dry-run');

// Precios en COP, sugeridos y sin IVA explícito: el dueño de la granja los revisa antes de publicar.
const CATALOGO = [
  // ── Velas ──────────────────────────────────────────────
  {
    nombre: 'Vela de cera de soya 8 oz',
    slug: 'vela-soya-8-oz',
    sku: 'GRA-VEL-SOY-08',
    categoria: 'velas',
    precio: 26000,
    presentacion: '8 oz (~225 g) · vidrio reutilizable',
    descripcion_corta: 'Vela vegetal de cera de soya, vertida en lote pequeño en la granja.',
    descripcion: 'Cera de soya vegetal derretida a baja temperatura, mecha de algodón sin tratar y perfume solo de aceites esenciales. Se vierte en la granja en lotes cortos, se etiqueta con la fecha del vertido y se cura antes de salir. El vidrio se puede reutilizar como vaso o para sembrar.',
    peso_gramos: 380,
    dimensiones: 'Ø 7 × 8 cm',
    tiempo_entrega: 'Vertido bajo pedido · 3-5 días',
    tags: ['cera-vegetal', 'mecha-algodon', 'lote-pequeno', 'vidrio-reutilizable'],
    orden: 1,
    destacado: true,
    familia: 'vela-soya',
    eje_variacion: 'Tamaño',
    etiqueta_variacion: '8 oz',
    diferenciadores: [
      { titulo: 'Cera vegetal, no parafina', descripcion: 'La parafina deriva del petróleo. Aquí se usa cera de soya, que arde más lento y a menor temperatura: la misma vela dura más horas.', icono: 'leaf' },
      { titulo: 'Lote y fecha en la etiqueta', descripcion: 'Cada unidad declara cuándo se virtió. Si algo sale mal en un lote, se sabe cuál es.', icono: 'qr-code' },
      { titulo: 'Frasco que sigue sirviendo', descripcion: 'El vidrio no se tira: sirve como vaso, portalápices o para sembrar hierbas en la cocina.', icono: 'recycle' },
    ],
    guia_uso: [
      { titulo: 'Primer encendido', descripcion: 'Deja que la funda se derrita hasta los bordes antes de apagar. Evita que se formen túneles.', icono: 'flame' },
      { titulo: 'Recorta la mecha', descripcion: 'A 5 mm antes de cada uso. Una mecha larga hace humo y huele a quemado.', icono: 'scissors' },
      { titulo: 'Máximo 4 horas', descripcion: 'No la dejes ardiendo más de 4 horas seguidas y nunca sin supervisión.', icono: 'timer' },
      { titulo: 'Guarda el frasco', descripcion: 'Límpialo con agua tibia y reutilízalo, o tráelo en la próxima visita a la granja.', icono: 'recycle' },
    ],
    faq: [
      { pregunta: '¿La cera de soya es de la granja?', respuesta: 'No. La cera de soya se compra fuera: en la granja se hace la formulación, el vertido, el curado y el etiquetado. Lo nuestro es el proceso y el lote, no el grano.' },
      { pregunta: '¿Cuánto dura?', respuesta: 'Una vela de 8 oz de cera de soya rinde entre 30 y 40 horas de quema, según el ambiente y cómo se recorte la mecha.' },
      { pregunta: '¿Aroma a qué?', respuesta: 'El aroma viene de aceites esenciales, no de fragancias sintéticas. La referencia de cada lote se declara en la etiqueta.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'Dónde se vierte', descripcion: 'Los transformados se elaboran en la bio-refinería de la granja, el mismo subsistema que produce el compost.', url: '/granja/sistema/biorefineria-domestica', emoji: 'flask-conical' },
      { marca: 'Iwagé Meliponario', titulo: 'Las otras velas', descripcion: 'Si lo que buscas es cera de abeja de meliponas, en el meliponario se documenta cuánta cera deja cada colmena.', url: '/meliponas/tienda', emoji: 'bug' },
    ],
  },
  {
    nombre: 'Vela de cera de soya 12 oz',
    slug: 'vela-soya-12-oz',
    sku: 'GRA-VEL-SOY-12',
    categoria: 'velas',
    precio: 36000,
    presentacion: '12 oz (~340 g) · vidrio reutilizable',
    descripcion_corta: 'La misma fórmula de 8 oz en formato largo, para uso diario.',
    descripcion: 'Misma cera de soya, misma mecha de algodón y el mismo curado que la presentación de 8 oz, en un formato que rinde más horas de quema continua. Pensada para quien enciende a diario y no quiere estar reponiendo cada semana.',
    peso_gramos: 500,
    dimensiones: 'Ø 8 × 10 cm',
    tiempo_entrega: 'Vertido bajo pedido · 3-5 días',
    tags: ['cera-vegetal', 'formato-largo'],
    orden: 2,
    familia: 'vela-soya',
    eje_variacion: 'Tamaño',
    etiqueta_variacion: '12 oz',
  },
  {
    nombre: 'Vela de cera de abeja',
    slug: 'vela-cera-abeja',
    sku: 'GRA-VEL-ABE-01',
    categoria: 'velas',
    precio: 32000,
    presentacion: 'Pillar ~180 g · cera sin mezclar',
    descripcion_corta: 'Pillar de cera de abeja pura, sin parafina, moldeado en la granja.',
    descripcion: 'Cera de abeja limpia y fundida en la granja, sin mezcla con parafina ni colorantes, vertida en molde para quedar en pillar. Arde con llama estable y olor natural a miel. Al ser cera pura, la superficie puede florecer con una capa blanca con el tiempo: no es defecto, se retira con un paño.',
    peso_gramos: 260,
    dimensiones: 'Ø 4 × 10 cm',
    tiempo_entrega: 'Moldeado bajo pedido · 3-5 días',
    tags: ['cera-de-abeja', 'sin-parafina', 'pillar'],
    orden: 3,
    diferenciadores: [
      { titulo: 'Sin parafina ni colorantes', descripcion: 'Una sola materia prima. Si la etiqueta dice cera de abeja, es cera de abeja.', icono: 'droplet' },
      { titulo: 'Moldeada, no prensada', descripcion: 'El vertido en molde permite una quema pareja sin mechas de madera que crujen.', icono: 'flame' },
      { titulo: 'Se puede podar, no tirar', descripcion: 'Cuando quede poco, se re-funde en el próximo lote de la granja.', icono: 'recycle' },
    ],
    faq: [
      { pregunta: '¿De qué colmena viene la cera?', respuesta: 'Pendiente de declarar en la ficha: el origen exacto (apiario propio, apiario aliado o compra) se fija antes de publicar el lote.' },
      { pregunta: '¿Por qué sale una mancha blanca?', respuesta: 'Es floración de la cera: un cristalizado natural de la superficie. La cera pura lo hace; la parafinada no, y eso también dice algo del contenido.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'Dónde se moldea', descripcion: 'Las velas se trabajan en la bio-refinería de la granja, con registro de lote en la bitácora.', url: '/granja/sistema/biorefineria-domestica', emoji: 'flask-conical' },
    ],
  },
  {
    nombre: 'Vela de cera de colza',
    slug: 'vela-cera-colza',
    sku: 'GRA-VEL-COL-01',
    categoria: 'velas',
    precio: 28000,
    presentacion: '9 oz (~250 g) · lata reutilizable',
    descripcion_corta: 'Alternativa vegetal a la soya: cera de colza, quema lenta.',
    descripcion: 'Cera de colza como segunda opción vegetal, para comparar comportamiento de quema contra la soya en la misma condición de mecha y recipiente. Rinde una quema un poco más firme y tolera mejor los climas cálidos, que en el Tolima no es un detalle.',
    peso_gramos: 380,
    dimensiones: 'Ø 7 × 9 cm',
    tiempo_entrega: 'Vertido bajo pedido · 3-5 días',
    tags: ['cera-vegetal', 'colza', 'alternativa-soya'],
    orden: 4,
    faq: [
      { pregunta: '¿Qué cambia entre soya y colza?', respuesta: 'Punto de fusión y dureza: la colza aguanta mejor el calor sin sudar, la soya toma perfume con más facilidad. Se elige por dónde se va a usar la vela.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'Cómo se prueban', descripcion: 'Las fórmulas se comparan en la granja y lo que se aprende queda escrito en la bitácora.', url: '/granja/bitacora', emoji: 'notebook-pen' },
    ],
  },

  // ── Jabones ────────────────────────────────────────────
  {
    nombre: 'Jabón de caléndula',
    slug: 'jabon-calendula',
    sku: 'GRA-JAB-CAL-100',
    categoria: 'jabones',
    precio: 13000,
    presentacion: 'Barra ~100 g',
    descripcion_corta: 'Jabón con caléndula del vivero de la granja, para piel sensible.',
    descripcion: 'Barra formulada en la granja con flores de caléndula del vivero, maceradas en aceite antes de entrar a la fórmula. Sin tensioactivos sintéticos ni fragancia añadida: el olor es el del jabón mismo. Se corta y se sella a mano, y cada barra lleva el número del lote.',
    peso_gramos: 120,
    tiempo_entrega: 'Corte bajo pedido · 2-4 días',
    tags: ['calendula', 'piel-sensible', 'sin-fragancia'],
    orden: 1,
    destacado: true,
    familia: 'jabon-granja',
    eje_variacion: 'Fórmula',
    etiqueta_variacion: 'Caléndula',
    diferenciadores: [
      { titulo: 'De la planta a la barra', descripcion: 'La flor pasa del vivero al macerado y del macerado a la fórmula, sin intermedios ni extractos comprados.', icono: 'sprout' },
      { titulo: 'Sin perfume añadido', descripcion: 'No lleva fragancia sintética. Si huele fuerte, no es este jabón.', icono: 'leaf' },
      { titulo: 'Lote numerado', descripcion: 'El número de lote permite rastrear la fecha de corte y la fórmula exacta que se usó.', icono: 'qr-code' },
    ],
    guia_uso: [
      { titulo: 'En mano y rostro', descripcion: 'Funciona como jabón de cara en pieles reactivas. Enjuaga con agua tibia, no caliente.', icono: 'droplets' },
      { titulo: 'Fuera del agua quieta', descripcion: 'Ponlo en jabonera con drenaje; un jabón remojado se deshace en una semana.', icono: 'shower-head' },
      { titulo: 'Úsalo rápido', descripcion: 'Al no tener conservantes sintéticos, rinde mejor consumido dentro de los 12 meses.', icono: 'calendar-days' },
    ],
    faq: [
      { pregunta: '¿Es jabón artesanal en frío?', respuesta: 'La técnica y los aceites base de cada fórmula se declaran en la etiqueta del lote; aquí no se generaliza entre barras.' },
      { pregunta: 'Sirve para lavar el pelo?', respuesta: 'Depende del agua y del cuero cabelludo. En aguas duras del corredor deja residuo de jabón; para pelo, mejor preguntar por la fórmula específica.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'De qué vivero salen', descripcion: 'Las flores y aromáticas de los jabones vienen del agroecosistema de la granja.', url: '/granja/sistema/agroecosistema-productivo', emoji: 'leaf' },
      { marca: 'Granja Iwagé', titulo: 'Dónde se formulan', descripcion: 'La bio-refinería es el subsistema donde se transforman las plantas en producto.', url: '/granja/sistema/biorefineria-domestica', emoji: 'flask-conical' },
    ],
  },
  {
    nombre: 'Jabón de miel y avena',
    slug: 'jabon-miel-avena',
    sku: 'GRA-JAB-MIE-100',
    categoria: 'jabones',
    precio: 14000,
    presentacion: 'Barra ~100 g',
    descripcion_corta: 'Barra exfoliante suave con miel de la casa y avena molida.',
    descripcion: 'Avena molida fina como exfoliante y miel de la despensa de la granja como humectante. La mezcla deja la piel menos tirante después del baño, que en clima cálido y con polvo de carretera se agradece.',
    peso_gramos: 120,
    tiempo_entrega: 'Corte bajo pedido · 2-4 días',
    tags: ['miel', 'avena', 'exfoliante-suave'],
    orden: 2,
    familia: 'jabon-granja',
    eje_variacion: 'Fórmula',
    etiqueta_variacion: 'Miel y avena',
  },
  {
    nombre: 'Jabón de aloe',
    slug: 'jabon-aloe',
    sku: 'GRA-JAB-ALO-100',
    categoria: 'jabones',
    precio: 13000,
    presentacion: 'Barra ~100 g',
    descripcion_corta: 'Con pulpa de aloe del vivero, para piel irritada o después del sol.',
    descripcion: 'Pulpa de aloe vera del vivero incorporada al final de la fórmula, para no cocinar las partes que interesan. Barra pensada para después del trabajo en el potrero o del sol.',
    peso_gramos: 120,
    tiempo_entrega: 'Corte bajo pedido · 2-4 días',
    tags: ['aloe', 'post-sol', 'pieles-irritadas'],
    orden: 3,
    familia: 'jabon-granja',
    eje_variacion: 'Fórmula',
    etiqueta_variacion: 'Aloe',
  },
  {
    nombre: 'Jabón de romero y carbón',
    slug: 'jabon-romero-carbon',
    sku: 'GRA-JAB-ROM-100',
    categoria: 'jabones',
    precio: 13000,
    presentacion: 'Barra ~100 g',
    descripcion_corta: 'Barra profunda para manos de trabajo: romero del vivero y carbón vegetal.',
    descripcion: 'Romero del vivero y carbón vegetal fino. Es la barra para salir del taller o del establo con las manos realmente limpias, sin resecar la piel a fuerza de detergente.',
    peso_gramos: 120,
    tiempo_entrega: 'Corte bajo pedido · 2-4 días',
    tags: ['romero', 'carbon', 'manos-de-trabajo'],
    orden: 4,
    familia: 'jabon-granja',
    eje_variacion: 'Fórmula',
    etiqueta_variacion: 'Romero y carbón',
  },

  // ── Elaborados ─────────────────────────────────────────
  {
    nombre: 'Bálsamo de cera de abeja',
    slug: 'balsamo-cera-abeja',
    sku: 'GRA-ELA-BAL-15',
    categoria: 'elaborados',
    precio: 16000,
    presentacion: '15 ml · lata reutilizable',
    descripcion_corta: 'Cera de abeja y aceite vegetal: bálsamo para manos, labios y madera.',
    descripcion: 'Fórmula corta: cera de abeja fundida con aceite vegetal, sin agua y por tanto sin emulsionantes ni conservantes. Se usa en labios agrietados, manos después del campo y para nutrir mangos de madera. En lata pequeña que se vuelve a llenar.',
    peso_gramos: 40,
    dimensiones: 'Ø 4 × 3 cm',
    tiempo_entrega: 'Elaborado bajo pedido · 2-4 días',
    tags: ['balsamo', 'sin-agua', 'lata-reutilizable'],
    orden: 1,
    diferenciadores: [
      { titulo: 'Dos ingredientes', descripcion: 'Cera y aceite. Sin agua no hace falta emulsionar, y sin emulsión no hay lista larga de nombres.', icono: 'droplet' },
      { titulo: 'Sirve fuera del cuerpo', descripcion: 'También protege madera de herramientas y mobiliario de la finca.', icono: 'hammer' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'Mismo subsistema que el jabón', descripcion: 'Los elaborados se cocinan y envasan en la bio-refinería de la granja.', url: '/granja/sistema/biorefineria-domestica', emoji: 'flask-conical' },
    ],
  },
  {
    nombre: 'Macerado de caléndula',
    slug: 'macerado-calendula',
    sku: 'GRA-ELA-MAC-50',
    categoria: 'elaborados',
    precio: 22000,
    presentacion: '50 ml · frasco ámbar',
    descripcion_corta: 'Flores del vivero maceradas en aceite, base de los jabones y de la piel.',
    descripcion: 'Caléndula del vivero secada y macerada al sol en aceite vegetal durante semanas, hasta que el aceite toma color y olor. Es la misma base que entra a las barras de jabón; en frasco se vende para masaje y para formulación casera.',
    peso_gramos: 110,
    dimensiones: '50 ml',
    tiempo_entrega: 'Maceración por lotes · consultar disponibilidad',
    tags: ['macerado', 'calendula', 'base-de-jabon'],
    orden: 2,
    faq: [
      { pregunta: '¿Por qué se acaba tan rápido?', respuesta: 'La maceración toma semanas y depende de la floración. Cuando el lote se agota, la ficha se despublica hasta el siguiente.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'De la planta al producto', descripcion: 'El vivero y la bio-refinería explican cómo una flor se convierte en aceite y en jabón.', url: '/granja/sistema/agroecosistema-productivo', emoji: 'leaf' },
    ],
  },
  // ── Setas ──────────────────────────────────────────────
  // Entran el 2026-12-18 en el mismo seed: comparten subsistema (residuo → producto) y son la
  // línea fresca que la píldora «Cosecha» no nombra. Especie y sustrato confirmados por el dueño:
  // ostra sobre paja, champiñón sobre compost.
  {
    nombre: 'Seta ostra fresca 250 g',
    slug: 'seta-ostra-250-g',
    sku: 'GRA-SET-OST-025',
    categoria: 'setas',
    precio: 9000,
    presentacion: '250 g · bolsa de papel',
    descripcion_corta: 'Seta ostra cultivada sobre paja en la granja, cortada el día del despacho.',
    descripcion: 'Seta ostra creciendo sobre paja, en bloques que se arman y se cosechan en la finca. Se corta el mismo día del despacho y sale en bolsa de papel: la seta sigue respirando después de recogida y encerrada en plástico se pone viscosa en un día. Cada bolsa lleva la fecha del corte.',
    peso_gramos: 250,
    tiempo_entrega: 'Cosecha el día del despacho · Ibagué y alrededores',
    tags: ['seta-ostra', 'fresca', 'sustrato-de-paja', 'cosecha-del-dia'],
    orden: 1,
    destacado: true,
    familia: 'seta-ostra',
    eje_variacion: 'Peso',
    etiqueta_variacion: '250 g',
    diferenciadores: [
      { titulo: 'Crece sobre residuo', descripcion: 'El sustrato es paja, material vegetal que ya entra a la finca. No hay un cultivo sembrado para alimentar la seta.', icono: 'sprout' },
      { titulo: 'Del corte al pedido', descripcion: 'No hay cámara de espera: se corta cuando hay despacho, y la fecha va escrita en la bolsa.', icono: 'calendar-days' },
      { titulo: 'El bloque trabaja dos veces', descripcion: 'Cuando el sustrato deja de dar setas se seca y entra al compost, que después se vende como abono.', icono: 'recycle' },
    ],
    guia_uso: [
      { titulo: 'No la enjuagues', descripcion: 'La seta absorbe agua y después no dora. Cepillo suave o paño húmedo justo antes de ponerla al fuego.', icono: 'droplet' },
      { titulo: 'Sartén caliente y seca', descripcion: 'Primero la seta sola, sin aceite ni sal, hasta que suelta su agua y evapora. Entonces aceite y sal, y dora parejo.', icono: 'flame' },
      { titulo: 'Al fuego, no cruda', descripcion: 'La ostra se come cocinada: el calor le quita el sabor a crudo y la vuelve más digestiva.', icono: 'utensils' },
      { titulo: 'Guárdala en papel', descripcion: 'En la nevera, en bolsa de papel o destapada, aguanta 4-5 días. En plástico se pone viscosa antes.', icono: 'refrigerator' },
    ],
    faq: [
      { pregunta: '¿Por qué unas semanas hay y otras no?', respuesta: 'La fructificación depende de temperatura y humedad: hay semanas con dos cortes y semanas con uno. Cuando el bloque descansa, la ficha se despublica en lugar de aceptar pedidos que no se pueden cumplir.' },
      { pregunta: '¿La paja es de la granja?', respuesta: 'La seta no pide un cultivo dedicado: crece sobre paja, un residuo vegetal que ya forma parte del ciclo de la finca. Cada lote declara su sustrato en la bitácora.' },
      { pregunta: '¿Reemplaza al champiñón en una receta?', respuesta: 'Sí, en proporción 1:1. La ostra es más acuosa y más intensa, así que conviene darle un poco más de fuego para que dore.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'Dónde crece', descripcion: 'El cultivo de setas trabaja sobre el residuo del sistema: la misma materia que sostiene el ciclo de nutrientes.', url: '/granja/sistema/agroecosistema-productivo', emoji: 'wheat' },
      { marca: 'Granja Iwagé', titulo: 'El sustrato agotado vuelve al compost', descripcion: 'Lo que fue bloque de setas se madura y se vende como abono: la línea se cierra sola.', url: '/granja/tienda/compost-madurado-bulto', emoji: 'recycle' },
      { marca: 'Granja Iwagé', titulo: 'Qué se cortó esta semana', descripcion: 'Los cortes de seta se anotan en la bitácora con fecha, para poder mirar atrás cuando una bolsa sabe distinto.', url: '/granja/bitacora', emoji: 'notebook-pen' },
    ],
  },
  {
    nombre: 'Seta ostra fresca 500 g',
    slug: 'seta-ostra-500-g',
    sku: 'GRA-SET-OST-050',
    categoria: 'setas',
    precio: 16000,
    presentacion: '500 g · bolsa de papel',
    descripcion_corta: 'La misma ostra del mismo corte, en bolsa grande para cocinar para varios.',
    descripcion: 'Misma seta ostra, mismo día de corte y mismo empaque de papel, en 500 g. Sirve para cocinar para varios de una vez o para secar en casa lo que sobre y tener seta disponible el resto de la semana.',
    peso_gramos: 500,
    tiempo_entrega: 'Cosecha el día del despacho · Ibagué y alrededores',
    tags: ['seta-ostra', 'fresca', 'formato-familiar'],
    orden: 2,
    familia: 'seta-ostra',
    eje_variacion: 'Peso',
    etiqueta_variacion: '500 g',
  },
  {
    nombre: 'Champiñón fresco 250 g',
    slug: 'champion-fresco-250-g',
    sku: 'GRA-SET-CHA-025',
    categoria: 'setas',
    precio: 11000,
    presentacion: '250 g · bolsa de papel',
    descripcion_corta: 'Champiñón criado sobre compost madurado en la propia granja.',
    descripcion: 'Champiñón común creciendo sobre compost que se forma y se madura en la finca: el mismo material que se vende en bulto como abono, servido antes como cama de cultivo. Se cosecha cuando el sombrero todavía está cerrado y sale el día del despacho.',
    peso_gramos: 250,
    tiempo_entrega: 'Cosecha el día del despacho · Ibagué y alrededores',
    tags: ['champion', 'compost-de-la-granja', 'fresco'],
    orden: 3,
    diferenciadores: [
      { titulo: 'El compost sale de la misma finca', descripcion: 'No se compra sustrato elaborado: el compost se forma con los residuos del sistema y ahí se cría el champiñón.', icono: 'recycle' },
      { titulo: 'Se corta cerrado', descripcion: 'El sombrero se cosecha antes de abrir del todo, así conserva agua y aroma. Si en la bolsa aparece uno abierto, es del corte de la mañana.', icono: 'sprout' },
    ],
    faq: [
      { pregunta: '¿Es el champiñón blanco del supermercado?', respuesta: 'Es la misma especie, sin blanqueo ni días de transporte. El tamaño varía entre cortes: aquí no se calibra por calibre.' },
      { pregunta: '¿Por qué cuesta más que la ostra?', respuesta: 'El champiñón pide compost madurado y sala oscura, y rinde menos por kilo de sustrato. Ese costo está en el precio, no en el empaque.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'De dónde viene el sustrato', descripcion: 'El compost que cría el champiñón es el mismo que se vende en bulto: una vuelta más del mismo material.', url: '/granja/tienda/compost-madurado-bulto', emoji: 'recycle' },
      { marca: 'Granja Iwagé', titulo: 'Cómo entra al ciclo', descripcion: 'El cultivo de setas se apoya en el ciclo de nutrientes de la granja, no en insumos comprados.', url: '/granja/sistema/agroecosistema-productivo', emoji: 'wheat' },
    ],
  },
  {
    nombre: 'Seta ostra deshidratada 40 g',
    slug: 'seta-ostra-deshidratada-40-g',
    sku: 'GRA-SET-OST-DES',
    categoria: 'setas',
    precio: 18000,
    presentacion: '40 g · bolsa con cierre',
    descripcion_corta: 'Seta ostra del mismo cultivo, deshidratada en lote pequeño para guardar.',
    descripcion: 'Las setas del corte que no salen frescas se deshidratan en lote pequeño y se envasan en bolsa con cierre. Con 40 g se rehidratan unos 300 g: es la forma de guardar la temporada sin depender de la cámara fría. El agua de remojo queda con sabor a seta y sirve para arroces y salsas.',
    peso_gramos: 40,
    tiempo_entrega: 'Despacho en 24-48 h',
    tags: ['seta-ostra', 'deshidratada', 'larga-vida', 'sin-refrigeracion'],
    orden: 4,
    diferenciadores: [
      { titulo: 'Guarda la temporada', descripcion: 'Un corte excedente se convierte en un producto que se mantiene meses sin refrigeración.', icono: 'package' },
      { titulo: 'Un solo ingrediente', descripcion: 'Seta ostra y nada más: sin sal añadida ni conservantes, y sin mezcla con otras variedades.', icono: 'leaf' },
    ],
    faq: [
      { pregunta: '¿Cuánto hay que remojarla?', respuesta: 'Diez minutos en agua tibia bastan. Si se hierve, pierde firmeza y se vuelve goma.' },
      { pregunta: '¿Rinde como la fresca?', respuesta: 'Con 40 g se rehidratan unos 300 g. Sabe más concentrada y no dora igual: va en sopas, guisos, arroces o molida para terminar platos.' },
    ],
    ecosistema: [
      { marca: 'Granja Iwagé', titulo: 'Qué se secó y cuándo', descripcion: 'Cada lote deshidratado queda ligado en la bitácora a la fecha del corte del que salió.', url: '/granja/bitacora', emoji: 'notebook-pen' },
    ],
  },
];

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const app = await createStrapi(await compileStrapi()).load();

  try {
    const wanted = CATALOGO.map((p) => p.slug);
    const existentes = new Set();
    for (const status of ['draft', 'published']) {
      const rows = await app.documents(UID).findMany({ status, filters: { slug: { $in: wanted } }, fields: ['slug', 'categoria', 'precio'] });
      for (const row of rows || []) if (row?.slug) existentes.add(row.slug);
    }

    console.log(`\n🍄  Transformados y setas de Granja → ${DRY_RUN ? 'DRY RUN (no escribe)' : 'creando borradores'}\n`);
    let creados = 0;
    let saltados = 0;

    for (const p of CATALOGO) {
      if (existentes.has(p.slug)) {
        console.log(`· Existe, se salta: ${p.slug}`);
        saltados++;
        continue;
      }
      if (DRY_RUN) {
        console.log(`→ Crearía (borrador): ${p.nombre} · ${p.categoria} · $${p.precio}`);
        creados++;
        continue;
      }
      const doc = await app.documents(UID).create({
        data: { ...p, marca: 'granja', canal_venta: 'ambos', stock_disponible: true, stock_cantidad: null, envio_gratis: false },
      });
      if (doc?.documentId) {
        console.log(`✓ Borrador creado: ${p.nombre} (${doc.documentId})`);
        creados++;
      } else {
        console.error(`✗ No se creó ${p.slug}`);
      }
    }

    if (!DRY_RUN) {
      // Read-back desde una sesión nueva: el create() no siempre devuelve los campos.
      const verificacion = await app.documents(UID).findMany({ status: 'draft', filters: { slug: { $in: wanted } }, fields: ['slug', 'nombre', 'categoria', 'precio', 'marca'] });
      const porCategoria = {};
      for (const row of verificacion || []) porCategoria[row.categoria] = (porCategoria[row.categoria] || 0) + 1;
      console.log('\n🔎 Borradores de granja en BD por categoría:', JSON.stringify(porCategoria));
      console.log(`   Filas con slug pedido y status draft: ${(verificacion || []).length}/${wanted.length}`);
    }

    console.log(`\n✅ Listo: ${creados} para crear, ${saltados} ya existentes.\n`);
  } finally {
    await app.destroy();
  }
}

main().catch((err) => {
  console.error('Fallo la siembra:', err);
  process.exit(1);
});
