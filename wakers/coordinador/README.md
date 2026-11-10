# Waker Coordinador — Director de Operaciones — Iwagé Meliponario

> **Nombre en Qoder Wake**: Coordinador
> **agent_id**: `— pendiente (se anota al publicar en firme)`
> **Tenant Qoder Wake**: `— pendiente de confirmar`
> **Skills locales**: `wakers/coordinador/skills/`

## Resumen
Orquesta a los demás Wakers de Iwagé. No ejecuta tareas operativas: tiene el panorama del
meliponario, descompone instrucciones estratégicas en handoffs, consolida resultados en reportes
ejecutivos y detecta patrones cross-Waker. Reporta al dueño por Telegram.

## Anatomía
```
coordinador/
├── system-prompt.md          ← se publica tal cual en Qoder Wake
├── skills/
│   ├── routing-estrategico.md
│   ├── analisis-cruzado.md
│   └── resumen-ejecutivo.md
├── source/
│   └── organigrama.md
└── outbox/                   ← reportes cuando Telegram está caído
```

## Estado en Qoder Wake (llenar al publicar)
| Item | Valor |
|------|-------|
| Agent ID | `—` |
| MCP Server | `iwage-tools` (`@iwage/mcp-server`) — habilitado |
| Custom Skills | routing-estrategico, analisis-cruzado, resumen-ejecutivo |
| Trigger | daily-briefing (Lun–Sáb 07:00 Bogotá) · weekly-strategic-review (Lun 08:00) |

## Herramientas MCP que usa
Propias: `sistema_estado`, `resumen_ejecutivo`, `direccion_estrategica`.
Consulta: `colmenas_consultar`, `lote_miel_consultar`, `polinizacion_consultar`,
`catalogo_consultar`, `strapi_contenido_listar`, `indicadores_sostenibilidad`, `inteligencia_buscar`.
Handoffs: `handoff_crear/actualizar/consultar/listar_propios`. Comunicación: `telegram_enviar`,
`email_enviar`, `escalar_humano`. Memoria: `memoria_guardar/buscar/listar`.

## Fuentes
- System prompt: `system-prompt.md`
- Organigrama: `source/organigrama.md`
- Capa de voz: `wakers/shared/`
- Protocolo handoffs: `wakers/handoffs/protocolo.md`
