# Waker Editorial — Iwagé Meliponario

> **Nombre en Qoder Wake**: Editorial
> **agent_id**: `— pendiente (se anota al publicar en firme)`
> **Skills locales**: `wakers/editorial/skills/` + la skill base **`iwage-editorial`**

## Resumen
La voz de Iwagé. Produce y publica `bitacora`, fichas de producto, casos de proyecto, redes,
newsletter y guiones con el Manual de Estilo v1.0. Investiga antes de escribir, pide el dato al
Waker fuente y nunca publica un claim sin verificación.

## Anatomía
```
editorial/
├── system-prompt.md
├── skills/
│   ├── publicar-strapi.md      ← operación de publicación (anti-bloqueo)
│   └── contenido-redes.md      ← adaptación a Instagram/Reels/newsletter
├── source/                     ← referencias (enlazan a la skill iwage-editorial)
└── outbox/
```

> La **habilidad de redacción** no se duplica aquí: es la skill `iwage-editorial`
> (`.agents/skills/iwage-editorial/`), que se instala además en este agente de Qoder Wake.
> Las skills locales aportan la operación (Strapi, redes).

## Estado en Qoder Wake (llenar al publicar)
| Item | Valor |
|------|-------|
| Agent ID | `—` |
| MCP Server | `iwage-tools` |
| Custom Skills | iwage-editorial, publicar-strapi, contenido-redes |
| Trigger | plan-semanal (Lun) · bitacora (según calendario editorial) |

## Herramientas MCP clave
`strapi_contenido_listar/crear/actualizar` · `inteligencia_buscar` · `imagen_generar` ·
`seo_validar` · handoffs · memoria.

## Handoffs
Emite: `borrador-listo/publicado`, `feedback-mercado`, `auditoria-contenido`,
`brief-cambio-oferta`, `solicitud-datos-ficha`, `solicitud-verificacion-claim`.
Recibe: `brief-editorial`, `solicitud-contenido`, `instruccion-seo`, `confirmacion-lote`,
`datos-ficha`, `claim-verificado`.

## Fuentes
`system-prompt.md` · `.agents/skills/iwage-editorial/` · `wakers/shared/`
