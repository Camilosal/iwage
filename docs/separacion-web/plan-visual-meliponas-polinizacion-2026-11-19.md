# Arquitectura visual — MEL-POL-2026-11-19

- **Título de la pieza:** Fichas de consulta de polinización por cultivo
- **Intención y audiencia:** Explicar a productores qué información compartir y qué acuerda Iwagé antes de prestar el servicio.
- **Fuente del brief:** Fichas publicadas de Café, Aguacate, Mora, Cítricos, Tomate y Fresa; auditoría de claims y consulta GET de CMS del 19 de noviembre.
- **Versión/commit del contenido revisado:** árbol de trabajo candidato sobre base 42b360f; sin commit ni publicación.
- **Decisión visual:** requiere visuales
- **Justificación:** La ficha explica un proceso secuencial y un conjunto de parámetros. El proceso ya usa una lista HTML numerada. No se deben graficar tarifas, densidades ni plazos mientras los datos reales no estén aprobados.
- **Estado global:** pendiente_validacion

## Mapa del recorrido

| Sección / ubicación | Pregunta que debe entender el lector | Tipo de artefacto | Visual ID | Propósito |
|---|---|---|---|---|
| Parámetros internos de referencia | ¿Qué precio, capacidad y condiciones están publicados para este cultivo? | Lista de definiciones HTML con estado vacío explícito; completar solo con campos aprobados de CMS | MEL-POL-PARAM-01 | Informar |
| Cómo se prepara una propuesta | ¿Qué ocurre desde la consulta hasta el seguimiento acordado? | Lista HTML ordenada de cuatro etapas | MEL-POL-FLUJO-01 | Explicar y activar |

## Especificación por visual

| Campo | MEL-POL-FLUJO-01 |
|---|---|
| plan_id + visual_id | MEL-POL-2026-11-19 / MEL-POL-FLUJO-01 |
| Tipo / patrón | V-FLU, secuencia operativa |
| Pregunta que resuelve | ¿Cómo pasa una consulta de predio a una propuesta y un posible servicio? |
| Mensaje de una frase | La consulta no reserva fecha ni contrata el servicio; el alcance y las variables se acuerdan por escrito antes de ejecutar. |
| Datos y claim_id | OPS-MEL-POL; copy actual de src/pages/meliponas/polinizacion/[slug].astro |
| Tipo de procedencia | CONCEPTUAL para el orden de pasos; el procedimiento es una regla interna pendiente de aprobación del responsable |
| Fórmulas / unidades / alcance | Sin fórmulas ni magnitudes. Aplica a consultas de los seis cultivos; no promete resultado de cosecha ni rendimiento. |
| Composición propuesta | 1. Enviar datos del predio. 2. Revisar el caso. 3. Acordar alcance, cálculo, fechas y responsabilidades. 4. Ejecutar y registrar únicamente las variables acordadas. |
| Formato web | Lista HTML ordenada, con texto visible y numeración semántica |
| Alternativa accesible | El contenido completo se lee como texto; no depende de iconos ni color. |
| Riesgo y revisión | No debe sugerir reserva automática, aceptación del caso, garantía o resultado. Responsable de Meliponas debe confirmar el proceso. |
| Derivaciones | Ninguna preparada; cualquier versión para WhatsApp/PDF debe conservar límites y estado del procedimiento. |
| Evidencia de producción | Producido en la página candidata; no publicado |
| Evidencia de QA | La consulta se validó con API simulada y Chromium local. Captura móvil específica no verificada. |

| Campo | MEL-POL-PARAM-01 |
|---|---|
| plan_id + visual_id | MEL-POL-2026-11-19 / MEL-POL-PARAM-01 |
| Tipo / patrón | V-TAB, parámetros operativos |
| Pregunta que resuelve | ¿Qué condiciones y variables se conocen para el cultivo consultado? |
| Mensaje de una frase | La ficha indica de forma explícita cuando tarifa y capacidad aún no están publicadas. |
| Datos y claim_id | OPS-MEL-POL; GET CMS del 19 nov. y línea base de seis fichas |
| Tipo de procedencia | Sin datos publicados; no dibujar valores DEMO como datos reales |
| Fórmulas / unidades / alcance | Tarifa, densidad, plazos, área, logística y condiciones solo se muestran cuando la unidad los apruebe y publique. |
| Composición propuesta | Lista de definiciones HTML para valores existentes; cuando no hay valores, aviso textual que remite a una propuesta por predio. |
| Formato web | HTML semántico; no gráfico |
| Alternativa accesible | Etiquetas y valores en texto; el estado vacío es texto explícito. |
| Riesgo y revisión | Valores sintéticos de QA no pueden pasar a producción ni a JSON-LD. Responsable de Meliponas debe aprobar el origen y alcance de cada cifra. |
| Derivaciones | Ninguna hasta tener datos y autorización |
| Evidencia de producción | El estado vacío está producido en la página candidata; los valores solo existen en staging de QA con marca DEMO |
| Evidencia de QA | Los seis registros DEMO de staging se etiquetaron y aislaron; producción devolvió las seis fichas sin esos parámetros |

## Gate visual antes de 5-Listo

- [x] El proceso está producido como lista HTML semántica.
- [x] No se publican valores sintéticos ni resultados de polinización.
- [x] El estado sin tarifa/capacidad tiene alternativa textual clara.
- [ ] La unidad aprueba el procedimiento y cada parámetro que desee publicar.
- [ ] Se revisa la legibilidad móvil en una captura de viewport.
- [ ] Se verifica entrega real del formulario de consulta.
- [x] El CTA existente apunta al formulario de Meliponas con motivo de polinización preseleccionado.

**Dictamen:** PENDIENTE
