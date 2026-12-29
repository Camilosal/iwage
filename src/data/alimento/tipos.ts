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

export interface Receta {
  id: string;
  titulo: string;
  subtitulo?: string;
  puerta: string;
  puertaLabel?: string;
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
