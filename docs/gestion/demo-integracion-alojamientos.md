# Lote DEMO de integración de Alojamientos

**Identificador:** `IWAGE-DEMO-ALOJAMIENTOS-2026-11`  
**Estado:** retirado de Strapi de producción el 19 de noviembre de 2026, tras autorización de Camilo Saldarriaga.
**Fecha del lote:** 17 de noviembre de 2026.

## Limpieza ejecutada · 19 de noviembre de 2026

El modo `--dry-run` confirmó que seguía presente `demo-finca-viva-ambala-coincidencias`. El modo `--clean` eliminó esa ficha y sus 8 aptitudes, 19 mediciones, 3 reglas, relación de paquete, paquete, complemento, proveedor y experiencia. En Reservas quedaron retiradas y pausadas las proyecciones de la ficha y de la experiencia para conservar historial; no se borraron esas filas. La ruta pública de la ficha respondió `302` al listado. La evidencia sintética `public/demo/evidencia-alojamiento-coincidencias-2026-11.html` se quitó del repositorio y del artefacto servido en producción; su URL pública respondió `404`.

Las cuatro fichas originales de muestra siguen `publicado=true`, `estado=activa` y `es_demo=true`. Camilo aprobó activarlas y confirmó que están listas; indicó que enviará los datos operativos. El CMS aún no registra para ninguna el número/estado/fecha de RNT ni la vigencia de póliza. Mantener la exclusión demo y no abrir reservas ni publicidad comercial hasta cargar y verificar esos datos y conciliar los precios/capacidades de cada ficha.

## Alcance

El lote crea una ficha de alojamiento `[DEMO]` para recorrer el buscador de Alojamientos coincidentes y relacionar la ficha con Tierras, una experiencia, un proveedor, un complemento y un paquete. Añade aptitudes, señales, reglas y una evidencia sintética. También marca como DEMO cuatro fichas de muestra que ya existían. `es_demo` es una marca persistente del CMS: el ciclo de vida de Strapi y el sincronizador periódico de Reservas pausan esas fichas, y la API de descubrimiento devuelve la misma marca. Ninguna de estas cinco fichas acepta reservas, consultas comerciales ni pagos.

Los valores de aptitud y medición son datos ficticios. La página de evidencia lo declara en cada sección. El estado `verificada`/`certificada` solo habilita la validación técnica del recorrido y **no** equivale a una verificación de campo.

No se crea cuenta de propietario, orden, reserva, cobro ni notificación. La ficha queda sin tarifa; el RNT queda pendiente y no se inventa número; no se registra póliza ni cobertura. El paquete queda en borrador e inactivo, el complemento no disponible, y la experiencia/proveedor sin publicar.

## Registros identificables

| Tipo | Slug |
|---|---|
| Alojamiento | `demo-finca-viva-ambala-coincidencias` |
| Experiencia | `demo-recorrido-finca-viva-ambala` |
| Proveedor | `demo-operador-por-definir-ambala` |
| Complemento | `demo-desayuno-campesino-ambala` |
| Paquete | `demo-estadia-finca-viva-ambala` |
| Evidencia | `/demo/evidencia-alojamiento-coincidencias-2026-11.html` |
| Lote | `IWAGE-DEMO-ALOJAMIENTOS-2026-11` |

Las otras cuatro fichas DEMO, administradas por contenido y no creadas por el lote, son `casa-bioclimatica-en-guamo`, `finca-el-carmen-productiva`, `villa-serena-segunda-residencia` y `glamping-eco-retiro-ambala`.

| Registro | `documentId` |
|---|---|
| Alojamiento | `awahazzksiuv7g6opakub0lk` |
| Ficha enlazada de Tierras | `yxp3als1o2hq2ifw6o8bv1co` |
| Experiencia | `y1ilrma9f9mvulj3rofrjied` |
| Proveedor | `ngdfx10dwxomjm9u4gquye96` |
| Complemento | `tr85ksj0dlvytfhbo55bokrf` |
| Paquete | `a0mkecc3xpx00dk5bylye9zw` |

El script se limita a esos slugs y a relaciones con la propiedad demo; no actualiza las fichas existentes. Su acceso API temporal vence a los diez minutos y se borra en el cierre del proceso.

## Siembra confirmada

- 1 alojamiento activo y publicado, enlazado a la finca demo de Tierras.
- 7 aptitudes verificadas solo para esta simulación y 1 hipótesis: `probar_finca` (principal), `trabajar` (secundaria), `desaparecer`, `pareja`, `naturaleza`, `celebrar` y `explorar` (adicionales); `experiencia` sigue como hipótesis porque no hay paquete ni aliado activo.
- 19 mediciones certificadas solo para esta simulación, con fecha, responsable demo y hoja de evidencia sintética. Incluyen privacidad, acceso, naturaleza, capacidad, parqueo, conectividad, rutas, producción y ausencia de ofertas de experiencia.
- 3 reglas de estancia y 1 relación a paquete deshabilitada.
- 1 experiencia sin publicar, 1 proveedor sin publicar y 1 complemento no disponible.
- 1 recurso sincronizado con Reservas en modalidad de consulta, con `requiere_pago=false` y tarifa vacía.
- RNT pendiente, sin número; tarifa de alojamiento y póliza sin registrar.
- Los valores de tarifa que aparecen en las cuatro fichas de muestra se etiquetan como valores DEMO y no se pueden reservar.
- Dos recursos previos de Reservas con slugs `casa-guamo-renta-corta` y `ecoretiro-ambala-operacion-turistica` se pausaron al confirmar que no tenían reservas, disponibilidades ni aliado. Se conservan los registros; sus fichas canónicas siguen enlazadas a los recursos con slug coincidente.

La búsqueda pública de `probar_finca`, `trabajar`, `desaparecer`, `pareja`, `naturaleza` y `explorar` devuelve el alojamiento junto con sus señales clave. `celebrar` respeta el bloqueo de eventos, y `experiencia` no se recomienda mientras paquete y aliado sigan inactivos. La ficha pública, el listado, la evidencia y el sitemap se revisaron en producción; las páginas responden con `noindex` y el sitemap no contiene URLs.

## Validación operativa

1. Buscar el alojamiento por las intenciones activas. `probar_finca` es principal y `trabajar` secundaria; las otras aptitudes verificadas son adicionales. El modelo permite una sola intención principal y una secundaria por activo.
2. Abrir la evidencia desde la ficha y comprobar que se muestran la fecha, unidad y fuente sintética.
3. Confirmar en Strapi las relaciones con la ficha de Tierras, la experiencia, el proveedor y los componentes inactivos.
4. Comprobar que el alojamiento no tiene tarifa, número RNT ni póliza inventados; no completar una reserva.
5. Verificar en Reservas que la proyección no tiene precio de cobro. No generar órdenes.

## Limpieza al cierre del desarrollo

Primero correr el modo de simulación:

```sh
docker exec -i -e ALLOW_PRODUCTION_DEMO_SEED=1 iwage_strapi node - --dry-run < strapi/scripts/seed-demo-integracion-alojamientos.cjs
```

Después de confirmar que el trabajo de validación terminó, borrar las fichas demo:

```sh
docker exec -i -e ALLOW_PRODUCTION_DEMO_SEED=1 iwage_strapi node - --clean < strapi/scripts/seed-demo-integracion-alojamientos.cjs
docker exec -i -e ALLOW_PRODUCTION_DEMO_SEED=1 reservas_strapi node - --clean < strapi/scripts/seed-demo-aliado-reservas.cjs
```

La cuenta piloto del portal en Reservas usa el correo reservado `demo.alojamientos@iwage.example.invalid`. Para crearla y vincularla con el recurso DEMO pausado:

```sh
docker exec -i -e ALLOW_PRODUCTION_DEMO_SEED=1 reservas_strapi node - --dry-run < strapi/scripts/seed-demo-aliado-reservas.cjs
docker exec -i -e ALLOW_PRODUCTION_DEMO_SEED=1 reservas_strapi node - --apply < strapi/scripts/seed-demo-aliado-reservas.cjs
```

El alta genera una contraseña aleatoria y la muestra una sola vez. El correo `.invalid` no recibe mensajes. Para vincular el ID del aliado con la ficha en Iwagé, sustituir `ID_DEL_ALIADO` por el `documentId` devuelto:

```sh
docker exec -i -e ALLOW_PRODUCTION_DEMO_SEED=1 -e DEMO_ALLY_DOCUMENT_ID=ID_DEL_ALIADO iwage_strapi node - --apply < strapi/scripts/seed-demo-integracion-alojamientos.cjs
```

La cuenta solo ve el recurso DEMO, que queda pausado, sin precio y sin disponibilidad. No activar el recurso durante las pruebas del portal.

La limpieza retira de la oferta el recurso sincronizado con la quinta ficha y borra sus relaciones hijas y esa ficha DEMO. Por seguridad, los recursos de Reservas quedan pausados para conservar cualquier historial que pudiera haberse generado; si se hicieron pruebas de reservas, revisar y depurar primero ese historial. El script no borra las cuatro fichas de muestra anteriores ni los dos recursos huérfanos ya pausados. La activación autorizada de las cuatro fichas originales queda pendiente de los datos de RNT/póliza y la conciliación de sus datos comerciales.

La evidencia sintética ya se retiró del origen y del contenedor activo; el siguiente build que se apruebe mantendrá esa eliminación en la imagen. La entrada borrada se quitó de `DEMO_ACCOMMODATION_SLUGS`. `DEMO_MODE` y los cuatro slugs originales permanecen activos hasta verificar los datos legales/operativos y cerrar la revisión de Hospeda.
