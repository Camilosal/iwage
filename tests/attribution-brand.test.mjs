import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registrarEventoIwage } from '../src/lib/attribution.ts';
import { mergeAttributionContext, transferAttributionToUrl } from '../src/lib/attribution-bridge.ts';
import { initAttributionBridge } from '../src/lib/attribution-bridge.client.ts';

test('registrarEventoIwage: etiqueta el evento con el subdominio de la marca actual', () => {
  const eventos = [];
  globalThis.window = {
    location: { hostname: 'cafe.iwage.co' },
    sessionStorage: { getItem: () => JSON.stringify({ origen: 'granja', utm_campaign: 'apertura' }) },
    dataLayer: { push: (event) => eventos.push(event) },
  };

  registrarEventoIwage('contacto_click', 'cafe', 'navbar');

  assert.equal(eventos.length, 1);
  assert.equal(eventos[0].event, 'contacto_click');
  assert.equal(eventos[0].marca_actual, 'cafe');
  assert.equal(eventos[0].origen, 'granja');
  assert.equal(eventos[0].utm_campaign, 'apertura');
  delete globalThis.window;
});

test('registrarEventoIwage: agrupa un dominio que no pertenece a una marca en la matriz', () => {
  const eventos = [];
  globalThis.window = {
    location: { hostname: 'iwage.co' },
    sessionStorage: { getItem: () => '{}' },
    dataLayer: { push: (event) => eventos.push(event) },
  };

  registrarEventoIwage('hub_click', 'matriz', 'hero');

  assert.equal(eventos[0].marca_actual, 'matriz');
  delete globalThis.window;
});

test('mergeAttributionContext: conserva primera entrada y suma la campaña recibida', () => {
  const attribution = mergeAttributionContext({
    stored: { marca_entrada: 'matriz', pagina_entrada: '/', origen: 'externo', ultimo_origen: 'externo' },
    search: '?utm_source=boletin&utm_campaign=apertura&marca_referente=matriz',
    currentBrand: 'cafe',
    currentPath: '/cafe',
    currentHostname: 'cafe.iwage.co',
    referrerHostname: 'iwage.co',
  });

  assert.equal(attribution.marca_entrada, 'matriz');
  assert.equal(attribution.pagina_entrada, '/');
  assert.equal(attribution.origen, 'externo');
  assert.equal(attribution.ultimo_origen, 'matriz');
  assert.equal(attribution.marca_referente, 'matriz');
  assert.equal(attribution.utm_source, 'boletin');
  assert.equal(attribution.utm_campaign, 'apertura');
});

test('transferAttributionToUrl: pasa contexto no personal entre hosts iwage.co y conserva parámetros destino', () => {
  const result = new URL(transferAttributionToUrl({
    href: 'https://cafe.iwage.co/cafe/menu?producto=almuerzo',
    currentHostname: 'iwage.co',
    currentBrand: 'matriz',
    attribution: {
      origen: 'publicidad',
      marca_entrada: 'matriz',
      pagina_entrada: '/',
      utm_source: 'boletin',
      utm_campaign: 'apertura',
      email: 'no-debe-transferirse@example.com',
    },
  }));

  assert.equal(result.searchParams.get('producto'), 'almuerzo');
  assert.equal(result.searchParams.get('utm_source'), 'boletin');
  assert.equal(result.searchParams.get('utm_campaign'), 'apertura');
  assert.equal(result.searchParams.get('marca_entrada'), 'matriz');
  assert.equal(result.searchParams.get('marca_referente'), 'matriz');
  assert.equal(result.searchParams.get('dominio_referente'), 'iwage.co');
  assert.equal(result.searchParams.has('email'), false);
});

test('transferAttributionToUrl: no decora destinos externos, mismo host ni esquemas no HTTP', () => {
  const input = { currentHostname: 'cafe.iwage.co', currentBrand: 'cafe', attribution: { utm_source: 'boletin' } };
  assert.equal(transferAttributionToUrl({ ...input, href: 'https://example.com/' }), undefined);
  assert.equal(transferAttributionToUrl({ ...input, href: 'https://cafe.iwage.co/cafe/menu' }), undefined);
  assert.equal(transferAttributionToUrl({ ...input, href: 'javascript:alert(1)' }), undefined);
});

test('initAttributionBridge: transfiere campaña entre marcas y agrega solo campos permitidos al enviar un formulario', () => {
  const globalNames = ['window', 'document', 'Element', 'HTMLFormElement'];
  const originalGlobals = new Map(globalNames.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  const listeners = new Map();
  const storage = new Map();
  const analyticsEvents = [];

  class FakeElement {
    closest() { return this; }
    hasAttribute() { return false; }
  }

  class FakeAnchor extends FakeElement {
    constructor(href) {
      super();
      this.href = href;
    }
  }

  class FakeForm extends FakeElement {
    constructor(action) {
      super();
      this.action = action;
      this.inputs = [];
      this.elements = {
        namedItem: (name) => this.inputs.find((input) => input.name === name) ?? null,
      };
    }

    appendChild(input) {
      this.inputs.push(input);
    }
  }

  Object.assign(globalThis, {
    Element: FakeElement,
    HTMLFormElement: FakeForm,
    window: {
      location: {
        hostname: 'cafe.iwage.co',
        pathname: '/cafe/contacto',
        search: '?utm_source=prueba_local&utm_campaign=separacion',
      },
      sessionStorage: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, String(value)),
      },
      dataLayer: { push: (event) => analyticsEvents.push(event) },
    },
    document: {
      documentElement: { dataset: { brand: 'cafe' } },
      referrer: '',
      addEventListener: (name, handler) => listeners.set(name, handler),
      createElement: () => ({ type: '', name: '', value: '' }),
    },
  });

  try {
    initAttributionBridge();

    const anchor = new FakeAnchor('https://hospeda.iwage.co/hospeda/contacto?rol=propietario');
    listeners.get('click')({ target: anchor });
    const handoff = new URL(anchor.href);

    assert.equal(handoff.searchParams.get('rol'), 'propietario');
    assert.equal(handoff.searchParams.get('utm_source'), 'prueba_local');
    assert.equal(handoff.searchParams.get('utm_campaign'), 'separacion');
    assert.equal(handoff.searchParams.get('marca_referente'), 'cafe');
    assert.equal(handoff.searchParams.get('dominio_referente'), 'cafe.iwage.co');
    assert.equal(analyticsEvents[0].marca_origen, 'cafe');
    assert.equal(analyticsEvents[0].marca_destino, 'hospeda');

    const form = new FakeForm('https://cafe.iwage.co/api/contacto');
    listeners.get('submit')({ target: form });
    const hiddenFields = Object.fromEntries(form.inputs.map(({ name, value }) => [name, value]));

    assert.equal(hiddenFields.utm_source, 'prueba_local');
    assert.equal(hiddenFields.utm_campaign, 'separacion');
    assert.equal(hiddenFields.marca_entrada, 'cafe');
    assert.equal(hiddenFields.pagina_entrada, '/cafe/contacto');
    assert.equal(Object.hasOwn(hiddenFields, 'email'), false);
    assert.equal(Object.hasOwn(hiddenFields, 'telefono'), false);
    assert.equal(Object.hasOwn(hiddenFields, 'nombre'), false);
  } finally {
    for (const [name, descriptor] of originalGlobals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
});
