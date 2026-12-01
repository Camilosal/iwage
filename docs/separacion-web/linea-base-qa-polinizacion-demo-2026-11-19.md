# QA de fichas DEMO de polinización · 19 de noviembre de 2026

## Alcance

Se sembraron seis registros de prueba en el CMS de staging de Iwagé: `demo-cafe`, `demo-aguacate`, `demo-mora`, `demo-citricos`, `demo-tomate` y `demo-fresa`. El staging tenía cero fichas de cultivo antes del seed. Los seis registros se publicaron solo en esa base aislada para poder probar la página con sus secciones de precio de ejemplo, capacidad, plazos, requisitos y condiciones.

Todos los campos de operación y las cifras son sintéticos. Cada registro lleva nombre, descripción corta, condiciones y metadatos con la marca `DEMO QA · NO PUBLICAR`. No se cargaron fuentes, especies, resultados de cosecha, casos de éxito ni garantías. Estos valores no sirven para cotizar ni para inferir reglas reales por cultivo.

## Protección de la vista

- El seed exige `STRAPI_URL` del CMS de staging, `DEMO_SEED_CONFIRM=SOLO_QA_DEMO` y un token de ese entorno. Rechaza destinos de producción y no sobrescribe registros demo existentes con valores distintos.
- El acceso desde la página requiere `qa_demo=1`, `IWAGE_ALLOW_POLINIZACION_DEMO_QA=true` y una URL de Strapi incluida en la lista local de QA (`iwage_strapi_stage:1337` o `localhost:1331`). Sin estas tres condiciones la ficha demo no se entrega.
- La ficha de prueba muestra un aviso visible y metadatos que dicen “DEMO QA · NO PUBLICAR”. La marca sigue en `noindex`.
- `getCultivos()` filtra los demos. La ruta normal redirige al índice y ni el índice ni el sitemap incluyen `demo-*`.
- La consulta de producción verificó seis fichas de cultivo y cero slugs `demo-*`.

## Verificación

| Comprobación | Resultado |
|---|---|
| Conteo previo en Strapi staging | 0 fichas |
| Registros DEMO creados y releídos en staging | 6/6 |
| Ruta DEMO sin `qa_demo=1` | Redirección al índice |
| Ruta DEMO con bandera local de QA | HTTP 200, aviso visible y tarifa sintética formateada |
| Listado normal y sitemap | Sin slugs ni nombres DEMO |
| CMS de producción | 6 fichas existentes; ninguna DEMO |

Para una prueba local, la app debe apuntar a `http://127.0.0.1:1331`, dejar `STRAPI_API_TOKEN` vacío para usar la lectura pública de staging y habilitar la bandera temporal de QA. La URL de la ficha es `/meliponas/polinizacion/demo-cafe?qa_demo=1`. No activar la bandera en producción. Para retirar las muestras cuando termine la prueba, usar `npm run clean:polinizacion-demo` desde `strapi/` con el token de staging y `DEMO_SEED_CONFIRM=SOLO_QA_DEMO`; el script limita los borrados a los seis slugs conocidos y verifica el resultado.

## Datos operativos de Café

En el mismo bloque se guardó y releyó `cafe-config.horario` en el CMS de producción: lunes a sábado 07:00–19:00 y domingos 07:00–17:00. El token temporal usado para esta operación expira el 26 de noviembre de 2026, tiene permisos `find`/`update` únicamente para `cafe-config` y se guardó como `CAFE_CONFIG_HORARIO_TOKEN` en el `.env` local ignorado por Git con permisos 600. La petición actualizó solo el campo `horario`.

La carga administrativa temporal de Strapi ejecutó también el bootstrap estándar de la aplicación y registró dos permisos públicos de lectura que faltaban. El código de bootstrap solo concede acciones `find`/`findOne` a la lista de tipos de contenido público; no amplió permisos de escritura.
