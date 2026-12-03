import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');

describe('migración de Gestión a Hospeda y catálogo de alojamientos', () => {
  it('las rutas públicas de Hospeda usan el componente en modo SSR y preservan el catálogo', () => {
    const home = lee('src/pages/hospeda/index.astro');
    const catalogo = lee('src/pages/hospeda/alojamientos/index.astro');

    assert.match(home, /export const prerender = false;/);
    assert.match(catalogo, /export const prerender = false;/);
    assert.ok(home.includes('<HospedaLandingPage'), 'hospeda/index.astro debe delegar a HospedaLandingPage');
    assert.ok(catalogo.includes('<HospedaLandingPage'), 'alojamientos/index.astro debe delegar a HospedaLandingPage');

    const mw = lee('src/middleware.ts');
    assert.ok(!mw.includes("'/hospeda/alojamientos\\/?$'"), 'no debe existir redirect que elimine /hospeda/alojamientos');
    assert.ok(mw.includes("https://hospeda.iwage.co/"), 'las rutas antiguas de Gestión deben ir al host canónico de Hospeda');
    assert.ok(mw.includes("https://hospeda.iwage.co/hospeda/"), 'las páginas antiguas deben conservar destino específico en Hospeda');
  });

  it('portada /hospeda/ inicia el recorrido del huésped y deja visible el acceso del propietario', () => {
    const comp = lee('src/components/hospeda/HospedaLandingPage.astro');
    const home = lee('src/pages/hospeda/index.astro');
    const catalogo = lee('src/pages/hospeda/alojamientos/index.astro');

    assert.ok(home.includes('mode="hub"'), 'hospeda/index.astro debe usar mode="hub"');
    assert.ok(catalogo.includes('mode="catalogo"'), 'alojamientos/index.astro debe usar mode="catalogo"');
    assert.ok(comp.includes('getHeroBySlug'), 'debe consultar el hero configurado en Strapi');
    assert.ok(comp.includes('Soy propietario') && comp.includes('Explorar alojamientos'), 'el home debe priorizar huéspedes y exponer el acceso del propietario');
    assert.ok(comp.includes('/hospeda/alojamientos') && comp.includes('/hospeda/propietarios'));

    // Evita saturación en portada y elimina CTA redundante al final de alojamientos
    assert.ok(!comp.includes('¿Qué te trae al'), 'no debe quedar el CTA redundante al cierre de alojamientos');
    assert.ok(!comp.includes('Viaje del huésped') && !comp.includes('Viaje del propietario'), 'no debe exponer frases internas de estrategia');
    assert.ok(!home.includes('Dos viajes'), 'la descripción del home no debe exponer jerga de estrategia');

    // Catálogo funcional cuando !isHub
    assert.ok(comp.includes('<SearchBar'), 'falta SearchBar');
    assert.ok(comp.includes('<AccommodationFilters'), 'faltan filtros por tipo de alojamiento en los resultados');
    assert.ok(comp.includes('getAlojamientosDisponibles'), 'falta catálogo filtrable');
    assert.ok(comp.includes('data-iwage-catalog="alojamientos"'), 'falta marcador de catálogo');
  });

  it('SearchBar soporta action configurable e intención; el tipo se filtra en los resultados', () => {
    const sb = lee('src/components/hospeda/SearchBar.astro');
    const filtros = lee('src/components/hospeda/AccommodationFilters.astro');
    assert.ok(sb.includes('action?: string;'));
    assert.ok(sb.includes('name="intencion"'));
    assert.ok(filtros.includes('name="tipo"'));
  });

  it('el breadcrumb de la ficha de alojamiento ya no repite Alojamientos / Alojamientos', () => {
    const ficha = lee('src/pages/hospeda/alojamientos/[slug].astro');
    const matches = ficha.match(/>Alojamientos<\/a>/g) || [];
    assert.equal(matches.length, 1, 'el breadcrumb no debe duplicar el enlace Alojamientos');
  });

  it('separa el selector dual de Mi Cuenta en BrandNavbar sin duplicar enlaces en menú Hospeda', () => {
    const navbar = lee('src/components/brand/BrandNavbar.astro');
    assert.ok(navbar.includes('isDualAccountBrand') && navbar.includes('PORTAL_ALIADO_URL'));

    const navHospeda = lee('src/config/brands/hospeda.ts');
    assert.ok(!navHospeda.includes("label: 'Explorar alojamientos'"), 'el submenú Huéspedes no debe repetir Alojamientos');
    assert.ok(!navHospeda.includes("href: '/hospeda/recursos'"), 'Ayuda debe enlazar al centro unificado y no al hub de recursos eliminado');
  });

  it('conecta el flujo del propietario sin frases internas de estrategia y con folio en valoración', () => {
    const pasos = lee('src/components/hospeda/ViajePropietarioPasos.astro');
    assert.ok(!pasos.includes('Viaje del propietario'), 'la barra de etapas no debe mostrar Viaje del propietario');

    const stepChecks = [
      ['src/pages/hospeda/propietarios/index.astro', 'activeStep={1}'],
      ['src/pages/hospeda/propietarios/renta-corta.astro', 'activeStep={1}'],
      ['src/pages/hospeda/propietarios/finca-productiva.astro', 'activeStep={1}'],
      ['src/pages/hospeda/propietarios/segunda-residencia.astro', 'activeStep={1}'],
      ['src/pages/hospeda/propietarios/operacion-turistica.astro', 'activeStep={1}'],
      ['src/pages/hospeda/propietarios/modelo-alianzas.astro', 'activeStep={2}'],
      ['src/pages/hospeda/propietarios/valoracion.astro', 'activeStep={3}'],
    ];
    for (const [rel, marker] of stepChecks) {
      const txt = lee(rel);
      assert.ok(txt.includes('ViajePropietarioPasos') && txt.includes(marker), `${rel} debe montar ViajePropietarioPasos (${marker})`);
    }
    const val = lee('src/pages/hospeda/propietarios/valoracion.astro');
    assert.ok(val.includes('id="valoracion-confirmacion"') && val.includes('id="valoracion-folio-registrado"'));
  });

  it('aplica los 7 ajustes de sobriedad, retorno en objetivos, fases en valoración, menú Más, señales separadas y mapas', () => {
    const comp = lee('src/components/hospeda/HospedaLandingPage.astro');
    assert.ok(!comp.includes('min-h-[230px]'), 'las puertas en /hospeda/ deben reducir su altura para ser sobrias');
    assert.ok(comp.includes('<MapListToggle') && comp.includes('listTarget="alojamientos-grid-view"') && comp.includes('mapTarget="alojamientos-map-view"'), 'el listado debe alternar entre Lista y Mapa');
    assert.ok(comp.includes('<AlojamientosMap'), 'el listado debe montar AlojamientosMap');

    const ficha = lee('src/pages/hospeda/alojamientos/[slug].astro');
    assert.ok(ficha.includes('<AlojamientosMap'), 'la ficha de alojamiento debe incluir mapa interactivo de ubicación');

    const navHospeda = lee('src/config/brands/hospeda.ts');
    assert.ok(navHospeda.includes("label: 'Más'"), 'el menú Ayuda debe renombrarse a Más');
    assert.ok(!/^    \{\s*label:\s*'Ayuda',/m.test(navHospeda), 'no debe quedar el label top-level Ayuda');
    assert.ok(lee('src/pages/hospeda/ayuda.astro').includes('id="senales-propiedad"'), 'el menú debe enlazar al recurso separado de señales');

    const propIdx = lee('src/pages/hospeda/propietarios/index.astro');
    assert.ok(!propIdx.includes('Alianza sugerida:'), 'Paso 1 debe simplificar tarjetas sin saturar con tabla comparativa');
    for (const opt of ['renta-corta', 'segunda-residencia', 'finca-productiva', 'operacion-turistica']) {
      const pOpt = lee(`src/pages/hospeda/propietarios/${opt}.astro`);
      assert.ok(pOpt.includes('/hospeda/propietarios#objetivos'), `${opt}.astro debe ofrecer retorno al listado de opciones`);
      assert.ok(!pOpt.includes('min-h-[60vh]'), `${opt}.astro debe usar tamaño uniforme <Hero> (min-h-[38vh])`);
    }

    const val = lee('src/pages/hospeda/propietarios/valoracion.astro');
    assert.ok(val.includes('data-valoracion-step="1"') && val.includes('data-valoracion-step="2"') && val.includes('data-valoracion-step="3"'), 'valoracion.astro debe dividirse en 3 fases');
    assert.ok(!val.includes('27 señales'), 'valoracion.astro no debe mencionar el número 27 en las señales');
  });

  it('AlojamientosMap empaqueta Leaflet localmente (sin unpkg bloqueado por CSP) y separa puertas y bloques de ficha', () => {
    const mapa = lee('src/components/hospeda/AlojamientosMap.astro');
    assert.ok(mapa.includes("import L from 'leaflet'"), 'AlojamientosMap debe importar Leaflet localmente por Vite/CSP');
    assert.ok(!mapa.includes('unpkg.com'), 'AlojamientosMap no debe cargar unpkg.com bloqueado por CSP');

    const comp = lee('src/components/hospeda/HospedaLandingPage.astro');
    assert.ok(comp.includes('aria-label="Buscar alojamiento"'), 'la búsqueda debe seguir inmediatamente disponible bajo el hero');

    const ficha = lee('src/pages/hospeda/alojamientos/[slug].astro');
    assert.ok(ficha.includes('mostrarExperienciasConectadas={false}'), 'Experiencias conectadas y cercanas deben ir juntas en la misma fila');
    assert.ok(!ficha.includes('Cómo llegar y §9 Reglas y cuidado -->\n        <div class="grid md:grid-cols-2'), 'Cómo llegar y Reglas deben ir en filas separadas a ancho completo');
  });

  it('tierras, naturaleza y alojamientos empaquetan Leaflet sin unpkg, muestran foto/contraste y tarjetas de conexiones uniformes', () => {
    for (const comp of [
      'src/components/hospeda/AlojamientosMap.astro',
      'src/components/tierras/PropertiesMap.astro',
      'src/components/naturaleza/ExperienciasMap.astro',
    ]) {
      const src = lee(comp);
      assert.ok(src.includes("import L from 'leaflet'"), `${comp} debe empaquetar Leaflet localmente`);
      assert.ok(src.includes("import 'leaflet/dist/leaflet.css'"), `${comp} debe empaquetar CSS de Leaflet`);
      assert.ok(!src.includes('unpkg.com'), `${comp} no debe usar unpkg.com (bloqueado por CSP)`);
      assert.ok(src.includes('width:max-content') && src.includes('iwage-map-pin'), `${comp} debe usar pines legibles width:max-content`);
      assert.ok(src.includes('.leaflet-popup-content-wrapper'), `${comp} debe forzar contraste alto en popups y controles`);
    }

    const expMap = lee('src/components/naturaleza/ExperienciasMap.astro');
    assert.ok(expMap.includes('ubicacion_latitud'), 'ExperienciasMap debe leer ubicacion_latitud/ubicacion_longitud de Strapi');
    assert.ok(expMap.includes('experienciaImagen'), 'ExperienciasMap debe incluir la foto principal');

    const tierrasMap = lee('src/components/tierras/PropertiesMap.astro');
    assert.ok(tierrasMap.includes('propiedadImagen'), 'PropertiesMap debe incluir la foto principal');

    const fichaAloj = lee('src/pages/hospeda/alojamientos/[slug].astro');
    assert.ok(fichaAloj.includes('Ver experiencia <Icon'), 'todas las subtarjetas de experiencias conectadas deben mostrar acción verde y título');
    assert.ok(!fichaAloj.includes('rounded-full border border-[#2E7D32]/20 bg-[#2E7D32]/5'), 'Experiencias conectadas no deben ser pills');
    assert.ok(!fichaAloj.includes('<div class="grid sm:grid-cols-2 gap-4 pt-1">'), 'texto base del mapa en #como-llegar debe ocupar toda la fila');

    const fichaTierras = lee('src/pages/tierras/propiedades/[slug].astro');
    assert.ok(fichaTierras.includes('<PropertiesMap'), 'ficha de Tierras debe renderizar PropertiesMap en vez de placeholder estático');

    const idxTierras = lee('src/pages/tierras/propiedades/index.astro');
    assert.ok(idxTierras.includes('iwage:map-invalidate'), 'galería de Tierras debe invalidar tamaño del mapa al mostrarlo');

    const fichaNat = lee('src/pages/naturaleza/experiencias/[slug].astro');
    assert.ok(fichaNat.includes('<ExperienciasMap'), 'ficha de Naturaleza debe renderizar ExperienciasMap');

    const idxNat = lee('src/pages/naturaleza/experiencias/index.astro');
    assert.ok(idxNat.includes('<MapListToggle listTarget="exp-list-view" mapTarget="exp-map-view"'), 'Naturaleza debe usar el selector de lista/mapa');
    assert.ok(lee('src/components/shared/MapListToggle.astro').includes('iwage:map-invalidate'), 'el selector debe invalidar el mapa al mostrarlo');
  });
});
