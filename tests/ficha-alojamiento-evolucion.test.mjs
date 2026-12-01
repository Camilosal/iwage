/**
 * Pruebas de evolución de la ficha pública de alojamiento (§0–§18),
 * compatibilidad aditiva con Staging y privacidad de ubicación.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  agruparAmenidadesFicha,
  ordenarComplementosPorIntencion,
  traducirModeloAlianzaHuesped,
  formatearReglaPublica,
  normalizePropiedadGestion,
  normalizarComplemento,
} from '../src/lib/gestion.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const leeJson = (rel) => JSON.parse(lee(rel));

const EXPECTED_RULE_TYPES = [
  'eventos',
  'mascotas',
  'grupo_max',
  'ruido_hasta_hora',
  'estadia_min_noches',
  'menores',
  'fumar',
  'fogatas',
  'drones',
  'visitantes_externos',
  'residuos',
  'deposito_danos',
];

describe('esquemas Strapi aditivos y paridad con plugin Staging', () => {
  it('propiedad-gestion conserva campos privados y suma los campos públicos de la ficha', () => {
    const schema = leeJson('strapi/src/api/propiedad-gestion/content-types/propiedad-gestion/schema.json');
    const attrs = schema.attributes;
    assert.equal(attrs.aliado_reservas_document_id.private, true);
    assert.equal(attrs.punto_encuentro_privado.private, true);
    assert.equal(attrs.indicaciones_exactas_privadas.private, true);
    assert.equal(attrs.ocultar_ubicacion_exacta.default, true);
    for (const key of [
      'subtitulo_ficha',
      'distancia_ciudad_min',
      'ciudad_referencia',
      'rnt_numero',
      'verificado_en',
      'es_nuevo',
      'unidad_nombre',
      'camas_detalle',
      'expectativa_privacidad',
      'expectativa_comodidad',
      'expectativa_ruido',
      'expectativa_conexion',
      'no_es_para',
      'lo_que_no_hay',
      'servicios_basicos',
      'zona_referencia',
      'codigo_conducta',
      'seguridad_detalle',
      'que_traer',
      'incluye_tarifa',
      'no_incluye_tarifa',
      'cancelacion_gratis_horas',
      'cancelacion_parcial_horas',
      'cancelacion_reembolso_parcial_pct',
      'cancelacion_nota',
    ]) {
      assert.ok(attrs[key], `Falta atributo '${key}' en propiedad-gestion/schema.json`);
    }
  });

  it('anfitrion, complemento y activo-regla incluyen los atributos nuevos sin teléfonos personales', () => {
    const anfitrion = leeJson('strapi/src/api/anfitrion/content-types/anfitrion/schema.json').attributes;
    assert.deepEqual(anfitrion.rol_anfitrion.enum, ['guia_experiencia', 'anfitrion_estadia', 'ambos']);
    for (const key of ['bio_corta_estadia', 'idiomas', 'horario_atencion', 'tiempo_respuesta_horas', 'te_escribe_antes_llegada']) {
      assert.ok(anfitrion[key], `Falta '${key}' en anfitrion/schema.json`);
    }
    assert.equal(anfitrion.telefono, undefined, 'No se debe almacenar teléfono personal en anfitrion');

    const complemento = leeJson('strapi/src/api/complemento/content-types/complemento/schema.json').attributes;
    for (const key of ['momento_estadia', 'antelacion_horas', 'nota_reserva', 'intenciones_sugeridas', 'operador_nombre', 'operador_rnt']) {
      assert.ok(complemento[key], `Falta '${key}' en complemento/schema.json`);
    }

    const regla = leeJson('strapi/src/api/activo-regla/content-types/activo-regla/schema.json').attributes;
    assert.ok(regla.detalle_publico, 'Falta detalle_publico en activo-regla/schema.json');
    assert.deepEqual(regla.tipo.enum, EXPECTED_RULE_TYPES);
  });

  it('mantiene paridad de los 12 tipos de regla en schema, plugin, admin e importador', () => {
    const alojTs = lee('strapi/src/plugins/alojamientos-operacion/server/src/services/alojamientos.ts');
    const appTsx = lee('strapi/src/plugins/alojamientos-operacion/admin/src/pages/App.tsx');
    const importer = lee('strapi/scripts/importar-aptitudes-alojamientos.mjs');

    for (const ruleType of EXPECTED_RULE_TYPES) {
      assert.ok(alojTs.includes(`'${ruleType}'`), `Falta '${ruleType}' en alojamientos.ts`);
      assert.ok(appTsx.includes(`${ruleType}:`), `Falta etiqueta '${ruleType}' en App.tsx`);
      assert.ok(importer.includes(`'${ruleType}'`), `Falta '${ruleType}' en importar-aptitudes-alojamientos.mjs`);
    }
    assert.ok(alojTs.includes("'detalle_publico'"), 'getPropertySheet/getOwnerProperty deben seleccionar detalle_publico');
  });

  it('incluye las 4 nuevas señales medibles en el catálogo seed y rutas privadas de reseñas', () => {
    const seed = lee('strapi/src/seed/alojamientos-catalogos.ts');
    for (const signalSlug of ['altitud_msnm', 'especies_aves_registradas', 'distancia_zonas_comunes_m', 'empleos_locales']) {
      assert.ok(seed.includes(`'${signalSlug}'`), `Falta señal '${signalSlug}' en seed`);
    }
    assert.ok(existsSync(join(RAIZ, 'strapi/src/api/resena/routes/resena.ts')));
    assert.ok(existsSync(join(RAIZ, 'strapi/src/api/resena/controllers/resena.ts')));
    assert.ok(existsSync(join(RAIZ, 'strapi/src/api/resena/services/resena.ts')));
  });
});

describe('helpers y normalizadores en src/lib/gestion.ts', () => {
  it('traducirModeloAlianzaHuesped explica operación compartida en lenguaje de huésped', () => {
    const tr = traducirModeloAlianzaHuesped('operacion_compartida');
    assert.match(tr.resumen, /Iwagé Hospeda/);
    assert.match(tr.resumen, /propietario aliado/i);
    assert.match(traducirModeloAlianzaHuesped('gestion_pura').resumen, /Iwagé Hospeda/);
    assert.match(traducirModeloAlianzaHuesped('co_inversion').resumen, /co-inversión/i);
  });

  it('agruparAmenidadesFicha clasifica en unidad, predio y naturaleza sin duplicados', () => {
    const grouped = agruparAmenidadesFicha({
      amenidades: [
        'Domo geodésico con vista cenital',
        'Agua caliente en ducha',
        'Restaurante de cocina local',
        'Parqueadero gratuito',
        'Senderos interpretativos',
        'Cascada privada',
      ],
      amenidades_agrupadas: null,
    });
    assert.deepEqual(grouped.en_unidad, ['Domo geodésico con vista cenital', 'Agua caliente en ducha']);
    assert.deepEqual(grouped.en_predio, ['Restaurante de cocina local', 'Parqueadero gratuito']);
    assert.deepEqual(grouped.en_naturaleza, ['Senderos interpretativos', 'Cascada privada']);
  });

  it('ordenarComplementosPorIntencion prioriza sin mutar la lista original', () => {
    const items = [
      normalizarComplemento({ id: 1, documentId: '1', slug: 'cafe-origen-llevar', nombre: 'Café de origen', categoria: 'compra_local', precio: 30000 }),
      normalizarComplemento({ id: 2, documentId: '2', slug: 'cena-campesina-tolimense', nombre: 'Cena campesina', categoria: 'comida', precio: 45000 }),
      normalizarComplemento({ id: 3, documentId: '3', slug: 'senderismo-guiado', nombre: 'Senderismo guiado', categoria: 'actividad', precio: 50000 }),
    ];
    const origFirst = items[0].slug;
    const pareja = ordenarComplementosPorIntencion(items, 'pareja');
    assert.equal(items[0].slug, origFirst, 'No debe mutar el arreglo original');
    assert.equal(pareja[0].slug, 'cena-campesina-tolimense');

    const naturaleza = ordenarComplementosPorIntencion(items, 'naturaleza');
    assert.equal(naturaleza[0].slug, 'senderismo-guiado');
  });

  it('formatearReglaPublica produce líneas legibles para los nuevos tipos de regla', () => {
    assert.equal(formatearReglaPublica({ tipo: 'grupo_max', permitido: true, valor: 3 }), 'Capacidad máxima: máximo 3 huéspedes');
    assert.equal(formatearReglaPublica({ tipo: 'ruido_hasta_hora', permitido: true, valor: '22:00' }), 'Silencio desde las 22:00');
    assert.equal(formatearReglaPublica({ tipo: 'drones', permitido: false }), 'Drones: no permitido');
    assert.match(formatearReglaPublica({ tipo: 'residuos', permitido: true }), /Lo que entra, sale/);
    assert.equal(
      formatearReglaPublica({ tipo: 'fogatas', permitido: true, detalle_publico: 'Solo en el fogatero principal' }),
      'Fogatas: Solo en el fogatero principal',
    );
  });

  it('normalizePropiedadGestion aplica valores seguros de privacidad, cancelación y corrige copy legacy de EcoRetiro', () => {
    const norm = normalizePropiedadGestion({
      id: 1,
      documentId: 'wssj',
      titulo: 'Glamping EcoRetiro Ambalá',
      slug: 'glamping-eco-retiro-ambala',
      seo_descripcion: 'Glamping en el Cañón del Combeima. 6 domos, restaurante, senderos.',
    });
    assert.equal(norm.ocultar_ubicacion_exacta, true);
    assert.equal(norm.cancelacion_gratis_horas, 48);
    assert.equal(norm.cancelacion_parcial_horas, 24);
    assert.equal(norm.cancelacion_reembolso_parcial_pct, 50);
    assert.ok(!/6\s+domos/i.test(norm.seo_descripcion || ''), 'No debe propagar "6 domos"');
    assert.equal(norm.unidad_nombre, 'Domo geodésico con vista cenital');

    const explicit = normalizePropiedadGestion({
      id: 2,
      documentId: 'x',
      titulo: 'Finca Prueba',
      slug: 'finca-prueba',
      ocultar_ubicacion_exacta: false,
      cancelacion_gratis_horas: 72,
      cancelacion_parcial_horas: 24,
      cancelacion_reembolso_parcial_pct: 40,
    });
    assert.equal(explicit.ocultar_ubicacion_exacta, false);
    assert.equal(explicit.cancelacion_gratis_horas, 72);
    assert.equal(explicit.cancelacion_reembolso_parcial_pct, 40);
  });
});

describe('componentes y ficha pública evolutiva', () => {
  it('elimina ★ sin reseñas y protege coordenadas exactas en JSON-LD de [slug].astro y AlojamientoCard.astro', () => {
    const slugPage = lee('src/pages/hospeda/alojamientos/[slug].astro');
    const card = lee('src/components/hospeda/AlojamientoCard.astro');

    assert.ok(!slugPage.includes('★'), '[slug].astro no debe renderizar estrellas vacías sin calificación');
    assert.ok(!card.includes('★'), 'AlojamientoCard.astro no debe renderizar estrellas vacías sin calificación');
    assert.ok(slugPage.includes('ocultar_ubicacion_exacta === false'), '[slug].astro debe condicionar GeoCoordinates a ocultar_ubicacion_exacta === false');

    for (const anchor of ['id="que-esperar"', 'id="que-ofrece"', 'id="que-hacer"', 'id="como-llegar"', 'id="reglas"', 'id="resenas"']) {
      assert.ok(slugPage.includes(anchor), `Falta sección ancla ${anchor} en [slug].astro`);
    }
    assert.ok(slugPage.includes('sticky top-0'), 'Falta barra de anclas fija en [slug].astro');
  });

  it('StayBookingWidget soporta tarifa incluida, ventana de cancelación por propiedad y suma de adicionales del carrito', () => {
    const sw = lee('src/components/reservas/StayBookingWidget.tsx');
    assert.ok(sw.includes('incluyeTarifa'));
    assert.ok(sw.includes('noIncluyeTarifa'));
    assert.ok(sw.includes('cancelacionGratisHoras'));
    assert.ok(sw.includes('cancelacionParcialHoras'));
    assert.ok(sw.includes('cancelacionReembolsoParcialPct'));
    assert.ok(sw.includes('CART_EVENT') && sw.includes('getCart()'));
    assert.ok(sw.includes('/legal/cancelaciones-y-reembolsos'));
  });

  it('ComplementosSection soporta límite inicial, momento de estadía, antelación, operador y experiencias conectadas', () => {
    const cs = lee('src/components/shared/ComplementosSection.astro');
    assert.ok(cs.includes('limiteInicial'));
    assert.ok(cs.includes('antelacion_horas'));
    assert.ok(cs.includes('operador_nombre'));
    assert.ok(cs.includes('experienciasConectadas'));
    assert.ok(cs.includes('etiquetaMomentoComplemento'));
  });
});
