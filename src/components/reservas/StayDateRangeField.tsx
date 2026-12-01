import { useEffect, useMemo, useState } from 'react';

interface Props {
  checkin: string;
  checkout: string;
  onApply: (checkin: string, checkout: string) => void;
}

const isoDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dateFromISO = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};
const today = () => {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};
const formatDate = (value: string) => value
  ? new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(dateFromISO(value)).replace('.', '')
  : '';

export default function StayDateRangeField({ checkin, checkout, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [draftArrival, setDraftArrival] = useState(checkin);
  const [draftDeparture, setDraftDeparture] = useState(checkout);
  const [month, setMonth] = useState(() => {
    const base = checkin ? dateFromISO(checkin) : today();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  const days = useMemo(() => {
    const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [month]);
  const monthLabel = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(month);
  const label = checkin && checkout
    ? `${formatDate(checkin)} – ${formatDate(checkout)}`
    : checkin
      ? `Llegada ${formatDate(checkin)} · elige salida`
      : 'Fechas de estadía';

  const openPicker = () => {
    setDraftArrival(checkin);
    setDraftDeparture(checkout);
    const base = checkin ? dateFromISO(checkin) : today();
    setMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setError('');
    setOpen(true);
  };

  const selectDate = (value: string) => {
    setError('');
    if (!draftArrival || draftDeparture) {
      setDraftArrival(value);
      setDraftDeparture('');
      return;
    }
    if (value > draftArrival) {
      setDraftDeparture(value);
      return;
    }
    setDraftArrival(value);
    setDraftDeparture('');
  };

  const apply = () => {
    if (!draftArrival || !draftDeparture || draftDeparture <= draftArrival) {
      setError('Selecciona llegada y salida. La salida debe ser posterior a la llegada.');
      return;
    }
    onApply(draftArrival, draftDeparture);
    setOpen(false);
  };

  return (
    <>
      <button type="button" onClick={openPicker} aria-haspopup="dialog" aria-expanded={open} className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-gray-200 bg-[#f8f9fb] px-3 py-2 text-left text-sm text-[#122640] transition hover:border-[#52B788] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#52B788]">
        <span aria-hidden="true" className="shrink-0 text-[#2d5a8f]">▦</span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#122640]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="stay-range-title" className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 text-[#122640] shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#2d5a8f]">Planea tu visita</p>
                <h2 id="stay-range-title" className="mt-1 text-xl font-semibold">Fechas de estadía</h2>
                <p className="mt-1 text-sm text-gray-600">Elige la llegada y luego la salida en el calendario.</p>
              </div>
              <button type="button" aria-label="Cerrar calendario" onClick={() => setOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl text-gray-500 hover:bg-gray-100">×</button>
            </div>

            <div className="mt-5 rounded-xl border border-gray-200 p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <button type="button" aria-label="Mes anterior" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gray-100">‹</button>
                <h3 className="text-sm font-semibold capitalize">{monthLabel}</h3>
                <button type="button" aria-label="Mes siguiente" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-gray-100">›</button>
              </div>
              <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-gray-500" aria-hidden="true">
                {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day) => <span key={day} className="py-2">{day}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-y-1" role="group" aria-label="Calendario para elegir llegada y salida">
                {days.map((day, index) => {
                  if (day === null) return <span key={`blank-${index}`} className="h-10" aria-hidden="true" />;
                  const date = new Date(month.getFullYear(), month.getMonth(), day);
                  const value = isoDate(date);
                  const disabled = date < today();
                  const inRange = Boolean(draftArrival && draftDeparture && value > draftArrival && value < draftDeparture);
                  const selectedStart = value === draftArrival;
                  const selectedEnd = value === draftDeparture;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={disabled}
                      aria-label={new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)}
                      aria-pressed={selectedStart || selectedEnd}
                      onClick={() => selectDate(value)}
                      className={`relative z-10 mx-auto grid h-10 w-10 place-items-center rounded-full text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#52B788] ${disabled ? 'cursor-not-allowed text-gray-300' : 'text-[#122640] hover:bg-[#eef4f0]'} ${inRange ? 'rounded-none bg-[#dcefe5] hover:bg-[#dcefe5]' : ''} ${selectedStart ? 'bg-[#1e3a5f] font-bold text-white hover:bg-[#1e3a5f]' : ''} ${selectedEnd ? 'bg-[#52B788] font-bold text-[#0c1520] hover:bg-[#52B788]' : ''}`}
                    >{day}</button>
                  );
                })}
              </div>
              <p aria-live="polite" className="mt-3 text-xs text-gray-600">
                {draftArrival && draftDeparture ? `${formatDate(draftArrival)} – ${formatDate(draftDeparture)}` : draftArrival ? `Llegada ${formatDate(draftArrival)} · elige salida` : 'Elige una fecha de llegada.'}
              </p>
            </div>

            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <div className="mt-5 flex items-center justify-between gap-2 border-t border-gray-100 pt-4">
              <button type="button" onClick={() => { onApply('', ''); setDraftArrival(''); setDraftDeparture(''); setOpen(false); }} className="min-h-10 rounded-lg px-3 text-sm font-semibold text-gray-600 hover:bg-gray-100">Quitar fechas</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-lg border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50">Cancelar</button>
                <button type="button" onClick={apply} className="min-h-10 rounded-lg bg-[#52B788] px-4 text-sm font-bold text-[#0c1520] hover:bg-[#7fc4a2]">Aplicar</button>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
