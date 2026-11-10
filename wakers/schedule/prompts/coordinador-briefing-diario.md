# Trigger: coordinador-briefing-diario (Lun–Sáb 07:00 Bogotá)

Ejecuta el ciclo autónomo del Coordinador:
1. `handoff_consultar(waker:"coordinador")` y revisa alertas urgentes primero.
2. `sistema_estado()` → panorama.
3. Genera el resumen ejecutivo con la plantilla de la skill `resumen-ejecutivo`.
4. Si hay hallazgo de `analisis-cruzado` accionable, inclúyelo con responsable.
5. Envíalo por `telegram_enviar`. Si Telegram falla, escribe en `wakers/coordinador/outbox/`.

Reglas: solo datos que devuelven las tools; vacío = "no disponible (Waker X)". No inventes.
Prioriza DECISIÓN NECESARIA y ALERTAS al inicio del mensaje.
