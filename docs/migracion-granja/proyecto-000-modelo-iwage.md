# Proyecto 0 · diagnóstico y mapa de migración

Fecha del inventario: 10 de noviembre de 2026.

## Diagnóstico antes de cambios

El repositorio de producción es Astro 7 para el frontend y Strapi 5 con PostgreSQL para el CMS. El checkout remoto estaba limpio en la rama master, 39 commits por delante de origin/master. Astro y Strapi están desplegados como los servicios iwage_web e iwage_strapi.

El CMS publica seis subsistemas, nueve proyectos experimentales y 18 registros en la colección Experimentos. Ocho son ensayos de tipo experimento y diez son fichas heredadas clasificadas como documentación o investigación documental. Las líneas de investigación son un componente repetible del proyecto, no una colección separada. Hay 58 bitácoras publicadas y 24 archivos Markdown locales en Publicaciones/Granja.

El esquema ya contiene las relaciones necesarias entre subsistema, proyecto, experimento, evidencia y bitácoras. Las rutas dinámicas de Astro muestran la cartera en /granja/proyectos y las fichas en /granja/proyectos/[slug] y /granja/experimentos/[slug]. El sitio calcula listados, filtros, estados y contadores desde Strapi. Las páginas de las cuatro fichas reasignadas siguen accesibles en /granja/documentacion/[slug], y sus destinos canónicos actuales permanecen sin cambio.

La brecha era editorial y de cartera. No existía PRO-000. Cuatro fichas documentales publicadas carecían de proyecto padre. Tres se pueden asignar al Proyecto 0. Bioarquitectura tiene una relación de bitácora pendiente de publicación y se enlaza como antecedente sin publicar esa edición. Las otras seis ya pertenecían a proyectos existentes. Las rutas canónicas están declaradas por ficha y algunas apuntan a la página del subsistema o a un índice. Se conservarán esos destinos.

## Mapa de migración

| Contenido existente | Decisión | Línea del Proyecto 0 | URL o trazabilidad |
|---|---|---|---|
| Gemelo Digital de la Granja, gemelo-digital-granja | Asignar al Proyecto 0 como antecedente | Técnica y sistémica | Conservar /granja/sistema/gemelo-digital y la ficha documental |
| Bioarquitectura, bioarquitectura | Conservar el borrador existente; relacionar sus bitácoras publicadas y enlazar la ficha desde el Proyecto 0 | Técnica y sistémica | Conservar /granja/sistema/bioarquitectura y su ruta documental |
| Marco Regulatorio, marco-regulatorio-sistema-autosustentable | Asignar al Proyecto 0 como antecedente | Legal y regulatoria | Conservar /granja/bitacora y la ficha documental |
| Modelo Financiero Granja Peri-Urbana | Asignar al Proyecto 0 como antecedente | Financiera y económica | Conservar /granja/proyectos y la ficha documental |
| Meliponario Iwagé, agroecosistema productivo, bio-refinería doméstica, gestión hídrica, sistema solar y sistema autosustentable | Mantener en sus proyectos actuales; enlazar bitácoras cuando contribuyen al modelo general | Según pertinencia | Sin cambio de padre ni de URL |
| Sistemas de la granja, experimentación, cuaderno de campo, financiación, viabilidad, Home Assistant, edge computing, participación y otras bitácoras pertinentes | Relacionar con el Proyecto 0 y con la línea que las revisará | Técnica, económica, social o metodología | Conservar slugs y rutas de bitácora |

## Criterios de diseño

El Proyecto 0 usa el subsistema Gemelo Digital como relación principal y conserva los otros cinco subsistemas como relaciones secundarias. La ficha de Bioarquitectura tiene una relación no publicada con la bitácora muebles-airbnb; se conserva esa edición pendiente y se enlaza su material publicado. El código PRO-000 identifica el proyecto. El campo fase admite valores de 1 a 4, así que se usa fase 1 para la primera etapa de validación. El estado inicial y el de sus seis experimentos son Planificado porque el inventario no demuestra que estos estudios ya estén en ejecución.

Sus seis líneas cubren los frentes técnico, legal, económico, comercial, social y de metodología/gobernanza. Cada experimento define pregunta, hipótesis, protocolo, evidencia prevista, criterio esperado, indicadores indispensables, límites y bitácoras vinculadas. Los registros documentales no se convierten en resultados de campo.

## Resultado de implementación

El modelo existente se reutiliza sin cambios de esquema. Proyecto 0 y sus seis experimentos se publican en Strapi. Tres fichas documentales sin padre se vinculan sin editar su tipo, contenido, slug ni ruta canónica. La ficha de Bioarquitectura conserva su borrador y sus bitácoras publicadas se enlazan al Proyecto 0. El resto permanece en sus proyectos actuales.

El documento maestro v2.0 queda distribuido en la ficha del Proyecto 0, sus experimentos iniciales y las páginas de bitácora ya enlazadas. La ficha del Proyecto 0 contiene la arquitectura completa, principios, método, reglas de evidencia y medición, estados, participación, sostenibilidad y gobernanza de cartera. Los resultados de los proyectos existentes y futuros podrán actualizar su síntesis y abrir nuevas preguntas.

Respaldo previo a la publicación: /home/ubuntu/backup/proyecto-000-2026-11-10/iwage-pre-proyecto-000.dump.


## Verificación posterior

- Strapi publica PRO-000 con seis líneas, seis experimentos tipo experimento, tres antecedentes documentales, 16 bitácoras relacionadas y seis subsistemas (Gemelo Digital como principal).
- La cartera muestra diez proyectos; el filtro Gemelo Digital + Planificado devuelve Proyecto 0. La selección Planificado muestra nueve proyectos. Los seis experimentos nuevos aparecen en la página y cada ficha responde con HTTP 200.
- Se comprobaron 53 enlaces internos únicos desde la ficha de PRO-000; todos responden HTTP 200. También responden las rutas documentales y canónicas revisadas. El sitemap incluye la ficha del proyecto y las seis fichas de experimento.
- npm run build terminó correctamente. npm test: 530 aprobadas, 0 fallidas. El build conserva advertencias previas de Vite y dos rutas dinámicas que ignoran getStaticPaths(); no impidieron completar el build.
- git diff --check no encontró errores de espacios.

## Límites y seguimiento

Los seis experimentos quedan Planificados. Sus métodos y evidencia prevista están definidos, pero no se presentan como trabajo de campo realizado ni como resultados validados. Las bitácoras enlazadas se conservan como antecedentes y productos de conocimiento; cada conclusión tendrá que distinguir su fuente, contexto y límite de transferencia.

La arquitectura existente permite vincular una evidencia futura tanto al experimento que la produce como a PRO-000, y actualizar la síntesis del proyecto. La revisión de ese aprendizaje será editorial; no se creó una relación directa nueva entre proyectos.

Durante la inicialización de Strapi, su bootstrap informó que otorgó dos acciones de lectura al rol Público. La consulta anónima con status=draft a /api/experimentos y /api/proyectos-experimentales respondió HTTP 200 con registros borrador. No se cambió esta política en la migración. Se debe revisar qué fichas borrador pueden ser públicas y limitar el acceso de preview antes de cargar contenido reservado.
