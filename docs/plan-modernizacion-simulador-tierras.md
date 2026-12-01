# Plan de modernización del Explorador de usos y escenarios de Tierras

> Estado: primera versión operativa implementada el 18 de noviembre de 2026. La ruta canónica, el contexto de ficha, las señales de potencialidad, las referencias compatibles y la comparación de escenarios están activas; las ampliaciones dependen de nuevas fuentes sincronizadas y datos reales de operación.

## Nombre y enfoque

El nombre público será **Explorador de usos y escenarios del predio**. En espacios reducidos se usará **Explorador de escenarios**. El título SEO será **Explorador de usos y escenarios rurales · Iwagé Tierras**.

El cambio responde a la función completa de la herramienta. La experiencia empieza por el predio y el uso que la persona quiere analizar, reúne las condiciones que lo favorecen o limitan, incorpora datos de la ficha y referencias territoriales, y finalmente permite construir escenarios económicos editables. El resultado ayuda a comprender qué puede sostener cada uso, qué información lo respalda y qué variables cambian el resultado.

El recorrido tendrá cuatro momentos visibles:

1. **Elige el uso.** Producción agropecuaria, turismo rural, vivienda campestre, trabajo remoto o patrimonio.
2. **Revisa las condiciones.** Señales del predio, información disponible, vacíos y referencias territoriales relacionadas con el uso.
3. **Construye el escenario.** Selecciona cultivo, estancia o modelo, revisa los valores precargados y modifica los supuestos.
4. **Compara y decide.** Examina resultados, variables sensibles, condiciones necesarias y asuntos que requieren información adicional.

La primera pantalla evitará presentar una cifra aislada de rentabilidad. Mostrará el uso, los datos disponibles y el alcance del escenario antes de calcular. Los resultados usarán nombres descriptivos como ingreso estimado del escenario, costos incluidos, saldo antes de otros costos y capital considerado.

La ruta pública propuesta será `/tierras/herramientas/explorador-escenarios`. La ruta actual `/tierras/herramientas/roi-calculator` se conservará como redirección de un solo salto, trasladando sus parámetros compatibles. Durante la implementación se actualizarán el menú, la portada de Tierras, el laboratorio, las fichas de propiedades, los enlaces internos, el sitemap, el título y los metadatos.

## Resultado esperado

Desde una ficha, la persona puede elegir un uso del predio, ver qué datos respaldan ese uso y construir un escenario con supuestos editables. Cada cifra identifica su origen. Desde el catálogo de herramientas también se puede empezar sin predio, eligiendo el uso y diligenciando los datos necesarios. Ambas entradas convergen en el **Explorador de usos y escenarios del predio**.

## Punto de partida

La herramienta actual se presenta como **Simulador de escenarios rurales** y su ruta técnica contiene `roi-calculator`, aunque calcula agricultura, ganadería, turismo, arriendo y cambio de valor. Desde la ficha recibe un escenario sugerido por perfil y algunos valores mediante la URL. Actualmente elige un cultivo por defecto y presenta las referencias oficiales en un panel separado del campo al que podrían servir. Una URL editada puede conservar la apariencia de dato publicado. Además, la ficha envía el DIVIPOLA por `codigo_geografico`, campo que para IDEAM identifica una estación.

El [hub compartido](arquitectura-datos-externos.md) ya tiene programador, historial, reglas de conversión y API de consulta. El repositorio define un conector mensual para las normales climatológicas del IDEAM en Tolima. Antes de usarlo en la interfaz, queda por confirmar una primera carga correcta en el entorno de publicación. EVA, primer mercado, SIPSA y EMA siguen en catálogo mientras se habilitan y verifican sus conectores. El simulador debe funcionar con sus datos de ficha y supuestos desde la primera entrega.

## Usos, escenarios y referencias

| Uso del predio | Escenario y entradas | Referencias previstas |
| --- | --- | --- |
| Producción agropecuaria | Agricultura por cultivo y área dedicada, rendimiento, precio de venta y costos. Ganadería conserva su cálculo separado por animales, ciclo y costos. | EVA para rendimiento municipal por cultivo y corte. Primer mercado para precio de primera comercialización. SIPSA mayorista e insumos se muestran por separado, con producto, presentación y plaza. Las normales IDEAM dan contexto de temporada. |
| Turismo rural | Alojamiento por unidad, tarifa, noches disponibles, ocupación y costos. Distinguir operación existente de un proyecto por montar. | Tarifa de una estancia vinculada, activa y publicada como dato de ficha. EMA como referencia regional con su periodo y población cubierta. Clima como contexto estacional. |
| Vivienda campestre y trabajo remoto | Lectura de habitabilidad, servicios, acceso y conectividad. Mostrar arriendo cuando el usuario elija evaluar ese modelo. | Canon publicado cuando corresponda. Las mediciones de señal del predio tienen prioridad en la lectura de conectividad. |
| Patrimonio | Cambio de valor con precio de partida, horizonte y tasa anual elegida, incluyendo tasas negativas. | Rangos territoriales de UPRA como contexto de precio cuando haya cobertura y escala compatibles. La tasa de cambio de valor la define el usuario. |

Cada escenario enlaza las señales del [modelo de potencial](../src/lib/tierras-potenciales.ts) con los datos disponibles de la ficha. Agua, suelo, acceso, energía y demás condiciones muestran su evidencia o la ausencia del dato. La recomendación inicial parte del uso elegido en la ficha y se puede cambiar. Los perfiles sirven de orientación y cada predio puede ofrecer varios usos.

## Política de datos y comparabilidad

- **Dato de ficha.** Resolver el predio publicado por su slug en el servidor. Precargar solo los datos asociados al escenario seleccionado y mostrar el origen por campo. Mantener los parámetros de enlaces anteriores como supuestos editables si no se pueden contrastar con la ficha. Cargar la tarifa de la estancia seleccionada y ofrecer todos los cultivos publicados que apliquen.
- **Referencia externa.** Consultar el hub por indicador, periodo, escala y ubicación. Aplicar también cultivo, presentación, mercado y moneda cuando correspondan. Usar `codigo_divipola` para municipio y `codigo_geografico` con el nivel estación para IDEAM. Cuando haya coordenadas, seleccionar estaciones dentro de una cobertura definida y mostrar distancia y altitud. Sin coincidencia clara, pedir una ubicación o dejar el campo manual.
- **Uso en el cálculo.** Mostrar una referencia junto al campo y permitir aplicarla con una acción expresa únicamente cuando sea vigente y compatible con lo que el campo calcula. Conservar valor original, conversión, fuente, corte y ámbito. Por ejemplo, convertir t/ha a kg/ha con una regla explícita y mostrar el valor de origen. Para precios, exigir la misma moneda, unidad y etapa comercial. El indicador `comparable` del hub habilita revisar la equivalencia de la unidad. La aplicación valida además que coincidan las demás dimensiones.
- **Contexto territorial.** Mostrar normales históricas, indicadores regionales y cartografía como información de contexto con su alcance y periodo. Los datos vencidos pueden consultarse como históricos. Si falla el hub, conservar el escenario editable y mostrar que la consulta está temporalmente indisponible. Si el dato falta, ofrecer entrada manual y ejemplos identificados como ilustrativos.
- **Trazabilidad.** El resultado conserva los valores efectivamente utilizados, su origen y los supuestos editados. Una actualización del hub no reemplaza valores ya aplicados durante la sesión. Cualquier edición cambia el origen del valor a supuesto del usuario y permite restaurar el dato de partida.

## Orden de implementación

| Entrega | Trabajo | Criterio de salida |
| --- | --- | --- |
| 1. Nombre, ruta y base del escenario | Aplicar **Explorador de usos y escenarios del predio** en interfaz y metadatos. Crear la ruta pública nueva y redirigir la anterior conservando parámetros compatibles. Extraer cálculos y reglas por escenario. Resolver el contexto de la ficha en servidor. Ofrecer selector de usos, cultivo o estancia. Mantener entradas editables y una salida útil cuando falten datos. | Menú, portada, laboratorio y fichas usan el nombre nuevo. La ruta anterior llega al explorador en un salto. El mismo predio abre cada uso desde su ficha. Los valores publicados y los supuestos tienen origen visible. El resultado separa ingresos, costos incluidos y saldo por periodo. |
| 2. Referencias junto al campo | Adaptar el contrato del hub. Mostrar procedencia, corte, ámbito y vigencia junto a los campos. Empezar con el contexto climático cuando haya una primera carga confirmada y habilitar la aplicación de cifras por indicador a medida que sus fuentes cumplan la política de datos. | Una referencia compatible requiere aceptación. Una referencia vencida, con otra presentación o de un ámbito inadecuado queda fuera del cálculo. Si el hub falla, el escenario sigue funcionando. |
| 3. Comparación y sensibilidad | Agregar escenario base y hasta dos variantes del mismo uso. Mostrar diferencias en COP y los supuestos que cambian. En agricultura priorizar sensibilidad a rendimiento y precio. En turismo priorizar tarifa y ocupación. | Las variantes comparten periodo y unidades. El usuario puede identificar qué entrada explica cada diferencia. El cálculo distingue saldo operativo, inversión inicial y gastos pendientes de incluir. |
| 4. Activación de fuentes | Priorizar UPRA EVA y primer mercado para agricultura, luego SIPSA y DANE EMA. Para cada uno, validar el corte contra el original, documentar conversión y alcance, confirmar el ciclo y habilitar el indicador correspondiente. Las capas espaciales pasan por el procesamiento del hub antes de llegar al simulador. | Cada serie habilitada tiene carga comprobada, procedencia visible y reglas de admisión por campo. Un fallo de actualización conserva la última carga con la vigencia que corresponda. |

Las entregas 1 y 2 forman el primer lanzamiento, con el panel climático condicionado a que haya datos disponibles. Las cargas de mercado pueden avanzar en paralelo con el comparador.

## Validación para publicación

- Revisar una ficha agrícola con varios cultivos y otra con estancia publicada. Confirmar que se puede elegir el registro y editar las cifras precargadas. Probar también una ficha incompleta y el acceso directo sin predio.
- Confirmar que el nombre **Explorador de usos y escenarios del predio** aparece en navegación, título, encabezado y llamadas desde las fichas. Verificar la ruta canónica, el sitemap y la redirección de la ruta anterior con sus parámetros.
- Verificar un cálculo de cada escenario con valores conocidos, incluidos cero válido, costos superiores a ingresos, porcentajes fuera de rango y cambio de valor negativo. Mostrar la fórmula y el periodo de cálculo junto al resultado.
- Comparar una referencia con el registro original del hub y simular ausencia, vencimiento y fallo de consulta. Confirmar que una URL modificada no atribuya sus cifras a la ficha.
- Revisar en móvil y con teclado el recorrido desde la ficha hasta el resultado, el cambio de uso, la selección de referencias y el retorno a la propiedad.
- Medir aperturas desde ficha, generación de resultado, aplicación de referencias y retorno a la ficha. Registrar eventos sin incluir supuestos financieros ni datos personales.
