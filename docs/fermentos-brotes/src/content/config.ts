import { defineCollection, z } from 'astro:content';

const recetas = defineCollection({
  type: 'data',
  schema: z.object({
    id: z.string(),
    titulo: z.string(),
    subtitulo: z.string().optional(),
    puerta: z.string(),
    puertaLabel: z.string().optional(),
    sub: z.string().optional(),
    evidencia: z.string().optional(),
    dificultad: z.string().optional(),
    tiempoActivo: z.string().optional(),
    tiempoTotal: z.string().optional(),
    tempIdeal: z.string().optional(),
    basePesoG: z.number().optional(),
    baseUnidad: z.string().optional(),
    salPct: z.number().optional(),
    usaSalmuera: z.boolean().optional(),
    objetivos: z.array(z.string()).optional(),
    perfilSabor: z.any().optional(),
    transformacion: z.any().optional(),
    inocuidad: z.any().optional(),
    ingredientes: z.array(z.any()).optional(),
    tecnicas: z.array(z.string()).optional(),
    herramientas: z.array(z.string()).optional(),
    tips: z.array(z.string()).optional(),
    pasos: z.array(z.any()).optional(),
    cuidar: z.array(z.any()).optional(),
    conocer: z.any().optional(),
    sources: z.array(z.string()).optional(),
  }).passthrough(),
});

const genericDictEntry = defineCollection({
  type: 'data',
  schema: z.record(z.any()),
});

export const collections = {
  recetas,
  ingredientes: genericDictEntry,
  herramientas: genericDictEntry,
  tecnicas: genericDictEntry,
  tips: genericDictEntry,
  guias: genericDictEntry,
  fuentes: genericDictEntry,
};
