export interface ProductoTienda {
  slug: string;
  etiqueta: string;
}

export interface IngredienteRef {
  ref: string;
  cantidad?: number;
  unidad?: string;
  nota?: string;
}

export interface Transformacion {
  fase: string;
  cambio: string;
  efecto: string;
}

export interface Paso {
  titulo: string;
  texto: string;
  timerSeg: number;
}

export interface Cuidar {
  senalesOk: string;
  senalesAlerta: string;
  conservacion: string;
}

// Una variante no es una receta: es lo que cambia sobre su base. `recetaId` apunta a una ficha que ya
// existe y merece página propia (kimchi); sin ella, `agrega`/`quita` describen el delta y la variante
// vive solo al pie de la base. `titulo` en una entrada de `agrega` es para lo que aún no tiene ficha
// de ingrediente: se lee como texto, no como enlace.
export interface VariacionEntrada {
  ref?: string;
  titulo?: string;
  cantidad?: number;
  unidad?: string;
}

export interface Variacion {
  titulo: string;
  nota?: string;
  agrega?: VariacionEntrada[];
  quita?: string[];
  recetaId?: string;
}

// Nivel semántico del aspecto, no color: la ficha decide el punto con `sem-ok|warn|bad`.
export interface AspectoControl {
  nivel: 'ok' | 'vigilar' | 'descartar';
  texto: string;
  nota?: string;
}

export interface Rendimiento {
  cantidad: number;
  unidad: 'g' | 'ml' | '';
  porcion?: number;
  porciones?: number;
  sinDosis: boolean;
}

export interface Receta {
  id: string;
  titulo: string;
  subtitulo?: string;
  puerta: string;
  puertaLabel?: string;
  // Qué se cultiva bajo la puerta `cultivar`: germinar una semilla o mantener un cultivo microbiano.
  // Define el piso de Control e inocuidad; las demás puertas no lo necesitan.
  cultivo?: 'brotes' | 'fermento';
  sub?: string;
  evidencia?: string;
  dificultad?: string;
  tiempoActivo?: string;
  tiempoTotal?: string;
  tempIdeal?: string;
  basePesoG?: number;
  baseUnidad?: string;
  salPct?: number;
  usaSalmuera?: boolean;
  // Porción servida: `porcionG`/`porcionMl` para lo que se mide, `porcionNota` para lo que se cuenta
  // (dientes, bandejas, refrescos) y `sinDosis` donde la fuente se niega a dosificar.
  porcionG?: number;
  porcionMl?: number;
  porcionNota?: string;
  sinDosis?: boolean;
  // Ref del único ingrediente que el gusto del usuario puede mover (azúcar, miel, panela).
  endulzante?: string;
  variaciones?: Variacion[];
  objetivos?: string[];
  perfilSabor?: Record<string, number>;
  transformacion?: Transformacion[];
  inocuidad?: string[];
  ingredientes?: IngredienteRef[];
  tecnicas?: string[];
  herramientas?: string[];
  tips?: string[];
  pasos?: Paso[];
  cuidar?: Cuidar;
  conocer?: string;
  sources?: string[];
  productos?: ProductoTienda[];
}

export interface Ingrediente {
  id: string;
  titulo: string;
  rol?: string;
  detalle?: string;
  biodisponibilidad?: string;
  sustitutos?: string[];
  seleccion?: string;
}

export interface Herramienta {
  id: string;
  titulo: string;
  uso?: string;
  detalle?: string;
  alternativa?: string;
}

export interface Tecnica {
  id: string;
  titulo: string;
  resumen?: string;
  'por-que'?: string;
  evidencia?: string;
  punto_clave?: string;
}

export interface Tip {
  id: string;
  titulo: string;
  tipo?: string;
  detalle?: string;
  ingIds?: string[];
  evidencia?: string;
  sources?: string[];
}

export interface Guia {
  id: string;
  titulo: string;
  nivel?: string;
  puntos?: string[];
  hacer?: string;
  limite?: string;
  sources?: string[];
}

export interface Fuente {
  nombre: string;
  url: string;
}

export interface RecetaCompacta {
  id: string;
  titulo: string;
  puerta: string;
  tiempoTotal: string;
  usaSalmuera: boolean;
  basePesoG: number;
  salPct: number;
}

export interface FiltroCatalogo {
  puerta?: string;
  dificultad?: string;
  evidencia?: string;
  q?: string;
}
