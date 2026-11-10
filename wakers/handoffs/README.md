# handoffs/ — Entregables entre Wakers

Directorio de handoffs (entregables estructurados) por Waker emisor.

```
handoffs/
├── README.md            ← este archivo
├── protocolo.md         ← formato, estados, reglas
├── flujos.md            ← mapa de quién entrega qué a quién
├── plantilla.json       ← plantilla de un handoff
├── coordinador/         ← handoffs emitidos por Coordinador (H-coordinador-*.json)
├── meliponario/
├── editorial/
├── sostenibilidad/
└── completados/         ← handoffs cerrados
```

Operación vía tools MCP `handoff_crear` / `handoff_actualizar` / `handoff_consultar` /
`handoff_listar_propios`. El Coordinador monitorea pendientes >24h y escala.
