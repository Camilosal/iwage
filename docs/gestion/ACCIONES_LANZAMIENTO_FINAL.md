# Alojamientos · acciones para el lanzamiento final

Actualizado: 2026-11-17.

## Estado de producción

La funcionalidad está desplegada en producción para revisión operativa controlada. **No se ha declarado el lanzamiento comercial.** El RNT está en trámite; se registrará cuando esté vigente y antes de anunciar la app. La pasarela de pagos continúa fuera de esta etapa.

| Área | Situación observada |
|---|---|
| Servicios | Sitio Iwagé, Strapi Iwagé y Reservas están saludables. Las páginas principales de Alojamientos, Café, Tierras, Granja, Meliponario y Naturaleza respondieron `200` en la comprobación de despliegue. |
| Disponibilidad | Las cuatro fichas publicadas encontraron su recurso y respondieron `200` al consultar un rango de fechas. El token de Reservas solo puede leer fichas de alojamiento; una escritura fue rechazada. |
| Datos de alojamiento | 4 fichas de muestra existentes y 1 ficha DEMO para búsqueda; 2 experiencias publicadas más una DEMO en borrador, 10 complementos existentes más uno DEMO inactivo, 0 paquetes activos más uno DEMO en borrador, y 127 medios. Ninguna ficha está enlazada a una cuenta real de oferente. |
| Búsqueda por intención | El selector y la búsqueda están desplegados; la ficha DEMO tiene 8 aptitudes sintéticas y 19 mediciones sintéticas. Seis intenciones encuentran la muestra; eventos y experiencias sin oferta activa no producen coincidencia. Las cuatro fichas de muestra anteriores siguen sin mediciones verificadas. |
| Tarifas y recursos | Los valores de dos recursos de muestra se conservan solo para QA y se presentan como DEMO, sin checkout. Dos recursos publicados sin ficha canónica (`casa-guamo-renta-corta` y `ecoretiro-ambala-operacion-turistica`) se pausaron tras confirmar cero reservas, disponibilidades y aliados; sus datos se conservan. |
| RNT y seguros | No hay números/certificados vigentes cargados ni bolsa de pólizas real. El registro de emisión sigue cerrado. |
| Operaciones comerciales | No se hizo una reserva real, no se cobró, no se emitió póliza y no se enviaron mensajes a huéspedes. Un POST vacío fue rechazado con `400`. |
| Respaldo | Además del respaldo previo al despliegue en `/home/ubuntu/negocio/backups/iwage-pre-release-20261117T042533Z`, el 2026-11-17 se restauraron temporalmente en staging las dos bases y los medios actuales de producción. Los conteos de colecciones y relaciones coincidieron, los dos CMS respondieron `204` y un medio restaurado respondió `200`. Después se devolvieron las bases y archivos originales de staging. Antes del lanzamiento final se debe repetir con un respaldo reciente posterior a la carga de datos reales. |

La disponibilidad comprobada demuestra que el puente entre fichas de Iwagé y recursos de Reservas responde. No demuestra todavía que las reglas reales de un oferente, los paquetes acordados, la atención al huésped y la liquidación estén completos de punta a punta.

### Correcciones posteriores a la auditoría operativa · 2026-11-17

- Las cinco fichas de muestra están identificadas en la web y en el CMS como DEMO. No se permite reservar ni contactar por ellas; los precios se rotulan como valores de prueba. El ciclo de vida del CMS y el sincronizador periódico pausan cualquier recurso marcado DEMO, para que la tarea horaria no lo reactive. La web completa conserva `noindex` y el sitemap vacío mientras exista contenido DEMO.
- Se retiraron del catálogo los dos recursos huérfanos. La consulta previa confirmó que ninguno tenía reservas, disponibilidades ni aliado; se pausaron con la operación de retiro de Reservas, sin borrar filas.
- La prueba de coincidencias recorre las ocho intenciones del CMS: seis devuelven la ficha sintética y dos no producen una recomendación por las reglas definidas (evento no permitido y paquete/aliado sin oferta activa).
- Siguen abiertos y requieren datos o decisiones comerciales reales: cuentas de oferente y titularidad; conciliación de tarifas; RNT; condiciones y emisión de pólizas; paquetes y adicionales; recepción externa de analítica, SMTP y mensajería; y prueba de checkout cuando se habilite la pasarela.

## Acciones pendientes, en orden

### 1. Completar identidad y expediente de cada alojamiento

- Confirmar con cada oferente quién presta el servicio, quién administra la ficha y qué cuenta de Reservas le corresponde.
- Enlazar cada ficha real con `aliado_reservas_document_id` y con un único recurso reservable de slug coincidente. Los dos recursos huérfanos identificados ya están pausados; reemplazarlos solo cuando el titular y la ficha canónica estén confirmados.
- Completar capacidad, distribución, servicios, ubicación, accesos, fotografías autorizadas y datos de contacto operativo. Separar declaraciones del oferente de verificaciones hechas por Iwagé.
- Registrar reglas, bloqueos, señales y evidencias reales. No convertir datos declarados ni fotos ilustrativas en verificaciones.
- Para que la búsqueda por intención ofrezca resultados comerciales, verificar en sitio aptitudes de al menos 2 y cargar las señales clave medidas, vigentes y respaldadas con evidencia pública. La ficha DEMO sirve para probar el flujo, pero sus mediciones no acreditan condiciones de los cuatro predios de muestra ni deben reutilizarse como verificación real.
- Probar con la cuenta real que cada oferente solo ve y modifica sus propios alojamientos.

### 2. Cerrar los registros de RNT

- Registrar el RNT de Iwagé/plataforma cuando esté vigente: número, titular, certificado, fechas y evidencia de consulta.
- Registrar por separado el RNT propio de cada establecimiento aliado que lo tenga, con su titular, certificado, vigencia y evidencia.
- Acordar con asesoría jurídica cómo se presenta cada relación entre plataforma, marca y prestador.
- Antes de anunciar la app, revisar que las fichas públicas y los textos legales reflejen únicamente registros vigentes y relaciones confirmadas.

### 3. Acordar y probar seguros

- Confirmar con el asegurador qué actividades requieren cobertura, quién es el tomador/asegurado, exclusiones, límites, vigencia y momento en que inicia y termina la protección.
- Confirmar que el costo acordado se incorpora al paquete y definir cómo opera la bolsa de pólizas y su saldo.
- Conectar Reservas con la emisión idempotente de Iwagé, guardar el token de servicio en el gestor de secretos y probar emisión, reintento, cancelación, devolución y consulta del certificado.
- Probar con el asegurador que el certificado identifica actividad, persona cubierta, lugar y período correctos. No anunciar una cobertura ni confirmar una actividad que la requiera mientras el flujo no emita y verifique la póliza.

### 4. Conciliar oferta, paquetes y precios

- Revisar con cada oferente los 2 precios base existentes, las 2 tarifas faltantes, las 2 experiencias y los 10 adicionales: unidad de cobro, temporada, capacidad, impuestos, inclusiones, exclusiones, disponibilidad y política de cancelación.
- Revisar los paquetes antiguos embebidos en experiencias y decidir si siguen vigentes. La colección normalizada `paquetes` está vacía; no dar por publicada una oferta hasta migrarla o confirmarla en el CMS.
- Activar solo paquetes con precio confirmado, componentes aceptados y responsable asignado. Verificar que un paquete incompleto no aparezca en catálogo ni pueda reservarse.
- Definir reglas de cancelación, cambios, no presentación, reubicación, reembolsos y atención ante incidentes.

### 5. Ejecutar una prueba operativa con cada oferente

- Desde una búsqueda por intención, revisar resultados, ficha, fechas, disponibilidad, precio y condiciones.
- Crear una reserva de prueba acordada con el oferente; comprobar que llega a su cuenta, calendario, notificaciones y registro administrativo.
- Probar límites de capacidad, mascotas, menores, eventos, estancia mínima, bloqueos del propietario y cruce entre propiedades.
- Revisar confirmación, contacto con huésped, preparación y cierre de estadía, reseña y liquidación.
- Usar el entorno de pago de prueba cuando se integre la pasarela. No hacer cargos reales en esta fase.

### 6. Integrar Alojamientos con el flywheel Iwagé

La validación debe seguir recorridos entre negocios, no solo probar cada sitio por separado:

El código de relaciones y navegación ya está desplegado y los recorridos GET de Café, Tierras, Naturaleza, Granja, Meliponario y Alojamientos respondieron `200`. Café enlaza con proveedores nombrados explícitamente en 14 variantes de menú; la ficha de Tierras muestra las estancias y experiencias DEMO vinculadas; las experiencias existentes enlazan a alojamientos DEMO. Esto valida estructura y navegación con datos de prueba, no disponibilidad comercial ni titularidad real. No se enviaron formularios ni se creó una reserva porque esos pasos escriben al CRM o a Reservas y pueden enviar notificaciones.

| Origen del recorrido | Conexión que hay que comprobar |
|---|---|
| Café | Una visita, producto o contenido del café puede llevar a conocer el territorio y encontrar una estancia; una estancia puede descubrir el café y sus actividades. |
| Naturaleza y visitas | Una experiencia pagada o visita al territorio puede continuar en una estancia; desde el alojamiento se pueden encontrar experiencias locales disponibles. |
| Granja y Meliponario | Talleres, visitas y contenidos pueden generar una visita al territorio o una estancia; el alojamiento debe enlazar de vuelta a actividades realmente disponibles. |
| Tierras | Una consulta por un predio puede convertirse, con consentimiento, en visita de exploración y alojamiento; una estadía puede conducir a una consulta inmobiliaria pertinente sin presión comercial. |
| Bitácora, aliados y campañas | Cada enlace debe conservar origen y campaña hasta el contacto o la reserva, sin enviar datos personales a la analítica. |

Para cada recorrido, verificar el enlace de entrada, la información compartida, el siguiente paso operativo, quién recibe el contacto, el consentimiento y el resultado registrado. Confirmar recepción real de eventos en Swetrix/GTM; una página `200` o un evento generado en el navegador no confirma que llegó al panel.

Medir por separado el costo por lead calificado, el costo por visita pagada y el CAC por cliente nuevo confirmado. Conservar primer origen y canales asistidos; no atribuir una venta al último clic solamente. Comparar esos costos con ingreso y margen de contribución reales antes de decidir inversión por canal.

### 7. Verificar recuperación y preparación pública

- La restauración conjunta de bases y medios con una copia representativa de producción ya se verificó en staging el 2026-11-17. Antes del lanzamiento, repetirla con un respaldo reciente que incluya los datos reales cargados después de esta prueba y conservar el acta de conteos y hashes.
- Revisar privacidad, términos, tratamiento de datos, consentimiento, seguridad, accesibilidad móvil, SEO, sitemap, soporte y responsables de incidentes.
- Revisar fallos de analítica y seguridad pendientes, confirmar alertas y probar comunicaciones transaccionales con cuentas de prueba.
- Hacer una regresión de todo el recorrido integrado después de cargar datos reales y antes de cambiar a producción comercial.

## Puerta de lanzamiento

Anunciar y habilitar la operación comercial cuando se cumplan todos estos puntos: RNT aplicable vigente y visible; cada ficha real vinculada a su oferente; precios, paquetes y condiciones confirmados; seguros configurados y probados para las actividades que los requieren; reserva, atención, calendario y liquidación verificados; recorridos entre negocios medidos; restauración comprobada; pasarela probada en entorno seguro; y responsables de operación asignados.

La lista es una guía ejecutable; no sustituye la revisión legal, contractual o del asegurador. Mantener la fase actual como QA operativo hasta cerrar la puerta de lanzamiento.
