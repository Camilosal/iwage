#!/usr/bin/env node
/**
 * sync-recursos-reservas.mjs
 * Sincroniza todos los recursos reservables desde iwage_strapi y marca_personal_strapi
 * hacia el microservicio centralizado app_reservas (BFF Astro).
 *
 * Uso:
 *   node strapi/scripts/sync-recursos-reservas.mjs
 *   node strapi/scripts/sync-recursos-reservas.mjs --only=cafe
 *
 * Variables de entorno (opcionales):
 *   IWAGE_STRAPI_URL        (default: http://localhost:1338)
 *   MP_STRAPI_URL           (default: http://localhost:1337)
 *   ESPACIOS_PLUS_STRAPI_URL (default: http://localhost:1340)
 *   IWAGE_STRAPI_SYNC_TOKEN (opcional: token para la lectura interna de Gestión; usa RESERVAS_SYNC_TOKEN si falta)
 *   RESERVAS_API_URL        (default: http://localhost:4326)
 *   RESERVAS_SYNC_TOKEN     (requerido: lectura interna de Gestión y sync de recursos)
 */

const IWAGE_STRAPI = process.env.IWAGE_STRAPI_URL || 'http://localhost:1338';
const MP_STRAPI = process.env.MP_STRAPI_URL || 'http://localhost:1337';
const ESPACIOS_PLUS_STRAPI = process.env.ESPACIOS_PLUS_STRAPI_URL || 'http://localhost:1340';
const RESERVAS_API = process.env.RESERVAS_API_URL || 'http://localhost:4326';
const SYNC_TOKEN = process.env.RESERVAS_SYNC_TOKEN || '';
const IWAGE_STRAPI_SYNC_TOKEN = process.env.IWAGE_STRAPI_SYNC_TOKEN || SYNC_TOKEN;
let syncFailures = 0;

// ── Helpers ──────────────────────────────────────────────

async function strapiGetAll(base, endpoint, fields, extraParams = '') {
  const fieldsParam = fields.map((f, i) => `fields[${i}]=${f}`).join('&');
  const url = `${base}/api/${endpoint}?${fieldsParam}&pagination[pageSize]=100${extraParams}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    syncFailures += 1;
    console.warn(`  [WARN] ${endpoint} from ${base}: HTTP ${res.status}`);
    return [];
  }
  const json = await res.json();
  return json.data || [];
}

async function strapiGetPropiedadesGestion(base) {
  const url = `${base}/api/propiedades-gestion/sync/reservas`;
  const res = await fetch(url, {
    headers: { 'X-Sync-Token': IWAGE_STRAPI_SYNC_TOKEN },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    syncFailures += 1;
    console.warn(`  [WARN] propiedades-gestion from ${base}: HTTP ${res.status}`);
    return [];
  }
  const json = await res.json();
  return json.data || [];
}

async function syncRecurso(data) {
  const res = await fetch(`${RESERVAS_API}/api/admin/recursos/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Sync-Token': SYNC_TOKEN,
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(60000),
  });
  const json = await res.json();
  if (!res.ok) {
    syncFailures += 1;
    console.error(`  [ERROR] ${data.nombre}: ${json.error || res.status}`);
    return null;
  }
  return json;
}

/** Parse price string like "Desde $800.000 COP" → number */
function parsePrice(priceStr) {
  if (!priceStr) return null;
  const cleaned = String(priceStr).replace(/[^0-9]/g, '');
  const num = parseInt(cleaned, 10);
  return isNaN(num) || num === 0 ? null : num;
}

/** Parse duration string like "4 - 5 Horas" → minutes (approx) */
function parseDurationMinutes(dur) {
  if (!dur) return null;
  const lower = String(dur).toLowerCase();
  const nums = lower.match(/\d+/g);
  if (!nums) return null;
  if (lower.includes('hora')) {
    const avg = nums.reduce((a, b) => a + Number(b), 0) / nums.length;
    return Math.round(avg * 60);
  }
  if (lower.includes('semana')) {
    const avg = nums.reduce((a, b) => a + Number(b), 0) / nums.length;
    return Math.round(avg * 7 * 24 * 60);
  }
  if (lower.includes('día') || lower.includes('dia')) {
    const avg = nums.reduce((a, b) => a + Number(b), 0) / nums.length;
    return Math.round(avg * 24 * 60);
  }
  return null;
}

// ── Sync: iwage_naturaleza (experiencias) ────────────────

async function syncExperiencias() {
  console.log('\n📗 iwage_naturaleza: experiencias');
  const items = await strapiGetAll(IWAGE_STRAPI, 'experiencias',
    ['slug', 'titulo', 'precio_desde', 'duracion', 'publicado', 'cupo_maximo_desc', 'etiquetas_personalizadas'],
    '&filters[publicado][$eq]=true');

  let count = 0;
  for (const exp of items) {
    // Anti-eco: las experiencias espejo de recursos de aliados nacen en
    // app_reservas; devolverlas duplicaría el recurso original.
    if (exp.etiquetas_personalizadas?.origen === 'app_reservas') {
      console.log(`  ↷ ${exp.titulo} (origen app_reservas, omitida)`);
      continue;
    }
    const durMin = parseDurationMinutes(exp.duracion);
    const capacidad = parseInt(exp.cupo_maximo_desc) || 8;
    const result = await syncRecurso({
      nombre: exp.titulo,
      slug: exp.slug,
      tipo: 'experiencia',
      origen: 'iwage_naturaleza',
      origen_slug: exp.slug,
      requiere_pago: true,
      precio_base: exp.precio_desde || null,
      moneda: 'COP',
      capacidad_maxima: capacidad,
      duracion_minutos: durMin,
      tipo_disponibilidad: 'slot_horario',
      config_disponibilidad: {
        dias_semana: [1, 2, 3, 4, 5, 6, 7],
        hora_apertura: '06:00',
        hora_cierre: '18:00',
        duracion_slot_minutos: durMin || 300,
        intervalo_entre_slots_minutos: 30,
        capacidad_por_slot: capacidad,
        anticipacion_minima_horas: 24,
        max_reservas_por_cliente: 3,
        bloqueos: [],
      },
      url_publica: `https://naturaleza.iwage.co/naturaleza/experiencias/${exp.slug}`,
    });
    if (result) { count++; console.log(`  ✓ ${exp.titulo} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_naturaleza (paquetes) ────────────────────

async function syncPaquetes() {
  console.log('\n📗 iwage_naturaleza: paquetes');
  const items = await strapiGetAll(IWAGE_STRAPI, 'paquetes',
    ['slug', 'titulo', 'precio_base', 'duracion_dias', 'activo', 'estado_revision', 'estado_precio', 'componentes_confirmados'],
    '&filters[activo][$eq]=true&filters[estado_revision][$eq]=aprobado&filters[estado_precio][$eq]=confirmado&filters[componentes_confirmados][$eq]=true&filters[precio_base][$gt]=0');

  let count = 0;
  for (const pkg of items) {
    const durMin = pkg.duracion_dias ? pkg.duracion_dias * 24 * 60 : null;
    const result = await syncRecurso({
      nombre: pkg.titulo,
      slug: pkg.slug,
      tipo: 'paquete',
      origen: 'iwage_naturaleza',
      origen_slug: pkg.slug,
      requiere_pago: true,
      precio_base: pkg.precio_base || null,
      moneda: 'COP',
      capacidad_maxima: 12,
      duracion_minutos: durMin,
      tipo_disponibilidad: 'rango_fechas',
      config_disponibilidad: {
        dias_semana: [1, 2, 3, 4, 5, 6, 7],
        hora_apertura: '00:00',
        hora_cierre: '23:59',
        duracion_slot_minutos: durMin || 1440,
        intervalo_entre_slots_minutos: 0,
        capacidad_por_slot: 12,
        anticipacion_minima_horas: 48,
        max_reservas_por_cliente: 2,
        bloqueos: [],
      },
      url_publica: `https://naturaleza.iwage.co/naturaleza/programas/${pkg.slug}`,
    });
    if (result) { count++; console.log(`  ✓ ${pkg.titulo} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_gestion (propiedades en gestión) ─────────

async function syncPropiedadesGestion() {
  console.log('\n📘 iwage_gestion: propiedades');
  const items = await strapiGetPropiedadesGestion(IWAGE_STRAPI);

  let count = 0;
  for (const prop of items) {
    if (prop.es_demo === true) {
      const result = await syncRecurso({ origen: 'iwage_gestion', origen_slug: prop.slug, accion: 'retirar' });
      if (result) console.log(`  ↷ ${prop.titulo} (DEMO; recurso retirado: ${result.action})`);
      continue;
    }
    // Solo las que tienen precio nocturno son reservables online
    const requierePago = !!prop.precio_noche;
    const result = await syncRecurso({
      nombre: prop.titulo,
      slug: prop.slug,
      tipo: 'propiedad_estancia',
      origen: 'iwage_gestion',
      origen_slug: prop.slug,
      requiere_pago: requierePago,
      precio_base: prop.precio_noche || null,
      moneda: 'COP',
      capacidad_maxima: prop.capacidad_huespedes || 10,
      duracion_minutos: 1440, // 1 noche
      tipo_disponibilidad: requierePago ? 'rango_fechas' : 'bajo_consulta',
      config_disponibilidad: null, // rango_fechas usa modelo abierto-salvo-bloqueo
      url_publica: `https://hospeda.iwage.co/hospeda/alojamientos/${prop.slug}`,
      metadata: { tipo_gestion: prop.tipo_gestion },
      ...(prop.aliado_reservas_document_id
        ? { aliado_reservas_document_id: prop.aliado_reservas_document_id }
        : {}),
    });
    if (result) { count++; console.log(`  ✓ ${prop.titulo} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_tierras (visitas a propiedades) ──────────

async function syncPropiedadesTierras() {
  console.log('\n📙 iwage_tierras: visitas a propiedades');
  const items = await strapiGetAll(IWAGE_STRAPI, 'propiedades',
    ['slug', 'titulo', 'estado'],
    '&filters[estado][$eq]=disponible');

  let count = 0;
  for (const prop of items) {
    const recursoSlug = `visita-${prop.slug}`;
    const result = await syncRecurso({
      nombre: `Visita: ${prop.titulo}`,
      slug: recursoSlug,
      tipo: 'propiedad_visita',
      origen: 'iwage_tierras',
      origen_slug: prop.slug,
      requiere_pago: false,
      precio_base: null,
      moneda: 'COP',
      capacidad_maxima: 5,
      duracion_minutos: 120,
      tipo_disponibilidad: 'slot_horario',
      config_disponibilidad: {
        dias_semana: [1, 2, 3, 4, 5, 6],
        hora_apertura: '08:00',
        hora_cierre: '17:00',
        duracion_slot_minutos: 120,
        intervalo_entre_slots_minutos: 60,
        capacidad_por_slot: 5,
        anticipacion_minima_horas: 24,
        max_reservas_por_cliente: 2,
        bloqueos: [],
      },
      url_publica: `https://tierras.iwage.co/tierras/propiedades/${prop.slug}`,
    });
    if (result) { count++; console.log(`  ✓ Visita: ${prop.titulo} (${result.action})`); }
  }
  return count;
}

// ── Sync: marca_personal (servicios) ─────────────────────

async function syncServiciosMarcaPersonal() {
  console.log('\n📕 marca_personal: servicios');
  const items = await strapiGetAll(MP_STRAPI, 'servicios',
    ['slug', 'title', 'price', 'currency', 'duration', 'cupo_mensual', 'type']);

  let count = 0;
  for (const svc of items) {
    const precio = parsePrice(svc.price);
    const durMin = parseDurationMinutes(svc.duration);
    const cupo = svc.cupo_mensual || 0;
    // Servicios con cupo 0 son "bajo consulta" (sin agenda automática)
    const tipoDisp = cupo > 0 ? 'slot_horario' : 'bajo_consulta';
    const result = await syncRecurso({
      nombre: svc.title,
      slug: svc.slug,
      tipo: precio ? 'servicio' : 'consulta_gratuita',
      origen: 'marca_personal',
      origen_slug: svc.slug,
      requiere_pago: !!precio,
      precio_base: precio,
      moneda: svc.currency || 'COP',
      capacidad_maxima: cupo || 1,
      duracion_minutos: durMin,
      tipo_disponibilidad: tipoDisp,
      config_disponibilidad: cupo > 0 ? {
        dias_semana: [1, 2, 3, 4, 5],
        hora_apertura: '08:00',
        hora_cierre: '18:00',
        duracion_slot_minutos: durMin || 60,
        intervalo_entre_slots_minutos: 30,
        capacidad_por_slot: cupo,
        anticipacion_minima_horas: 48,
        max_reservas_por_cliente: 1,
        bloqueos: [],
      } : null,
      url_publica: `https://camilosalazar.co/es/servicios/${svc.slug}`,
      metadata: { type: svc.type, cupo_mensual: cupo },
    });
    if (result) { count++; console.log(`  ✓ ${svc.title} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_cafe (menú) ─────────────────────────────

async function syncCafeMenu() {
  console.log('\n☕ iwage_cafe: menú');
  const items = await strapiGetAll(IWAGE_STRAPI, 'item-menus',
    ['nombre', 'slug', 'precio', 'categoria', 'disponible']);

  let count = 0;
  for (const item of items) {
    const precio = parsePrice(item.precio);
    const slug = item.slug || item.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (item.disponible === false) {
      const result = await syncRecurso({ origen: 'iwage_cafe', origen_slug: slug, accion: 'retirar' });
      if (result) console.log(`  ↷ ${item.nombre} (no disponible; recurso retirado)`);
      continue;
    }
    const result = await syncRecurso({
      nombre: item.nombre,
      slug: `cafe-${slug}`,
      tipo: 'pedido_cafe',
      origen: 'iwage_cafe',
      origen_slug: slug,
      requiere_pago: true,
      precio_base: precio,
      moneda: 'COP',
      capacidad_maxima: 20,
      duracion_minutos: 60,
      tipo_disponibilidad: 'slot_horario',
      config_disponibilidad: {
        dias_semana: [1, 2, 3, 4, 5, 6, 7],
        hora_apertura: '07:00',
        hora_cierre: '19:00',
        duracion_slot_minutos: 60,
        intervalo_entre_slots_minutos: 0,
        capacidad_por_slot: 20,
        anticipacion_minima_horas: 0,
        max_reservas_por_cliente: 3,
        bloqueos: [],
        horarios_por_dia: {
          7: { hora_apertura: '07:00', hora_cierre: '17:00' },
        },
      },
      url_publica: `https://cafe.iwage.co/cafe/menu`,
      metadata: { categoria: item.categoria },
    });
    if (result) { count++; console.log(`  ✓ ${item.nombre} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_meliponas (productos) ────────────────────

async function syncProductosMeliponas() {
  console.log('\n🐝 iwage_meliponas: productos');
  // Solo productos de la marca meliponas (o sin marca, por compatibilidad)
  const items = await strapiGetAll(IWAGE_STRAPI, 'productos',
    ['nombre', 'slug', 'precio', 'categoria', 'presentacion', 'marca'],
    '&filters[$or][0][marca][$eq]=meliponas&filters[$or][1][marca][$null]=true');

  let count = 0;
  for (const prod of items) {
    const slug = prod.slug || prod.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const result = await syncRecurso({
      nombre: prod.nombre,
      slug: `meliponas-${slug}`,
      tipo: 'producto',
      origen: 'iwage_meliponas',
      origen_slug: slug,
      requiere_pago: true,
      precio_base: prod.precio || null,
      moneda: 'COP',
      capacidad_maxima: null,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://meliponas.iwage.co/meliponas/tienda`,
      metadata: { categoria: prod.categoria, presentacion: prod.presentacion, modelo_abastecimiento: 'produccion_bajo_pedido' },
    });
    if (result) { count++; console.log(`  ✓ ${prod.nombre} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_granja (productos) ───────────────────────

async function syncProductosGranja() {
  console.log('\n🚜 iwage_granja: productos');
  const items = await strapiGetAll(IWAGE_STRAPI, 'productos',
    ['nombre', 'slug', 'precio', 'categoria', 'presentacion', 'marca'],
    '&filters[marca][$eq]=granja');

  let count = 0;
  for (const prod of items) {
    const slug = prod.slug || prod.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    // La visita guiada comparte origen_slug con el recurso de reservas por
    // franja; su ciclo lo gestiona syncVisitaGranja y no debe volverse producto.
    if (prod.categoria === 'experiencia' || slug === 'granja-visita-guiada') {
      console.log(`  ↷ ${prod.nombre} (experiencia con cupos por franja)`);
      continue;
    }
    const result = await syncRecurso({
      nombre: prod.nombre,
      slug: `granja-${slug}`,
      tipo: 'producto',
      origen: 'iwage_granja',
      origen_slug: slug,
      requiere_pago: true,
      precio_base: prod.precio || null,
      moneda: 'COP',
      capacidad_maxima: null,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://granja.iwage.co/granja/tienda`,
      metadata: { categoria: prod.categoria, presentacion: prod.presentacion, modelo_abastecimiento: 'produccion_bajo_pedido' },
    });
    if (result) { count++; console.log(`  ✓ ${prod.nombre} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_meliponas (servicio polinización) ────────

async function syncServicioPolinizacion() {
  console.log('\n🐝 iwage_meliponas: servicio de polinización');
  // Single service resource (bajo consulta, sin pago online)
  const result = await syncRecurso({
    nombre: 'Servicio de Polinización con Meliponas',
    slug: 'servicio-polinizacion-meliponas',
    tipo: 'polinizacion',
    origen: 'iwage_meliponas',
    origen_slug: 'polinizacion',
    requiere_pago: false,
    precio_base: null,
    moneda: 'COP',
    capacidad_maxima: 5,
    duracion_minutos: null,
    tipo_disponibilidad: 'bajo_consulta',
    config_disponibilidad: null,
    url_publica: 'https://meliponas.iwage.co/meliponas/polinizacion',
    metadata: { cultivos: ['café', 'aguacate', 'mora', 'tomate', 'uchuva', 'cacao'] },
  });
  if (result) { console.log(`  ✓ Servicio de Polinización (${result.action})`); return 1; }
  return 0;
}

// ── Sync: marca_personal (recursos & plantillas digitales) ─

async function syncProductosDigitalesMP() {
  console.log('\n🧰 marca_personal: recursos & plantillas');
  const items = await strapiGetAll(MP_STRAPI, 'producto-digitales',
    ['name', 'slug', 'tipo', 'price']);

  let count = 0;
  for (const prod of items) {
    const price = parsePrice(prod.price);
    const result = await syncRecurso({
      nombre: prod.name,
      slug: `mp-${prod.slug}`,
      tipo: 'producto',
      origen: 'marca_personal',
      origen_slug: prod.slug,
      requiere_pago: price !== null && price > 0,
      precio_base: price,
      moneda: 'COP',
      capacidad_maxima: 1,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://camilosalazar.co/es/recursos/${prod.slug}`,
      metadata: { formato: prod.tipo },
    });
    if (result) { count++; console.log(`  ✓ ${prod.name} (${result.action})`); }
  }
  return count;
}

// ── Sync: espacios_plus (recursos & plantillas digitales) ─

async function syncRecursosDigitalesEspacios() {
  console.log('\n🧰 espacios_plus: recursos & plantillas');
  const items = await strapiGetAll(ESPACIOS_PLUS_STRAPI, 'recursos',
    ['titulo', 'slug', 'tipo', 'linea', 'precio', 'es_gratuito', 'moneda']);

  let count = 0;
  for (const rec of items) {
    const dePago = !rec.es_gratuito && typeof rec.precio === 'number' && rec.precio > 0;
    const result = await syncRecurso({
      nombre: rec.titulo,
      slug: rec.slug,
      tipo: 'producto',
      origen: 'espacios_plus',
      origen_slug: rec.slug,
      requiere_pago: dePago,
      precio_base: typeof rec.precio === 'number' && rec.precio > 0 ? rec.precio : null,
      moneda: rec.moneda || 'COP',
      capacidad_maxima: 1,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://espaciosplus.com/catalogo-descargable`,
      metadata: { formato: rec.tipo, linea: rec.linea },
    });
    if (result) { count++; console.log(`  ✓ ${rec.titulo} (${result.action})`); }
  }
  return count;
}

// ── Sync: iwage_granja (visita guiada) ───────────────────

async function syncVisitaGranja() {
  console.log('\n🚜 iwage_granja: visita guiada');
  // Recurso único de la granja autosustentable (slots con cupo y pago online)
  const result = await syncRecurso({
    nombre: 'Visita guiada a la granja autosustentable',
    slug: 'granja-visita-guiada',
    tipo: 'experiencia',
    origen: 'iwage_granja',
    origen_slug: 'granja-visita-guiada',
    requiere_pago: true,
    precio_base: 45000,
    moneda: 'COP',
    capacidad_maxima: 10,
    duracion_minutos: 120,
    tipo_disponibilidad: 'slot_horario',
    config_disponibilidad: {
      dias_semana: [5, 6, 7],
      hora_apertura: '08:00',
      hora_cierre: '16:00',
      duracion_slot_minutos: 120,
      intervalo_entre_slots_minutos: 60,
      capacidad_por_slot: 10,
      anticipacion_minima_horas: 24,
      max_reservas_por_cliente: 2,
      bloqueos: [],
    },
    url_publica: 'https://granja.iwage.co/granja/visitas',
    metadata: { subsistemas: ['agua', 'solar', 'bio-refinería', 'agroecosistema', 'gemelo digital', 'meliponario'] },
  });
  if (result) { console.log(`  ✓ Visita guiada a la granja (${result.action})`); return 1; }
  return 0;
}

// ── Sync: iwage_complementos (servicios adicionales) ─────

async function syncComplementos() {
  console.log('\n🎁 iwage_complementos: complementos');
  const items = await strapiGetAll(IWAGE_STRAPI, 'complementos',
    ['nombre', 'slug', 'precio', 'categoria', 'disponible', 'precio_por'],
    '&filters[disponible][$eq]=true');

  let count = 0;
  for (const comp of items) {
    const result = await syncRecurso({
      nombre: comp.nombre,
      slug: `complemento-${comp.slug}`,
      tipo: 'complemento',
      origen: 'iwage_complementos',
      origen_slug: comp.slug,
      requiere_pago: (comp.precio || 0) > 0,
      precio_base: comp.precio || null,
      moneda: 'COP',
      capacidad_maxima: 50,
      duracion_minutos: null,
      tipo_disponibilidad: 'inmediato',
      config_disponibilidad: null,
      url_publica: 'https://hospeda.iwage.co/hospeda/alojamientos',
      metadata: { categoria: comp.categoria, precio_por: comp.precio_por },
    });
    if (result) { count++; console.log(`  ✓ ${comp.nombre} (${result.action})`); }
  }
  return count;
}

// ── Sync: espacios_plus (servicios de diseño) ────────────

async function syncServiciosEspaciosPlus() {
  console.log('\n🪑 espacios_plus: servicios de diseño');
  const items = await strapiGetAll(ESPACIOS_PLUS_STRAPI, 'servicios',
    ['nombre', 'slug', 'linea', 'precio_desde']);

  let count = 0;
  for (const svc of items) {
    const result = await syncRecurso({
      nombre: svc.nombre,
      slug: svc.slug,
      tipo: 'servicio',
      origen: 'espacios_plus',
      origen_slug: svc.slug,
      requiere_pago: false,
      precio_base: svc.precio_desde || null,
      moneda: 'COP',
      capacidad_maxima: 3,
      duracion_minutos: null,
      tipo_disponibilidad: 'bajo_consulta',
      config_disponibilidad: null,
      url_publica: `https://espaciosplus.com/mobiliario/servicios/${svc.slug}`,
      metadata: { linea: svc.linea },
    });
    if (result) { count++; console.log(`  ✓ ${svc.nombre} (${result.action})`); }
  }
  return count;
}

// ── Sync: espacios_plus (modelos de vivienda) ────────────

async function syncModelosVivienda() {
  console.log('\n🏠 espacios_plus: modelos de vivienda');
  const items = await strapiGetAll(ESPACIOS_PLUS_STRAPI, 'modelo-viviendas',
    ['nombre', 'slug', 'tipo', 'precio_base', 'area_m2']);

  let count = 0;
  for (const modelo of items) {
    const result = await syncRecurso({
      nombre: modelo.nombre,
      slug: modelo.slug,
      tipo: 'modelo_vivienda',
      origen: 'espacios_plus',
      origen_slug: modelo.slug,
      requiere_pago: false,
      precio_base: modelo.precio_base || null,
      moneda: 'COP',
      capacidad_maxima: 1,
      duracion_minutos: null,
      tipo_disponibilidad: 'bajo_consulta',
      config_disponibilidad: null,
      url_publica: `https://espaciosplus.com/viviendas/modelos/${modelo.slug}`,
      metadata: { tipo_vivienda: modelo.tipo, area_m2: modelo.area_m2 },
    });
    if (result) { count++; console.log(`  ✓ ${modelo.nombre} (${result.action})`); }
  }
  return count;
}

// ── Sync: espacios_plus (productos mobiliario) ───────────

async function syncProductosEspaciosPlus() {
  console.log('\n🪑 espacios_plus: productos mobiliario');
  const items = await strapiGetAll(ESPACIOS_PLUS_STRAPI, 'productos',
    ['nombre', 'slug', 'precio_base', 'categoria', 'disponible', 'bajo_pedido', 'tiempo_fabricacion_dias']);

  let count = 0;
  for (const prod of items) {
    if (!prod.slug) continue;
    const result = await syncRecurso({
      nombre: prod.nombre,
      slug: prod.slug,
      tipo: 'producto',
      origen: 'espacios_plus',
      origen_slug: prod.slug,
      requiere_pago: false,
      precio_base: prod.precio_base || null,
      moneda: 'COP',
      capacidad_maxima: 10,
      duracion_minutos: prod.tiempo_fabricacion_dias ? prod.tiempo_fabricacion_dias * 1440 : null,
      tipo_disponibilidad: prod.bajo_pedido ? 'bajo_consulta' : 'inmediato',
      config_disponibilidad: null,
      url_publica: `https://espaciosplus.com/mobiliario/catalogo/${prod.slug}`,
      metadata: { categoria: prod.categoria, bajo_pedido: prod.bajo_pedido },
    });
    if (result) { count++; console.log(`  ✓ ${prod.nombre} (${result.action})`); }
  }
  return count;
}

// ── Main ─────────────────────────────────────────────────

async function main() {
  console.log('🔄 Sync unificado de recursos reservables → app_reservas');
  console.log(`   iwage_strapi: ${IWAGE_STRAPI}`);
  console.log(`   marca_personal: ${MP_STRAPI}`);
  console.log(`   espacios_plus: ${ESPACIOS_PLUS_STRAPI}`);
  console.log(`   reservas_api: ${RESERVAS_API}`);

  // Verify connectivity
  try {
    const healthRes = await fetch(
      `${RESERVAS_API}/api/recursos?origen=iwage_cafe&tipo=pedido_cafe&activo=true`,
      { signal: AbortSignal.timeout(10000) },
    );
    if (!healthRes.ok) throw new Error(`HTTP ${healthRes.status}`);
  } catch (err) {
    console.error(`\n❌ No se pudo conectar a app_reservas en ${RESERVAS_API}: ${err.message}`);
    process.exit(1);
  }

  const tareas = {
    experiencias: syncExperiencias,
    paquetes: syncPaquetes,
    propiedades_gestion: syncPropiedadesGestion,
    propiedades_tierras: syncPropiedadesTierras,
    servicios_marca: syncServiciosMarcaPersonal,
    digitales_marca: syncProductosDigitalesMP,
    digitales_espacios: syncRecursosDigitalesEspacios,
    cafe_menu: syncCafeMenu,
    meliponas_productos: syncProductosMeliponas,
    meliponas_polinizacion: syncServicioPolinizacion,
    granja_visita: syncVisitaGranja,
    granja_productos: syncProductosGranja,
    espacios_servicios: syncServiciosEspaciosPlus,
    espacios_modelos: syncModelosVivienda,
    espacios_productos: syncProductosEspaciosPlus,
    complementos: syncComplementos,
  };
  const onlyArgument = process.argv.find((arg) => arg.startsWith('--only='));
  const only = onlyArgument?.slice('--only='.length);
  const taskName = only === 'cafe' ? 'cafe_menu' : only;
  if (onlyArgument && (!taskName || !tareas[taskName])) {
    console.error(`\n❌ Tarea desconocida para --only: ${only || '(vacía)'}`);
    process.exitCode = 1;
    return;
  }
  const selectedTasks = onlyArgument ? { [taskName]: tareas[taskName] } : tareas;
  const results = {};
  for (const [name, task] of Object.entries(selectedTasks)) results[name] = await task();

  const total = Object.values(results).reduce((a, b) => a + b, 0);
  console.log(`\n✅ Completado: ${total} recursos sincronizados${onlyArgument ? ` (solo ${only})` : ''}`);
  if (syncFailures > 0) {
    console.error(`\n❌ ${syncFailures} recursos no se sincronizaron; se detiene el proceso posterior.`);
    process.exitCode = 1;
    return;
  }
  if (onlyArgument) return;
  console.log(`   naturaleza: exp=${results.experiencias} pkg=${results.paquetes}`);
  console.log(`   gestion=${results.propiedades_gestion} tierras=${results.propiedades_tierras}`);
  console.log(`   marca_personal=${results.servicios_marca} digitales_mp=${results.digitales_marca} digitales_esp=${results.digitales_espacios}`);
  console.log(`   cafe=${results.cafe_menu} meliponas=${results.meliponas_productos + results.meliponas_polinizacion} granja=${results.granja_visita + results.granja_productos}`);
  console.log(`   espacios_plus: svc=${results.espacios_servicios} modelos=${results.espacios_modelos} prod=${results.espacios_productos}`);
  console.log(`   complementos=${results.complementos}`);

  // El cron horario existente también procesa mensajes de llegada pendientes.
  // La app de Reservas comprueba su feature flag y hace el envío idempotente.
  try {
    const arrivalRes = await fetch(`${RESERVAS_API}/api/admin/alojamientos/llegadas`, {
      method: 'POST',
      headers: { 'X-Sync-Token': SYNC_TOKEN },
      signal: AbortSignal.timeout(10000),
    });
    if (!arrivalRes.ok) throw new Error(`HTTP ${arrivalRes.status}`);
    const arrival = await arrivalRes.json();
    if (!arrival.data?.deshabilitado) {
      console.log(`[alojamientos] Llegadas procesadas: ${arrival.data?.enviados || 0} enviadas, ${arrival.data?.fallidos || 0} pendientes de revisión.`);
    }
  } catch (err) {
    console.warn(`[alojamientos] No se procesaron mensajes de llegada: ${err.message}`);
  }
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
