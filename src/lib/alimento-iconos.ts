// Iconos de paso de Preparaciones. El mapa viene del prototipo
// (docs/fermentos-brotes/public/app.js) trazo por trazo; los colores ya no van literales sino como tokens
// de la sección, para que el dibujo se lea también en el tema oscuro. La ficha lo pinta server-rendered y cada
// icono usado se emite además como <template id="ico-paso-*"> para que el modo cocina lo clone sin
// llevar otra copia de los SVG en el bundle del cliente.
import type { Paso } from '../data/alimento/tipos.ts';

export const STEP_SVGS: Record<string, string> = {
  chop: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--sage-light)"/><path d="M22 46c0-11 8-20 18-20s18 9 18 20H22z" fill="var(--surface)" stroke="var(--sage)" stroke-width="2"/><path d="M30 33l4 13M40 28v18M50 33l-4 13" stroke="var(--ill-ochre)" stroke-width="1.8" stroke-linecap="round"/><path d="M18 52h44" stroke="var(--sage)" stroke-width="2" stroke-linecap="round"/></svg>`,
  salt: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--amber-light)"/><path d="M24 38c0 12 7 18 16 18s16-6 16-18H24z" fill="var(--surface)" stroke="var(--sage)" stroke-width="2"/><circle cx="33" cy="25" r="2" fill="var(--ill-ochre)"/><circle cx="41" cy="21" r="1.8" fill="var(--ill-ochre)"/><circle cx="48" cy="27" r="2" fill="var(--ill-ochre)"/><circle cx="39" cy="31" r="1.5" fill="var(--sage)"/></svg>`,
  jar: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--amber-light)"/><rect x="27" y="22" width="26" height="38" rx="5" fill="var(--surface)" stroke="var(--sage)" stroke-width="2"/><rect x="30" y="34" width="20" height="23" rx="2" fill="var(--sage-light)"/><line x1="30" y1="30" x2="50" y2="30" stroke="var(--ill-ochre)" stroke-width="3" stroke-linecap="round"/><path d="M31 18h18" stroke="var(--sage)" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  bubbles: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--sage-light)"/><rect x="27" y="22" width="26" height="38" rx="5" fill="var(--surface)" stroke="var(--sage)" stroke-width="2"/><circle cx="35" cy="46" r="2.2" fill="var(--ill-ochre)"/><circle cx="44" cy="40" r="1.8" fill="var(--ill-ochre)"/><circle cx="39" cy="33" r="1.4" fill="var(--sage)"/><circle cx="46" cy="50" r="1.6" fill="var(--sage)"/><path d="M31 18h18" stroke="var(--sage)" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  rinse: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--slate-light)"/><path d="M40 20c5 8 11 15 11 22a11 11 0 1 1-22 0c0-7 6-14 11-22z" fill="var(--surface)" stroke="var(--slate)" stroke-width="2"/><path d="M34 45a6 6 0 0 0 6 6" stroke="var(--ill-ochre)" stroke-width="2" stroke-linecap="round"/></svg>`,
  heat: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--amber-light)"/><path d="M24 38h32v14a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8V38z" fill="var(--surface)" stroke="var(--ill-ochre)" stroke-width="2"/><path d="M32 30c0-4 3-5 3-9M40 30c0-4 3-5 3-9M48 30c0-4 3-5 3-9" stroke="var(--sage)" stroke-width="2" stroke-linecap="round"/></svg>`,
  sprout: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--sage-light)"/><path d="M40 56V32" stroke="var(--sage)" stroke-width="2.5" stroke-linecap="round"/><path d="M40 38c0-9 10-14 16-12-2 8-8 14-16 12z" fill="var(--sage)" opacity="0.2" stroke="var(--sage)" stroke-width="2"/><path d="M40 42c0-8-9-12-15-10 2 7 7 12 15 10z" fill="var(--ill-ochre)" opacity="0.25" stroke="var(--ill-ochre)" stroke-width="2"/></svg>`
};

export function pickStepIcon(step: Paso): string {
  const t = `${step.titulo} ${step.texto}`.toLowerCase();
  if (/pica|corta|lamina|ralla|machaca/.test(t)) return "chop";
  if (/sal|sala|salmuera/.test(t)) return "salt";
  if (/enjuag|remoj|escurr|lava|hidrata|agua/.test(t)) return "rinse";
  if (/herv|hierv|calor|vapor|tuest|cocina|cuece|seca|deshidrat|fuego/.test(t)) return "heat";
  if (/cosech|brote|luz|verde|sirve|enfria|enfría/.test(t)) return "sprout";
  if (/ferment|gas|burbuj|incuba|reposa/.test(t)) return "bubbles";
  return "jar";
}
