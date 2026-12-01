# Línea base E2E local: formularios de contacto por marca

**Fecha:** 18 de noviembre de 2026  
**Entorno:** build compilado de Astro en preview local, viewport 390 × 844 px.  
**Alcance:** recorrido del navegador desde la página de contacto hasta la confirmación de interfaz.

## Resultado

Las seis rutas respondieron `200`; cada página mostró un único formulario. Se completaron los campos requeridos visibles y se envió una consulta sintética por marca. En cada caso el navegador hizo un solo `POST /api/contacto`, el campo `marca` coincidió con la ruta y la interfaz presentó el mensaje de confirmación correspondiente.

| Marca | Opción recorrida | Resultado |
| --- | --- | --- |
| Café | Visita | Confirmación mostrada |
| Granja | Visita guiada | Confirmación mostrada |
| Meliponas | Meliponario | Confirmación mostrada |
| Hospeda | Consulta de gestión | Confirmación mostrada |
| Naturaleza | Reserva | Confirmación mostrada |
| Tierras | Comprar | Confirmación mostrada |

## Aislamiento de la prueba

- Los datos de nombre y teléfono fueron sintéticos; no se usaron datos de clientes.
- Playwright interceptó `POST /api/contacto` y devolvió una respuesta JSON sintética. No llamó a la API real.
- Se bloquearon las solicitudes a hosts externos y los demás métodos `POST`.
- No se generaron consultas en Strapi, correo, CRM, reservas ni analítica.
- No hubo errores JavaScript de página durante los recorridos.

## Límites

La prueba valida el formulario, el payload de marca y la respuesta visual simulada. No valida entrega de correo o CRM, persistencia, respuesta real de la API, ni ramas condicionales de formularios como prácticas, investigación o alianzas. Tampoco cubre disponibilidad, reserva o pago de extremo a extremo. La indexación permanece deshabilitada mientras continúan las aprobaciones editoriales y de SEO/GEO.

## Revalidación de metadatos de contacto

Después de diferenciar las descripciones de Hospeda y Naturaleza y retirar de las páginas de contacto las promesas de tiempos de respuesta sin una política aprobada en el proyecto, el build volvió a pasar. En el preview local, Granja, Hospeda y Naturaleza respondieron `200`, conservaron un H1 y `noindex, follow`, y sus descripciones fueron distintas. No quedaron promesas de respuesta por minutos u horas en esas tres páginas. La portada matriz también respondió `200`, mantuvo `noindex, follow` y no mostró “50+ propiedades”.

Véase la [revisión de claims operativos pendiente de aprobación](claims-operativos-prepublicacion-2026-11-18.md).


## Revalidación de variantes condicionales de Granja · 19 de noviembre

En el preview compilado, Chromium recorrió sin enviar el formulario las opciones `practicas`, `investigacion` y `alianza`. En las tres, el grupo correcto se hizo visible y quedó habilitado; los campos marcados como requeridos se volvieron obligatorios. Al cambiar a `visita`, todos los grupos condicionales volvieron a ocultarse y deshabilitarse. No se generaron POST, correos ni escrituras externas.

**Nota de analítica del preview:** este build corre en modo producción y su layout incluye vistas automáticas de Google Tag y Swetrix. La navegación usada para las comprobaciones pudo emitir pageviews con `127.0.0.1:4336`; no se enviaron formularios ni conversiones y no se verificó si los eventos llegaron a los servicios. No contar estas visitas como línea base. La [guarda para hosts de analítica](linea-base-qa-guard-analytics-local-2026-11-19.md) se añadió y verificó después: en `127.0.0.1:4337` no cargaron trackers ni hubo solicitudes a hosts de medición.
