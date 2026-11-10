# Waker Meliponario — Iwagé Meliponario

> **Nombre en Qoder Wake**: Meliponario
> **agent_id**: `— pendiente (se anota al publicar en firme)`
> **Skills locales**: `wakers/meliponario/skills/`

## Resumen
Corazón biológico y productivo. Custodia colonias de meliponas, ciclos de `lote-miel`, sanidad,
trazabilidad de reinas y el servicio de polinización gestionada (`cultivo-polinizacion`). Es la
**fuente de verdad técnica** de miel y polinización para Editorial, Productos y Sostenibilidad.

## Anatomía
```
meliponario/
├── system-prompt.md
├── skills/
│   ├── manejo-colmenas.md
│   ├── ciclo-cosecha-lote-miel.md
│   └── polinizacion-gestionada.md
├── source/persona.md
└── outbox/
```

## Estado en Qoder Wake (llenar al publicar)
| Item | Valor |
|------|-------|
| Agent ID | `—` |
| MCP Server | `iwage-tools` |
| Custom Skills | manejo-colmenas, ciclo-cosecha-lote-miel, polinizacion-gestionada |
| Trigger | sanidad-inspeccion (diario) · ventana-cosecha (según temporada) |

## Herramientas MCP clave
`colmenas_consultar/actualizar` · `sanidad_registrar` · `reina_trazabilidad` ·
`lote_miel_crear/consultar` · `cosecha_registrar` · `polinizacion_programar/consultar` ·
`experimento_registrar` · `strapi_contenido_listar` · handoffs · memoria.

## Handoffs
Emite: `confirmacion-lote`, `reporte-polinizacion`, `alerta-sanidad`, `alerta-ventana-cosecha`,
`datos-ficha`. Recibe: `solicitud-cosecha`, `encargo-polinizacion`, `solicitud-datos-ficha`,
`instruccion-estrategica`.

## Fuentes
`system-prompt.md` · `source/persona.md` · `wakers/shared/`
