import type { Fuente, Ingrediente, IngredienteRef, Receta } from '../data/alimento/tipos.ts';
import { isoDuracion, parseCycleDays } from './alimento-reglas.ts';

export interface OpcionesRecetaSchema {
  url: string;
  receta: Receta;
  ingredientes: Record<string, Ingrediente>;
  fuentes: Record<string, Fuente>;
  imagen?: string;
}

export function recetaSchema({ url, receta, ingredientes, fuentes, imagen }: OpcionesRecetaSchema): Record<string, unknown> {
  const linea = (e: IngredienteRef) => {
    const nombre = ingredientes[e.ref]?.titulo ?? e.ref;
    return e.cantidad != null ? `${e.cantidad} ${e.unidad ?? 'g'} ${nombre}` : `${e.nota ?? 'Al gusto'} ${nombre}`;
  };
  const citations = (receta.sources ?? []).map((id) => fuentes[id]?.url).filter((u): u is string => Boolean(u));

  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    '@id': `${url}#receta`,
    name: receta.titulo,
    description: receta.subtitulo,
    recipeCategory: receta.puertaLabel ?? receta.puerta,
    keywords: receta.objetivos?.join(', '),
    totalTime: isoDuracion(parseCycleDays(receta.tiempoTotal)),
    recipeIngredient: (receta.ingredientes ?? []).map(linea),
    recipeInstructions: (receta.pasos ?? []).map((p) => ({ '@type': 'HowToStep', name: p.titulo, text: p.texto })),
    citation: citations.length ? citations : undefined,
    image: imagen,
  };
}
