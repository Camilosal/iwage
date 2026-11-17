# Importación inicial de Alojamientos

El importador carga aptitudes, señales y reglas por relaciones existentes del CMS. La ejecución normal es simulada; solo `--apply` escribe. Los CSV no crean fichas de propiedad ni aliados.

## Plantillas

- `strapi/plantillas/alojamientos/aptitudes.csv` contiene los 24 puntajes hipotéticos del plan para Casa Guamo, Finca El Carmen y EcoRetiro Ambalá. Cada fila queda en estado `hipotesis`; la lista debe ajustarse si los títulos reales del CMS son distintos.
- `senales.csv` y `reglas.csv` contienen solo encabezados. No incluyen mediciones ni restricciones inventadas.
- Las tres propiedades deben existir previamente en `propiedad-gestion`, con el título exacto. Las ocho intenciones y 23 señales se cargan por su seed idempotente.

## Uso en staging local

Desde `strapi/`, configura `STRAPI_URL` y `STRAPI_API_TOKEN` desde el gestor de secretos o el entorno de ejecución. No escribas tokens en CSV ni los pases como argumento.

```sh
npm run alojamientos:importar -- --dry-run
npm run alojamientos:importar -- --apply
```

El importador exige coincidencia única por título, intención y señal; valida las reglas de aptitud y el tipo de cada medición; no permite certificar señales sin valor, evidencia HTTPS, fecha y responsable. La reejecución no duplica relaciones y conserva las aptitudes verificadas y señales certificadas existentes cuando el CSV de entrada esté en estado hipotético o pendiente.

Para un staging remoto, confirma primero el hostname. La simulación sigue siendo de solo lectura; `--allow-remote` se exige junto a `--apply` para permitir escrituras a un host remoto. No uses este importador para producción: el despliegue productivo requiere completar los gates del plan y una autorización explícita.
