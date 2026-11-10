# Mapa de flujos de handoffs — Tanda 1 (Iwagé)

> Qué Waker le entrega qué a quién. Base del routing del Coordinador.

## Diagrama

```
                         dueño (Telegram)
                              ▲   │
                    reporte   │   │ instruccion
                              │   ▼
                        ┌─────────────┐
          solicitud-→   │ COORDINADOR │  ←─ reporte-avance
          datos-ficha   │  (hub/routing)│
                        └──┬───┬───┬───┘
        instruccion-estrat.│   │   │ encargo-sostenibilidad
              ┌────────────┘   │   └───────────────┐
              ▼                ▼                    ▼
      ┌──────────────┐  ┌────────────┐     ┌───────────────┐
      │ MELIPONARIO  │  │ EDITORIAL  │     │ SOSTENIBILIDAD│
      └──────┬───────┘  └─────┬──────┘     └───────┬───────┘
             │                │                     │
  confirmacion-lote ────────▶ │                     │
             │                │ solicitud-datos-ficha│
             │◀───────────────│                     │
             │                │ solicitud-verificacion-claim
             │                │────────────────────▶│
             │                │                     │
             │  reporte-polinizacion / estado-cosecha│
             │───────────────▶│ (Coordinador)        │
             │                │                     │
   solicitud-datos-ambientales ◀────────────────────│
   (Meliponario responde)  ────────────────────────▶│
```

## Flujos clave

| # | Cadena | Handoffs |
|---|---|---|
| 1 | **Ficha de producto** | Meliponario `confirmacion-lote` → Coordinador/Editorial `brief-editorial` → Editorial `solicitud-datos-ficha`→Meliponario (si falta dato) → Editorial publica → `borrador-publicado` → Coordinador |
| 2 | **Claim en contenido** | Editorial `solicitud-verificacion-claim` → Sostenibilidad `claim-verificado`/`claim-rechazado` → Editorial publica (solo si verificado) |
| 3 | **Informe de sostenibilidad** | Sostenibilidad `solicitud-datos-ambientales` → Meliponario aporta datos → Sostenibilidad `informe-sostenibilidad` → Coordinador |
| 4 | **Alerta de campo** | Meliponario `alerta-sanidad`/`alerta-ventana-cosecha` → Coordinador → decide/notifica al dueño |
| 5 | **Instrucción estratégica** | Dueño → Coordinador `direccion_estrategica` → `instruccion-estrategica` a varios → `reporte-avance` de vuelta → `resumen_ejecutivo` al dueño |

## Dependencias de datos (evitar publicar sin fuente)
- Editorial nunca publica cifra de rendimiento sin `confirmacion-lote` de Meliponario.
- Editorial nunca publica claim ambiental sin `claim-verificado` de Sostenibilidad.
- Sostenibilidad no calcula sin `solicitud-datos-ambientales` respondida por Meliponario.
