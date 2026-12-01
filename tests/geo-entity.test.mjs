import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grafoEntidadMarca, organizacionesSubordinadas } from '../src/lib/geo-entity.ts';
import { BRAND_SLUGS } from '../src/lib/brand-domains.ts';

const cafeFixture = {
  slug: 'cafe',
  name: 'Café',
  seo: { defaultDescription: 'Café de origen del Tolima.' },
  geo: {
    topics: ['café de origen', 'trazabilidad por lote'],
    areaServed: ['Ibagué, Tolima, Colombia'],
    sourcePages: [{ path: '/cafe/menu', title: 'Menú' }],
    sameAs: ['https://www.instagram.com/cafe.iwage/'],
  },
};

test('grafoEntidadMarca: emite organización y sitio propios enlazados a la matriz', () => {
  const graph = grafoEntidadMarca(cafeFixture);
  const [organization, website] = graph['@graph'];

  assert.equal(graph['@context'], 'https://schema.org');
  assert.equal(organization['@id'], 'https://cafe.iwage.co/#organization');
  assert.equal(organization.name, 'Iwagé Café');
  assert.equal(organization.parentOrganization['@id'], 'https://iwage.co/#organization');
  assert.equal(website['@id'], 'https://cafe.iwage.co/#website');
  assert.equal(website.publisher['@id'], organization['@id']);
  assert.equal(organization.sameAs[0], 'https://www.instagram.com/cafe.iwage/');
});

test('grafoEntidadMarca: conserva las páginas fuente en el host de su propia marca', () => {
  const graph = grafoEntidadMarca(cafeFixture);
  const organization = graph['@graph'][0];

  assert.deepEqual(organization.subjectOf.map((page) => page.url), [
    'https://cafe.iwage.co/cafe/menu',
  ]);
  assert.ok(organization.knowsAbout.some((topic) => topic.name === 'trazabilidad por lote'));
  assert.ok(!JSON.stringify(graph).includes('tierras.iwage.co'));
});

test('grafoEntidadMarca: no inventa un dominio para una marca no registrada', () => {
  assert.throws(
    () => grafoEntidadMarca({ ...cafeFixture, slug: 'marca-desconocida' }),
    /No hay dominio público registrado/,
  );
});

test('organizacionesSubordinadas: el grafo de la matriz apunta al host público de cada unidad', () => {
  const [organization] = organizacionesSubordinadas([cafeFixture]);

  assert.equal(organization['@type'], 'Organization');
  assert.equal(organization['@id'], 'https://cafe.iwage.co/#organization');
  assert.equal(organization.url, 'https://cafe.iwage.co/');
  assert.equal(organization.description, cafeFixture.seo.defaultDescription);
  assert.ok(!JSON.stringify(organization).includes('iwage.co/cafe/'));
});

test('organizacionesSubordinadas: resuelve el host propio para las seis marcas registradas', () => {
  const brands = BRAND_SLUGS.map((slug) => ({
    ...cafeFixture,
    slug,
    name: slug,
    seo: { defaultDescription: `Descripción de ${slug}.` },
  }));
  const organizations = organizacionesSubordinadas(brands);

  assert.deepEqual(
    organizations.map((organization) => organization['@id']),
    BRAND_SLUGS.map((slug) => `https://${slug}.iwage.co/#organization`),
  );
  assert.deepEqual(
    organizations.map((organization) => organization.url),
    BRAND_SLUGS.map((slug) => `https://${slug}.iwage.co/`),
  );
});
