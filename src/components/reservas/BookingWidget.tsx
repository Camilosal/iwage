import { useState, useEffect } from 'react';
import type { SlotDisponible, CrearReservaInput, ReservaResponse } from '../../lib/reservas';
import { addItem } from '../../lib/cart-store';
import { registrarEventoIwage, urlConAtribucion } from '../../lib/attribution';
import { openUnifiedCart } from '../../lib/guest-contact';
import { useGuestContact } from '../../lib/use-guest-contact';
import DirectReservationFields from './DirectReservationFields';
import { condicionesNaturaleza, derechosNaturaleza } from '../../lib/politica-naturaleza.mjs';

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
  anfitrionInicial?: string;
  fechaInicial?: string;
  personasInicial?: number;
  whatsappUrl?: string;
  primaryLabel?: string;
  fechaHoraLabel?: string;
  addedLabel?: string;
  cartButtonLabel?: string;
  directLabel?: string;
}

export default function BookingWidget({
  recursoSlug,
  recursoNombre,
  precioBase,
  capacidadMaxima,
  requierePago,
  origen,
  anfitriones,
  anfitrionInicial,
  fechaInicial,
  personasInicial,
  whatsappUrl,
  primaryLabel = 'Agregar pedido',
  fechaHoraLabel = 'Fecha y hora',
  addedLabel = '✓ Pedido agregado',
  cartButtonLabel = 'Ver carrito y finalizar pedido →',
  directLabel = 'Reservar directo (sin pasar por el carrito)',
}: Props) {
  const [slots, setSlots] = useState<SlotDisponible[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [slotsError, setSlotsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [personas, setPersonas] = useState(() =>
    personasInicial && personasInicial >= 1 ? Math.min(capacidadMaxima, Math.floor(personasInicial)) : 1
  );
  const { nombre, telefono, email, setNombre, setTelefono, setEmail, persistContact } = useGuestContact(`booking-${recursoSlug}`);
  const [anfitrionSel, setAnfitrionSel] = useState<string>(() =>
    anfitrionInicial && anfitriones?.some((a) => a.slug === anfitrionInicial) ? anfitrionInicial : ''
  );
  const [metodoPago, setMetodoPago] = useState<'online' | 'en_sitio'>(import.meta.env.PUBLIC_PAGO_ONLINE_ACTIVO === 'true' ? 'online' : 'en_sitio');
  const [result, setResult] = useState<ReservaResponse | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  const [hasAdded, setHasAdded] = useState(false);
  const [showDirectForm, setShowDirectForm] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError(false);

    const hoy = new Date();
    const desde = hoy.toISOString().split('T')[0];
    const baseHasta = new Date(hoy.getTime() + 30 * 86400000).toISOString().split('T')[0];
    const fechaObjetivo = fechaInicial && /^\d{4}-\d{2}-\d{2}$/.test(fechaInicial) ? fechaInicial : '';
    const hasta = fechaObjetivo && fechaObjetivo > baseHasta ? fechaObjetivo : baseHasta;

    fetch(`${import.meta.env.PUBLIC_RESERVAS_API || ''}/api/disponibilidad?recurso=${recursoSlug}&desde=${desde}&hasta=${hasta}`)
      .then((r) => {
        if (!r.ok) throw new Error('disponibilidad_error');
        return r.json();
      })
      .then((json) => {
        if (cancelled) return;
        const nextSlots: SlotDisponible[] = Array.isArray(json.data) ? json.data : [];
        setSlots(nextSlots);
        if (fechaObjetivo) {
          const match = nextSlots.find(
            (s) => String(s.fecha || '').slice(0, 10) === fechaObjetivo && Number(s.capacidad_disponible ?? 0) >= personas
          );
          if (match) setSelectedSlot((prev) => prev || match.documentId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([]);
          setSlotsError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [recursoSlug, fechaInicial]);

  useEffect(() => {
    if (anfitrionInicial && anfitriones?.some((a) => a.slug === anfitrionInicial)) {
      setAnfitrionSel(anfitrionInicial);
    }
  }, [anfitrionInicial, anfitriones]);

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
  const sinHorarios = !slotsLoading && slots.length === 0;

  const handleAddToCart = () => {
    if (slotsLoading || slots.length === 0) {
      setError('No hay horarios disponibles para reservar en línea en este momento.');
      return;
    }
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
      ...(anfitrionActivo?.slug ? { anfitrion_slug: anfitrionActivo.slug } : {}),
      url: urlConAtribucion(),
    });
    setAddedToCart(true);
    setHasAdded(true);
    window.setTimeout(() => setAddedToCart(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showDirectForm) return;
    if (slotsLoading || slots.length === 0 || !selectedSlot) {
      setError('Selecciona un horario disponible antes de confirmar tu reserva.');
      return;
    }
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
      ...(anfitrionActivo?.slug ? { anfitrion_slug: anfitrionActivo.slug } : {}),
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
        transaction_id: json.data.codigo,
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
        <div className="mt-4 rounded-xl border border-green-200 bg-white p-3.5 text-left">
          <p className="text-xs font-bold text-gray-900">Administra tu reserva en Mi Cuenta</p>
          <p className="mt-0.5 text-[11px] text-gray-600">
            Crea tu cuenta con los datos que ingresaste para consultar fechas, reprogramar o cancelar.
          </p>
          <a
            href={`${import.meta.env.PUBLIC_RESERVAS_API || 'https://reservas.iwage.co'}/mi-cuenta/registro?${new URLSearchParams({
              ...(nombre.trim() ? { nombre: nombre.trim() } : {}),
              ...(email.trim() ? { email: email.trim() } : {}),
              ...(telefono.trim() ? { telefono: telefono.trim() } : {}),
              codigo: result.codigo,
              volver: `/mi-cuenta/reservas/${encodeURIComponent(result.codigo)}`,
            }).toString()}`}
            className="mt-2.5 inline-flex w-full items-center justify-center rounded-full bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800 transition-colors"
          >
            Crear mi cuenta con mis datos &rarr;
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {slotsLoading ? (
        <div role="status" className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
          Consultando horarios disponibles...
        </div>
      ) : slots.length > 0 ? (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{fechaHoraLabel}</label>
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
          {fechaInicial &&
            !slots.some((s) => String(s.fecha || '').slice(0, 10) === fechaInicial && Number(s.capacidad_disponible ?? 0) >= personas) && (
              <p className="mt-1.5 text-[11px] text-amber-700">
                No encontramos cupo el {fechaInicial} para {personas} {personas === 1 ? 'persona' : 'personas'}; elige otro horario cercano.
              </p>
            )}
        </div>
      ) : (
        <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
          <p>
            {slotsError
              ? 'No pudimos consultar las fechas disponibles en este momento. Intenta recargar o coordina tu fecha por WhatsApp.'
              : 'No hay horarios publicados en los próximos 30 días. Solicita una fecha a medida por WhatsApp.'}
          </p>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center font-bold text-[#2d5016] underline hover:text-[#4a7c23]"
            >
              Solicitar fecha por WhatsApp →
            </a>
          )}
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

      {origen === 'iwage_naturaleza' && (
        <section aria-label="Condiciones de cancelación" className="space-y-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
          <p className="font-semibold">Cancelación y cambios</p>
          <ul className="list-disc space-y-1 pl-4">
            {condicionesNaturaleza.map(({ label, rule }) => <li key={label}><strong>{label}.</strong> {rule}</li>)}
          </ul>
          <p>{derechosNaturaleza}</p>
        </section>
      )}

      {/* Primary: add to unified cart */}
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={addedToCart || slotsLoading || sinHorarios}
        className="w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-70"
      >
        {addedToCart ? addedLabel : primaryLabel}
      </button>

      {hasAdded && (
        <button
          type="button"
          onClick={() => openUnifiedCart()}
          className="w-full rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          {cartButtonLabel}
        </button>
      )}

      {/* Secondary: progressive disclosure for direct reservation */}
      {!showDirectForm ? (
        <button
          type="button"
          onClick={() => setShowDirectForm(true)}
          disabled={slotsLoading || sinHorarios}
          className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-xs font-medium text-gray-600 transition hover:border-emerald-700 hover:text-emerald-700 disabled:opacity-60"
        >
          {directLabel}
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

      {!sinHorarios && (
        <p className="text-[11px] text-center text-gray-500 leading-relaxed">
          Confirmación inmediata por correo y WhatsApp · Gestiona tus fechas desde Mi Cuenta.
        </p>
      )}
    </form>
  );
}
