import { useState, useEffect } from 'react';
import type { SlotDisponible, CrearReservaInput, ReservaResponse } from '../../lib/reservas';
import { addItem } from '../../lib/cart-store';
import { registrarEventoIwage, urlConAtribucion } from '../../lib/attribution';
import { openUnifiedCart } from '../../lib/guest-contact';
import { useGuestContact } from '../../lib/use-guest-contact';
import DirectReservationFields from './DirectReservationFields';

export interface AnfitrionOption {
  slug: string;
  nombre: string;
  precio_personalizado?: number | null;
}

interface Props {
  recursoSlug: string;
  recursoNombre: string;
  precioBase: number;
  capacidadMaxima: number;
  requierePago: boolean;
  origen: string;
  anfitriones?: AnfitrionOption[];
}

export default function BookingWidget({
  recursoSlug,
  recursoNombre,
  precioBase,
  capacidadMaxima,
  requierePago,
  origen,
  anfitriones,
}: Props) {
  const [slots, setSlots] = useState<SlotDisponible[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [personas, setPersonas] = useState(1);
  const { nombre, telefono, email, setNombre, setTelefono, setEmail, persistContact } = useGuestContact(`booking-${recursoSlug}`);
  const [anfitrionSel, setAnfitrionSel] = useState<string>('');
  const [metodoPago, setMetodoPago] = useState<'online' | 'en_sitio'>('online');
  const [result, setResult] = useState<ReservaResponse | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  const [hasAdded, setHasAdded] = useState(false);
  const [showDirectForm, setShowDirectForm] = useState(false);

  useEffect(() => {
    const hoy = new Date();
    const desde = hoy.toISOString().split('T')[0];
    const hasta = new Date(hoy.getTime() + 30 * 86400000).toISOString().split('T')[0];

    fetch(`${import.meta.env.PUBLIC_RESERVAS_API || ''}/api/disponibilidad?recurso=${recursoSlug}&desde=${desde}&hasta=${hasta}`)
      .then((r) => r.json())
      .then((json) => setSlots(json.data || []))
      .catch(() => setSlots([]));
  }, [recursoSlug]);

  // Allow external vanilla JS (e.g. "Reservar con X" buttons) to pre-select an anfitrión.
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      if (detail.recursoSlug === recursoSlug && detail.anfitrionSlug) {
        setAnfitrionSel(detail.anfitrionSlug);
      }
    };
    document.addEventListener('iwage:preselect-anfitrion', handler);
    return () => document.removeEventListener('iwage:preselect-anfitrion', handler);
  }, [recursoSlug]);

  const selectedSlotObj = slots.find((s) => s.documentId === selectedSlot);

  // Precio activo: si el anfitrión elegido tiene tarifa personalizada, esta manda sobre la base.
  const anfitrionActivo = anfitriones?.find((a) => a.slug === anfitrionSel);
  const precioActivo = anfitrionActivo?.precio_personalizado ?? precioBase;

  const handleAddToCart = () => {
    if (slots.length > 0 && !selectedSlot) {
      setError('Selecciona un horario para agregar pedido.');
      return;
    }
    setError(null);
    const brand = origen.replace(/^iwage_/, '');
    addItem({
      recurso_slug: recursoSlug,
      nombre: anfitrionActivo ? `${recursoNombre} · con ${anfitrionActivo.nombre}` : recursoNombre,
      precio: precioActivo,
      cantidad: personas,
      tipo: 'reserva',
      tipo_disponibilidad: 'slot_horario',
      brand,
      origen,
      requiere_pago: requierePago,
      disponibilidad_id: selectedSlot || undefined,
      disponibilidad_label: selectedSlotObj
        ? `${selectedSlotObj.fecha} — ${String(selectedSlotObj.hora_inicio).slice(0, 5)} a ${String(selectedSlotObj.hora_fin).slice(0, 5)}`
        : undefined,
      url: urlConAtribucion(),
    });
    setAddedToCart(true);
    setHasAdded(true);
    window.setTimeout(() => setAddedToCart(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showDirectForm) return;
    persistContact();
    setLoading(true);
    setError(null);

    const anfitrionNombre = anfitrionActivo?.nombre;
    const notas = anfitrionNombre
      ? `Anfitrión de preferencia: ${anfitrionNombre}${anfitrionActivo?.precio_personalizado ? ` (tarifa $${anfitrionActivo.precio_personalizado.toLocaleString('es-CO')} COP/persona)` : ''}`
      : undefined;

    const payload: CrearReservaInput = {
      recurso_slug: recursoSlug,
      disponibilidad_id: selectedSlot || undefined,
      cliente: { nombre, telefono, email, origen },
      cantidad_personas: personas,
      notas,
      origen_url: urlConAtribucion(),
      metodo_pago: requierePago && precioActivo > 0 ? metodoPago : undefined,
    };

    try {
      const res = await fetch(`${import.meta.env.PUBLIC_RESERVAS_API || ''}/api/reservas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error');
      setResult(json.data);
      registrarEventoIwage(json.data.checkout_url ? 'iwage_reservation_checkout_started' : 'iwage_reservation_created', origen.replace(/^iwage_/, ''), 'reserva_experiencia', {
        recurso: recursoSlug,
        requiere_pago: requierePago && precioActivo > 0 ? 'si' : 'no',
      });

      if (json.data.checkout_url) {
        window.location.href = json.data.checkout_url;
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (result && !result.checkout_url) {
    const pagaEnSitio = result.metodo_pago === 'en_sitio';
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-center">
        <h3 className="text-lg font-semibold text-green-800">Reserva confirmada</h3>
        <p className="mt-2 text-green-700">
          Codigo: <strong>{result.codigo}</strong>
        </p>
        <p className="mt-1 text-sm text-green-600">
          {pagaEnSitio
            ? `Pagas al llegar: $${result.precio_total.toLocaleString('es-CO')} COP (tarjeta, QR, BreB, efectivo o transferencia). Te enviaremos los detalles por WhatsApp.`
            : 'Te enviaremos los detalles por WhatsApp.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {slots.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fecha y hora</label>
          <select
            value={selectedSlot || ''}
            onChange={(e) => setSelectedSlot(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            required
          >
            <option value="">Selecciona un horario</option>
            {slots.map((s) => (
              <option key={s.documentId} value={s.documentId}>
                {s.fecha} — {String(s.hora_inicio).slice(0, 5)} a {String(s.hora_fin).slice(0, 5)} ({s.capacidad_disponible} cupos)
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Personas</label>
        <input
          type="number"
          min={1}
          max={capacidadMaxima}
          value={personas}
          onChange={(e) => setPersonas(Number(e.target.value))}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>


      {anfitriones && anfitriones.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Anfitrión de preferencia (opcional)</label>
          <select
            id={`anfitrion-select-${recursoSlug}`}
            value={anfitrionSel}
            onChange={(e) => setAnfitrionSel(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Sin preferencia</option>
            {anfitriones.map((a) => (
              <option key={a.slug} value={a.slug} data-slug={a.slug}>
                {a.nombre}
                {a.precio_personalizado ? ` — $${a.precio_personalizado.toLocaleString('es-CO')}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {requierePago && precioActivo > 0 && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Total: <strong>${(precioActivo * personas).toLocaleString('es-CO')} COP</strong>
          {anfitrionActivo?.precio_personalizado ? (
            <span className="block text-xs mt-0.5">
              Tarifa de {anfitrionActivo.nombre}: ${anfitrionActivo.precio_personalizado.toLocaleString('es-CO')} por persona.
            </span>
          ) : null}
        </div>
      )}

      {/* Primary: add to unified cart */}
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={addedToCart}
        className="w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-70"
      >
        {addedToCart ? '✓ Pedido agregado' : 'Agregar pedido'}
      </button>

      {hasAdded && (
        <button
          type="button"
          onClick={() => openUnifiedCart()}
          className="w-full rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          Ver carrito y finalizar pedido →
        </button>
      )}

      {/* Secondary: progressive disclosure for direct reservation */}
      {!showDirectForm ? (
        <button
          type="button"
          onClick={() => setShowDirectForm(true)}
          className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-xs font-medium text-gray-600 transition hover:border-emerald-700 hover:text-emerald-700"
        >
          Reservar directo (sin pasar por el carrito)
        </button>
      ) : (
        <DirectReservationFields
          nombre={nombre}
          telefono={telefono}
          email={email}
          onNombreChange={setNombre}
          onTelefonoChange={setTelefono}
          onEmailChange={setEmail}
          showPayment={requierePago && precioActivo > 0}
          metodoPago={metodoPago}
          onMetodoPagoChange={setMetodoPago}
          radioGroupName={`metodo-pago-${recursoSlug}`}
          loading={loading}
          submitLabel={
            requierePago && precioActivo > 0
              ? metodoPago === 'en_sitio'
                ? 'Reservar (pago en el sitio)'
                : 'Reservar y pagar directo'
              : 'Reservar gratis directo'
          }
          onCancel={() => setShowDirectForm(false)}
        />
      )}
    </form>
  );
}
