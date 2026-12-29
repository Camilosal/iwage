# Prototipo Preparaciones (congelado)

Copia de trabajo del prototipo standalone (Astro + `public/app.js` monolítico) del que se portó
la sección pública **`/granja/preparaciones`** de `app_iwage`. Se conserva aquí como **evidencia de
origen**: explica de dónde salieron `src/styles/preparaciones.css`, `public/alimento/app.js` y los
JSON de `src/data/alimento/`, y permite comparar el contenido contra lo que se publicó.

No es una app ejecutable de este repositorio: no forma parte del build de `app_iwage` (está fuera de
`src/pages`), no tiene `node_modules` versionados y no se despliega.

## Estado

Congelado el 2026-12-29 con el cierre de la Fase 1. **A partir de ahora la fuente de verdad es la
sección publicada**, no este directorio. Si alguien vuelve a mirar este prototipo, que sepa que ya
contiene estos cambios de port:

| En el prototipo | En la sección publicada |
| --- | --- |
| Router de hash y repintado de `#app` | Rutas reales (`/receta/[id]`, `/guias`) y Enhancement Progressivo |
| `src/content/recetas/*.json` con `"clave"` | `src/data/alimento/` con `"punto_clave"` (el guard de credenciales del repo rechaza el nombre anterior) |
| Sin enlaces a tienda | Bloque *Consigue los insumos* → `/granja/tienda/<slug>` |
| `--amber: #B87B3B` | `--amber: #8A5A22` (3.34:1 no pasaba AA como texto) |
| Tracks `repeat(n, 1fr)` | `minmax(0, 1fr)` / `minmax(min(Npx, 100%), 1fr)` (desbordaba en 768 y 320 px) |

`src/styles/global.css` de acá es el origen de `src/styles/preparaciones.css`; el encabezado de ese
archivo lo referencia por ruta. La deriva de contenido se descartó comparando los JSON campo a campo
y el cierre visual se midió sobre el build de producción (desbordes, contraste AA, objetivos táctiles
y 62 comprobaciones de interacción); los arneses fueron desechables y las invariants que sostienen
quedaron fijadas en `tests/alimento-responsive.test.mjs`.
