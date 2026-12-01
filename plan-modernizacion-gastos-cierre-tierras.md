# Iwagé Tierras · Plan de modernización del Planificador de gastos de cierre

> Estado: primera versión funcional implementada. El motor, modelos, ruta canónica, compatibilidad histórica, contexto por ficha, conexión VAP, flujo de cotizaciones y traslado al Explorador están creados. Las reglas normativas permanecen sin activar hasta revisión humana de fuentes, fórmulas y casos.

## 1. Objetivo y alcance

Convertir la actual `/tierras/herramientas/calculadora-notarial` —hoy un sumador de montos manuales— en el **Planificador de gastos de cierre**, una herramienta que permita:

- preparar un presupuesto preliminar de compraventa rural;
- distinguir referencias oficiales, estimaciones, cotizaciones y pagos confirmados;
- calcular cuánto necesita el comprador y cuánto recibiría neto el vendedor;
- adaptar conceptos a jurisdicción, acto, partes, financiación y acuerdos de reparto;
- conectarse con la ficha del predio, VAP, el Explorador de escenarios y el hub de datos externos;
- conservar fórmula, fuente, vigencia, versión y límites de cada cifra;
- evitar presentar una estimación como liquidación notarial, registral, tributaria o jurídica.

Nombre público: **Planificador de gastos de cierre**. Nombre corto: **Gastos de cierre**. Título SEO: **Planificador de gastos de compraventa rural · Iwagé Tierras**.

Ruta canónica:

```text
/tierras/herramientas/gastos-de-cierre
```

La ruta anterior redirigirá en un solo salto y conservará parámetros compatibles:

```text
/tierras/herramientas/calculadora-notarial
→ /tierras/herramientas/gastos-de-cierre
```

## 2. Principios funcionales

1. **No sustituye una liquidación oficial.** El resultado siempre será presupuesto o consolidación de cotizaciones.
2. **Procedencia visible.** Cada monto mostrará origen, estado, fuente, periodo y edición.
3. **Reglas versionadas.** Ningún porcentaje normativo estará escrito directamente en el componente.
4. **Revisión humana.** Una fuente sincronizada no activa una fórmula hasta ser interpretada y aprobada.
5. **Jurisdicción explícita.** Las reglas nacionales, departamentales y municipales no se mezclarán.
6. **Responsabilidad negociable.** El sistema no afirmará que todos los gastos corresponden siempre a una parte.
7. **Datos del predio resueltos en servidor.** La ficha se vinculará por `slug`; un valor de URL será un supuesto, nunca un dato atribuido a la ficha.
8. **Privacidad por defecto.** Cotizaciones, identidad de las partes y documentos no serán públicos.
9. **Repetibilidad.** Un presupuesto guardado conservará una instantánea de las reglas que utilizó.

## 3. Estados y niveles de certeza

| Estado del monto | Significado | Puede calcular totales | Etiqueta pública |
|---|---|---:|---|
| `sin_dato` | No existe referencia ni cotización | No | Sin dato |
| `referencia` | Valor derivado de regla oficial revisada | Sí | Referencia oficial |
| `estimado` | Supuesto o cálculo no oficial | Sí | Estimación preliminar |
| `cotizado` | Valor informado por una entidad o profesional | Sí | Cotizado · pendiente de pago |
| `confirmado` | Valor final acreditado por factura, recibo o liquidación | Sí | Confirmado |
| `no_aplica` | Concepto descartado conscientemente | No | No aplica |

La certeza del presupuesto se comunicará por cobertura, sin un “puntaje de legalidad”:

- **Inicial:** predominan supuestos y faltan conceptos críticos.
- **Orientativo:** existen reglas vigentes, pero faltan cotizaciones.
- **Preparado para confirmar:** los conceptos críticos están cotizados.
- **Cierre documentado:** los montos aplicables están confirmados.

## 4. Modelo de datos en Strapi

### 4.1 `fuente-normativa-cierre`

Registra el documento oficial que sustenta una o más reglas. No guarda secretos.

| Campo | Tipo | Requerido | Regla |
|---|---|---:|---|
| `codigo` | string único | Sí | Ej. `SNR-NOTARIAL-2026`. |
| `titulo` | string | Sí | Nombre oficial del documento. |
| `institucion` | string | Sí | SNR, DIAN, Gobernación, alcaldía, etc. |
| `tipo` | enum | Sí | `resolucion`, `ley`, `decreto`, `ordenanza`, `concepto`, `tarifario`, `guia`. |
| `numero` | string | No | Número oficial. |
| `fecha_expedicion` | date | Sí | Fecha del acto. |
| `vigente_desde` | date | Sí | Inicio aplicable. |
| `vigente_hasta` | date | No | Nulo mientras continúe vigente. |
| `jurisdiccion_nivel` | enum | Sí | `nacional`, `departamental`, `municipal`. |
| `codigo_divipola` | string | Condicional | Obligatorio para reglas territoriales. |
| `url_oficial` | string | Sí | Enlace directo a la autoridad. |
| `archivo` | media privado | No | Copia controlada del documento. |
| `hash_documento` | string | No | Detecta cambios del archivo. |
| `estado_revision` | enum | Sí | `detectada`, `en_revision`, `aprobada`, `reemplazada`, `descartada`. |
| `revisado_por` | string | Para aprobar | Responsable de interpretación. |
| `revisado_en` | datetime | Para aprobar | Fecha de revisión. |
| `nota_interpretacion` | rich text | Sí al aprobar | Alcance, exclusiones y artículos usados. |
| `fuente_externa` | relación | No | Relación opcional con `integracion-externa`. |

### 4.2 `regla-gasto-cierre`

Representa una fórmula aplicable y revisada. La activación exige una fuente aprobada.

| Campo | Tipo | Requerido | Uso |
|---|---|---:|---|
| `codigo` | string único | Sí | Ej. `REGISTRO-COMPRAVENTA-TOL-2026`. |
| `concepto` | enum | Sí | Catálogo descrito en §5. |
| `nombre_publico` | string | Sí | Etiqueta comprensible. |
| `descripcion` | text | Sí | Qué incluye y qué excluye. |
| `tipo_acto` | enum múltiple/JSON | Sí | `compraventa`, `hipoteca`, `cancelacion`, `permuta`, `otros`. |
| `jurisdiccion_nivel` | enum | Sí | Nacional, departamental o municipal. |
| `codigo_divipola` | string | Condicional | Ámbito territorial. |
| `condiciones_partes` | JSON | Sí | Persona natural/jurídica, residente, agente retenedor u otras condiciones expresas. |
| `condiciones_predio` | JSON | No | Rural, vivienda, cuantía, exención u otras condiciones respaldadas. |
| `tipo_calculo` | enum | Sí | `fijo`, `porcentaje`, `tramos`, `fijo_mas_porcentaje`, `manual`. |
| `base_calculo` | enum | Sí | `valor_negociacion`, `avaluo_catastral`, `mayor_valor`, `cuantia_oficial`, `monto_credito`, `manual`. |
| `tasa` | decimal | Condicional | Guardada como decimal; 1% = `0.01`. |
| `valor_fijo` | decimal | Condicional | COP. |
| `tramos` | JSON | Condicional | Límites, tasa, fijo acumulado y regla de borde. |
| `minimo` / `maximo` | decimal | No | Límites permitidos por la norma. |
| `aplica_iva` | boolean | Sí | No presume la tasa; remite a regla separada/configuración vigente. |
| `redondeo` | enum | Sí | `peso`, `cien`, `mil`, `sin_redondeo`. |
| `responsable_sugerido` | enum | Sí | `comprador`, `vendedor`, `compartido`, `por_acordar`. |
| `prioridad` | integer | Sí | Resuelve reglas específicas antes que generales. |
| `vigente_desde` / `vigente_hasta` | date | Sí/No | Ventana de aplicación. |
| `estado` | enum | Sí | `borrador`, `revisada`, `activa`, `retirada`. |
| `version` | integer | Sí | Incremental e inmutable una vez usada. |
| `fuente_normativa` | relación | Sí | Documento que la sustenta. |
| `pruebas_caso` | JSON | Sí al activar | Entradas y resultados esperados. |

### 4.3 `presupuesto-cierre`

Solo se crea cuando el usuario decide guardar o enviar el ejercicio. Los cálculos anónimos permanecen en el navegador.

| Campo | Tipo | Uso |
|---|---|---|
| `uuid` | UUID único | Identificador no secuencial. |
| `propiedad` | relación opcional | Predio vinculado. |
| `evaluacion_vap` | relación opcional | Versión VAP consultada. |
| `estado` | enum | `borrador`, `cotizando`, `preparado`, `cerrado`, `archivado`. |
| `tipo_acto` | enum | Operación modelada. |
| `jurisdiccion` | JSON | Departamento, municipio y DIVIPOLA. |
| `datos_operacion` | JSON | Variables no personales de §6. |
| `partes` | JSON privado | Solo categorías necesarias, no documentos de identidad en MVP. |
| `items` | componente repetible | Detalle descrito abajo. |
| `snapshot_reglas` | JSON privado | Regla, versión, fuente y fórmula usadas. |
| `totales` | JSON | Comprador, vendedor, operación y pendientes. |
| `nivel_certeza` | enum | Estado de cobertura. |
| `consentimiento_guardado` | boolean | Obligatorio para persistir. |
| `propietario_usuario` | relación opcional | Cuenta responsable. |
| `creado_en` / `actualizado_en` | datetime | Auditoría. |

### 4.4 Componente `item-presupuesto-cierre`

| Campo | Tipo | Uso |
|---|---|---|
| `uuid` | UUID | Identidad estable. |
| `concepto` | enum | Tipo normalizado. |
| `nombre` | string | Nombre mostrado. |
| `valor` | decimal | Valor vigente del ítem. |
| `valor_referencia` | decimal | Resultado previo de la regla. |
| `moneda` | string | COP inicialmente. |
| `estado_monto` | enum | Referencia, estimado, cotizado, confirmado, etc. |
| `origen` | enum | `regla`, `ficha`, `vap`, `usuario`, `cotizacion`. |
| `responsable` | enum | Comprador, vendedor, compartido o tercero. |
| `porcentaje_comprador` | decimal | 0–100; vendedor completa el saldo cuando corresponda. |
| `regla_codigo` / `regla_version` | string/integer | Trazabilidad. |
| `fuente_codigo` | string | Trazabilidad normativa. |
| `vigente_hasta` | date | Vigencia de referencia o cotización. |
| `entidad_cotizante` | string privado | Notaría, ORIP, banco o profesional. |
| `cotizado_en` | date | Fecha de cotización. |
| `soporte` | media privado | Liquidación, factura o recibo. |
| `nota` | text privado | Contexto del usuario. |

## 5. Catálogo de conceptos

| Código | Concepto | Naturaleza inicial |
|---|---|---|
| `derechos_notariales` | Derechos notariales del acto | Regla nacional versionada |
| `iva_notarial` | IVA aplicable sobre conceptos definidos | Regla nacional separada |
| `papel_copias` | Papel notarial, copias y expedición | Referencia/cotización |
| `derechos_registrales` | Derechos de registro ORIP | Regla nacional versionada |
| `impuesto_registro` | Impuesto departamental de registro | Regla territorial |
| `retencion_fuente` | Retención según naturaleza de partes y acto | Regla tributaria condicional |
| `certificados` | Tradición, paz y salvos y otros | Cotización o tarifa vigente |
| `estudio_titulos` | Revisión jurídica | Cotización privada |
| `avaluo` | Avalúo comercial o bancario | Cotización privada |
| `credito` | Estudio, garantías y cargos financieros | Cotización bancaria |
| `constitucion_hipoteca` | Acto hipotecario | Reglas/cotizaciones específicas |
| `cancelacion_gravamen` | Cancelación y levantamiento | Reglas/cotizaciones específicas |
| `saneamiento` | Actuaciones detectadas por VAP | Estimación/cotización, nunca automática |
| `comision_intermediacion` | Comisión pactada | Condición contractual interna |
| `otros` | Concepto identificado por el usuario | Manual |

## 6. Variables de entrada

### Operación y predio

| Variable | Tipo | Fuente preferente | Requerida |
|---|---|---|---:|
| `propertySlug` | string | Ficha | No |
| `valorNegociacion` | COP | Usuario/negociación | Sí |
| `avaluoCatastral` | COP | VAP/documento | Según regla |
| `cuantiaOficial` | COP | Notaría/liquidación | No |
| `tipoActo` | enum | Usuario | Sí |
| `fechaEstimadaCierre` | date | Usuario | Sí |
| `departamento` | string | Ficha/DIVIPOLA | Sí |
| `municipio` | string | Ficha/DIVIPOLA | Sí |
| `codigoDivipola` | string | Ficha | Sí para reglas territoriales |
| `incluyeOtrosActos` | boolean | Usuario | Sí |
| `actosAdicionales` | enum[] | Usuario | Condicional |

### Partes y acuerdo

| Variable | Valores | Motivo |
|---|---|---|
| `tipoComprador` | natural/jurídica/otra | Selección de reglas. |
| `tipoVendedor` | natural/jurídica/otra | Selección de reglas. |
| `condicionFiscalDeclarada` | opciones normativas versionadas/no sé | No inferir retención. |
| `distribucionGastos` | acuerdo por concepto | No imponer costumbre como obligación. |
| `exencionDeclarada` | sí/no/no sé | Activa revisión, no exención automática. |

### Financiación

| Variable | Tipo | Uso |
|---|---|---|
| `usaFinanciacion` | boolean | Activa bloque financiero. |
| `montoCredito` | COP | Base de reglas hipotecarias. |
| `constituyeHipoteca` | boolean | Añade acto. |
| `cancelaHipotecaExistente` | boolean | Añade costos del vendedor o según acuerdo. |
| `costosBancoCotizados` | COP | Cotización privada. |

## 7. Motor de cálculo

El motor será una función pura y compartida entre servidor y frontend. Recibe operación, reglas activas en una fecha y valores manuales; devuelve ítems y explicaciones.

### Selección de regla

```text
reglas vigentes en fecha de cierre
∩ tipo de acto
∩ jurisdicción
∩ condiciones de partes
∩ condiciones del predio
→ ordenar por especificidad y prioridad
→ una regla activa por concepto y versión
```

Si dos reglas de igual prioridad compiten, el cálculo se bloquea para ese concepto y lo marca **Revisión requerida**.

### Base de cálculo

```text
valor_negociacion = valor ingresado o precio de ficha aceptado por el usuario
avaluo_catastral = valor documentado, nunca inferido
mayor_valor = max(valor_negociacion, avaluo_catastral)
cuantia_oficial = valor informado por entidad competente
monto_credito = capital financiado declarado
```

La base aplicable la define cada regla; la interfaz explica cuál utilizó.

### Fórmulas permitidas

```text
fijo                 = valor_fijo
porcentaje           = base × tasa
fijo_mas_porcentaje  = valor_fijo + (base × tasa)
tramos                = suma de cada segmento según límites y tasas versionadas
manual                = valor ingresado/cotizado
```

Después se aplican únicamente el mínimo, máximo y redondeo definidos por la misma versión de regla.

### Reparto

```text
monto_comprador_item = valor_item × porcentaje_comprador / 100
monto_vendedor_item  = valor_item - monto_comprador_item
```

El reparto sugerido es editable y se guarda como acuerdo, no como afirmación legal.

### Totales

```text
gastos_comprador = Σ monto_comprador_item
gastos_vendedor  = Σ monto_vendedor_item
gastos_operacion = gastos_comprador + gastos_vendedor

capital_comprador = valor_negociacion + gastos_comprador
neto_vendedor     = valor_negociacion - gastos_vendedor - obligaciones_pagadas_en_cierre

pct_comprador = gastos_comprador / valor_negociacion × 100
pct_vendedor  = gastos_vendedor / valor_negociacion × 100
pct_operacion = gastos_operacion / valor_negociacion × 100
```

Las obligaciones pagadas en cierre —por ejemplo saldo de deuda— se presentan separadas de los gastos para no inflar el costo de transacción.

### Cobertura

```text
cobertura = conceptos aplicables con valor / conceptos aplicables
confirmacion = conceptos confirmados / conceptos aplicables
```

El nivel de certeza se deriva de cobertura y estados, no del tamaño de los montos.

## 8. Fuentes nuevas y ciclo de actualización

| Fuente | Autoridad | Contenido | Método | Frecuencia | Activación |
|---|---|---|---|---|---|
| Tarifas notariales | SNR | Derechos, actos, adicionales y exclusiones | Catálogo/archivo oficial | Anual y por novedad | Revisión jurídica/operativa |
| Tarifas registrales | SNR | Derechos de registro | Catálogo/archivo oficial | Anual y por novedad | Revisión jurídica/operativa |
| Normograma tributario | DIAN | Retenciones y condiciones de las partes | Consulta manual asistida | Mensual y alerta normativa | Revisión tributaria |
| Estatuto de rentas Tolima | Gobernación | Impuesto de registro y reglas territoriales | Archivo/portal oficial | Anual y por ordenanza | Revisión territorial |
| Rentas municipales | Alcaldías | Paz y salvos o cobros pertinentes | Catálogo manual | Semestral | Solo municipios operados |
| Tarifarios privados | Notaría, banco, abogado, perito | Cotización del caso | Carga del usuario/equipo | Por cotización | Nunca se vuelve regla general |

Fuentes iniciales oficiales:

- SNR, tarifas notariales 2026: `https://www.supernotariado.gov.co/prensa/noticias/ya-estan-en-vigencia-las-nuevas-tarifas-notariales/`
- SNR, tarifas registrales 2026: `https://www.supernotariado.gov.co/prensa/noticias/supernotariado-actualiza-tarifas-registrales/`
- SNR, trámites y resoluciones tarifarias: `https://www.supernotariado.gov.co/atencion-servicios-ciudadania/tramites-y-servicios/`
- DIAN, concepto 11625 de 2025: `https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_11625_2025.htm`
- DIAN, concepto 5148 de 2026: `https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_5148_2026.htm`
- Gobernación del Tolima, impuesto de registro: `https://tolima.gov.co/hacienda/rentas-e-ingresos/impuestos/impuesto-de-registro`

El hub actual `integracion-externa` catalogará y vigilará las fuentes. Las reglas interpretadas vivirán en `regla-gasto-cierre`; no se modelarán como observaciones numéricas genéricas de `dato-externo`.

Ciclo:

```text
detectar documento nuevo o cambio de hash
→ crear fuente en estado detectada
→ comparar vigencia y documento anterior
→ interpretar fórmulas y casos
→ revisión humana
→ ejecutar casos de prueba
→ activar nueva versión en su fecha
→ retirar versión anterior sin borrarla
→ invalidar caché del planificador
```

## 9. Conexiones

### Ficha de propiedad

La ficha enviará solo `slug`. El servidor resolverá precio, operación, municipio, departamento, DIVIPOLA y relación VAP. El usuario deberá confirmar el precio como valor de negociación; no se asumirá que precio publicado equivale a cuantía oficial.

### VAP

VAP aportará únicamente información pública, vigente y pertinente:

- estado documental y asuntos pendientes;
- gravámenes o diferencias publicables;
- necesidad de saneamiento;
- costo de saneamiento registrado como estimación o cotización;
- fecha y versión del expediente.

VAP no calculará tarifas ni declarará lista la operación. Los hallazgos crearán ítems pendientes, nunca costos inventados.

### Explorador de usos y escenarios

El Planificador enviará:

- `capital_comprador` como costo inicial de adquisición;
- gastos confirmados y estimados por separado;
- costos de saneamiento;
- versión y fecha del presupuesto.

El Explorador conservará esos valores como referencia de cierre y permitirá convertirlos en supuestos sin modificar el presupuesto original.

### Contacto y acompañamiento

El CTA enviará un resumen estructurado: predio, etapa, conceptos pendientes y autorización de contacto. No enviará documentos adjuntos por correo; estos permanecerán en almacenamiento privado.

## 10. Flujo de interfaz

1. **Contexto:** elegir predio o cálculo libre; confirmar ubicación, valor y fecha estimada.
2. **Operación:** indicar acto, partes, financiación y actos adicionales.
3. **Presupuesto:** ver conceptos aplicables con procedencia, fórmula, vigencia y reparto editable.
4. **Cotizaciones:** reemplazar referencias por valores cotizados, entidad y fecha.
5. **Resultado:** capital comprador, neto vendedor, gastos, pendientes y cobertura.
6. **Acciones:** imprimir, guardar con consentimiento, solicitar acompañamiento o enviar costos al Explorador.

En móvil se usará un paso por pantalla y resumen fijo compacto. En escritorio, formulario a la izquierda y expediente de costos a la derecha. Los conceptos se agruparán por Notaría, Registro e impuestos, Financiación, Documentación y Otros.

## 11. API y contratos

| Endpoint | Método | Función |
|---|---|---|
| `/api/tierras/gastos-cierre/contexto?slug=` | GET | Predio, VAP público y jurisdicción segura. |
| `/api/tierras/gastos-cierre/reglas` | POST | Devuelve reglas aplicables y explicaciones; no datos privados. |
| `/api/tierras/gastos-cierre/calcular` | POST | Cálculo reproducible del servidor para guardar o compartir. |
| `/api/tierras/gastos-cierre/presupuestos` | POST | Guarda con consentimiento y autenticación/folio seguro. |
| `/api/tierras/gastos-cierre/presupuestos/:uuid` | GET/PATCH | Consulta o actualización autorizada. |

El cálculo instantáneo puede ejecutarse en navegador con el mismo módulo puro. Todo presupuesto persistido se recalcula en servidor y guarda el snapshot de reglas.

## 12. Validaciones y seguridad

- Valor y montos positivos dentro de límites seguros.
- Tasas entre 0 y 1; reparto entre 0 y 100.
- DIVIPOLA obligatorio para reglas territoriales.
- Una sola versión activa por concepto, condiciones, territorio y fecha.
- No activar reglas sin fuente aprobada y casos de prueba.
- No aceptar del navegador `origen=ficha`, `origen=VAP` ni `confirmado` sin validación del servidor.
- Archivos privados, tipos permitidos, límite de tamaño y análisis de contenido.
- No guardar cédulas, datos fiscales detallados ni documentos de las partes en el MVP.
- Escapar todo contenido del CMS y no construir fórmulas evaluables como código.
- Registro de quién aprobó, modificó o retiró una regla.

## 13. Migración y compatibilidad

- Crear la ruta nueva y mantener la anterior como redirección 301 de un salto.
- Sustituir enlaces en menú, ficha, centro de herramientas, ayuda, sitemap y mapa RAG.
- `?valor=` seguirá aceptándose solo como **supuesto de URL**.
- `?slug=` será el único medio para atribuir datos a una ficha.
- El sumador manual actual se conservará dentro del modo “Ya tengo cotizaciones”.
- No persistir ejercicios anteriores porque hoy solo existen en memoria del navegador.

## 14. Entregas

| Entrega | Trabajo | Criterio de salida |
|---|---|---|
| 1. Modelo y motor | Colecciones, enums, función pura, validaciones y casos de prueba | Reglas versionadas reproducen casos aprobados sin interfaz. |
| 2. Contexto y migración | Ruta nueva, redirección, ficha por slug y navegación | Ningún valor de URL se atribuye a la ficha. |
| 3. Presupuesto preliminar | Flujo de operación, reglas, reparto y resultados | Calcula con explicación y marca pendientes. |
| 4. VAP y Explorador | Hallazgos, saneamiento, capital inicial y procedencia | Los datos viajan sin perder origen ni modificar fuentes. |
| 5. Cotizaciones | Estados, entidad, fecha, adjuntos privados y comparación | Referencia, cotización y confirmado quedan separados. |
| 6. Fuentes y operación | Catálogo, detección, revisión y activación de versiones | Actualización anual no exige editar el frontend. |
| 7. Verificación | Accesibilidad, seguridad, cálculos, rutas y restauración | Compilación y criterios de aceptación completos. |

## 15. Pruebas

### Motor

- Regla fija, porcentaje, tramos, mínimo, máximo y redondeo.
- Regla nacional frente a territorial más específica.
- Dos reglas competidoras bloquean el concepto.
- Vigencia pasada, futura y cambio de año.
- Persona natural frente a jurídica sin inferir condición desconocida.
- Reparto 50/50, personalizado y por acordar.
- Actos adicionales y financiación.
- Cálculo con un concepto sin dato.
- Diferenciar deuda pagada en cierre de gasto de operación.

### Integraciones

- Ficha completa, incompleta y URL modificada.
- Propiedad con y sin VAP publicable.
- VAP vencido o en cuarentena.
- Explorador recibe capital y procedencia correctos.
- Fuente reemplazada conserva presupuesto histórico.
- Fallo de hub no impide usar cotizaciones manuales.

### Interfaz

- Cálculo libre y desde ficha.
- Móvil, escritorio, teclado y lector de pantalla.
- Resultado vacío y conceptos pendientes.
- Edición de reparto y restauración de referencia.
- Impresión sin controles interactivos.
- Guardado solo después de consentimiento.

## 16. Criterios de aceptación

- La herramienta explica qué calcula y qué no.
- Ninguna cifra oficial carece de fuente, versión y vigencia.
- Ninguna regla territorial se aplica fuera de su jurisdicción.
- Los datos de ficha se resuelven por `slug` en servidor.
- VAP aporta hallazgos y evidencia, no tarifas inventadas.
- El usuario puede reemplazar referencias por cotizaciones sin perder el valor anterior.
- Comprador y vendedor ven por separado sus cifras y pendientes.
- El capital del comprador puede enviarse al Explorador con procedencia.
- La ruta histórica redirige una sola vez.
- Un presupuesto histórico no cambia cuando se activa una nueva tarifa.
- La compilación, validaciones del motor y recorridos críticos pasan.

## 17. Decisiones que deben aprobarse antes de activar fórmulas

1. Responsable interno autorizado para interpretar y aprobar reglas notariales, registrales y tributarias.
2. Alcance territorial inicial: Tolima completo o municipios priorizados.
3. Qué conceptos privados se mostrarán como rangos y cuáles solo mediante cotización.
4. Política de conservación y eliminación de presupuestos y soportes.
5. Condiciones para compartir un presupuesto con asesores o partes de la operación.

Hasta resolver estas decisiones, puede publicarse el nuevo flujo con cotizaciones manuales y reglas en estado borrador, pero no deben presentarse cálculos normativos automáticos como referencias oficiales activas.
