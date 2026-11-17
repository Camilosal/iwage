/**
 * StayBookingWidget — reserva de estadías por rango de fechas (alojamientos).
 *
 * A diferencia de BookingWidget (slot_horario), este widget valida en vivo
 * contra /api/disponibilidad/rango (modelo abierto-salvo-bloqueo), calcula
 * el total por noches y permite agregar pedido o reservar+pagar directo.
 */
import { useState, useEffect, useRef } from 'react';
import { addItem, getCart, CART_EVENT } from '../../lib/cart-store';
import type { ReservaResponse } from '../../lib/reservas';
import { registrarEventoIwage, urlConAtribucion } from '../../lib/attribution';
import { openUnifiedCart } from '../../lib/guest-contact';
import { useGuestContact } from '../../lib/use-guest-contact';
import DirectReservationFields from './DirectReservationFields';

const RESERVAS_API = import.meta.env.PUBLIC_RESERVAS_API || '';
const WHATSAPP = '573026693366';

interface Props {
  recursoSlug: string;
  recursoNombre: string;
  precioNoche: number;
  capacidadMaxima: number;
  origen: string;
  initialCheckin?: string;
  initialCheckout?: string;
  initialHuespedes?: number;
  initialIntencion?: string;
  validarCondiciones?: boolean;
  intenciones?: Array<{ slug: string; nombre_huesped: string }>;
  paquetes?: PaqueteEstadia[];
  incluyeTarifa?: string | null;
  noIncluyeTarifa?: string | null;
  cancelacionGratisHoras?: number | null;
  cancelacionParcialHoras?: number | null;
  cancelacionReembolsoParcialPct?: number | null;
  cancelacionNota?: string | null;
}

interface RangoInfo {
  disponible: boolean;
  noches: number;
  precio_noche: number;
  precio_total: number;
  fechas_bloqueadas: string[];
}

interface PaqueteEstadia {
  slug: string;
  titulo: string;
  descripcion: string | null;
  intencion_slug: string | null;
  precio: number;
  modalidad: 'por_noche' | 'por_persona' | 'fijo';
  moneda: string;
}

function hoyISO(): string {
  return new Date().toISOString().split('T')[0];
}

/** Suma días a una fecha ISO usando UTC para evitar corrimientos de zona horaria. */
function sumaDias(fecha: string, dias: number): string {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().split('T')[0];
}

function fmtFecha(fecha: string): string {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
  });
}

function fmtCOP(n: number): string {
  return `$${n.toLocaleString('es-CO')}`;
}

export default function StayBookingWidget({
  recursoSlug,
  recursoNombre,
  precioNoche,
  capacidadMaxima,
  origen,
  initialCheckin,
  initialCheckout,
  initialHuespedes,
  initialIntencion,
  validarCondiciones = false,
  intenciones = [],
  paquetes = [],
  incluyeTarifa = null,
  noIncluyeTarifa = null,
  cancelacionGratisHoras = 48,
  cancelacionParcialHoras = 24,
  cancelacionReembolsoParcialPct = 50,
  cancelacionNota = null,
}: Props) {
  const [checkin, setCheckin] = useState(initialCheckin || '');
  const [checkout, setCheckout] = useState(initialCheckout || '');
  const [huespedes, setHuespedes] = useState(
    initialHuespedes && initialHuespedes >= 1
      ? Math.min(initialHuespedes, capacidadMaxima)
      : 1
  );

  const [rango, setRango] = useState<RangoInfo | null>(null);
  const [checking, setChecking] = useState(false);
  const [rangoError, setRangoError] = useState<string | null>(null);
  const [intencion, setIntencion] = useState(initialIntencion || '');
  const [paqueteSlug, setPaqueteSlug] = useState('');
  const [mascotas, setMascotas] = useState(false);
  const [menores, setMenores] = useState(false);
  const [eventos, setEventos] = useState(false);

  const { nombre, telefono, email, setNombre, setTelefono, setEmail, persistContact } =
    useGuestContact(`stay-${recursoSlug}`);
  // Canal de pago para reserva directa: online (Bold) o en el sitio
  const [metodoPago, setMetodoPago] = useState<'online' | 'en_sitio'>('online');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReservaResponse | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  const [hasAdded, setHasAdded] = useState(false);
  const [showDirectForm, setShowDirectForm] = useState(false);
  const [cartComplementos, setCartComplementos] = useState<Array<{ key: string; nombre: string; precio: number; cantidad: number }>>([]);
  const reservationStartTracked = useRef(false);

  useEffect(() => {
    const syncCart = () => {
      const items = getCart()
        .filter((item) => item.tipo === 'complemento')
        .map((item) => ({
          key: item.key,
          nombre: item.nombre,
          precio: Number(item.precio || 0),
          cantidad: Number(item.cantidad || 1),
        }));
      setCartComplementos(items);
    };
    syncCart();
    window.addEventListener(CART_EVENT, syncCart);
    return () => window.removeEventListener(CART_EVENT, syncCart);
  }, []);

  const trackReservationStart = () => {
    if (reservationStartTracked.current) return;
    reservationStartTracked.current = true;
    registrarEventoIwage('iwage_gestion_reservation_started', 'gestion', 'reserva_alojamiento', {
      recurso: recursoSlug,
      intencion: intencion || 'sin_intencion',
    });
  };

  const paquetesVisibles = intencion
    ? paquetes.filter((item) => !item.intencion_slug || item.intencion_slug === intencion).slice(0, 2)
    : [];
  const paqueteSeleccionado = paquetesVisibles.find((item) => item.slug === paqueteSlug);
  const precioPaqueteEstimado = paqueteSeleccionado
    ? paqueteSeleccionado.precio * (paqueteSeleccionado.modalidad === 'por_noche' ? (rango?.noches || 0) : paqueteSeleccionado.modalidad === 'por_persona' ? huespedes : 1)
    : 0;
  const precioEstadiaEstimado = rango
    ? (rango.precio_total || precioNoche * rango.noches)
    : 0;
  const precioTotalEstimado = precioEstadiaEstimado + precioPaqueteEstimado;
  const cantidadComplementos = cartComplementos.reduce((acc, item) => acc + item.cantidad, 0);
  const totalComplementosCarrito = cartComplementos.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const totalConAdicionales = precioTotalEstimado + totalComplementosCarrito;

  const gratisHoras = cancelacionGratisHoras ?? 48;
  const parcialHoras = cancelacionParcialHoras ?? 24;
  const reembolsoPct = cancelacionReembolsoParcialPct ?? 50;

  let cancelacionTexto = '';
  if (checkin) {
    const [y, m, d] = checkin.split('-').map(Number);
    const checkinDate = new Date(y, m - 1, d, 15, 0, 0);
    const deadline = new Date(checkinDate.getTime() - gratisHoras * 3600_000);
    const fechaLimite = deadline.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
    if (deadline.getTime() <= Date.now()) {
      cancelacionTexto = `Tu llegada está dentro de las ${gratisHoras} h previas al check-in: consulta las condiciones (${reembolsoPct}% de reembolso hasta ${parcialHoras} h antes).`;
    } else {
      cancelacionTexto = `Cancelación gratuita (100%) hasta el ${fechaLimite}; después, ${reembolsoPct}% de reembolso hasta ${parcialHoras} h antes.`;
    }
  } else {
    const diasText = gratisHoras >= 24 && gratisHoras % 24 === 0 ? `${gratisHoras / 24} días (${gratisHoras} h)` : `${gratisHoras} h`;
    cancelacionTexto = `Cancelación gratuita hasta ${diasText} antes de la llegada; después, ${reembolsoPct}% de reembolso hasta ${parcialHoras} h antes.`;
  }

  useEffect(() => {
    if (paqueteSlug && !paquetes.some((item) => item.slug === paqueteSlug && (!item.intencion_slug || item.intencion_slug === intencion))) {
      setPaqueteSlug('');
    }
  }, [paqueteSlug, paquetes, intencion]);

  // Validación en vivo de disponibilidad al cambiar las fechas (con debounce)
  useEffect(() => {
    setRango(null);
    setRangoError(null);
    if (!checkin || !checkout || checkout <= checkin) return;

    setChecking(true);
    const t = window.setTimeout(() => {
      const params = new URLSearchParams({ recurso: recursoSlug, desde: checkin, hasta: checkout });
      fetch(`${RESERVAS_API}/api/disponibilidad/rango?${params}`)
        .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
        .then(({ ok, json }) => {
          if (ok && json.data) {
            setRango(json.data as RangoInfo);
          } else {
            setRangoError(json.error || 'No se pudo validar la disponibilidad');
          }
        })
        .catch(() => setRangoError('No se pudo consultar disponibilidad. Intenta de nuevo.'))
        .finally(() => setChecking(false));
    }, 350);

    return () => window.clearTimeout(t);
  }, [recursoSlug, checkin, checkout]);

  const handleCheckinChange = (value: string) => {
    setCheckin(value);
    // La salida siempre debe ser posterior a la llegada
    if (value && (!checkout || checkout <= value)) {
      setCheckout(sumaDias(value, 1));
    }
  };

  const fechasValidas = !!checkin && !!checkout && checkout > checkin;

  const handleAddToCart = () => {
    if (!fechasValidas) {
      setError('Selecciona fechas válidas de llegada y salida.');
      return;
    }
    if (checking || !rango) {
      setError('Estamos validando la disponibilidad, espera un momento.');
      return;
    }
    if (!rango.disponible) {
      setError('El alojamiento no está disponible en esas fechas.');
      return;
    }
    setError(null);

    const brand = origen.replace(/^iwage_/, '');
    addItem({
      recurso_slug: recursoSlug,
      nombre: recursoNombre,
      precio: precioTotalEstimado,
      cantidad: 1,
      tipo: 'propiedad_estancia',
      tipo_disponibilidad: 'rango_fechas',
      brand,
      origen,
      requiere_pago: precioTotalEstimado > 0,
      disponibilidad_label: `${fmtFecha(checkin)} → ${fmtFecha(checkout)} · ${rango.noches} noche(s) · ${huespedes} huésped(es)`,
      fecha_checkin: checkin,
      fecha_checkout: checkout,
      intencion_declarada_slug: intencion || undefined,
      paquete_slug: paqueteSeleccionado?.slug,
      paquete_nombre: paqueteSeleccionado?.titulo,
      ...(validarCondiciones ? { mascotas, menores, eventos } : {}),
      url: urlConAtribucion(),
    });
    trackReservationStart();
    registrarEventoIwage('iwage_gestion_reservation_added_to_cart', 'gestion', 'reserva_alojamiento', {
      recurso: recursoSlug,
      intencion: intencion || 'sin_intencion',
      paquete: paqueteSeleccionado?.slug || 'sin_paquete',
    });
    setAddedToCart(true);
    setHasAdded(true);
    window.setTimeout(() => setAddedToCart(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showDirectForm) return;
    persistContact();
    if (!fechasValidas) {
      setError('Selecciona fechas válidas de llegada y salida.');
      return;
    }
    if (!rango?.disponible) {
      setError('Valida la disponibilidad para esas fechas antes de reservar.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${RESERVAS_API}/api/reservas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recurso_slug: recursoSlug,
          // 'iwage' es el origen de cliente admitido por el schema; el origen
          // del recurso (iwage_gestion) ya viaja en el recurso_slug
          cliente: { nombre, telefono, email, origen: 'iwage' },
          cantidad_personas: huespedes,
          fecha_checkin: checkin,
          fecha_checkout: checkout,
          intencion_declarada_slug: intencion || undefined,
          paquete_slug: paqueteSeleccionado?.slug,
          ...(validarCondiciones ? { mascotas, menores, eventos } : {}),
          metodo_pago: precioTotalEstimado > 0 ? metodoPago : undefined,
          origen_url: urlConAtribucion(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error creando la reserva');
      setResult(json.data);
      registrarEventoIwage(json.data.checkout_url ? 'iwage_reservation_checkout_started' : 'iwage_reservation_created', 'gestion', 'reserva_alojamiento', {
        recurso: recursoSlug,
        requiere_pago: precioTotalEstimado > 0 ? 'si' : 'no',
        intencion: intencion || 'sin_intencion',
        paquete: paqueteSeleccionado?.slug || 'sin_paquete',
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

  // Pantalla de resultado (sin redirect de pago)
  if (result && !result.checkout_url) {
    const esEnSitio = result.metodo_pago === 'en_sitio';
    const waMsg = encodeURIComponent(
      `Hola, acabo de hacer la reserva ${result.codigo} para "${recursoNombre}" ` +
        `(${fmtFecha(checkin)} → ${fmtFecha(checkout)}, ${rango?.noches ?? ''} noches, ` +
        `${huespedes} huésped(es)). Quedo atento(a) para coordinar el pago.`
    );
    return (
      <div
        className={`rounded-xl border p-6 text-center ${
          result.pago_error ? 'border-amber-200 bg-amber-50' : 'border-green-200 bg-green-50'
        }`}
      >
        <h3 className={`text-lg font-semibold ${result.pago_error ? 'text-amber-800' : 'text-green-800'}`}>
          {result.pago_error ? 'Reserva registrada' : 'Reserva confirmada'}
        </h3>
        <p className={`mt-2 ${result.pago_error ? 'text-amber-700' : 'text-green-700'}`}>
          Código: <strong>{result.codigo}</strong>
        </p>
        <p className={`mt-1 text-sm ${result.pago_error ? 'text-amber-600' : 'text-green-600'}`}>
          {result.pago_error ||
            (esEnSitio
              ? `Pagas al llegar: ${fmtCOP(Number(result.precio_total) || 0)} COP (tarjeta, QR, BreB, efectivo o transferencia). Te enviaremos los detalles por WhatsApp.`
              : 'Te enviaremos los detalles por WhatsApp.')}
        </p>
        {result.pago_error && (
          <a
            href={`https://wa.me/${WHATSAPP}?text=${waMsg}`}
            target="_blank"
            rel="noopener"
            className="mt-4 inline-block w-full rounded-full bg-[#52B788] px-6 py-3 text-sm font-bold text-[#0c1520] transition hover:bg-[#7fc4a2]"
          >
            Coordinar pago por WhatsApp
          </a>
        )}
      </div>
    );
  }

  return (
    <form onFocusCapture={trackReservationStart} onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {intenciones.length > 0 && (
        <div>
          <label htmlFor="intencion-estadia" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-400">
            ¿Qué buscas en esta estadía? <span className="normal-case tracking-normal">(opcional)</span>
          </label>
          <select
            id="intencion-estadia"
            value={intencion}
            onChange={(e) => setIntencion(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-[#f8f9fb] px-3 py-2.5 text-sm text-[#122640] outline-none focus:border-[#52B788] focus:ring-1 focus:ring-[#52B788]"
          >
            <option value="">Aún no lo decido</option>
            {intenciones.map((item) => <option key={item.slug} value={item.slug}>{item.nombre_huesped}</option>)}
          </select>
        </div>
      )}

      {paquetesVisibles.length > 0 && (
        <fieldset className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
          <legend className="px-1 text-[10px] font-bold uppercase tracking-wider text-emerald-900">Complementa tu estadía · opcional</legend>
          <label className="flex cursor-pointer items-start gap-2 py-2 text-xs text-gray-700">
            <input type="radio" name="paquete-estadia" checked={!paqueteSeleccionado} onChange={() => setPaqueteSlug('')} className="mt-0.5 accent-emerald-700" />
            <span>Solo alojamiento</span>
          </label>
          {paquetesVisibles.map((item) => {
            const unidad = item.modalidad === 'por_noche' ? 'por noche' : item.modalidad === 'por_persona' ? 'por huésped' : 'por estadía';
            return (
              <label key={item.slug} className="flex cursor-pointer items-start gap-2 border-t border-emerald-100 py-2 text-xs text-gray-700">
                <input type="radio" name="paquete-estadia" value={item.slug} checked={paqueteSlug === item.slug} onChange={() => setPaqueteSlug(item.slug)} className="mt-0.5 accent-emerald-700" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-gray-900">{item.titulo}</span>
                  {item.descripcion && <span className="mt-0.5 block text-gray-600">{item.descripcion}</span>}
                  <span className="mt-1 block text-emerald-900">{fmtCOP(item.precio)} {unidad}</span>
                </span>
              </label>
            );
          })}
          {paqueteSeleccionado && precioPaqueteEstimado > 0 && (
            <p className="border-t border-emerald-100 pt-2 text-xs text-emerald-900">Adicional estimado para esta reserva: <strong>{fmtCOP(precioPaqueteEstimado)}</strong>. El valor se confirma al reservar.</p>
          )}
        </fieldset>
      )}

      {/* Fechas */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Llegada
          </label>
          <input
            type="date"
            value={checkin}
            min={hoyISO()}
            onChange={(e) => handleCheckinChange(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-[#f8f9fb] px-2.5 py-2 text-sm text-[#122640] outline-none focus:border-[#52B788] focus:ring-1 focus:ring-[#52B788]"
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Salida
          </label>
          <input
            type="date"
            value={checkout}
            min={checkin ? sumaDias(checkin, 1) : hoyISO()}
            onChange={(e) => setCheckout(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-[#f8f9fb] px-2.5 py-2 text-sm text-[#122640] outline-none focus:border-[#52B788] focus:ring-1 focus:ring-[#52B788]"
            required
          />
        </div>
      </div>

      {/* Huéspedes */}
      <div>
        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Huéspedes
        </label>
        <select
          value={huespedes}
          onChange={(e) => setHuespedes(Number(e.target.value))}
          className="w-full rounded-lg border border-gray-200 bg-[#f8f9fb] px-2.5 py-2 text-sm text-[#122640] outline-none focus:border-[#52B788] focus:ring-1 focus:ring-[#52B788]"
        >
          {Array.from({ length: capacidadMaxima }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} huésped{n > 1 ? 'es' : ''}
            </option>
          ))}
        </select>
      </div>

      {validarCondiciones && (
        <details className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm">
          <summary className="cursor-pointer font-medium text-[#122640]">Condiciones de la estadía</summary>
          <p className="mt-2 text-xs text-gray-500">Cuéntanos si alguna de estas condiciones aplica a tu grupo.</p>
          <div className="mt-2 space-y-2">
            <label className="flex cursor-pointer items-start gap-2 text-xs text-gray-700"><input type="checkbox" checked={mascotas} onChange={(event) => setMascotas(event.target.checked)} className="mt-0.5 accent-emerald-700" /><span>Viajaré con mascotas</span></label>
            <label className="flex cursor-pointer items-start gap-2 text-xs text-gray-700"><input type="checkbox" checked={menores} onChange={(event) => setMenores(event.target.checked)} className="mt-0.5 accent-emerald-700" /><span>Viajarán menores de edad</span></label>
            <label className="flex cursor-pointer items-start gap-2 text-xs text-gray-700"><input type="checkbox" checked={eventos} onChange={(event) => setEventos(event.target.checked)} className="mt-0.5 accent-emerald-700" /><span>Planeamos realizar un evento</span></label>
          </div>
        </details>
      )}

      {/* Disponibilidad en vivo + resumen de precio */}
      {(checking || rango || rangoError) && (
        <div className="rounded-lg border border-gray-100 bg-[#f8f9fb] p-3 text-sm">
          {checking && <span className="text-gray-500">Consultando disponibilidad…</span>}
          {!checking && rangoError && <span className="text-amber-700">{rangoError}</span>}
          {!checking && rango && rango.disponible && (
            <div>
              <span className="mb-1 inline-block rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-700">
                ✓ Disponible
              </span>
              <p className="text-xs text-gray-600">
                {rango.noches} noche{rango.noches > 1 ? 's' : ''} × {fmtCOP(precioNoche)} ={' '}
                <strong className="text-[#122640]">{fmtCOP(rango.precio_total || precioNoche * rango.noches)}</strong>
              </p>
            </div>
          )}
          {!checking && rango && !rango.disponible && (
            <div>
              <span className="mb-1 inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                ✗ No disponible en esas fechas
              </span>
              {rango.fechas_bloqueadas && rango.fechas_bloqueadas.length > 0 && (
                <p className="text-xs text-gray-500">
                  Fechas ocupadas: {rango.fechas_bloqueadas.map(fmtFecha).join(', ')}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Incluye / No incluye y política de cancelación por propiedad */}
      <div className="rounded-lg border border-gray-100 bg-[#f8f9fb] p-3 text-xs text-gray-600 space-y-1.5">
        <p>
          <strong className="text-[#122640]">Incluye:</strong>{' '}
          {incluyeTarifa || 'Alojamiento según capacidad seleccionada.'}
        </p>
        <p>
          <strong className="text-[#122640]">No incluye:</strong>{' '}
          {noIncluyeTarifa || 'Adicionales y experiencias (puedes sumarlos abajo).'}
        </p>
        <p className="pt-1 border-t border-gray-200/70">
          <strong className="text-[#122640]">Cancelación:</strong> {cancelacionTexto}{' '}
          {cancelacionNota && <span className="text-gray-500">{cancelacionNota} </span>}
          <a href="/legal/cancelaciones-y-reembolsos" className="underline text-[#2d5a8f] hover:text-[#52B788]">
            Ver política
          </a>
        </p>
      </div>

      {/* Desglose de estadía, paquete y adicionales en el carrito */}
      {((rango?.disponible && precioTotalEstimado > 0) || cantidadComplementos > 0) && (
        <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
          {rango?.disponible && precioEstadiaEstimado > 0 && (
            <div className="flex items-center justify-between">
              <span>Estadía ({rango.noches} {rango.noches === 1 ? 'noche' : 'noches'})</span>
              <span>{fmtCOP(precioEstadiaEstimado)}</span>
            </div>
          )}
          {rango?.disponible && paqueteSeleccionado && precioPaqueteEstimado > 0 && (
            <div className="flex items-center justify-between">
              <span>Paquete ({paqueteSeleccionado.titulo})</span>
              <span>{fmtCOP(precioPaqueteEstimado)}</span>
            </div>
          )}
          {cantidadComplementos > 0 && (
            <div className="flex items-center justify-between">
              <span>Adicionales en tu pedido ({cantidadComplementos})</span>
              <span>{fmtCOP(totalComplementosCarrito)}</span>
            </div>
          )}
          {rango?.disponible && precioTotalEstimado > 0 ? (
            <div className="flex items-center justify-between border-t border-amber-200 pt-1.5 text-sm font-semibold">
              <span>Total estimado:</span>
              <strong>{fmtCOP(totalConAdicionales)} COP</strong>
            </div>
          ) : (
            <div className="flex items-center justify-between border-t border-amber-200 pt-1.5 font-semibold">
              <span>Adicionales listos en tu carrito:</span>
              <strong>{fmtCOP(totalComplementosCarrito)} COP</strong>
            </div>
          )}
        </div>
      )}

      {/* Primario: agregar pedido unificado */}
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

      {/* Secundario: datos de contacto y pago directo solo bajo demanda */}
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
          showPayment={Boolean(rango?.disponible && precioTotalEstimado > 0)}
          metodoPago={metodoPago}
          onMetodoPagoChange={setMetodoPago}
          radioGroupName={`metodo-pago-${recursoSlug}`}
          loading={loading}
          submitLabel={
            precioTotalEstimado <= 0
              ? 'Confirmar reserva'
              : metodoPago === 'en_sitio'
                ? 'Reservar (pago en el sitio)'
                : 'Reservar y pagar directo'
          }
          variant="gestion"
          onCancel={() => setShowDirectForm(false)}
        />
      )}
    </form>
  );
}
