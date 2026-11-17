# Importar aptitudes, señales y reglas de Alojamientos

La plantilla está en `docs/gestion/plantilla-aptitudes.csv`. El importador valida primero y solo escribe cuando se agrega `--apply`. Hace upsert por activo y catálogo; no elimina filas ni inventa puntuaciones para los pilotos.

## Tipos de fila

- `aptitud`: `referencia_slug` es el slug de una intención. Requiere `aptitud` de 0 a 3. `estado_verificacion` queda en `hipotesis` si no se especifica. Para usar `verificada`, también exige responsable y fecha.
- `senal`: `referencia_slug` es el slug del catálogo de señales. El valor va en una sola columna (`valor_numero`, `valor_booleano` o `valor_texto`). Para `estado=certificada` también exige fecha, responsable y URL HTTPS de evidencia.
- `regla`: `referencia_slug` debe ser una de `eventos`, `mascotas`, `grupo_max`, `ruido_hasta_hora`, `estadia_min_noches` o `menores`; `permitido` es obligatorio. `valor_regla` admite JSON o texto plano.

Todas las filas requieren `propiedad_slug`. Los booleanos aceptan `si/no`, `sí/no`, `true/false` o `1/0`. Los campos privados de notas permanecen internos al CMS.

## Ejecución

Use un token de servicio de escritura restringido al CMS y al entorno correspondiente. No guarde el token dentro del CSV o del repositorio.

```sh
cd strapi
STRAPI_URL=http://127.0.0.1:1331 STRAPI_API_TOKEN='TOKEN_DEL_CMS' npm run alojamientos:importar -- --file=../docs/gestion/plantilla-aptitudes.csv
```

El primer paso es solo validación. Tras revisar el resumen y corregir los errores, repita con `--apply`:

```sh
STRAPI_URL=http://127.0.0.1:1331 STRAPI_API_TOKEN='TOKEN_DEL_CMS' npm run alojamientos:importar -- --file=../ruta/aptitudes.csv --apply
```

La clave idempotente de aptitudes/señales es `propiedad_slug + referencia_slug`; para reglas es `propiedad_slug + tipo`. No cargue los puntajes hipotéticos del documento de plan hasta confirmar que los activos piloto siguen siendo los acordados.
