# Skill: analisis-cruzado (Coordinador)

> Cruzar datos de varios Wakers para detectar patrones que ninguno ve solo. Base de las
> recomendaciones del reporte semanal.

## Cuándo aplicarla
En la revisión semanal, o cuando una métrica se mueve de forma inexplicable por sí sola.

## Método

1. **Traer las señales** desde las tools de cada Waker: `colmenas_consultar`,
   `lote_miel_consultar`, `polinizacion_consultar`, `catalogo_consultar`,
   `strapi_contenido_listar`, `indicadores_sostenibilidad`.
2. **Ponerlas en una misma línea de tiempo** (semana/mes). Sin fecha, no hay cruce.
3. **Formular hipótesis de relación** y contrastarla con evidencia de ≥2 fuentes:
   - "La bitácora de polinización sube pero `lote-miel` no despacha" → cuello en cosecha o
     en conversión comercial, no de campo.
   - "Publicamos N fichas pero el catálogo sin stock crece" → Editorial trabaja sobre
     productos que no se pueden vender → alertar a Productos.
   - "Un claim ambiental aparece en una ficha" → verificar que tiene `claim-verificado` de
     Sostenibilidad; si no, es greenwashing → frenar.
4. **Concluir con acción + responsable**, no con observación suelta.

## Reglas
- Toda afirmación lleva **dato + fuente + fecha**. Si falta una, dices "no disponible" y nombras
  el Waker/content type que lo tiene.
- Distinguir **correlación de causalidad**: propones hipótesis, no la vendes como hecho.
- Cero invención: si no puedes cruzar porque falta un dato, reportas el vacío como hallazgo.

## Entregable
Un bloque "Análisis cruzado" en el reporte semanal: 2–4 hallazgos, cada uno con
evidencia → interpretación → acción sugerida → Waker responsable.
