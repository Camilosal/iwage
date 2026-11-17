/**
 * Pruebas unitarias de la galería interactiva por espacios (Airbnb / GlampingHub):
 * deduplicación, etiquetado/categorización desde metadata por dominio, filtrado
 * audiovisual y contrato de integración en las cinco fichas del ecosistema.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  construirGaleriaCategorizada,
  extraerMediosNoImagen,
  parsearCaptionGaleria,
} from '../src/lib/gestion-galeria.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (rel) => readFileSync(join(RAIZ, rel), 'utf8');

describe('parsearCaptionGaleria', () => {
  it('extrae prefijo de categoría con dos puntos y limpia descripción', () => {
    const res = parsearCaptionGaleria('Domo exterior: Terraza privada en madera al atardecer');
    assert.equal(res.etiquetaExplicita, 'Domo exterior');
    assert.equal(res.descripcion, 'Terraza privada en madera al atardecer');
  });

  it('normaliza prefijo Aérea / hero a Aérea', () => {
    const res = parsearCaptionGaleria('Aérea / hero: Domo geodésico en bosque de niebla');
    assert.equal(res.etiquetaExplicita, 'Aérea');
    assert.equal(res.descripcion, 'Domo geodésico en bosque de niebla');
  });

  it('soporta prefijo entre corchetes y texto plano sin prefijo', () => {
    const conCorchetes = parsearCaptionGaleria('[Zonas comunes] Fogatero central');
    assert.equal(conCorchetes.etiquetaExplicita, 'Zonas comunes');
    assert.equal(conCorchetes.descripcion, 'Fogatero central');

    const plano = parsearCaptionGaleria('Vista panorámica sin prefijo');
    assert.equal(plano.etiquetaExplicita, null);
    assert.equal(plano.descripcion, 'Vista panorámica sin prefijo');
  });
});

describe('construirGaleriaCategorizada', () => {
  it('deduplica imagen_principal repetida en galeria y agrupa EcoRetiro Ambalá en 4 categorías', () => {
    const res = construirGaleriaCategorizada({
      titulo: 'Glamping EcoRetiro Ambalá',
      imagen_principal: {
        url: '/uploads/ambala_domo_bosque_niebla_hero_15df11baac.jpg',
        kind: 'imagen',
        alt: 'Domo geodésico entre la niebla al amanecer',
        caption: 'Aérea / hero: Domo geodésico en bosque de niebla, EcoRetiro Ambalá',
      },
      galeria: [
        {
          url: '/uploads/ambala_domo_bosque_niebla_hero_15df11baac.jpg?format=webp',
          kind: 'imagen',
        },
        {
          url: '/uploads/ambala_domo_exterior_atardecer_f58a713cdb.jpg',
          kind: 'imagen',
          caption: 'Domo exterior: Terraza privada en madera y vista abierta al cañón al atardecer',
        },
        {
          url: '/uploads/ambala_entorno_bosque_cascada_4844f34aea.jpg',
          kind: 'imagen',
          caption: 'Entorno: Bosque de niebla y quebrada en Ambalá',
        },
        {
          url: '/uploads/ambala_domo_interior_cenital_fa8eda02b1.jpg',
          kind: 'imagen',
          caption: 'Domo interior: Vista cenital al cielo y montaña',
        },
        {
          url: '/uploads/ambala_zonas_comunes_fogatero_2395d11278.jpg',
          kind: 'imagen',
          caption: 'Zonas comunes: Fogatero y restaurante de cocina local',
        },
        {
          url: 'https://youtu.be/ejemplo',
          kind: 'video',
        },
      ],
    });

    assert.equal(res.fotos.length, 5);
    assert.deepEqual(
      res.categorias.map((c) => [c.slug, c.count]),
      [
        ['aerea', 1],
        ['alojamiento', 2],
        ['entorno', 1],
        ['zonas_comunes', 1],
      ],
    );
    assert.equal(res.fotos[0].esPrincipal, true);
    assert.equal(res.fotos[0].etiqueta, 'Aérea');
    assert.equal(res.fotos[1].etiqueta, 'Domo exterior');
    assert.equal(res.fotos[3].etiqueta, 'Domo interior');
    assert.equal(res.fotos[4].descripcion, 'Fogatero y restaurante de cocina local');
  });

  it('da prioridad al prefijo explícito sobre palabras incidentales en la descripción', () => {
    const res = construirGaleriaCategorizada({
      titulo: 'Finca Demo',
      imagen_principal: null,
      galeria: [
        {
          url: '/uploads/sendero.jpg',
          kind: 'imagen',
          caption: 'Entorno: Sendero hacia el domo principal',
        },
      ],
    });
    assert.equal(res.fotos.length, 1);
    assert.equal(res.fotos[0].categoria, 'entorno');
    assert.equal(res.fotos[0].etiqueta, 'Entorno');
  });

  it('categoriza tierras, experiencias, paquetes y anfitriones con sus espacios propios', () => {
    const tierras = construirGaleriaCategorizada({
      ambito: 'tierras',
      titulo: 'Finca Productiva Ambalá',
      imagen_principal: { url: '/uploads/finca-hero.jpg', kind: 'imagen', caption: 'Aérea: Linderos del predio' },
      galeria: [
        { url: '/uploads/casa.jpg', kind: 'imagen', caption: 'Casa principal y beneficiadero' },
        { url: '/uploads/quebrada.jpg', kind: 'imagen', caption: 'Nacedero y quebrada viva con cafetal' },
        { url: '/uploads/plano.jpg', kind: 'imagen', caption: 'Plano de levantamiento topográfico' },
      ],
    });
    assert.deepEqual(
      tierras.categorias.map((c) => c.slug),
      ['aerea', 'predio', 'agua_cultivos', 'planos'],
    );

    const exp = construirGaleriaCategorizada({
      ambito: 'experiencia',
      titulo: 'Bosque de Niebla',
      imagen_principal: { url: '/uploads/niebla.jpg', kind: 'imagen', alt: 'Mirador entre nubes' },
      galeria: [
        { url: '/uploads/taller.jpg', kind: 'imagen', caption: 'Saberes: Taller de herbolaria medicinal' },
        { url: '/uploads/fogata.jpg', kind: 'imagen', caption: 'Infusión y almuerzo en fogón rural' },
      ],
    });
    assert.deepEqual(
      exp.categorias.map((c) => c.slug),
      ['escenario', 'saberes', 'mesa'],
    );

    const pkg = construirGaleriaCategorizada({
      ambito: 'paquete',
      titulo: 'Travesía Tolima',
      imagen_principal: { url: '/uploads/ruta.jpg', kind: 'imagen', alt: 'Sendero de montaña' },
      galeria: [
        { url: '/uploads/domo.jpg', kind: 'imagen', caption: 'Estancia en domo geodésico' },
      ],
    });
    assert.deepEqual(pkg.categorias.map((c) => c.slug), ['itinerario', 'alojamiento']);

    const host = construirGaleriaCategorizada({
      ambito: 'anfitrion',
      titulo: 'Luz Elenia',
      imagen_principal: { url: '/uploads/perfil.jpg', kind: 'imagen', alt: 'Luz Elenia en su huerta' },
      galeria: [
        { url: '/uploads/taller-herbal.jpg', kind: 'imagen', caption: 'Taller de plantas medicinales en la finca' },
      ],
    });
    assert.deepEqual(host.categorias.map((c) => c.slug), ['retrato', 'oficio']);
  });

  it('extraerMediosNoImagen filtra únicamente videos y tours 360 sin duplicados', () => {
    const extras = extraerMediosNoImagen([
      { url: '/uploads/foto.jpg', kind: 'imagen' },
      { url: 'https://youtu.be/abc123', kind: 'video', alt: 'Recorrido' },
      { url: 'https://youtu.be/abc123', kind: 'video' },
      { url: 'https://kuula.co/share/xyz', kind: 'tour360' },
    ]);
    assert.equal(extras.length, 2);
    assert.equal(extras[0].kind, 'video');
    assert.equal(extras[1].kind, 'tour360');
  });

  it('retorna vacío si no hay imágenes pintables', () => {
    const res = construirGaleriaCategorizada({ titulo: 'Sin fotos', imagen_principal: null, galeria: [] });
    assert.equal(res.fotos.length, 0);
    assert.equal(res.categorias.length, 0);
  });
});

describe('Integración de GaleriaRecorrido en las cinco fichas del ecosistema', () => {
  it('monta GaleriaRecorrido client:load con encabezado editorial en alojamientos, tierras, experiencias, programas y anfitriones', () => {
    const comp = lee('src/components/gestion/GaleriaRecorrido.tsx');
    const mod = lee('src/lib/gestion-galeria.ts');
    assert.equal(comp.includes('★'), false);
    assert.equal(mod.includes('★'), false);
    assert.ok(comp.includes('Recorrido fotográfico'));
    assert.ok(comp.includes('Tour 360°'));
    assert.ok(comp.includes('Vista drone'));

    const fichas = [
      'src/pages/gestion/alojamientos/[slug].astro',
      'src/pages/tierras/propiedades/[slug].astro',
      'src/pages/naturaleza/experiencias/[slug].astro',
      'src/pages/naturaleza/programas/[slug].astro',
      'src/pages/naturaleza/anfitriones/[slug].astro',
    ];

    for (const rel of fichas) {
      const src = lee(rel);
      assert.match(src, /<GaleriaRecorrido[\s\S]*client:load/, `${rel} no monta GaleriaRecorrido client:load`);
      assert.ok(src.includes('construirGaleriaCategorizada'), `${rel} no usa construirGaleriaCategorizada`);
      assert.ok(src.includes('id="fotos"'), `${rel} perdió el encabezado unificado id="fotos"`);
    }

    assert.ok(lee('src/pages/tierras/propiedades/[slug].astro').includes('tour360Url={prop.tour_virtual_url}'));
    assert.ok(lee('src/pages/tierras/propiedades/[slug].astro').includes('droneUrl={prop.link_drone}'));
    assert.ok(lee('src/pages/naturaleza/experiencias/[slug].astro').includes('tour360Url={exp.tour_360_url}'));
    assert.ok(lee('src/pages/naturaleza/experiencias/[slug].astro').includes('droneUrl={exp.link_drone}'));
    assert.ok(lee('src/pages/naturaleza/anfitriones/[slug].astro').includes('videoUrl={host.video_url}'));
  });
});
