export const FORMACION_PUBLIC_URL = 'https://formacion.iwage.co';

export interface ProgramaFormacionResumen {
  documentId: string;
  slug: string;
  titulo: string;
  subtitulo?: string | null;
  descripcion_corta?: string | null;
  modalidad: string;
  nivel?: string | null;
  requiere_pago: boolean;
  precio_cop?: number | null;
  moneda?: string | null;
  certificable?: boolean;
  horas_certificadas?: number | null;
}

const MODALIDAD_LABELS: Record<string, string> = {
  microleccion_ruta: 'Ruta aplicada',
  curso_asincrono: 'Curso online',
  taller_presencial: 'Taller presencial',
  cohorte_hibrida: 'Cohorte híbrida',
  guia_kit: 'Guía / Kit técnico',
};

export function iwageBrandToFormacionSlug(brandSlug: string): string {
  const clean = String(brandSlug || '').trim().toLowerCase();
  if (!clean) return 'iwage_granja';
  return clean.startsWith('iwage_') || clean === 'app_iwagranja' ? clean : `iwage_${clean}`;
}

export function urlFormacionMarca(brandSlug: string): string {
  return `${FORMACION_PUBLIC_URL}/marca/${encodeURIComponent(iwageBrandToFormacionSlug(brandSlug))}`;
}

export function urlFormacionPrograma(programaSlug: string): string {
  return `${FORMACION_PUBLIC_URL}/p/${encodeURIComponent(String(programaSlug || '').trim())}`;
}

export function formatModalidadFormacion(modalidad: string): string {
  return MODALIDAD_LABELS[modalidad] || modalidad;
}

export async function fetchProgramasMarcaFormacion(
  brandSlug: string,
  limit = 4,
): Promise<ProgramaFormacionResumen[]> {
  const base = (process.env.FORMACION_API_URL || 'http://formacion_app:80').replace(/\/+$/, '');
  const marca = iwageBrandToFormacionSlug(brandSlug);
  try {
    const res = await fetch(
      `${base}/api/public/programas?marca=${encodeURIComponent(marca)}&limit=${Math.max(1, Math.min(12, limit))}`,
      { signal: AbortSignal.timeout(2500) },
    );
    if (!res.ok) return [];
    const json: any = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}
