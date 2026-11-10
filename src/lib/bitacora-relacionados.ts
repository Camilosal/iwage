/** Ordena sugerencias de la misma marca por subsistema, categoría y etiquetas. */
export interface DatosRelacion {
  slug: string;
  marca: string;
  subsistema?: string | null;
  categoria?: string | null;
  etiquetas?: string[] | null;
}

const normalizar = (valor: string | null | undefined): string =>
  (valor || '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function articulosRelacionados<T extends DatosRelacion>(actual: DatosRelacion, candidatos: T[], limite = 4): T[] {
  const etiquetas = new Set((Array.isArray(actual.etiquetas) ? actual.etiquetas : [])
    .filter((tag): tag is string => typeof tag === 'string').map(normalizar).filter(Boolean));
  return candidatos
    .filter((post) => post.slug && post.slug !== actual.slug && post.marca === actual.marca)
    .map((post, indice) => {
      const mismoSubsistema = Boolean(actual.subsistema && post.subsistema === actual.subsistema);
      const categoria = normalizar(actual.categoria);
      const mismaCategoria = Boolean(categoria && categoria === normalizar(post.categoria));
      const comunes = new Set((Array.isArray(post.etiquetas) ? post.etiquetas : [])
        .filter((tag): tag is string => typeof tag === 'string').map(normalizar).filter((tag) => etiquetas.has(tag))).size;
      return { post, indice, puntaje: (mismoSubsistema ? 6 : 0) + (mismaCategoria ? 3 : 0) + comunes };
    })
    .sort((a, b) => b.puntaje - a.puntaje || a.indice - b.indice)
    .slice(0, Math.max(0, limite))
    .map(({ post }) => post);
}
