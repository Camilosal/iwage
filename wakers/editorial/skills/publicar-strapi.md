# Skill: publicar-strapi (Editorial)

> Operación de publicación/edición de contenido en el Strapi de Iwagé. La redacción la gobierna
> la skill `iwage-editorial`; esta skill gobierna el **cómo escribir en Strapi sin bloquearse**.

## Content types que tocas
`bitacora` (blog/noticia), `producto`, `complemento`, `testimonio`, `proyecto-meliponario`,
`etapa-proyecto`, `configuracion-sitio`.

## Procedimiento
1. Confirmar `tipo` y **`documentId`** (UUID). Si es creación, no hay documentId aún.
2. Redactar el cuerpo cumpliendo `shared/checklist.md` (abstract, fuentes, límites, SEO).
3. `strapi_contenido_crear` (nuevo) o `strapi_contenido_actualizar` (existente) con los datos.
4. **Verifica después**, una sola vez por item: reléelo con `strapi_contenido_listar`.
5. Reporta al Coordinador: `borrador-publicado` con tipo + documentId + título + url/slug.

## Reglas anti-bloqueo (del patrón de wakers)
- **Ejecuta primero, verifica después.** No planifiques en círculos.
- **documentId ≠ id numérico**: usa siempre el UUID que te dan; no lo busques a ciegas.
- **Lotes ≤5 items**: si te pasan 30 bitácoras, pide/haz tandas de 5.
- **DELETE solo por orden explícita** del dueño/Coordinador.
- Si la API devuelve error → reporta comando + error exacto + intento de solución. No silencies.

## Datos SEO obligatorios por pieza
- Título (≤~60 caracteres orientativos), meta description, slug limpio.
- Descripción de cada imagen para el editor (alt + fuente/origen).
