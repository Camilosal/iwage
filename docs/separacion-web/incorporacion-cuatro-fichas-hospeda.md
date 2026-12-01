# Incorporación de cuatro alojamientos de Hospeda

Camilo separó el lanzamiento web de la incorporación comercial de estos alojamientos el 24 de noviembre de 2026. Las páginas se presentan como fichas en incorporación. Los precios, capacidades, datos de campo y botones de reserva quedan fuera de esas páginas hasta la validación.

| Ficha | Estado comercial | Información que debe entregar el aliado |
| --- | --- | --- |
| Casa Bioclimática en Guamo | En incorporación | RNT aplicable y vigencia, tarifa, capacidad y evidencia de cobertura |
| Finca El Carmen | En incorporación | RNT aplicable y vigencia, tarifa, capacidad y evidencia de cobertura |
| Villa Serena | En incorporación | RNT aplicable y vigencia, tarifa, capacidad y evidencia de cobertura |
| Glamping Eco Retiro Ambalá | En incorporación | RNT aplicable y vigencia, tarifa, capacidad y evidencia de cobertura |

Iwagé acompaña al aliado en la carga. Operaciones revisa el RNT, contrasta la tarifa y capacidad con el acuerdo comercial y conserva el soporte de la póliza. Una póliza marco o un certificado debe identificar al prestador y predio asegurados y cubrir el periodo completo desde la entrada hasta la salida. Una extensión requiere nueva comprobación.

La incorporación conserva los expedientes en el CMS. Solo después de validar los datos comerciales, la evidencia de aptitudes y señales y la cobertura podrá aprobarse la publicación de la oferta y sincronizar su recurso a Reservas. Hasta entonces las cuatro rutas quedan fuera del sitemap y sin flujo de pago. [Procedimiento de cobertura](procedimientos-naturaleza-y-poliza-hospeda.md#hospeda-y-póliza-por-periodo-de-servicio)

## Relectura histórica tras el cambio inicial

Strapi confirmó el cambio de los cuatro expedientes a pausados y pendientes de revisión, con `es_demo=false` y `publicado=false`. La API pública del CMS devolvió cero alojamientos y la consulta de recursos activos de Reservas devolvió cero registros de Hospeda. La comprobación impide que estas fichas acepten transacciones mientras el aliado completa sus datos. Las páginas de incorporación se verifican sobre el artefacto de salida.

## Estado operativo temporal · 29 de noviembre de 2026

La fase de prueba quedó autorizada para operar con los datos de trabajo actuales como una oferta normal: las cuatro fichas están activas y publicadas, sin sello DEMO. Casa Bioclimática y Glamping EcoRetiro permiten elegir fechas, comprobar disponibilidad y llegar al checkout de Wompi Sandbox. Finca El Carmen y Villa Serena conservan sus tarifas mensuales y generan consultas de gestión, no reservas por noche. El detalle de tarifas, capacidades, inclusiones, exclusiones, horarios y cancelación quedó cargado en Strapi.

La cobertura para huéspedes se limita a los días efectivos del servicio, desde entrada hasta salida. No se cargaron números de RNT ni pólizas porque esos valores no estaban en las fichas; no son un gate para la prueba temporal y se reemplazarán cuando se actualicen los datos definitivos de los aliados. La secuencia de prueba de reserva y pedido se completó en producción y sus registros temporales se eliminaron. El checkout se probó hasta generar el enlace Sandbox, sin ejecutar un cobro.
