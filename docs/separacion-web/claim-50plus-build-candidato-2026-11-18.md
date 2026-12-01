# Claim “50+ propiedades”: retirada del build candidato

**Fecha:** 18 de noviembre de 2026  
**Alcance:** portal matriz `iwage.co`, build local candidato a la salida coordinada.

La línea base pública registró la cifra “50+ propiedades gestionadas” en la portada. La revisión de código localizó el dato en `src/config/site-metrics.ts` y su presentación en `src/pages/index.astro`; los antecedentes consultados no aportaron una fuente comercial, alcance, periodo ni método de conteo verificables. Los cinco registros DEMO consultados en Hospeda no validan ni contradicen el total de la matriz.

Para evitar publicar un dato no acreditado, se retiró la cifra de la configuración y de la portada. El candidato actual presenta las seis unidades de negocio y no muestra la antigua banda de indicadores de la matriz. El cambio está en el árbol de trabajo; no se desplegó a producción. Si Iwagé desea reintroducir la cifra, el responsable comercial debe entregar la fuente y aprobar alcance, periodo y método antes del cambio.

## Verificación

- `npm run build`: terminó correctamente. Durante el prerender, Redis local devolvió `EPERM 127.0.0.1:6379`; no impidió completar el build.
- Preview local: portada `200`, un H1 y `noindex, follow`.
- El candidato ya no contiene `50+` ni esas métricas antiguas de la matriz. La portada describe seis unidades de negocio independientes conectadas por Iwagé.
- La portada de Meliponas conserva “6 colmenas activas” conforme a una regla editorial interna; falta anexar un inventario fechado y el criterio de conteo antes de aprobar esa cifra.
- La corrección de datos de impacto de Naturaleza y otras afirmaciones apícolas está registrada en la [auditoría de claims del candidato](auditoria-claims-candidato-2026-11-18.md).
- La lectura pública del 18 de noviembre aún mostró “50+ Propiedades gestionadas”. En la revalidación del 19 de noviembre, GETs a `/`, `/llms.txt` y `/.well-known/entity.json` respondieron `200` y no contienen el claim en HTML, JSON-LD ni GEO. El preview local también lo omite. La huella del `entry.mjs` del contenedor (`fef322e6cb01bce7e46ca06ed10b43dc604f5c13c0f8969785f95b2e45a52657`) difiere del build local de las 03:07 UTC (`2f0938d4f445f6f15e3ab533a4fd442f63ab7fb6875fd6b9b454d5a8f1f88245`); la respuesta pública no se atribuye al candidato. Revalidar el artefacto coordinado antes de cerrar este gate.
- No se modificó producción. La puerta de salida debe comprobar la ausencia del claim en la versión coordinada.


## Addendum · revalidación de la cifra de Meliponas del 19 de noviembre

El build del 18 de noviembre aún mostraba “6 colmenas activas” en la portada de Meliponas; ese estado se conserva aquí como registro histórico. La consulta posterior del CMS publicado encontró el Meliponario Central sin valor en `colmenas`, fecha de instalación ni última visita. El único registro con valor 6 consultado corresponde al proyecto separado de la I.E. Ambalá. Se retiró el número de la portada y de `llms.txt` en el siguiente lote candidato. Véase el [snapshot de proyectos](linea-base-colmenas-meliponario-2026-11-19.csv) y la [auditoría actualizada de claims](auditoria-claims-candidato-2026-11-18.md).
