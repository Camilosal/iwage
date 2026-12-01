import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registrarEventoIwage } from '../src/lib/attribution.ts';

const originalWindow = globalThis.window;
afterEach(() => {
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
});

function fakeAnalytics({ storageEnabled = true } = {}) {
  const dataLayer = [];
  const swetrixEvents = [];
  const values = new Map();
  const sessionStorage = {
    getItem(key) {
      if (!storageEnabled) throw new Error('sessionStorage deshabilitado');
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      if (!storageEnabled) throw new Error('sessionStorage deshabilitado');
      values.set(key, value);
    },
  };
  globalThis.window = {
    location: { hostname: 'cafe.iwage.co' },
    sessionStorage,
    dataLayer,
    swetrix: { track: (event) => swetrixEvents.push(event) },
  };
  return { dataLayer, swetrixEvents };
}

test('deduplica por evento y transaction_id en Swetrix y dataLayer', () => {
  const { dataLayer, swetrixEvents } = fakeAnalytics();
  const payload = { transaction_id: 'ORD-QA-001', contiene_pago: 'no' };

  registrarEventoIwage('iwage_order_created', 'ecosistema', 'carrito', payload);
  registrarEventoIwage('iwage_order_created', 'ecosistema', 'carrito', payload);

  assert.equal(dataLayer.length, 1);
  assert.equal(swetrixEvents.length, 1);
  assert.equal(dataLayer[0].transaction_id, 'ORD-QA-001');
  assert.equal(swetrixEvents[0].transaction_id, 'ORD-QA-001');
});

test('conserva transacciones distintas y eventos repetibles sin transaction_id', () => {
  const { dataLayer } = fakeAnalytics();
  registrarEventoIwage('iwage_order_created', 'ecosistema', 'carrito', { transaction_id: 'ORD-QA-001' });
  registrarEventoIwage('iwage_order_created', 'ecosistema', 'carrito', { transaction_id: 'ORD-QA-002' });
  registrarEventoIwage('cafe_tierras_profile_click', 'cafe', 'home');
  registrarEventoIwage('cafe_tierras_profile_click', 'cafe', 'home');
  assert.equal(dataLayer.length, 4);
});

test('usa fallback en memoria si sessionStorage no está disponible', () => {
  const { dataLayer } = fakeAnalytics({ storageEnabled: false });
  registrarEventoIwage('iwage_reservation_created', 'hospeda', 'reserva_alojamiento', { transaction_id: 'RES-QA-001' });
  registrarEventoIwage('iwage_reservation_created', 'hospeda', 'reserva_alojamiento', { transaction_id: 'RES-QA-001' });
  assert.equal(dataLayer.length, 1);
});

test('no marca una conversión como enviada mientras no hay canal de analítica', () => {
  globalThis.window = {
    location: { hostname: 'cafe.iwage.co' },
    sessionStorage: { getItem: () => null, setItem() {} },
  };
  registrarEventoIwage('iwage_order_created', 'ecosistema', 'carrito', { transaction_id: 'ORD-QA-003' });
  const dataLayer = [];
  globalThis.window.dataLayer = dataLayer;
  registrarEventoIwage('iwage_order_created', 'ecosistema', 'carrito', { transaction_id: 'ORD-QA-003' });
  assert.equal(dataLayer.length, 1);
});

test('órdenes y reservas propagan el código estable de la API al evento', () => {
  const callers = [
    ['src/components/cart/UnifiedCart.tsx', /transaction_id:\s*data\.codigo/],
    ['src/components/reservas/BookingWidget.tsx', /transaction_id:\s*json\.data\.codigo/],
    ['src/components/reservas/StayBookingWidget.tsx', /transaction_id:\s*json\.data\.codigo/],
    ['src/components/tierras/AgendarVisita.astro', /transaction_id:\s*String\(json\.data\?\.codigo/],
  ];
  for (const [file, pattern] of callers) {
    assert.match(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), pattern, file);
  }
});
