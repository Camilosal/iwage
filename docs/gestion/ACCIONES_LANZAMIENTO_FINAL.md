# Alojamientos · acciones para el lanzamiento final

Actualizado: 2026-11-17.

## Estado de producción

La funcionalidad está desplegada en producción para revisión operativa controlada. **No se ha declarado el lanzamiento comercial.** El RNT está en trámite; se registrará cuando esté vigente y antes de anunciar la app. La pasarela de pagos continúa fuera de esta etapa.

| Área | Situación observada |
|---|---|
| Servicios | Sitio Iwagé, Strapi Iwagé y Reservas están saludables. Las páginas principales de Alojamientos, Café, Tierras, Granja, Meliponario y Naturaleza respondieron `200` en la comprobación de despliegue. |
| Disponibilidad | Las cuatro fichas publicadas encontraron su recurso y respondieron `200` al consultar un rango de fechas. El token de Reservas solo puede leer fichas de alojamiento; una escritura fue rechazada. |
| Datos de alojamiento | 4 fichas publicadas, 2 experiencias, 10 adicionales, 0 paquetes normalizados, 0 ajustes de RNT de plataforma y 127 medios. Ninguna de las cuatro fichas está enlazada a una cuenta real de oferente. |
| Búsqueda por intención | El selector y la búsqueda están desplegados; hay 8 intenciones activas, pero las cuatro fichas no tienen aptitudes ni mediciones de señales. No habrá coincidencias hasta completar verificaciones reales en Strapi. |
| Tarifas | 2 de los 4 recursos de alojamiento consultados tienen una tarifa base. Deben conciliarse con sus oferentes; una tarifa cargada no equivale a precio aprobado. Se detectaron además 2 recursos de Reservas sin ficha de alojamiento correspondiente en el inventario interno. |
| RNT y seguros | No hay números/certificados vigentes cargados ni bolsa de pólizas real. El registro de emisión sigue cerrado. |
| Operaciones comerciales | No se hizo una reserva real, no se cobró, no se emitió póliza y no se enviaron mensajes a huéspedes. Un POST vacío fue rechazado con `400`. |
| Respaldo | Antes del despliegue se guardó y verificó una copia conjunta de base y medios, junto con configuración y conteos iniciales, en `/home/ubuntu/negocio/backups/iwage-pre-release-20261117T042533Z`. La restauración conjunta de staging ya se había probado; falta repetirla con una copia representativa de producción antes del lanzamiento final. |

La disponibilidad comprobada demuestra que el puente entre fichas de Iwagé y recursos de Reservas responde. No demuestra todavía que las reglas reales de un oferente, los paquetes acordados, la atención al huésped y la liquidación estén completos de punta a punta.

## Acciones pendientes, en orden

### 1. Completar identidad y expediente de cada alojamiento

- Confirmar con cada oferente quién presta el servicio, quién administra la ficha y qué cuenta de Reservas le corresponde.
- Enlazar la ficha real con `aliado_reservas_document_id` y con un único recurso reservable de slug coincidente. Revisar y retirar o corregir los dos recursos huérfanos detectados.
- Completar capacidad, distribución, servicios, ubicación, accesos, fotografías autorizadas y datos de contacto operativo. Separar declaraciones del oferente de verificaciones hechas por Iwagé.
- Registrar reglas, bloqueos, señales y evidencias reales. No convertir datos declarados ni fotos ilustrativas en verificaciones.
- Para que la búsqueda por intención devuelva resultados, verificar en sitio aptitudes de al menos 2 y cargar las señales clave medidas, vigentes y respaldadas con evidencia pública. Hoy hay cero aptitudes y mediciones en producción; no cargar registros de demostración en las fichas públicas.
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

- Tomar una copia nueva de ambas bases, los medios, configuración y secretos referenciados; comprobar hashes y restaurarla junto con sus medios en un entorno aislado.
- Revisar privacidad, términos, tratamiento de datos, consentimiento, seguridad, accesibilidad móvil, SEO, sitemap, soporte y responsables de incidentes.
- Revisar fallos de analítica y seguridad pendientes, confirmar alertas y probar comunicaciones transaccionales con cuentas de prueba.
- Hacer una regresión de todo el recorrido integrado después de cargar datos reales y antes de cambiar a producción comercial.

## Puerta de lanzamiento

Anunciar y habilitar la operación comercial cuando se cumplan todos estos puntos: RNT aplicable vigente y visible; cada ficha real vinculada a su oferente; precios, paquetes y condiciones confirmados; seguros configurados y probados para las actividades que los requieren; reserva, atención, calendario y liquidación verificados; recorridos entre negocios medidos; restauración comprobada; pasarela probada en entorno seguro; y responsables de operación asignados.

La lista es una guía ejecutable; no sustituye la revisión legal, contractual o del asegurador. Mantener la fase actual como QA operativo hasta cerrar la puerta de lanzamiento.
