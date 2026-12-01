import {
  ATTRIBUTION_FIELDS,
  ATTRIBUTION_STORAGE_KEY,
  mergeAttributionContext,
  transferAttributionToUrl,
  type AttributionContext,
} from './attribution-bridge.ts';
import { marcaDesdeHost } from './brand-domains.ts';

type AnalyticsWindow = Window & {
  dataLayer?: { push: (event: Record<string, string>) => void };
  swetrix?: { track?: (event: Record<string, string>) => void };
};

function leerAtribucion(): AttributionContext {
  try {
    return JSON.parse(window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY) || '{}') as AttributionContext;
  } catch {
    return {};
  }
}

function guardarCamposEnFormulario(form: HTMLFormElement, attribution: AttributionContext): void {
  for (const field of ATTRIBUTION_FIELDS) {
    const value = attribution[field];
    if (!value || form.elements.namedItem(field)) continue;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = field;
    input.value = value;
    form.appendChild(input);
  }
}

function registrarDerivacion(brandSource: string, hostname: string): void {
  const event = {
    event: 'iwage_brand_referral_clicked',
    marca_origen: brandSource,
    marca_destino: marcaDesdeHost(hostname) ?? hostname.split('.')[0] ?? 'matriz',
    dominio_destino: hostname,
  };
  const analytics = window as AnalyticsWindow;
  analytics.dataLayer?.push(event);
  analytics.swetrix?.track?.(event);
}

export function initAttributionBridge(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  try {
    const currentBrand = document.documentElement.dataset.brand
      || marcaDesdeHost(window.location.hostname)
      || 'matriz';
    const referrerHostname = document.referrer ? new URL(document.referrer).hostname : '';
    const attribution = mergeAttributionContext({
      stored: leerAtribucion(),
      search: window.location.search,
      currentBrand,
      currentPath: window.location.pathname,
      currentHostname: window.location.hostname,
      referrerHostname,
    });
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(attribution));

    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.hasAttribute('download')) return;
      const destination = transferAttributionToUrl({
        href: anchor.href,
        currentHostname: window.location.hostname,
        currentBrand,
        attribution: leerAtribucion(),
      });
      if (!destination) return;
      anchor.href = destination;
      registrarDerivacion(currentBrand, new URL(destination).hostname);
    }, true);

    document.addEventListener('submit', (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      guardarCamposEnFormulario(form, leerAtribucion());
      const action = transferAttributionToUrl({
        href: form.action || window.location.href,
        currentHostname: window.location.hostname,
        currentBrand,
        attribution: leerAtribucion(),
      });
      if (action) form.action = action;
    }, true);
  } catch {
    // Analytics and storage must never block navigation or form submission.
  }
}
