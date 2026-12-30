import type { Fuente, Ingrediente, IngredienteRef, Receta } from '../data/alimento/tipos.ts';
import { fmt, isoDuracion, parseCycleDays, rendimiento } from './alimento-reglas.ts';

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

  // `recipeYield` es cuánto sale del lote, no cuánto se toma: por eso arranca en baseUnidad («1 kg de
  // repollo», «3 dientes») que ya es la medida honesta del lote, y solo añade el conteo de porciones
  // cuando la base es una cantidad preparada. Una tintura `sinDosis` igual rinde 100 ml.
  const rend = rendimiento(receta, 1);
  const lote = receta.baseUnidad ?? `${fmt(rend.cantidad)}${rend.unidad}`;
  const recipeYield = rend.porciones
    ? `${lote} (≈${rend.porciones} porciones de ${fmt(rend.porcion!)} ${rend.unidad})`
    : lote;

  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    '@id': `${url}#receta`,
    name: receta.titulo,
    description: receta.subtitulo,
    recipeCategory: receta.puertaLabel ?? receta.puerta,
    keywords: receta.objetivos?.join(', '),
    totalTime: isoDuracion(parseCycleDays(receta.tiempoTotal)),
    recipeYield,
    recipeIngredient: (receta.ingredientes ?? []).map(linea),
    recipeInstructions: (receta.pasos ?? []).map((p) => ({ '@type': 'HowToStep', name: p.titulo, text: p.texto })),
    citation: citations.length ? citations : undefined,
    image: imagen,
  };
}
