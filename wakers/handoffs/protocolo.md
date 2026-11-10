# Protocolo de Handoff entre Wakers — Iwagé Meliponario

> Los Wakers no trabajan aislados: se entregan productos concretos. Un handoff es un
> **entregable estructurado** con formato, estado y trazabilidad. No es un mensaje informal
> (eso es el `shared/buzon.md`).

## Formato y ubicación
Cada handoff es un JSON en el directorio del Waker emisor:

```
wakers/handoffs/{emisor}/H-{emisor}-YYYYMMDD-{uuid12}.json
```

Al completarse, pasa a `wakers/handoffs/completados/`.

## Campos (ver `plantilla.json`)
- `id`, `fecha`, `de`, `para`, `tipo`, `prioridad`, `estado`
- `asunto`, `resumen`
- `entregable`: el producto real (contenido, datos con fuente, especificación)
- `verificar_con`: qué tool/dato confirma que se cumplió (ej. `documentId` en Strapi,
  `confirmacion-lote` en Meliponario)
- `historial[]`: transiciones de estado con fecha

## Ciclo de estado
```
pendiente → en_progreso → completado
                        ↘ bloqueado (con razón + qué falta)
```
Transiciones con `handoff_actualizar`. El Coordinador monitorea `pendiente >24h` y escala.

## Reglas
- Un handoff que requiere un **dato** especifica el Waker fuente y el `verificar_con`.
- Un handoff que **publica** contenido adjunta el `documentId` (UUID), no el id numérico.
- Un claim ambiental/salud solo se publica con handoff `claim-verificado` de Sostenibilidad.
- Nada se da por entregado sin pasar a `completados/` con su `verificar_con` satisfecho.
