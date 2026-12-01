/**
 * Flujos de reserva asociados a disponibilidad sin pedir nombre/teléfono/email
 * para agregar al carrito o itinerario, con divulgación progresiva para reserva directa
 * y sincronización de contacto en sessionStorage.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONTACT_EVENT,
  getGuestContact,
  openUnifiedCart,
  saveGuestContact,
} from '../src/lib/guest-contact.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');

function withMockWindow(fn) {
  const prevWindow = globalThis.window;
  const prevCustomEvent = globalThis.CustomEvent;
  const store = new Map();
  const dispatched = [];

  class FakeCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }

  globalThis.CustomEvent = FakeCustomEvent;
  globalThis.window = {
    sessionStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    dispatchEvent: (ev) => {
      dispatched.push(ev);
      return true;
    },
  };

  try {
    return fn({ store, dispatched });
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevCustomEvent === undefined) delete globalThis.CustomEvent;
    else globalThis.CustomEvent = prevCustomEvent;
  }
}

describe('guest-contact (estado compartido de sesión)', () => {
  it('degrada de forma segura sin window (SSR)', () => {
    const prev = globalThis.window;
    delete globalThis.window;
    try {
      assert.deepEqual(getGuestContact(), { nombre: '', telefono: '', email: '' });
      assert.deepEqual(saveGuestContact({ nombre: 'Test' }), { nombre: 'Test', telefono: '', email: '' });
      assert.doesNotThrow(() => openUnifiedCart());
    } finally {
      if (prev !== undefined) globalThis.window = prev;
    }
  });

  it('persiste y mezcla campos parciales en sessionStorage y emite eventos', () => {
    withMockWindow(({ store, dispatched }) => {
      assert.deepEqual(getGuestContact(), { nombre: '', telefono: '', email: '' });

      const first = saveGuestContact({ nombre: 'Camila Pérez' }, 'widget-1');
      assert.deepEqual(first, { nombre: 'Camila Pérez', telefono: '', email: '' });

      const second = saveGuestContact({ telefono: '3001234567' }, 'widget-2');
      assert.deepEqual(second, { nombre: 'Camila Pérez', telefono: '3001234567', email: '' });

      assert.deepEqual(getGuestContact(), second);
      assert.equal(dispatched.length, 2);
      assert.equal(dispatched[1].type, CONTACT_EVENT);
      assert.equal(dispatched[1].detail.source, 'widget-2');
      assert.deepEqual(dispatched[1].detail.contact, second);

      store.set('iwage_guest_contact_v1', '{json-corrupto');
      assert.deepEqual(getGuestContact(), { nombre: '', telefono: '', email: '' });

      openUnifiedCart();
      assert.equal(dispatched.at(-1).type, 'iwage:open-cart');
    });
  });
});

describe('widgets de disponibilidad sin fricción al agregar al carrito', () => {
  it('BookingWidget oculta contacto/pago directo por defecto y agrega al carrito sin pedir datos personales', () => {
    const bw = lee('src/components/reservas/BookingWidget.tsx');
    assert.ok(bw.includes('useState(false)') && bw.includes('showDirectForm'), 'BookingWidget debe iniciar showDirectForm en false');
    assert.ok(bw.includes('useGuestContact('), 'BookingWidget debe usar useGuestContact');
    assert.ok(bw.includes('<DirectReservationFields'), 'BookingWidget debe delegar los campos directos a DirectReservationFields');
    assert.ok(bw.includes('{!showDirectForm ? ('), 'BookingWidget debe ocultar DirectReservationFields detrás de showDirectForm');
    assert.ok(bw.includes('openUnifiedCart()'), 'BookingWidget debe permitir abrir el carrito tras agregar');
    assert.ok(!bw.includes('Nombre completo'), 'BookingWidget no debe renderizar Nombre completo inline');
    assert.ok(!bw.includes('Telefono (WhatsApp)'), 'BookingWidget no debe renderizar Telefono inline');
  });

  it('StayBookingWidget oculta contacto/pago directo por defecto y mantiene Agregar pedido en 1 clic', () => {
    const sw = lee('src/components/reservas/StayBookingWidget.tsx');
    assert.ok(sw.includes('useState(false)') && sw.includes('showDirectForm'), 'StayBookingWidget debe iniciar showDirectForm en false');
    assert.ok(sw.includes('useGuestContact('), 'StayBookingWidget debe usar useGuestContact');
    assert.ok(sw.includes('<DirectReservationFields'), 'StayBookingWidget debe delegar campos directos a DirectReservationFields');
    assert.ok(sw.includes('variant="hospeda"'), 'StayBookingWidget debe usar la variante visual de Hospeda');
    assert.ok(sw.includes('{!showDirectForm ? ('), 'StayBookingWidget debe ocultar DirectReservationFields detrás de showDirectForm');
    assert.ok(sw.includes('openUnifiedCart()'), 'StayBookingWidget debe permitir abrir el carrito tras agregar');
    assert.ok(!sw.includes('Nombre completo'), 'StayBookingWidget no debe renderizar Nombre completo fuera de DirectReservationFields');
    assert.ok(!sw.includes('Teléfono (WhatsApp)'), 'StayBookingWidget no debe renderizar Teléfono fuera de DirectReservationFields');
  });

  it('AgendarVisita guía una reserva en tres pasos y sincroniza los datos de contacto', () => {
    const av = lee('src/components/tierras/AgendarVisita.astro');
    for (const step of ['fecha', 'slots', 'form', 'ok', 'fallback']) {
      assert.ok(av.includes(`data-step="${step}"`), `falta el paso ${step} del flujo`);
    }
    assert.ok(av.includes('data-open-agenda') && av.includes('dialog.showModal()'), 'el selector de disponibilidad debe abrirse de forma progresiva');
    assert.ok(av.includes('/api/disponibilidad') && av.includes('/api/reservas'), 'el flujo debe consultar disponibilidad y registrar la visita');
    assert.ok(av.includes('data-consentimiento'), 'la reserva directa debe pedir consentimiento');
    assert.ok(av.includes('data-confirmar') && av.includes('tierras_property_visit_created'), 'la confirmación debe registrar la conversión');
    assert.ok(av.includes('data-nombre') && av.includes('data-telefono'), 'el formulario debe pedir el contacto al confirmar la reserva');
    assert.ok(av.includes('getGuestContact()') && av.includes('saveGuestContact('), 'AgendarVisita debe sincronizar datos con guest-contact');
    assert.ok(av.includes('CONTACT_EVENT'), 'AgendarVisita debe escuchar cambios de contacto de otros widgets');
    assert.ok(av.includes("from '@/lib/guest-contact'"), 'AgendarVisita debe sincronizar datos con guest-contact');
  });

  it('UnifiedCart comparte y precarga el contacto con useGuestContact', () => {
    const uc = lee('src/components/cart/UnifiedCart.tsx');
    assert.ok(uc.includes("useGuestContact('unified-cart')"), 'UnifiedCart debe sincronizarse con useGuestContact');
    assert.ok(uc.includes('persistContact('), 'UnifiedCart debe persistir contacto al enviar');
  });
});
