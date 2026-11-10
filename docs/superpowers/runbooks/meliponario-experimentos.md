# Operación del archivo de experimentos

## Clasificar una ficha existente

1. Revisa la ficha publicada y su borrador por `documentId`, con bitácoras y archivos. No clasifiques por el slug ni por similitud temática.
2. El responsable editorial confirma el ámbito y la marca canónica. Si la ficha aparecerá en ambos contextos, usa `ambito: "compartido"` y elige una marca canónica explícita.
3. Toma y verifica el respaldo de Strapi. Registra la referencia utilizada para `--backup-id`.
4. Copia [`experimentos-clasificacion.example.json`](../../../strapi/scripts/experimentos-clasificacion.example.json) y añade solo el mapeo aprobado:

   ```json
   [
     {
       "documentId": "id-verificado-en-strapi",
       "ambito": "meliponas",
       "marca_canonica": "meliponas"
     }
   ]
   ```

5. Ejecuta primero el modo de lectura:

   ```sh
   STRAPI_URL=https://cms.example STRAPI_API_TOKEN=... node strapi/scripts/clasificar-experimentos.mjs --manifest=/ruta/manifest.json
   ```

6. Para preparar los campos en borrador, vuelve a ejecutar con `--apply --backup-id=...`. El script no publica. Revisa y publica cada documento desde Strapi después de comprobar contenido, relaciones y dirección canónica.

El script compara por `documentId`, informa estado publicado y borrador, valida ámbito y marca, y se puede volver a ejecutar sin duplicar cambios. No modifica bitácoras, documentos, estado, resultados ni campos de validación. Si la clasificación propuesta es incorrecta, corrige el borrador desde Strapi antes de publicar.

## Crear y mantener fichas

- Todo experimento nuevo requiere `ambito` y `marca_canonica`. La combinación debe ser `granja/granja`, `meliponas/meliponas` o `compartido` con la marca canónica elegida.
- Las fichas antiguas con ambos campos vacíos siguen apareciendo en Granja durante la transición. Una clasificación parcial o incompatible no se asigna automáticamente a ninguna marca.
- `estado_experimento` describe el estado del trabajo. `nivel_evidencia` describe qué soporte se documentó. El valor `validado_en_campo` requiere criterio acordado con el responsable de campo; ningún cambio lo asigna en automático.
- Usa `bitacoras_relacionadas` cuando una entrada explique más de un experimento. Conserva `bitacoras` como vínculo principal existente.
- Carga fuentes utilizadas en `documentos_fuente` y resultados producidos en `documentos_generados`. Conserva los adjuntos antiguos en `documentos` hasta que alguien los revise.
- Selecciona `aplicacion_principal` y relaciona proyectos, cultivos o productos concretos. Los bloques públicos aparecen solo cuando la relación está registrada y la ficha está publicada.

## Contacto y medición

El formulario de Meliponario admite WhatsApp sin exigir correo, no agrega contactos automáticamente a campañas y confirma la solicitud solo si el endpoint confirma al menos un canal de recepción. Una aceptación de correo o del CMS confirma recepción técnica, no el envío de una respuesta al cliente. El `form-handler` conectado exige email y su implementación no está en este repositorio: cuando la persona no lo proporciona, el envío SMTP es la recepción disponible, pero el contacto no queda guardado en ese CRM. Antes de producción, comprobar que el equipo pueda atender esa bandeja o conectar un canal durable que admita solo WhatsApp.

Los eventos de analítica usan únicamente el frente y la ubicación del CTA. No se envían nombre, teléfono, correo, cultivo ni mensaje.
