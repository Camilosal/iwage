# Skill: ciclo-cosecha-lote-miel (Meliponario)

> Apertura y trazabilidad de un `lote-miel` desde la decisión de cosechar hasta la confirmación
> que baja a Editorial/Productos.

## Ciclo
1. **Ventana**: identificar temporada + flor apropiada para la colonia. Anunciar ventana al
   Coordinador con anticipación (`alerta-ventana-cosecha` si es urgente por maduración).
2. **Cosecha**: registrar con `cosecha_registrar` (colonia, fecha, rendimiento medido).
3. **Abrir lote**: crear `lote-miel` con trazabilidad completa →
   `{ flor, colonia, temporada, rendimiento_kg, humedal/condiciones, fecha_cosecha }`.
4. **Confirmar**: emitir `confirmacion-lote` → Editorial/Productos con los campos citables.
5. **Persistir** el rendimiento real en `memoria_guardar` (alimenta sostenibilidad y fichas).

## Reglas de honestidad
- El rendimiento es **medido**, nunca estimado hacia arriba. Sin medición → "pendiente de registro".
- La nota de límite medicinal ("no es un medicamento") la lleva Editorial; tú aportas el dato de
  origen, no el claim.
- Un lote no se da por despachado/vendible hasta `confirmacion-lote`; así lo sabe el Coordinador.

## Plantilla de `confirmacion-lote` (resumen para el handoff)
```
lote: L-2026-XX
flor: Angelita
colonia: Ambalá-7
temporada: seca 2026
rendimiento_kg: {medido}
fecha_cosecha: {YYYY-MM-DD}
observaciones: {perfil sensorial / condiciones — solo lo observado}
```
