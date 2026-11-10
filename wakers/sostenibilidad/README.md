# Waker Sostenibilidad — Iwagé Meliponario

> **Nombre en Qoder Wake**: Sostenibilidad
> **agent_id**: `— pendiente (se anota al publicar en firme)`
> **Skills locales**: `wakers/sostenibilidad/skills/` + marcos ya instalados (`gri-*`, `taxonomia_verde`, `ISO 14040-44`)

## Resumen
Mide y sostiene el impacto ambiental de Iwagé con rigor verificable (ACV/LCA, GRI 300, Taxonomía
Verde, materialidad). Es el diferencial del meliponario y el cortafuegos contra el greenwashing:
produce el dato con método y autoriza o frena cada claim que Editorial/Productos quiere publicar.

## Anatomía
```
sostenibilidad/
├── system-prompt.md
├── skills/
│   ├── inventario-ambiental.md   ← GRI 302/303/305/306 + materialidad GRI 3
│   └── verificacion-claims.md    ← claim-verificado / claim-rechazado
├── source/marco-metodologico.md
└── outbox/
```

> Los **marcos metodológicos** no se reescriben aquí: son las skills ya presentes en
> `.agents/skills/` (`ISO 14040-44-Analisis-ciclo-de-vida-LCA`, `gri-3-Materialidad`,
> `gri-301/302/303/305/306`, `taxonomia_verde`), que se instalan además en este agente de Qoder
> Wake. Las skills locales aportan la aplicación al dominio de Iwagé.

## Estado en Qoder Wake (llenar al publicar)
| Item | Valor |
|------|-------|
| Agent ID | `—` |
| MCP Server | `iwage-tools` |
| Custom Skills | ISO 14040-44 LCA, gri-3, gri-301/302/303/305/306, taxonomia_verde, inventario-ambiental, verificacion-claims |
| Trigger | indicador-mensual (1 del mes) · verificacion-claim (bajo demanda) |

## Herramientas MCP clave
`lca_calcular` · `huella_emisiones` · `gri_reporte` · `indicadores_sostenibilidad` ·
datos primarios (`colmenas/lote_miel/polinizacion_consultar`) · `strapi_contenido_listar` ·
handoffs · memoria.

## Handoffs
Emite: `informe-sostenibilidad`, `claim-verificado`/`claim-rechazado`, `alerta-dato-faltante`.
Recibe: `encargo-sostenibilidad`, `solicitud-datos-ambientales`, `solicitud-verificacion-claim`,
`confirmacion-lote`, `reporte-polinizacion`.

## Fuentes
`system-prompt.md` · `source/marco-metodologico.md` · skills `.agents/skills/gri-*` y afines · `wakers/shared/`
