# Comparación del crawl público y el candidato local

**Fecha:** 19 de noviembre de 2026
**Fuentes:** [crawl público completo](linea-base-html-publico-completo-2026-11-19.csv) y [preview candidato revalidado el 19 nov.](linea-base-preview-candidato-local-2026-11-19.csv).

Se unieron las filas por URL solicitada. Los dos archivos actuales contienen exactamente las mismas 262 URLs, sin faltantes ni extras. El candidato se recompiló después de los cambios de producción bajo pedido y se rastreó por HTTP local con el host forwarded de cada marca. En todas las filas coinciden los controles estructurales guardados: HTTP final `200`, canonical propio, `noindex, follow`, descripción presente, exactamente un H1, mismo número de bloques JSON-LD sin errores de parseo y `og:image` del host correspondiente.

| Control comparable | URLs que pasan en producción | URLs que pasan en el candidato | Diferencias registradas |
| --- | ---: | ---: | ---: |
| HTTP final 200 | 262/262 | 262/262 | 0 |
| Canonical del host | 262/262 | 262/262 | 0 |
| `noindex, follow` | 262/262 | 262/262 | 0 |
| Descripción presente | 262/262 | 262/262 | 0 |
| Exactamente un H1 | 262/262 | 262/262 | 0 |
| JSON-LD parseable y mismo conteo | 262/262 | 262/262 | 0 |
| `og:image` del host | 262/262 | 262/262 | 0 |

Las raíces de las seis marcas se solicitaron en la ruta interna `/{marca}/` del preview, equivalente a la reescritura del túnel; el destino público y los canonical conservan `/`. Para `https://granja.iwage.co/granja/documentacion/definicion-y-viabilidad-del-sistema`, el CSV público registra como URL final `/granja/`; el preview candidato registró un 301 con `Location` `/granja/#organismo`, respuesta final `200` y el ancla `id="organismo"` en el HTML. El crawl público no guarda la cabecera `Location` ni fragmentos. La comprobación posterior en Cloudflare Browser Rendering confirma en producción `Location: /granja/#organismo`, respuesta final `200`, ancla presente y sección visible en el navegador. Véase la [evidencia de redirección pública](linea-base-redirect-granja-publico-2026-11-19.md).

La revalidación confirma también `robots.txt`, `sitemap.xml` y `llms.txt` en 21/21 recursos del candidato. Esta comparación no demuestra equivalencia completa del contenido ni que el candidato esté desplegado. Los CSV no comparan bytes ni texto completo; además, la huella del bundle público difiere de la del build local. La salida coordinada debe volver a pasar su propio rastreo y comprobación de bundle antes de retirar `noindex` o publicar/indexar las marcas.
