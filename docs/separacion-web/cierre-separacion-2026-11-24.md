# Cierre de la separación de Iwagé

Camilo aprobó las reglas de Naturaleza, la oferta personalizada de Meliponas por consulta y la incorporación de los cuatro alojamientos de Hospeda al margen de la publicación web.

- Naturaleza muestra las condiciones de cancelación en la ayuda y en el selector antes de reservar. Impacto explica el aporte del 2% con la base aprobada. La comprobación con datos sintéticos cubrió el límite de 48 horas y el ejemplo de COP 5.000. El movimiento de fondos se ejecuta cuando exista un caso real.
- Hospeda retiró la marca DEMO y pausó los cuatro expedientes del CMS. Se releyeron la oferta pública y la API de Reservas, ambas con cero alojamientos. El candidato muestra la incorporación en las cuatro rutas y reserva la apertura comercial para cuando el aliado entregue los datos. [Informe de incorporación](incorporacion-cuatro-fichas-hospeda.md)
- Meliponas incorporó características, ventajas que pueden evaluarse y recomendaciones para café, aguacate, mora, cítricos, tomate y fresa, con fuentes técnicas. El enlace de cada ficha prellena el cultivo en la consulta. Tarifas y condiciones se determinan en la propuesta.
- Se verificaron seis suites focalizadas de Iwagé y once pruebas de Wompi. Wompi Sandbox devolvió `APPROVED` para una transacción sintética independiente de pedidos, sin cargos reales. El servicio activo usa llaves de Sandbox. Esta prueba no equivale a verificar un cobro real asociado a un pedido de producción.
- La consulta pública de Reservas confirmó el retiro de cuatro recursos de prueba de Tierras. Conservan su historial. Tres recursos preexistentes siguen sin URL pública: visita guiada a finca cafetera, taller de apicultura sostenible y paquete de ecoturismo completo. Identificar sus fichas comerciales antes de asignarles una URL.
- Windsor.ai confirmó que tiene acceso de lectura a la propiedad `sc-domain:iwage.co`. El conector no ofrece acciones para enviar sitemaps ni configurar GA4.

## Publicación verificada

Se publicó la imagen `iwage-cierre:20261124`, identificada por `sha256:835eec3bc3a2301294071e06ca75cd68b5709346958f998e8a034cfe6423b839`. El contenedor reportó estado sano. Se guardó la imagen anterior con la etiqueta `iwage-reversion:20261124`.

La revisión previa en contenedor, con caché independiente y solicitudes en serie, validó 230 páginas con canonical exacto y 28 documentos. También comprobó las cuatro fichas en incorporación, las seis fichas de cultivo, los textos de Naturaleza y los formularios de Meliponas y Tierras con un receptor aislado. [Evidencia por URL](validacion-salida-2026-11-24.csv)

La lectura por HTTPS después de publicar confirmó siete sitemaps exclusivos y 230 URLs. Cada portada principal tiene canonical propio y está abierta a indexación. Las cuatro fichas de Hospeda permanecen en incorporación y con `noindex`.

Camilo confirmó después de la publicación que el envío a Search Console y el registro en GA4 son tareas manuales fuera del objetivo. La presencia de etiquetas y la disponibilidad de los documentos se conservan como evidencia técnica de la publicación.

### Recursos antiguos de Reservas

Los tres registros sin URL correspondían a datos de ejemplo del script `app_reservas/scripts/seed-catalogo.mjs`. Ninguno tenía identificador de origen ni una ficha comercial confirmada. Se actualizó únicamente su estado a pausado y se invalidó la caché del catálogo. La relectura confirmó que ya no aparecen en la API pública. Se conservaron los registros y su historial.

| Marca | Recurso retirado |
| --- | --- |
| Café | Visita Guiada a Finca Cafetera |
| Meliponas | Taller de Apicultura Sostenible |
| Naturaleza | Paquete Ecoturismo Completo |

| Host | URLs anunciadas |
| --- | ---: |
| Iwagé matriz | 22 |
| Café | 12 |
| Granja | 62 |
| Meliponas | 88 |
| Naturaleza | 14 |
| Tierras | 19 |
| Hospeda | 13 |

Las seis portadas de marca sirven la etiqueta GA4. La portada independiente de la matriz no sirve esa etiqueta. Esto confirma la presencia del código, no la recepción de visitas o conversiones en GA4. Search Console conserva la propiedad de dominio conectada para lectura. El envío manual de los siete XML y la verificación de conversiones requieren acceso administrativo que el conector disponible no ofrece.

## Prueba final de pedidos y reservas

Se usó la imagen que está activa en Reservas y el código compilado del CMS actual. PostgreSQL y Redis se levantaron en una red efímera y separada de producción, sin SMTP ni notificaciones externas. El primer intento en staging permitió detectar que su CMS anterior no conocía el campo `pasarela`. La corrida válida se hizo con el esquema actual.

| Flujo | Resultado verificado |
| --- | --- |
| Pedido de Granja `ORD-P6RKVU3_` | Dos unidades, COP 28.000. La API creó la orden y entregó el checkout de Sandbox. Wompi aprobó la transacción. El webhook confirmó el pago y la orden. El rastreo devolvió `confirmada`. |
| Reserva de Naturaleza `RSV-10R-OS1J` | Dos personas, COP 30.000. Wompi aprobó la transacción. El webhook confirmó el pago y la reserva. La franja quedó con 2 de 3 cupos ocupados. La API rechazó solicitudes sin franja y una solicitud de dos personas cuando quedaba un cupo. |
| Integridad y repetición | En ambos casos, la aplicación rechazó la firma inválida con `401`, obtuvo la transacción desde Wompi y reconoció como idempotente el segundo envío válido. Se usaron eventos firmados de prueba dirigidos a la copia aislada. |

Se limpiaron dos pagos, dos reservas, una orden, un cliente y los recursos creados para la prueba. No se usaron datos de clientes ni dinero real. La comprobación acredita el flujo de punta a punta en Sandbox.

Con la prueba y el retiro de los tres recursos de ejemplo se cerraron los últimos puntos del alcance acordado. La relectura de producción confirmó de nuevo siete sitemaps y 230 URLs en sus respectivos dominios. Search Console y GA4 son tareas manuales de seguimiento fuera de esta entrega.

## Auditoría posterior y limpieza de staging · 25 de noviembre de 2026

Se verificaron por HTTPS los 28 documentos SEO y GEO de la matriz y las seis marcas. Las 230 URLs de los sitemaps devolvieron `200`, con canonical exacto, un H1, descripción, JSON-LD válido y sin `noindex`. También respondieron las cuatro fichas de Hospeda en incorporación con `noindex` y sin cobro, las seis guías de cultivo de Meliponas y las condiciones y el fondo de Naturaleza. [Detalle por URL](auditoria-produccion-2026-11-25.csv)

La API pública de Reservas respondió con 17 recursos de Café, 5 de Granja, 18 de Meliponas, 2 de Naturaleza, 1 de Tierras y 0 de Hospeda. Los tres recursos antiguos siguen retirados. Una consulta de disponibilidad a diez días devolvió 100 franjas para la aromática de hierbabuena de Café y 22 para Amanecer en el Bosque de Niebla. Se comprobó que el servicio activo utiliza Wompi Sandbox y tiene las tres variables de verificación. La auditoría fue de solo lectura en producción. Los pagos, las confirmaciones y la idempotencia se acreditan con la prueba aislada anterior.

Se detuvieron y retiraron los siete contenedores del proyecto `iwage-alojamientos-staging` y su red vacía. Se conservaron los cinco volúmenes de PostgreSQL, Redis y archivos adjuntos. Al finalizar no había contenedores ni procesos de esta prueba ni escuchas en los puertos de staging y QA verificados. Los demás entornos conservaron su estado.

La web y el catálogo de Reservas respondieron `200` en el origen después de la limpieza. Los dos CMS respondieron `204` en sus comprobaciones de salud. El contador histórico del CMS de Reservas es de 362 reinicios y se mantuvo igual durante la auditoría.
