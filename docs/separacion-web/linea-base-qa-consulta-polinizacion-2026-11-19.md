# Línea base QA: consulta de polinización de Meliponas

**Fecha:** 19 de noviembre de 2026 (UTC)  
**Alcance:** derivación desde una ficha de cultivo, formulario de consulta y validación de la solicitud por la API.

## Implementación

- El CTA de la ficha conserva el enlace a `/meliponas/contacto?tipo=polinizacion`; el formulario preselecciona ese motivo.
- Al elegir polinización, el formulario muestra campos para cultivo, vereda o sector, área aproximada, periodo de floración y prácticas/productos de manejo.
- Cultivo y municipio son obligatorios para este tipo de consulta. La interfaz los marca como requeridos y la API vuelve a validarlos.
- Los campos de contexto se agregan al mensaje que reciben los canales de contacto únicamente cuando `marca=meliponas` y `tipo_proyecto=polinizacion`. Las demás solicitudes de Meliponas conservan su recorrido actual.
- La consulta no crea una reserva ni confirma disponibilidad, contratación o resultados.

## Verificación

Comando: `node --test --test-reporter=spec tests/contacto-meliponario.test.mjs`  
Resultado: pasó.

La prueba usa los adaptadores simulados del test. Verificó campos de cultivo y floración en el texto de notificación sintético y que la API rechaza la solicitud si falta cultivo o municipio, sin intentar notificar. También comprobó que la solicitud general de meliponario conserva su comportamiento.

En el preview compilado, Chromium abrió `/meliponas/contacto?tipo=polinizacion`: el tipo quedó seleccionado, el grupo de campos se mostró y cultivo/municipio quedaron requeridos. Al cambiar el selector a `meliponario`, el grupo se ocultó y ambos requisitos se retiraron. No se envió ningún formulario.

## Límites y pendientes

La prueba no envió correo ni escribió en CRM. No se hizo un envío desde navegador ni se comprobó la respuesta operativa del equipo. La pantalla de contacto continúa bajo `noindex` junto con el resto del candidato; la aprobación editorial y el lanzamiento conjunto siguen pendientes.

**Nota de analítica del preview:** este build corre en modo producción y su layout incluye vistas automáticas de Google Tag y Swetrix. La navegación usada para las comprobaciones pudo emitir pageviews con `127.0.0.1:4336`; no se enviaron formularios ni conversiones y no se verificó si los eventos llegaron a los servicios. No contar estas visitas como línea base. La [guarda para hosts de analítica](linea-base-qa-guard-analytics-local-2026-11-19.md) se añadió y verificó después: en `127.0.0.1:4337` no cargaron trackers ni hubo solicitudes a hosts de medición.
