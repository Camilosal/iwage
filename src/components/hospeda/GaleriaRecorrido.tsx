import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AmbitoGaleria,
  CategoriaGaleriaResumen,
  CategoriaGaleriaSlug,
  FotoGaleriaCategorizada,
} from '../../lib/gestion-galeria';

interface Props {
  slug: string;
  titulo: string;
  fotos: FotoGaleriaCategorizada[];
  categorias: CategoriaGaleriaResumen[];
  tipoLabel: string;
  tipoColor: string;
  ambito?: AmbitoGaleria;
  videoUrl?: string | null;
  videoDuracionSeg?: number | null;
  videoLabel?: string | null;
  tour360Url?: string | null;
  droneUrl?: string | null;
}

type ModalMode = 'tour' | 'lightbox';
type ActiveFilter = 'all' | 'saved' | CategoriaGaleriaSlug;

const TEMA_AMBITO: Record<
  AmbitoGaleria,
  {
    tileBg: string;
    badgeBg: string;
    accentText: string;
    accentPill: string;
    tourBtnActive: string;
    ringFocus: string;
    espacioSingular: string;
    espacioPlural: string;
    marcarSubtitulo: string;
  }
> = {
  alojamiento: {
    tileBg: 'bg-[#122030]',
    badgeBg: 'bg-[#0c1520]/85',
    accentText: 'text-[#7fc4a2]',
    accentPill: 'bg-[#52B788]/20 hover:bg-[#52B788]/30 border-[#52B788]/40 text-[#9ee0be]',
    tourBtnActive: 'bg-[#2D6A4F] text-white',
    ringFocus: 'focus-visible:ring-[#52B788]',
    espacioSingular: 'espacio',
    espacioPlural: 'espacios',
    marcarSubtitulo: 'Selección personal de tus espacios favoritos durante este recorrido.',
  },
  tierras: {
    tileBg: 'bg-[#172119]',
    badgeBg: 'bg-[#0F120E]/85',
    accentText: 'text-[#52B788]',
    accentPill: 'bg-[#52B788]/20 hover:bg-[#52B788]/30 border-[#52B788]/40 text-[#9ee0be]',
    tourBtnActive: 'bg-[#1B4332] text-white',
    ringFocus: 'focus-visible:ring-[#52B788]',
    espacioSingular: 'área del predio',
    espacioPlural: 'áreas del predio',
    marcarSubtitulo: 'Fotografías marcadas para revisar el predio y sus detalles.',
  },
  experiencia: {
    tileBg: 'bg-[#16270e]',
    badgeBg: 'bg-[#0e1a08]/85',
    accentText: 'text-[#8BC34A]',
    accentPill: 'bg-[#4a7c23]/25 hover:bg-[#4a7c23]/40 border-[#8BC34A]/40 text-[#c5e898]',
    tourBtnActive: 'bg-[#2d5016] text-white',
    ringFocus: 'focus-visible:ring-[#8BC34A]',
    espacioSingular: 'momento',
    espacioPlural: 'momentos',
    marcarSubtitulo: 'Postales favoritas guardadas de esta experiencia en territorio.',
  },
  paquete: {
    tileBg: 'bg-[#16270e]',
    badgeBg: 'bg-[#0e1a08]/85',
    accentText: 'text-[#8BC34A]',
    accentPill: 'bg-[#4a7c23]/25 hover:bg-[#4a7c23]/40 border-[#8BC34A]/40 text-[#c5e898]',
    tourBtnActive: 'bg-[#2d5016] text-white',
    ringFocus: 'focus-visible:ring-[#8BC34A]',
    espacioSingular: 'etapa',
    espacioPlural: 'etapas',
    marcarSubtitulo: 'Escenarios y estancias marcados de este programa.',
  },
  anfitrion: {
    tileBg: 'bg-[#16270e]',
    badgeBg: 'bg-[#0e1a08]/85',
    accentText: 'text-[#d4920a]',
    accentPill: 'bg-[#d4920a]/20 hover:bg-[#d4920a]/30 border-[#d4920a]/40 text-[#f3cb6a]',
    tourBtnActive: 'bg-[#2d5016] text-white',
    ringFocus: 'focus-visible:ring-[#d4920a]',
    espacioSingular: 'faceta',
    espacioPlural: 'facetas',
    marcarSubtitulo: 'Retratos y momentos destacados del anfitrión en territorio.',
  },
};

function GridIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function HeartIcon({ filled = false, className = 'w-4 h-4' }: { filled?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

function ChevronLeftIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function CloseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function ExpandIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="m21 3-7 7" />
      <path d="m3 21 7-7" />
    </svg>
  );
}

function VideoIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  );
}

function Orbit360Icon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="9" ry="3.8" />
      <line x1="12" y1="3" x2="12" y2="21" />
    </svg>
  );
}

function DroneIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 12v.01" />
      <path d="M4.9 4.9 9 9" />
      <path d="M19.1 4.9 15 9" />
      <path d="M4.9 19.1 9 15" />
      <path d="M19.1 19.1 15 15" />
      <circle cx="4.5" cy="4.5" r="2.5" />
      <circle cx="19.5" cy="4.5" r="2.5" />
      <circle cx="4.5" cy="19.5" r="2.5" />
      <circle cx="19.5" cy="19.5" r="2.5" />
      <rect x="9" y="9" width="6" height="6" rx="1.5" />
    </svg>
  );
}

function AudiovisualPills({
  videoUrl,
  videoDuracionSeg,
  videoLabel,
  tour360Url,
  droneUrl,
  variant = 'dark',
  accentPill,
}: {
  videoUrl?: string | null;
  videoDuracionSeg?: number | null;
  videoLabel?: string | null;
  tour360Url?: string | null;
  droneUrl?: string | null;
  variant?: 'dark' | 'light';
  accentPill: string;
}) {
  if (!videoUrl && !tour360Url && !droneUrl) return null;
  const isLight = variant === 'light';
  const baseLight =
    'inline-flex items-center gap-1.5 rounded-full border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] px-3 py-1.5 text-xs font-semibold text-[#0c1520] transition-colors';
  const baseDark = `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${accentPill}`;
  const secondaryDark =
    'inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors';

  return (
    <div className="flex flex-wrap items-center gap-2">
      {videoUrl && (
        <a
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={isLight ? baseLight : baseDark}
        >
          <VideoIcon className="w-3.5 h-3.5" />
          {videoLabel || 'Video recorrido'}
          {videoDuracionSeg ? ` (${videoDuracionSeg} s)` : ''} →
        </a>
      )}
      {tour360Url && (
        <a
          href={tour360Url}
          target="_blank"
          rel="noopener noreferrer"
          className={isLight ? baseLight : secondaryDark}
        >
          <Orbit360Icon className="w-3.5 h-3.5" />
          Tour 360° →
        </a>
      )}
      {droneUrl && (
        <a
          href={droneUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={isLight ? baseLight : secondaryDark}
        >
          <DroneIcon className="w-3.5 h-3.5" />
          Vista drone →
        </a>
      )}
    </div>
  );
}

export default function GaleriaRecorrido({
  slug,
  titulo,
  fotos,
  categorias,
  tipoLabel,
  tipoColor,
  ambito = 'alojamiento',
  videoUrl,
  videoDuracionSeg,
  videoLabel,
  tour360Url,
  droneUrl,
}: Props) {
  const tema = TEMA_AMBITO[ambito] || TEMA_AMBITO.alojamiento;
  const imgCropClass = ambito === 'anfitrion' ? 'object-cover object-[center_20%]' : 'object-cover';

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>('tour');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [mobileSlide, setMobileSlide] = useState(0);
  const [savedIndices, setSavedIndices] = useState<number[]>([]);

  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const storageKey = `iwage:galeria:marcadas:${ambito}:${slug}`;

  useEffect(() => {
    try {
      const legacyKey = ambito === 'alojamiento' ? `iwage:galeria:marcadas:${slug}` : null;
      const raw = window.localStorage.getItem(storageKey) || (legacyKey ? window.localStorage.getItem(legacyKey) : null);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (n): n is number => typeof n === 'number' && n >= 0 && n < fotos.length,
        );
        setSavedIndices(valid);
      }
    } catch {
      // Sin almacenamiento local disponible
    }
  }, [storageKey, slug, ambito, fotos.length]);

  const savedSet = useMemo(() => new Set(savedIndices), [savedIndices]);

  const toggleSaved = (idx: number) => {
    setSavedIndices((prev) => {
      const next = prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx];
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Sin almacenamiento local disponible
      }
      return next;
    });
  };

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setModalOpen(false);
        return;
      }
      if (modalMode === 'lightbox' && fotos.length > 0) {
        if (ev.key === 'ArrowRight') {
          setLightboxIdx((cur) => (cur + 1) % fotos.length);
        } else if (ev.key === 'ArrowLeft') {
          setLightboxIdx((cur) => (cur - 1 + fotos.length) % fotos.length);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, modalMode, fotos.length]);

  const openTour = (filter: ActiveFilter = 'all') => {
    setActiveFilter(filter);
    setModalMode('tour');
    setModalOpen(true);
  };

  const openLightbox = (index: number) => {
    const safeIdx = Math.max(0, Math.min(index, Math.max(fotos.length - 1, 0)));
    setLightboxIdx(safeIdx);
    setModalMode('lightbox');
    setModalOpen(true);
  };

  const handleMobileScroll = () => {
    const el = mobileTrackRef.current;
    if (!el || el.clientWidth <= 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== mobileSlide && nextIdx >= 0 && nextIdx < fotos.length) {
      setMobileSlide(nextIdx);
    }
  };

  const visibleSections = useMemo(() => {
    if (activeFilter === 'saved') {
      const savedFotos = fotos.filter((f) => savedSet.has(f.index));
      if (savedFotos.length === 0) return [];
      return [
        {
          slug: 'otros' as CategoriaGaleriaSlug,
          titulo: 'Fotos marcadas',
          subtitulo: tema.marcarSubtitulo,
          count: savedFotos.length,
          coverUrl: savedFotos[0].url,
          coverAlt: savedFotos[0].alt,
          etiquetas: Array.from(new Set(savedFotos.map((f) => f.etiqueta))),
          fotos: savedFotos,
        },
      ];
    }
    if (activeFilter === 'all') return categorias;
    return categorias.filter((c) => c.slug === activeFilter);
  }, [activeFilter, categorias, fotos, savedSet, tema.marcarSubtitulo]);

  if (fotos.length === 0) return null;

  const hero = fotos[0];
  const secondary = fotos.slice(1, 5);
  const currentFoto = fotos[lightboxIdx] || hero;
  const hiddenExtraCount = Math.max(0, fotos.length - 5);

  const renderTile = (
    foto: FotoGaleriaCategorizada,
    extraClass: string,
    isHeroTile = false,
    extraOverlayCount = 0,
  ) => {
    const isSaved = savedSet.has(foto.index);
    return (
      <div
        key={`${foto.url}-${foto.index}`}
        className={`group relative overflow-hidden ${tema.tileBg} ${extraClass}`}
      >
        <button
          type="button"
          onClick={() => openLightbox(foto.index)}
          className={`w-full h-full block text-left focus:outline-none focus-visible:ring-2 ${tema.ringFocus} cursor-pointer`}
          aria-label={`Ver foto ${foto.index + 1} (${foto.etiqueta}): ${foto.descripcion}`}
        >
          <img
            src={foto.url}
            alt={foto.alt}
            loading={isHeroTile ? 'eager' : 'lazy'}
            className={`w-full h-full ${imgCropClass} transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-85 group-hover:opacity-100 transition-opacity" />

          {isHeroTile && tipoLabel && (
            <span
              className="absolute top-4 left-4 text-[11px] font-bold px-3 py-1 rounded-full uppercase text-white shadow-sm"
              style={{ backgroundColor: tipoColor }}
            >
              {tipoLabel}
            </span>
          )}

          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-start gap-1">
            <span className={`inline-flex items-center gap-1 rounded-full ${tema.badgeBg} backdrop-blur-sm border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white`}>
              {foto.etiqueta}
            </span>
            <p className="text-xs text-white/95 line-clamp-1 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
              {foto.descripcion}
            </p>
          </div>

          {extraOverlayCount > 0 && (
            <div className="pointer-events-none absolute inset-0 bg-black/45 flex items-center justify-center">
              <span className={`rounded-full ${tema.badgeBg} border border-white/20 px-3.5 py-1.5 text-sm font-semibold text-white`}>
                +{extraOverlayCount} fotos
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => toggleSaved(foto.index)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Quitar marca de ${foto.etiqueta}` : `Marcar foto ${foto.etiqueta}`}
          className={`absolute top-3 right-3 z-10 inline-flex items-center justify-center w-8 h-8 rounded-full backdrop-blur-sm border transition-all cursor-pointer ${
            isSaved
              ? 'bg-rose-500/90 border-rose-300 text-white shadow'
              : 'bg-black/40 border-white/20 text-white/85 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-black/65'
          }`}
        >
          <HeartIcon filled={isSaved} className="w-4 h-4" />
        </button>
      </div>
    );
  };

  return (
    <div>
      {/* Mosaico Desktop Airbnb / GlampingHub */}
      <div className="hidden lg:block relative rounded-2xl overflow-hidden shadow-2xl">
        {fotos.length === 1 && (
          <div className="grid grid-cols-1 h-[400px]">
            {renderTile(hero, 'h-full w-full', true)}
          </div>
        )}

        {fotos.length === 2 && (
          <div className="grid grid-cols-2 gap-2.5 h-[400px]">
            {renderTile(hero, 'h-full', true)}
            {renderTile(fotos[1], 'h-full')}
          </div>
        )}

        {fotos.length === 3 && (
          <div className="grid grid-cols-4 gap-2.5 h-[410px]">
            {renderTile(hero, 'col-span-2 h-full', true)}
            <div className="col-span-2 grid grid-rows-2 gap-2.5 h-full">
              {renderTile(fotos[1], 'h-full')}
              {renderTile(fotos[2], 'h-full')}
            </div>
          </div>
        )}

        {fotos.length === 4 && (
          <div className="grid grid-cols-4 gap-2.5 h-[410px]">
            {renderTile(hero, 'col-span-2 h-full', true)}
            <div className="col-span-2 grid grid-cols-2 grid-rows-2 gap-2.5 h-full">
              {renderTile(fotos[1], 'col-span-2 h-full')}
              {renderTile(fotos[2], 'h-full')}
              {renderTile(fotos[3], 'h-full')}
            </div>
          </div>
        )}

        {fotos.length >= 5 && (
          <div className="grid grid-cols-4 gap-2.5 h-[420px]">
            {renderTile(hero, 'col-span-2 h-full', true)}
            <div className="col-span-2 grid grid-cols-2 grid-rows-2 gap-2.5 h-full">
              {secondary.map((img, i) =>
                renderTile(
                  img,
                  'h-full min-h-0',
                  false,
                  i === secondary.length - 1 ? hiddenExtraCount : 0,
                ),
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => openTour('all')}
          className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-2 rounded-xl bg-white/95 hover:bg-white text-[#0c1520] border border-black/10 px-4 py-2 text-xs font-semibold shadow-lg transition-all cursor-pointer"
        >
          <GridIcon className="w-4 h-4 text-[#122640]" />
          Mostrar todas las fotos ({fotos.length})
        </button>
      </div>

      {/* Carrusel Mobile Deslizable */}
      <div className={`lg:hidden relative rounded-2xl overflow-hidden ${tema.tileBg}`}>
        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {fotos.map((foto) => {
            const isSaved = savedSet.has(foto.index);
            return (
              <div
                key={`mob-${foto.url}-${foto.index}`}
                className="relative w-full shrink-0 snap-center h-[290px] sm:h-[340px]"
              >
                <button
                  type="button"
                  onClick={() => openLightbox(foto.index)}
                  className="w-full h-full block text-left focus:outline-none"
                >
                  <img
                    src={foto.url}
                    alt={foto.alt}
                    loading={foto.index === 0 ? 'eager' : 'lazy'}
                    className={`w-full h-full ${imgCropClass}`}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                  {foto.index === 0 && tipoLabel && (
                    <span
                      className="absolute top-3 left-3 text-[11px] font-bold px-3 py-1 rounded-full uppercase text-white"
                      style={{ backgroundColor: tipoColor }}
                    >
                      {tipoLabel}
                    </span>
                  )}
                  <div className="pointer-events-none absolute bottom-3 left-3 right-28">
                    <span className={`inline-block rounded-full ${tema.badgeBg} border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white mb-1`}>
                      {foto.etiqueta}
                    </span>
                    <p className="text-xs text-white/90 line-clamp-1">{foto.descripcion}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => toggleSaved(foto.index)}
                  aria-pressed={isSaved}
                  aria-label={isSaved ? 'Quitar marca' : 'Marcar foto'}
                  className={`absolute top-3 right-3 inline-flex items-center justify-center w-8 h-8 rounded-full border ${
                    isSaved
                      ? 'bg-rose-500/90 border-rose-300 text-white'
                      : 'bg-black/45 border-white/20 text-white'
                  }`}
                >
                  <HeartIcon filled={isSaved} className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-3 py-2.5 bg-black/25 border-t border-white/10 text-xs text-white">
          <span className="font-medium text-white/90">
            {mobileSlide + 1} / {fotos.length} · {fotos[mobileSlide]?.etiqueta || 'Galería'}
          </span>
          <button
            type="button"
            onClick={() => openTour('all')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0c1520] px-3 py-1 font-semibold shadow-sm"
          >
            <GridIcon className="w-3.5 h-3.5" />
            Recorrer por espacios
          </button>
        </div>
      </div>

      {/* Chips de acceso rápido por categoría + enlaces audiovisuales */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {categorias.map((cat) => (
            <button
              key={`chip-${cat.slug}`}
              type="button"
              onClick={() => openTour(cat.slug)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-white/90 transition-colors cursor-pointer"
            >
              <span>{cat.titulo}</span>
              <span className={`${tema.accentText} font-semibold`}>({cat.count})</span>
            </button>
          ))}

          {savedIndices.length > 0 && (
            <button
              type="button"
              onClick={() => openTour('saved')}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-300/35 px-3 py-1.5 text-rose-100 font-medium transition-colors cursor-pointer"
            >
              <HeartIcon filled className="w-3.5 h-3.5 text-rose-300" />
              Marcadas ({savedIndices.length})
            </button>
          )}
        </div>

        <AudiovisualPills
          videoUrl={videoUrl}
          videoDuracionSeg={videoDuracionSeg}
          videoLabel={videoLabel}
          tour360Url={tour360Url}
          droneUrl={droneUrl}
          variant="dark"
          accentPill={tema.accentPill}
        />
      </div>

      {/* Modal Fullscreen: Recorrido Fotográfico (Tour) + Vista Ampliada (Lightbox) */}
      {modalOpen && (
        <div
          className={`fixed inset-0 z-50 flex flex-col ${
            modalMode === 'lightbox' ? 'bg-[#09111B] text-white' : 'bg-[#FAF8F4] text-[#0c1520]'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={`Galería fotográfica y audiovisual de ${titulo}`}
        >
          {modalMode === 'tour' ? (
            <>
              <div className="sticky top-0 z-20 bg-[#FAF8F4]/95 backdrop-blur border-b border-[#E5E0D5]">
                <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] px-3 py-1.5 text-xs font-semibold text-[#0c1520] transition-colors cursor-pointer"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                      Volver
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0c1520] truncate">
                        Recorrido fotográfico · {titulo}
                      </p>
                      <p className="text-xs text-[#52606D]">
                        {fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'} organizadas en {categorias.length}{' '}
                        {categorias.length === 1 ? tema.espacioSingular : tema.espacioPlural}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <AudiovisualPills
                      videoUrl={videoUrl}
                      videoDuracionSeg={videoDuracionSeg}
                      videoLabel={videoLabel}
                      tour360Url={tour360Url}
                      droneUrl={droneUrl}
                      variant="light"
                      accentPill={tema.accentPill}
                    />
                    <button
                      type="button"
                      onClick={() => openLightbox(visibleSections[0]?.fotos[0]?.index ?? 0)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0c1520] hover:bg-[#1a2e45] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <ExpandIcon className="w-3.5 h-3.5" />
                      Vista ampliada
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      aria-label="Cerrar galería"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#D4CEC2] bg-white hover:bg-[#F3EFE6] text-[#0c1520] transition-colors cursor-pointer"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="max-w-6xl mx-auto px-4 pb-3 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    type="button"
                    onClick={() => setActiveFilter('all')}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeFilter === 'all'
                        ? 'bg-[#0c1520] text-white'
                        : 'bg-white border border-[#D4CEC2] text-[#334155] hover:bg-[#F3EFE6]'
                    }`}
                  >
                    Todos los espacios ({fotos.length})
                  </button>
                  {categorias.map((cat) => (
                    <button
                      key={`tab-${cat.slug}`}
                      type="button"
                      onClick={() => {
                        setActiveFilter(cat.slug);
                        sectionRefs.current[cat.slug]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        activeFilter === cat.slug
                          ? tema.tourBtnActive
                          : 'bg-white border border-[#D4CEC2] text-[#334155] hover:bg-[#F3EFE6]'
                      }`}
                    >
                      {cat.titulo} ({cat.count})
                    </button>
                  ))}
                  {savedIndices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveFilter('saved')}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        activeFilter === 'saved'
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-50 border border-rose-200 text-rose-800 hover:bg-rose-100'
                      }`}
                    >
                      <HeartIcon filled className="w-3.5 h-3.5" />
                      Marcadas ({savedIndices.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="max-w-6xl mx-auto px-4 py-7 space-y-12">
                  {activeFilter === 'all' && categorias.length > 1 && (
                    <div>
                      <h2 className="text-lg font-semibold text-[#0c1520] mb-3">
                        Explora por espacio
                      </h2>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {categorias.map((cat) => (
                          <button
                            key={`card-${cat.slug}`}
                            type="button"
                            onClick={() =>
                              sectionRefs.current[cat.slug]?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'start',
                              })
                            }
                            className="group text-left rounded-xl overflow-hidden bg-white border border-[#E5E0D5] hover:border-[#2D6A4F] hover:shadow-md transition-all cursor-pointer"
                          >
                            <div className="aspect-[4/3] overflow-hidden bg-[#E5E0D5]">
                              <img
                                src={cat.coverUrl}
                                alt={cat.coverAlt || cat.titulo}
                                className={`w-full h-full ${imgCropClass} group-hover:scale-105 transition-transform duration-300`}
                              />
                            </div>
                            <div className="p-2.5">
                              <p className="text-xs font-semibold text-[#0c1520] truncate">
                                {cat.titulo}
                              </p>
                              <p className="text-[11px] text-[#52606D] mt-0.5">
                                {cat.count} {cat.count === 1 ? 'foto' : 'fotos'}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-14">
                    {visibleSections.map((sec) => (
                      <section
                        key={`sec-${sec.slug}-${sec.titulo}`}
                        ref={(el) => {
                          sectionRefs.current[sec.slug] = el;
                        }}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 scroll-mt-32 border-t border-[#E5E0D5] first:border-t-0 first:pt-0"
                      >
                        <div className="lg:col-span-4 lg:sticky lg:top-8 self-start pt-4">
                          <h3 className="text-2xl font-light text-[#0c1520]">{sec.titulo}</h3>
                          <p className="text-sm text-[#52606D] mt-1.5 leading-relaxed">
                            {sec.subtitulo}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {sec.etiquetas.map((et) => (
                              <span
                                key={`${sec.slug}-${et}`}
                                className="inline-flex items-center rounded-full bg-white border border-[#D4CEC2] px-2.5 py-0.5 text-[11px] font-medium text-[#122640]"
                              >
                                {et}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4">
                          {sec.fotos.map((foto) => {
                            const isSaved = savedSet.has(foto.index);
                            return (
                              <article
                                key={`tour-${foto.url}-${foto.index}`}
                                className="group bg-white rounded-2xl overflow-hidden border border-[#E5E0D5] hover:border-[#2D6A4F]/60 hover:shadow-lg transition-all"
                              >
                                <div className="relative aspect-[4/3] overflow-hidden bg-[#EAE5DA]">
                                  <button
                                    type="button"
                                    onClick={() => openLightbox(foto.index)}
                                    className="w-full h-full block cursor-zoom-in focus:outline-none"
                                  >
                                    <img
                                      src={foto.url}
                                      alt={foto.alt}
                                      loading="lazy"
                                      className={`w-full h-full ${imgCropClass} group-hover:scale-[1.02] transition-transform duration-300`}
                                    />
                                  </button>
                                  <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[#0c1520]/85 text-white px-2.5 py-0.5 text-[11px] font-semibold">
                                    {foto.etiqueta}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => toggleSaved(foto.index)}
                                    aria-pressed={isSaved}
                                    aria-label={isSaved ? 'Quitar marca' : 'Marcar como favorita'}
                                    className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                                      isSaved
                                        ? 'bg-rose-600 border-rose-500 text-white shadow'
                                        : 'bg-white/90 border-black/10 text-[#0c1520] hover:bg-white'
                                    }`}
                                  >
                                    <HeartIcon filled={isSaved} className="w-3.5 h-3.5" />
                                    {isSaved ? 'Marcada' : 'Marcar'}
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openLightbox(foto.index)}
                                  className="w-full text-left p-3.5 cursor-pointer"
                                >
                                  <p className="text-sm font-medium text-[#122640] leading-snug">
                                    {foto.descripcion}
                                  </p>
                                  <p className="text-[11px] text-[#64748B] mt-1">
                                    Foto {foto.index + 1} de {fotos.length} · Toca para ampliar
                                  </p>
                                </button>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <button
                  type="button"
                  onClick={() => setModalMode('tour')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <GridIcon className={`w-3.5 h-3.5 ${tema.accentText}`} />
                  Recorrido por espacios
                </button>

                <div className="text-center">
                  <span className="text-xs font-semibold text-white/90">
                    {currentFoto.index + 1} / {fotos.length}
                  </span>
                  <span className="mx-2 text-white/30">·</span>
                  <span className={`text-xs ${tema.accentText} font-medium`}>
                    {currentFoto.etiqueta}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSaved(currentFoto.index)}
                    aria-pressed={savedSet.has(currentFoto.index)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      savedSet.has(currentFoto.index)
                        ? 'bg-rose-600 border-rose-400 text-white'
                        : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                    }`}
                  >
                    <HeartIcon filled={savedSet.has(currentFoto.index)} className="w-3.5 h-3.5" />
                    {savedSet.has(currentFoto.index) ? 'Marcada' : 'Marcar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Cerrar vista ampliada"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative flex-1 flex items-center justify-center px-4 sm:px-16 py-4 overflow-hidden">
                {fotos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLightboxIdx((cur) => (cur - 1 + fotos.length) % fotos.length)}
                    aria-label="Foto anterior"
                    className="absolute left-3 sm:left-5 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white transition-all cursor-pointer"
                  >
                    <ChevronLeftIcon className="w-5 h-5" />
                  </button>
                )}

                <img
                  src={currentFoto.url}
                  alt={currentFoto.alt}
                  className="max-h-[68vh] max-w-full w-auto object-contain rounded-xl shadow-2xl select-none"
                />

                {fotos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLightboxIdx((cur) => (cur + 1) % fotos.length)}
                    aria-label="Siguiente foto"
                    className="absolute right-3 sm:right-5 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white transition-all cursor-pointer"
                  >
                    <ChevronRightIcon className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="border-t border-white/10 bg-[#070E17] px-4 py-3.5">
                <div className="max-w-[64rem] mx-auto">
                  <div className="flex flex-wrap items-center justify-center gap-2 mb-3 text-center">
                    <span className="rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {currentFoto.categoriaTitulo} · {currentFoto.etiqueta}
                    </span>
                    <p className="text-sm text-white/95">{currentFoto.descripcion}</p>
                  </div>

                  {fotos.length > 1 && (
                    <div className="flex items-center justify-center gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {fotos.map((foto) => {
                        const active = foto.index === currentFoto.index;
                        return (
                          <button
                            key={`thumb-${foto.url}-${foto.index}`}
                            type="button"
                            onClick={() => setLightboxIdx(foto.index)}
                            aria-label={`Ir a foto ${foto.index + 1}: ${foto.etiqueta}`}
                            className={`relative w-16 h-12 shrink-0 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                              active
                                ? 'border-[#52B788] scale-105 opacity-100'
                                : 'border-transparent opacity-55 hover:opacity-90'
                            }`}
                          >
                            <img src={foto.url} alt={foto.alt} className={`w-full h-full ${imgCropClass}`} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
