# Alojamientos: estado y bloqueos

Actualizado: 2026-11-11.

La implementación puede seguir avanzando en staging. Este documento reemplaza los estados de fase anteriores que ya no describen el código presente.

## Lo que ya está implementado

- Modelo aditivo en Strapi para intenciones, señales, aptitudes, reglas, bloqueos, paquetes, eventos de búsqueda y recomendaciones.
- Catálogo inicial de 8 intenciones y 23 señales; cargado en staging.
- Catálogo público por intención, con filtro de aptitud verificada, señal certificada y reglas del propietario.
- Panel interno en Strapi para revisar aptitudes, certificar mediciones con evidencia, editar reglas e imprimir la checklist de visita.
- Vencimiento automático de verificaciones a 12 meses y generación semanal de recomendaciones por umbral de demanda.
- Valoración de activos, puente privado entre propietario de Reservas y activos Iwagé, y portal con calendario de bloqueos, reglas, liquidaciones y oportunidades.
- Restricciones de reserva y bloqueos comprobados con datos sintéticos. Las banderas de estas funciones solo están activas en staging.
- Importador CSV con simulación predeterminada, validaciones e importación de las 24 aptitudes hipotéticas previstas para los tres pilotos. Aún no se ejecutó porque staging no contiene esas fichas de activo.
- En código local: flujo de reseña post-estadía ligado a la reserva autenticada y tipo de contenido moderable en Strapi; mensaje de llegada por intención conectado al cron horario existente. Ambos usan flags apagados por defecto y aún requieren build, prueba con datos sintéticos y validación en staging.

## Bloqueos para cerrar el plan

1. **Activos reales:** staging no tiene fichas de Casa Guamo, Finca El Carmen ni EcoRetiro Ambalá, ni oferentes vinculados. El importador exige que las fichas existan con esos títulos exactos. No se deben crear alojamientos públicos falsos para satisfacer la prueba.
2. **Verificación en sitio:** las aptitudes del CSV son hipótesis del plan. Aún faltan señales medidas, evidencia y validación por el equipo. Ninguna debe aparecer como certificada.
3. **Paquetes en checkout:** la ficha ya presenta los paquetes habilitados para el alojamiento y el servidor de Reservas vuelve a validar estado, intención y precio desde el CMS al cotizar la reserva o el carrito. Las dos aplicaciones Astro ya se reconstruyeron en staging. Aún faltan registros reales de paquetes y activos, y D6 requiere validar oferta, modalidad y precio con los aliados antes de habilitar la venta.
4. **Idempotencia de notificaciones:** el webhook de confirmación ya transmite intención, paquete y clave por reserva, pero no se ha probado en extremo a extremo que el receptor la persista y deduplique. El nuevo mensaje de llegada usa el cron horario existente, marca cada reserva como `en_proceso` antes del envío y evita reintentos automáticos ambiguos; aún no se probó SMTP en staging.
5. **Reseña post-estadía:** el modelo `resena` y el flujo de portal ahora existen en el código. La respuesta solo se acepta para una reserva propia de Iwagé después de la salida; Strapi valida el token de servicio, relaciona la propiedad, deduplica por código de reserva y deja la reseña pendiente de moderación. Falta reconstruir CMS/Reservas y comprobar la migración aditiva en staging. El plan §3.4 pide un booleano, mientras §7.4 ofrece Sí/Parcialmente/No: se implementó la escala de tres opciones de §7.4 para no perder información.
6. **Portal con datos reales:** no hay usuarios administrativos, oferentes ni activos en el staging actual. El puente responde sin token `401` y con token para propietario inexistente `200`/lista vacía, pero falta validar permisos y operaciones con una cuenta real de prueba.
7. **Regresión de pago y portal:** se verificó reserva sintética con pago en sitio, confirmación y rechazo de fechas solapadas. No se probó Bold, checkout en línea, sesión autenticada ni el recorrido manual completo `buscar → reservar → pagar → confirmar → portal`.
8. **Respaldo de producción:** se restauraron los respaldos SQL de las bases de staging en PostgreSQL 17 temporal y se validaron los archivos. Eso no es una copia reciente de producción. El archivo de medios probado solo contiene `uploads/.gitkeep`; falta verificar un respaldo real de medios y ensayar restauración con el corte que se vaya a publicar.
9. **Operación de lanzamiento:** el árbol compartido tiene cambios de varias marcas sin separar en commits por fase. Antes de publicar hay que aislar y revisar el lote de Alojamientos, registrar el procedimiento de rollback y volver a clasificar las alertas de dependencias de los builds.

## Decisiones D1–D7

Los valores propuestos del plan están implementados como defaults de prueba en staging: D1 aptitud ≥2 y una señal certificada; D2 aviso de bloqueo de 15 días; D5 20 búsquedas en 90 días; D7 12 meses. D3 permanece fuera del alcance. D4 requiere revisión legal y D6 validación de paquetes y precios. La aprobación para staging no autoriza usar estos valores en producción.

## Respaldo y entorno

- Los servicios de staging usan bases separadas y están expuestos solo en loopback.
- Los ensayos sintéticos se limpiaron: cero propiedades de prueba, recursos, reservas y pagos.
- Producción no se modificó; sus cuatro contenedores siguen sin variables `FF_*`.
- No se ejecutó `npm audit fix` ni se cambiaron dependencias automáticamente.
- La guía local de datos vigente es [`gestion/GUIA_MODELO_DATOS.md`](./gestion/GUIA_MODELO_DATOS.md); la guía global referida en el plan no está presente en el workspace.

## Validación de código y staging · 2026-11-11

- Suites completas: Iwagé **559/559**; Reservas **11/11**.
- Builds Astro: Iwagé y Reservas completados. El chequeo de tipos global de Reservas todavía informa cuatro errores preexistentes en middleware, CAC y portal; ya no aparece el error nuevo del módulo de paquetes.
- Se reconstruyeron únicamente los sitios Astro del proyecto aislado `iwage-alojamientos-staging`. CMS y bases no se recrearon ni modificaron.
- Smoke HTTP posterior: CMS Iwagé y CMS Reservas **204** en `/_health`; catálogo de alojamientos **200**; portal público **200**.
- El staging sigue sin alojamientos, propietarios, paquetes ni reservas reales. Por eso se verificó el código y la respuesta de las rutas, pero no el flujo visual/comercial de un paquete asociado a un alojamiento real.

## Siguiente trabajo ejecutable

1. Cargar y vincular en Strapi los activos y oferentes reales de prueba; habilitar un paquete con precio y modalidad aprobados por su aliado.
2. Ejecutar el importador primero en simulación y después con `--apply`; medir señales y conservar su estado como hipótesis/pendiente hasta tener evidencia.
3. Validar el calendario y las operaciones de propietario con una cuenta y un alojamiento de prueba; probar reseña y correo de llegada con una reserva sintética.
4. Probar la cotización del paquete y el recorrido completo de reserva/pago de pruebas en staging; luego revisar un backup real y rollback.

## Actualización del código local · 2026-11-11

- El formulario de valoración y el panel interno ya manejan prospectos privados con folio idempotente y aptitudes preliminares como hipótesis. Falta desplegarlo en staging con `IWAGE_STAGE_VALORACION_API_TOKEN` configurado y enviar una solicitud sintética controlada.
- El calendario mensual visual de bloqueos propios ya existe en el código de `app_reservas`; sus pruebas y build Astro pasaron en copia temporal. Falta reconstruir y comprobarlo con una sesión de propietario en staging.
- El formulario sigue sin recepción de fotos porque el upload de Strapi sería accesible públicamente y no existe un almacenamiento privado configurado. El reporte sigue mostrando noches e ingresos por intención, no porcentaje de ocupación, hasta contar con el inventario de noches ofrecidas.
- Validación local: Iwagé Astro build y compilación completa de Strapi correctos; TypeScript de Strapi limpio; suite Iwagé 69/72 archivos aprobados, con tres errores `EPERM` del entorno. Reservas, en copia temporal: 19/19 pruebas y build correctos.
- No se desplegó ni se ejecutaron migraciones en staging o producción.

## Actualización de activación y smoke · 2026-11-11

- El archivo temporal de credenciales de staging ya contiene un token dedicado de valoración con permisos limitados y modo `600`; el valor no se registra en el repositorio.
- Se reconstruyeron y recrearon solo el CMS de Iwagé y las apps Astro de Iwagé y Reservas. Las bases y volúmenes existentes se conservaron; producción no se tocó.
- Smoke: CMS Iwagé `/_health` **204**, formulario de valoración **200**, portal de propietario sin sesión **302** y bridge de valoración sin token **401**.
- Con token interno, dos reintentos de un folio sintético dieron **200**, conservaron una ficha privada y no publicada, y la fila fue eliminada al terminar. Se confirmó conteo cero.
- El esquema de staging no tenía índice único para `prospecto_referencia`. Como no había duplicados, se aplicó el índice único parcial; el código ahora lo crea idempotentemente al iniciar Strapi. TypeScript de Strapi pasó.
- La ruta del calendario responde con la redirección de acceso esperada, pero falta iniciar sesión como propietario porque no hay una cuenta de prueba vinculada. El correo, CRM, pagos y la reserva completa no se ejercitaron en este rebuild.
