# Verificación pública de la redirección documental de Granja

- **Fecha:** 19 de noviembre de 2026
- **Hora de respuesta de origen:** `08:38:01 GMT` (`Date`)
- **Entorno:** producción pública por HTTPS, consultada desde Cloudflare Browser Rendering
- **URL solicitada:** `https://granja.iwage.co/granja/documentacion/definicion-y-viabilidad-del-sistema`

## Resultado

- La respuesta original fue `301 Moved Permanently` con `Location: /granja/#organismo`.
- El navegador siguió la redirección y recibió `200` en `https://granja.iwage.co/granja/`.
- El HTML de destino contiene `id="organismo"`.
- La captura del navegador muestra el encabezado «Así se conectan los sistemas de la granja» y el inicio de la sección «El organismo» dentro del viewport.

La propiedad `finalUrl` de la respuesta HTTP aparece sin fragmento porque `#organismo` no forma parte de la solicitud al servidor. La cabecera `Location` conserva el fragmento, y el navegador presenta la sección correspondiente en la página final.

![Captura de Cloudflare Browser Rendering tras seguir la redirección](redirect-granja-ancla-publico-2026-11-19.jpg)

## Alcance

La comprobación es de lectura: no modificó Cloudflare, CMS, código ni estado de indexación. Cierra el pendiente de verificar la redirección pública y el ancla; no constituye aprobación editorial de la página ni autoriza retirar `noindex`.
