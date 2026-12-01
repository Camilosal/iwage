# E2E representativo de separación de marcas en staging

**Fecha:** 18 de noviembre de 2026 (UTC)  
**Entorno:** frontend aislado `iwage_app_stage`, imagen `sha256:b2af4b0276020f26315f462b49df05d95b77fe3517401e60ba8b82ebfd9c9850`; Strapi y Redis reportaron `ok`.  
**Navegador:** Chromium ARM64 en modo headless. El banco de prueba resolvió las solicitudes HTTPS de las marcas hacia el frontend local de staging y reprodujo el prefijo de ruta configurado para cada unidad. Los servicios de terceros se bloquearon. El interceptor abortaría cualquier método distinto de GET o HEAD; el recorrido final no produjo solicitudes de escritura.

## Portadas por host

| Sitio | Ruta probada en el origen | HTTP | H1 | Canonical | Robots |
|---|---|---:|---:|---|---|
| Portal matriz | `/` | 200 | 1 | `https://iwage.co/` | `noindex, follow` |
| Café | `/cafe/` | 200 | 1 | `https://cafe.iwage.co/` | `noindex, follow` |
| Granja | `/granja/` | 200 | 1 | `https://granja.iwage.co/` | `noindex, follow` |
| Meliponas | `/meliponas/` | 200 | 1 | `https://meliponas.iwage.co/` | `noindex, follow` |
| Hospeda | `/hospeda/` | 200 | 1 | `https://hospeda.iwage.co/` | `noindex, follow` |
| Naturaleza | `/naturaleza/` | 200 | 1 | `https://naturaleza.iwage.co/` | `noindex, follow` |
| Tierras | `/tierras/` | 200 | 1 | `https://tierras.iwage.co/` | `noindex, follow` |

Las siete portadas respondieron `200`; cada una mostró un H1, canonical de su propio host y `noindex, follow`.

## Handoff Café → Hospeda

Se abrió `/cafe/nosotros` con `utm_source=staging_qa` y `utm_campaign=brand_split`, se desplegó el menú del ecosistema y se navegó al enlace de Hospeda. El destino conservó la campaña y la página de entrada; añadió `marca_referente=cafe` y `dominio_referente=cafe.iwage.co`. En el contexto de Hospeda, `ultimo_origen` quedó en `cafe` y la primera atribución `origen=publicidad` se mantuvo.

Se colocó una marca de control en `localStorage` de Café. No apareció en Hospeda, lo que confirma el aislamiento de almacenamiento entre hosts.

En `/hospeda/contacto`, el puente agregó los campos de atribución permitidos al evento de envío simulado, además del campo `marca=hospeda` propio del formulario. No agregó nombre, correo, teléfono ni mensaje. El evento se detuvo durante la captura antes de que se ejecutara el manejador comercial de la página.

## Vistas móvil y escritorio

Se verificaron los seis formularios de contacto en dos tamaños: **390 × 844 px** y **1440 × 900 px**. Los **12/12** casos respondieron `200`, mostraron el formulario y un H1, conservaron canonical de su host y mantuvieron `noindex, follow`. Los datos por URL y viewport están en [la matriz de contacto responsivo](linea-base-contactos-responsivo-staging-2026-11-18.csv).

No se hizo un envío real ni se llamaron las APIs comerciales. Quedan pendientes los recorridos completos de carrito, disponibilidad, reserva, pago, confirmación y deduplicación de conversiones por marca. Mantener `noindex` hasta obtener las aprobaciones editoriales y cerrar esos recorridos.
