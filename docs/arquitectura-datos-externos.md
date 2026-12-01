# Datos externos compartidos de Iwagé

## Propósito

Una única capa conserva observaciones de fuentes externas con su unidad, período, geografía, procedencia, método y vigencia. Calculadoras, fichas, páginas y servicios consultan el mismo contrato, en vez de integrar cada fuente por separado.

```mermaid
flowchart LR
  A[Fuente institucional] --> B[Conector limitado y programado]
  B --> C[Normalización y validación]
  C --> D[(Dato externo versionado en Strapi)]
  E[Historial de ejecución] -. auditoría .-> B
  D --> F[API pública con campos permitidos]
  F --> G[Astro: calculadoras, fichas y páginas]
```

## Modelo en Strapi

- **Integración externa** configura la fuente, atribución, licencia, frecuencia, vigencia, estado y mapeo de campos. Las credenciales se guardan solo en variables de entorno; Strapi conserva el nombre de la variable, nunca su valor.
- **Dato externo** conserva una observación normalizada. La identidad combina fuente, dimensiones de la serie y huella del valor; una corrección de la fuente crea una revisión y deja la anterior en el historial.
- **Ejecución de sincronización externa** registra hora, disparador, resultado, conteos, duración, huella y un error operativo saneado. No conserva respuestas crudas.

Cada observación conserva el indicador, valor y unidad de origen junto a sus equivalentes normalizados. `comparable=true` solo se marca cuando hay una equivalencia explícita de indicador y unidad; para comparar valores también deben coincidir el periodo y la escala geográfica, y en precios agropecuarios el cultivo, la presentación y el mercado. Si no hay regla conocida, se conserva el valor original y se marca como no comparable.

El dato público expone únicamente la última observación de cada serie que esté marcada como publicable tanto en el registro como en su fuente. La respuesta incluye la fuente, atribución, período y una señal `vigente` que puede ser falsa cuando el corte expiró; no incluye mapeos, tokens, configuración ni errores internos.

Al iniciar Strapi se crean índices para la consulta pública, el calendario de fuentes y una restricción que impide tener dos observaciones actuales en la misma serie.

## Conectores disponibles

1. `json_api`: respuesta JSON con una lista en `configuracion.ruta_registros`.
2. `csv_url`: CSV con encabezados, delimitador configurable y mapeo por nombre de columna. Si no tiene encabezados, el mapeo usa índices de columna como cadenas (`"0"`, `"1"`).
3. `arcgis_feature_layer`: consulta paginada a una capa ArcGIS Feature Service y normaliza sus atributos.

Todos usan HTTPS, solo consultan hosts exactos declarados en `EXTERNAL_DATA_ALLOWED_HOSTS` (el host oficial `www.datos.gov.co` está aprobado para la conexión de normales IDEAM), bloquean direcciones IP literales y nombres locales, rechazan redirecciones y tienen límites de tiempo, tamaño y cantidad de filas. La lista adicional de hosts debe contener únicamente dominios institucionales revisados por el equipo. Si la descarga o validación falla, el corte vigente anterior se conserva. Las respuestas vacías también fallan de forma segura, salvo que el responsable configure explícitamente `configuracion.permitir_lista_vacia`.

## Activación y configuración

El cron revisa fuentes activas cada cinco minutos y queda habilitado por defecto. `FF_EXTERNAL_DATA_SYNC=false` lo pausa sin borrar configuración ni datos; `CRON_ENABLED=false` pausa todas las tareas de Strapi. Para configurarlo explícitamente en el entorno:

```dotenv
FF_EXTERNAL_DATA_SYNC=true
EXTERNAL_DATA_ALLOWED_HOSTS=datos.entidad.gov.co,servicios.arcgis.com
EXTERNAL_DATA_READ_TOKEN=un-secreto-distinto-para-lectura-interna
EXTERNAL_DATA_SYNC_TOKEN=un-secreto-aleatorio-para-ejecucion-manual
EXTERNAL_DATA_TIMEOUT_MS=20000
EXTERNAL_DATA_MAX_SYNC_MS=300000
EXTERNAL_DATA_MAX_BYTES=10485760
EXTERNAL_DATA_MAX_ROWS=10000
EXTERNAL_DATA_MAX_NORMALIZED_ROWS=25000
EXTERNAL_DATA_LEASE_MINUTES=30
```

Cada fuente impone un intervalo mínimo de 15 minutos; la primera conexión usa una revisión mensual. Los errores aplican reintentos con espera creciente hasta 24 horas. Un lease por fuente evita ejecuciones paralelas entre réplicas.

`EXTERNAL_DATA_READ_TOKEN` debe estar en Strapi y en el entorno privado del servidor Astro con el mismo valor. `EXTERNAL_DATA_SYNC_TOKEN` solo se configura en Strapi y autoriza el disparo manual. Usa secretos aleatorios de al menos 32 bytes, distintos entre sí; no se exponen al navegador.

Para cada fuente, el equipo la crea en Strapi con `activa=false` y `publicar_datos=false`, agrega el endpoint HTTPS sin parámetros en la URL y describe el mapeo. Ejemplo JSON:

```json
{
  "ruta_registros": "datos.resultados",
  "consulta": { "formato": "json" },
  "campos": {
    "codigo_indicador": "indicador",
    "nombre_indicador": "nombre",
    "valor_numerico": "valor",
    "unidad": "unidad",
    "codigo_geografico": "codigo_municipio",
    "geografia": "municipio",
    "cultivo": "cultivo",
    "periodo_referencia": "periodo",
    "observado_en": "fecha_corte",
    "metodo": "metodologia"
  },
  "valores_fijos": { "nivel_geografico": "municipio" },
  "separador_decimal": "."
}
```

El conector requiere para cada fila un `codigo_indicador`, un valor numérico o textual y un `periodo_referencia` o `observado_en`. Los nombres de los campos remotos son específicos de cada fuente; el ejemplo no representa un endpoint o dataset ya conectado. Se debe consultar la documentación y licencia de la entidad antes de publicar o usar los datos.

Si requiere autenticación, el operador crea una variable de entorno como `DANE_DATOS_TOKEN`, referencia ese nombre en `nombre_variable_secreta` y configura la cabecera/prefijo. El valor del token nunca se copia al CMS ni se agrega a una URL.

## Contrato de consulta

- Lectura interna de Strapi: `GET /api/datos-externos/indicadores`, protegida por `X-External-Data-Token`.
- Acceso del sitio: `GET /api/datos-externos`, con filtros `codigo_indicador`, `nivel_geografico`, `codigo_geografico`, `codigo_divipola`, `geografia`, `cultivo`, `mercado`, `periodo_referencia` y `periodo_tipo`; la ruta del sitio aplica límites y no recibe el token de Strapi.
- Filtros admitidos: `codigo_indicador`, `nivel_geografico`, `codigo_geografico`, `codigo_divipola`, `geografia`, `cultivo`, `mercado`, `periodo_referencia` y `periodo_tipo`.
- Paginación máxima: 100 observaciones por solicitud.
- Actualización manual protegida: `POST /api/datos-externos/sincronizar` con `X-External-Sync-Token` y `{ "codigo": "fuente-configurada" }`. Solo sincroniza una fuente activa; la clave no se registra en logs.

Los consumidores de Astro en servidor usan `src/lib/datos-externos.ts`:

```ts
import { obtenerIndicadorExternoVigente } from '@/lib/datos-externos';

const precio = await obtenerIndicadorExternoVigente('precio-mayorista-cop-kg', {
  codigo_geografico: '73001',
  cultivo: 'cafe',
});

if (precio) {
  // Usar precio.valor_numerico junto a precio.unidad, precio.periodo_referencia y precio.fuente.
}
```

Para series históricas se usa `consultarIndicadoresExternos`. Una calculadora debe mostrar período, cobertura y fuente, y abstenerse de presentar como vigente una observación con `vigente=false`. Un dato ausente o vencido debe producir una explicación y una entrada editable del usuario, nunca un valor inventado.

Los componentes que corren en el navegador usan `src/lib/datos-externos-client.ts`, que consulta el endpoint del mismo sitio `GET /api/datos-externos?codigo_indicador=...`. Admite `limite` y `pagina` para recorrer series largas. Ese endpoint funciona como puente y evita compartir con el navegador los tokens de lectura o servicio de Strapi.

## Indicadores y alcance

La fuente de normales climatológicas IDEAM para Tolima es el primer perfil sincronizable. Los siguientes indicadores permanecen como candidatos, sin datos cargados ni integración activa:

- Producción, área y rendimiento agrícola por cultivo, municipio y periodo.
- Precios de primera venta y mayoristas por cultivo, presentación, mercado y fecha.
- Referencias de valor de tierra por uso, municipio, área y fecha de estudio.
- Alojamiento y flujo turístico por ámbito regional, fecha y fuente.

Antes de configurar cada uno se debe seleccionar la serie oficial que corresponda, revisar su unidad y cobertura, documentar las transformaciones y restricciones de licencia, y confirmar cuándo se considera desactualizada. No se cargarán valores ficticios ni se inferirán promedios faltantes.

## Primer arranque y operación

1. Desplegar las colecciones de Strapi y revisar que aparezcan en el administrador.
2. Confirmar que el registro de normales IDEAM en Tolima quedó activo, publicable y con próxima sincronización mensual.
3. Revisar la primera ejecución en **Ejecución de sincronización externa** y comparar una muestra con el conjunto oficial: indicador, unidad, periodo, estación, ubicación y coordenadas.
4. Observar al menos dos ciclos exitosos; si hay un error, el último corte válido se conserva y se programa reintento con espera creciente.
5. Mantener las otras fuentes inactivas hasta mapear y revisar su serie exacta.
6. Conectar calculadoras por el helper compartido y mostrar fuente, unidad, periodo, cobertura y vigencia junto al resultado.

Las fuentes oficiales están catalogadas en el código de arranque de Strapi. El seed prepara la conexión de normales climatológicas IDEAM para Tolima con revisión mensual; los demás registros siguen como fuentes de catálogo hasta contar con producto, mapeo y condiciones de uso revisados.

## Catálogo integrado de fuentes

Al iniciar Strapi, `seedCatalogoFuentesExternas` agrega fuentes por código estable a la colección **Integración externa**. Mantiene las decisiones editoriales y conexiones ya configuradas. Si encuentra la fuente nueva IDEAM todavía en modo catálogo, la convierte en el perfil operativo declarado en código; nunca reemplaza una conexión configurada manualmente. Las demás fuentes nuevas quedan con `tipo_conector=catalogo`, `activa=false` y `publicar_datos=false`.

Cada registro conserva método de acceso, estado de integración, marcas a las que sirve, indicadores candidatos, cobertura, resolución, periodicidad, atribución, licencia y limitaciones. El campo `codigo_divipola_municipio` en propiedades y alojamientos permite unir información municipal sin depender de variantes en los nombres. Debe llenarse con el código oficial; el sistema no lo infiere automáticamente.

Fuentes incorporadas: DIVIPOLA; UPRA EVA, precios en primer mercado, SIPRA, frontera agrícola y referencias de precios de tierra; SIPSA-P y SIPSA-I; agrología IGAC; catálogo de estaciones y series DHIME de IDEAM; normales climatológicas IDEAM; coberturas y ecosistemas IDEAM; registros biológicos SiB Colombia; RUNAP; geoamenazas SGC; DANE EMA; estadísticas turísticas y RNT de MinCIT; conectividad MinTIC.

La ficha pública se consulta por el puente Astro `GET /api/fuentes-datos-externos?aplicacion=tierras|naturaleza|hospeda`. El puente devuelve solo metadatos de atribución y alcance; no expone endpoints de sincronización, configuración, variables de credenciales ni datos crudos. En Strapi, `GET /api/datos-externos/fuentes` es público y solo selecciona registros con `catalogo_publico=true`; las observaciones siguen protegidas con `X-External-Data-Token`.

El catálogo se muestra en el simulador de Tierras, el catálogo de alojamientos y la sección de impacto de Naturaleza, además de la página común `/datos/fuentes`. Los paneles de observaciones consultan los códigos candidatos para la ubicación y cultivo seleccionados, muestran periodo, unidad y atribución, y no aplican los valores automáticamente a ningún cálculo. Si no existe una observación coincidente, los campos editables siguen funcionando con datos de ficha o supuestos propios.

### Conexión activa y normalización

La primera conexión descarga el conjunto oficial **Normales Climatológicas de Colombia** del Portal Nacional de Datos Abiertos, filtrado a estaciones de Tolima. Transforma los periodos climatológicos publicados en observaciones mensuales y anuales por estación, conserva coordenadas, estación, municipio, periodo y etiqueta original de variable; no las interpreta como mediciones actuales. El periodo más reciente disponible hoy es 1991–2020. Revisa el conjunto una vez al mes, por lo que un nuevo periodo publicado se incorpora en el siguiente ciclo. Si la fuente no responde o devuelve datos que no se pueden transformar, el corte vigente anterior se conserva.

`codigo_indicador` es el código canónico y `codigo_indicador_fuente` conserva la etiqueta original. `valor_numerico` y `unidad` son la medida normalizada cuando hay una conversión explícita; `valor_original` y `unidad_original` preservan el valor de origen. `moneda` conserva su código normalizado cuando la denominación es reconocida, y `moneda_original` conserva la etiqueta fuente. Cada observación guarda también su tipo de periodo, ubicación, escala geográfica, código DIVIPOLA cuando la fuente lo aporta, coordenadas opcionales y versión de normalización. Las reglas conocidas convierten unidades por indicador —por ejemplo, cm a mm, Fahrenheit a Celsius y kg a toneladas—; una unidad o indicador desconocido no se convierte ni se marca como comparable.

La normalización no hace intercambiables datos de naturaleza distinta: una precipitación normal 1991–2020 no es comparable con precipitación observada de un día, ni un precio mayorista con uno de primera venta. Para comparar deben coincidir código canónico, unidad, tipo y referencia de periodo, escala geográfica, cultivo/producto y mercado cuando apliquen.

### Límite de la primera conexión

La sincronización existente recibe observaciones normalizadas numéricas o textuales. No ingiere directamente polígonos, rásteres, geometrías ni registros biológicos con licencias variables. Por eso SIPRA, IGAC, coberturas, RUNAP, SGC, conectividad y SiB quedan en catálogo hasta implementar y revisar su transformación geoespacial, licencias y escala. DANE EMA, archivos de EVA/SIPSA y reportes MinCIT requieren fijar primero una serie descargable y su mapeo exacto. RNT se consulta oficialmente; no se presume un API público para sincronización.

La activación del resto se hace fuente por fuente: seleccionar producto y corte, revisar unidades y granularidad, probar contra la fuente original con publicación apagada, documentar la transformación y después habilitar sincronización. Hasta entonces las calculadoras conservan sus supuestos editables y no reciben datos inventados ni referencias incompatibles.
