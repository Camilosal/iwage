# E2E de checkout y derivación en preview local compilado

**Fecha:** 18 de noviembre de 2026 (UTC)

**Entorno:** `npm run build` completado; preview compilado en `127.0.0.1:4342`. Las URLs de las marcas se mapearon al frontend local con sus prefijos de ruta. El navegador bloqueó servicios externos y solo permitió un POST sintético interceptado en memoria.

**Navegador:** Chromium ARM64 headless.

**Datos:** producto y datos de contacto ficticios de QA (`example.invalid`); no corresponden a clientes ni registros comerciales.

## Derivación Café → Hospeda

Desde `cafe.iwage.co/cafe/nosotros` con `utm_source=qa` y `utm_campaign=brand_split` se navegó por el menú del ecosistema a Hospeda. El navegador verificó el host de destino y los campos de atribución:

- Se conservaron `utm_source` y `utm_campaign`.
- `marca_referente=cafe` y `dominio_referente=cafe.iwage.co` llegaron al destino.
- El estado de Hospeda registró `ultimo_origen=cafe`, conservó `origen=publicidad` y `marca_entrada=cafe`.
- El carrito de Café no apareció en el almacenamiento local de Hospeda.
- No hubo intentos de escritura ni llamadas externas comerciales.

## Checkout de carrito sintético

Se cargó un artículo ficticio de Café en `localStorage`, se abrió el carrito y se recorrió el formulario de pedido. Playwright interceptó `POST /api/ordenes` y devolvió una respuesta de prueba; la API de reservas no recibió la solicitud.

| Comprobación | Resultado |
|---|---|
| Portada de Café | HTTP 200 |
| Respuesta simulada de orden interceptada | Una vez; contiene el artículo ficticio de QA |
| URL de origen en la orden simulada | Conserva `utm_campaign=brand_split` |
| Confirmación de carrito | Visible |
| Carrito después de confirmar | Vacío |
| Carrito en el host de Hospeda | Vacío; almacenamiento aislado por origen |
| Escrituras no simuladas | Cero |
| Servicios externos | Bloqueados |

El recorrido verifica el estado de interfaz y la separación entre hosts. No prueba persistencia de una orden, disponibilidad comercial, pago con Bold, envío de correo, CRM ni confirmación real de reservas.

## Formularios de contacto y diagnóstico de encabezados

La repetición local de los seis formularios en 390×844 y 1440×900 dio **12/12** respuestas HTTP 200, formularios visibles, un H1 visible, canonical del host y `noindex, follow`; no produjo solicitudes de escritura. Esta repetición se hizo en el servidor local de desarrollo.

El servidor de desarrollo inserta tres H1 ocultos dentro de su barra de herramientas Astro. El conteo bruto de etiquetas en ese modo puede dar cuatro; el H1 de contenido permanece único y visible. El build preview no incluye esa barra. La lectura anterior de varias etiquetas H1 en modo desarrollo fue un artefacto de la herramienta y no una regresión de la página.

## Alcance pendiente

Esta evidencia no reemplaza E2E contra servicios de staging para cada flujo comercial. Siguen pendientes la validación de disponibilidad real, reservas, pagos, confirmaciones, correo/CRM y deduplicación de conversiones por marca. En Hospeda, los registros existentes consultados son DEMO y no se usaron para generar reservas.
