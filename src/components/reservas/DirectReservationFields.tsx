interface DirectReservationFieldsProps {
  nombre: string;
  telefono: string;
  email: string;
  onNombreChange: (value: string) => void;
  onTelefonoChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  showPayment: boolean;
  metodoPago: 'online' | 'en_sitio';
  onMetodoPagoChange: (value: 'online' | 'en_sitio') => void;
  radioGroupName: string;
  loading: boolean;
  submitLabel: string;
  variant?: 'default' | 'hospeda';
  onCancel: () => void;
}

const STYLES = {
  default: {
    label: 'block text-sm font-medium text-gray-700 mb-1',
    input: 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm',
  },
  hospeda: {
    label: 'mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-400',
    input:
      'w-full rounded-lg border border-gray-200 bg-[#f8f9fb] px-2.5 py-2 text-sm text-[#122640] outline-none focus:border-[#52B788] focus:ring-1 focus:ring-[#52B788]',
  },
} as const;

/** Campos de contacto y pago para reserva directa, ocultos por defecto para no pedir datos al agregar al carrito. */
export default function DirectReservationFields({
  nombre,
  telefono,
  email,
  onNombreChange,
  onTelefonoChange,
  onEmailChange,
  showPayment,
  metodoPago,
  onMetodoPagoChange,
  radioGroupName,
  loading,
  submitLabel,
  variant = 'default',
  onCancel,
}: DirectReservationFieldsProps) {
  const cls = STYLES[variant];

  return (
    <div className="space-y-3 rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-emerald-900">
          Reserva directa (sin pasar por el carrito)
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-gray-500 hover:text-gray-800"
        >
          Ocultar
        </button>
      </div>

      <div>
        <label className={cls.label}>Nombre completo</label>
        <input
          type="text"
          value={nombre}
          onChange={(e) => onNombreChange(e.target.value)}
          className={cls.input}
          required
        />
      </div>

      <div>
        <label className={cls.label}>Teléfono (WhatsApp)</label>
        <input
          type="tel"
          value={telefono}
          onChange={(e) => onTelefonoChange(e.target.value)}
          placeholder="3001234567"
          className={cls.input}
          required
        />
      </div>

      <div>
        <label className={cls.label}>Email (opcional)</label>
        <input
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          className={cls.input}
        />
      </div>

      {showPayment && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          <p className="text-xs font-semibold">Método de pago directo</p>
          <div className="mt-2 space-y-1.5">
            {import.meta.env.PUBLIC_PAGO_ONLINE_ACTIVO === 'true' && <label className="flex cursor-pointer items-start gap-2">
              <input
                type="radio"
                name={radioGroupName}
                value="online"
                checked={metodoPago === 'online'}
                onChange={() => onMetodoPagoChange('online')}
                className="mt-0.5 accent-emerald-700"
              />
              <span className="text-xs">
                <strong>Pagar en línea.</strong> Pago seguro con Wompi (tarjeta, PSE, Nequi, Bancolombia o Daviplata).
              </span>
            </label>}
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="radio"
                name={radioGroupName}
                value="en_sitio"
                checked={metodoPago === 'en_sitio'}
                onChange={() => onMetodoPagoChange('en_sitio')}
                className="mt-0.5 accent-emerald-700"
              />
              <span className="text-xs">
                <strong>Pagar en el sitio.</strong> Tarjeta, QR, BreB, efectivo o transferencia al llegar.
              </span>
            </label>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg border border-emerald-700 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-50"
      >
        {loading ? 'Procesando...' : submitLabel}
      </button>
    </div>
  );
}
