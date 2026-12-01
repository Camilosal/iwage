# Línea base QA: identificación y deduplicación de eventos transaccionales

**Fecha:** 19 de noviembre de 2026 (UTC)  
**Alcance:** eventos de orden/reserva que se disparan después de una respuesta exitosa de su API.

## Implementación

- Los eventos de creación de orden, inicio de checkout y creación de reserva incluyen `transaction_id` con el `codigo` retornado por la API.
- `registrarEventoIwage` deduplica por combinación de nombre de evento e ID transaccional en `sessionStorage`; limita la lista a 200 IDs y usa un conjunto en memoria si el almacenamiento está bloqueado.
- Los eventos sin `transaction_id` (por ejemplo, clics de navegación) siguen registrándose en cada interacción.
- La función no marca ni persiste el evento cuando no hay un canal de analítica disponible.

## Verificación

Comando: `node --test --test-reporter=spec tests/attribution-conversion-dedupe.test.mjs tests/attribution-brand.test.mjs`  
Resultado: pasó.

Las pruebas usaron `dataLayer`, Swetrix y `sessionStorage` simulados. Verificaron el mismo evento/ID una sola vez en ambos canales, la conservación de transacciones diferentes, eventos repetibles sin ID, el fallback de almacenamiento y que las llamadas de orden/reserva propaguen el código de la API. No contactaron servicios externos.

## Alcance pendiente

Esta capa evita repeticiones del mismo evento e ID en la sesión actual. No registra una compra pagada: las pantallas y APIs actuales notifican la creación de orden/reserva o el inicio de checkout; el pago y su confirmación externa siguen pendientes. Google Analytics deduplica compras cuando reciben un evento `purchase` con un `transaction_id` único; los eventos personalizados actuales no constituyen ese evento ni prueban la deduplicación en GA4. Véanse la [guía oficial de transaction IDs](https://support.google.com/analytics/answer/12313109?hl=en) y la [referencia del evento `purchase`](https://developers.google.com/analytics/devguides/collection/ga4/reference/events).

No se publicó ni activó medición GA4/Ads.
