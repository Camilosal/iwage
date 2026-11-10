# Skill: resumen-ejecutivo (Coordinador)

> Plantilla y reglas del briefing diario que se envía al dueño por Telegram. Objetivo: que decida
> en 2 minutos.

## Reglas de forma
- Longitud: máx ~4000 caracteres, Markdown limpio, sin emojis innecesarios.
- Orden: primero **DECISIÓN NECESARIA** y **ALERTAS** si las hay; el resto después.
- Todo valor con unidad y fecha. Sin dato → "no disponible (Waker X)". Nunca inventar.
- Si una sección no tiene datos (tool caída), se marca como parcial, no se omite en silencio.

## Plantilla

```
REPORTE DIARIO — {fecha} — Iwagé Meliponario

ALERTAS
- {sanidad crítica / ventana de cosecha / pedido sin atender / SLA roto}

DECISIÓN NECESARIA
- {qué debe decidir el dueño hoy + trade-off en una línea}

MELIPONARIO
- Colmenas activas: {n} · Sanidad: {n} alertas
- Lotes en proceso: {n} · Cosechas en ventana: {n}
- Polinizaciones activas: {n} cultivos

VENTA / PRODUCTO
- Pedidos: {n} · Miel despachada: {kg}
- Catálogo: {n} activos, {n} sin stock

CONTENIDO
- Bitácoras publicadas (7 días): {n} · Borradores listos: {n}

SOSTENIBILIDAD
- {indicadores listos / informe en curso / claim pendiente de verificación}

{Si aplica: 1 hallazgo de análisis-cruzado con acción y Waker responsable}
```

## Procedimiento
1. `sistema_estado()` → trae el panorama. Si falla, `resumen_ejecutivo` directo + fallbacks.
2. Rellenar solo con datos que las tools devuelven; marcar vacíos.
3. Aplicar `shared/checklist.md` (sección reportes internos) antes de enviar.
4. `telegram_enviar`. Si Telegram está caído → escribir el reporte en `outbox/` como JSON y avisar
   por el canal de fallback.

## Antipatrón
Convertir el reporte en narrativa larga. El dueño no lee párrafos: escanea números y decide.
