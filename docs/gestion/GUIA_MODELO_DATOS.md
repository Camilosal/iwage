# Guía de modelado de datos para Alojamientos

Esta guía localiza las decisiones de modelado necesarias para el plan de Alojamientos. La guía global `Guía de Modelado de Datos.md` mencionada por `../../AGENTS.md` no está disponible en el workspace; se documenta aquí una regla de reemplazo para que el diseño siga siendo consistente.

## Reglas

1. **Una fuente por dato:** conservar `propiedad-gestion` como ficha canónica del activo. No crear una segunda tabla de activos ni duplicar `tipo_gestion` como otro objetivo principal.
2. **Relaciones con identidad clara:** relacionar los registros Strapi mediante `documentId` y relaciones nativas. Para dos CMS separados, usar el identificador opaco del documento remoto y resolverlo en el servidor.
3. **Catálogos normalizados:** intenciones y señales son catálogos propios; aptitudes, señales medidas, reglas, paquetes y bloqueos son registros asociados al activo. No guardar relaciones en listas JSON.
4. **Datos de evidencia:** cada señal medida guarda valor tipado, estado, fecha, responsable y archivo de evidencia. Una aptitud no verificada nunca se publica.
5. **Privacidad por defecto:** no replicar correo, teléfono, identidad, IP ni información de acceso entre CMS. Los motivos de bloqueo y notas internas no son datos públicos.
6. **Migración aditiva:** campos nuevos opcionales, enums extendidos sin retirar valores y relaciones no destructivas. No borrar ni renombrar datos o rutas existentes.
7. **Compatibilidad de lectura:** los consumidores toleran valores vacíos y relaciones ausentes; los flags apagados conservan el comportamiento anterior.
8. **Integridad aplicada en servidor:** validar umbrales, reglas, propiedad del recurso, fechas, aviso mínimo e idempotencia en APIs del servidor. La validación del navegador es solo una ayuda de interfaz.
9. **Semillas repetibles:** usar `slug` estable como clave natural y upsert; repetir la carga no debe crear IDs ni registros duplicados.
10. **Analítica mínima:** registrar demanda agregada sin IP ni identidad personal. Si hace falta deduplicar sesiones, usar un hash efímero con vencimiento y documentar su plazo.
11. **Datos observados separados de hipótesis:** todo valor inferido desde textos o imágenes queda con estado `hipotesis`; solo una visita documentada puede certificarlo.
12. **Cambios por fase:** modelos internos primero, proyección de reservas después, y exposición pública solo detrás de flags. No activar flags de producción desde la configuración de staging.
13. **RNT en dos niveles:** `configuracion-sitio` registra el RNT de la plataforma; `propiedad-gestion` conserva un RNT individual opcional del establecimiento. Un número vacío o pendiente no demuestra vigencia.
14. **Paquetes antes de vender:** exigir revisión aprobada, precio confirmado, componentes confirmados y precio positivo. Un paquete incompleto no se publica ni se sincroniza a Reservas.
15. **Cobertura condicional y trazable:** si la actividad exige seguro, incluir su costo en el paquete y descontar una unidad de la bolsa únicamente al confirmar la emisión. La cobertura debe coincidir con el período de la actividad; sin certificado emitido no se confirma cobertura.

## Relaciones acordadas

```text
PropiedadGestion ──< ActivoIntencion >── Intencion
PropiedadGestion ──< ActivoSenal >────── Senal
PropiedadGestion ──< ActivoRegla
PropiedadGestion ──< BloqueoPropietario
PropiedadGestion ──< ActivoPaquete >──── Paquete
PropiedadGestion ─────────────────────── Oferente (referencia opaca a Aliado de Reservas)
Reserva ──────────────────────────────── intención y paquete opcionales
```

`tipo_gestion` continúa representando el objetivo principal vigente. `capa_secundaria` y `dias_uso_propietario_mes` se agregan opcionalmente a la ficha existente. El portal de Reservas sigue siendo responsable de usuarios, identidad, permisos y propiedad de los recursos.

## RNT, oferentes y seguros

La orientación recibida del abogado se modela así: Iwagé puede registrar un RNT de plataforma y sus afiliados pueden actuar como prestadores bajo la marca. Un establecimiento también puede tener un RNT propio. El registro global y el individual son opcionales y se verifican por separado; el modelo conserva ambos. Los nuevos estados empiezan en `pendiente` y no se precarga ningún número ni fecha.

El oferente continúa siendo una identidad de tipo anfitrión/aliado en Reservas, enlazada desde el alojamiento mediante `aliado_reservas_document_id`. El RNT de la plataforma no reemplaza el RNT individual cuando un establecimiento lo tenga, y ninguno de los dos se infiere desde la relación de oferente.

El seguro aún depende de que se confirme si aplica a cada actividad y de sus condiciones. Cuando sea requerido, el costo forma parte del precio total del paquete; la reserva solicita emisión, la póliza emitida consume una unidad de la bolsa y la cobertura se registra solo para las fechas y horas de la actividad. La póliza, aseguradora, prima, exclusiones, cancelaciones y emisión real no se simulan como cobertura vigente.

**Estado de implementación:** el CMS tiene los registros `bolsa-poliza` y `poliza-emitida`, además de una operación de emisión que bloquea el lote durante la transacción, rechaza actividades y fechas fuera de cobertura, impide emitir dos veces para la misma reserva y calcula el saldo al confirmar una emisión. El endpoint exige `IWAGE_POLIZA_API_TOKEN` por `X-Poliza-Token`; sin ese secreto configurado queda cerrado. No hay bolsas reales sembradas ni conexión desde el flujo de reserva: falta confirmar actividades obligadas, producto y condiciones con el asegurador, configurar el token interno y conectar y probar la llamada desde Reservas. Los certificados con datos personales se guardan fuera de la biblioteca pública del CMS; aquí solo se registra una referencia privada.

## Estados comerciales de paquetes

El modelo distingue `estado_revision`, `estado_precio` y `componentes_confirmados`. Solo `aprobado` + `confirmado` + componentes reconciliados + un precio positivo permiten que `activo` publique o sincronice un paquete. Las mismas condiciones se aplican a los upsells heredados dentro de `experiencia.paquetes_upsell`. El listado, la ficha individual, el sitemap y la sincronización hacia Reservas los excluyen mientras falte alguna condición.

## Restricciones de este cambio

- No asignar puntuaciones a los activos mencionados en el plan hasta contrastar que siguen siendo los tres pilotos correctos.
- No certificar señales con datos editoriales.
- No publicar un activo por intención hasta cumplir aptitud, evidencia, reglas y disponibilidad.
- La recepción de nuevas reservas debe rechazar bloqueos y reglas en la API antes de iniciar cobros.
- El costo de un seguro solo se incorpora cuando su obligación y condiciones se hayan confirmado. La bolsa de pólizas y su descuento en emisión están pendientes de implementación; no se debe afirmar que existe una cobertura activa.
