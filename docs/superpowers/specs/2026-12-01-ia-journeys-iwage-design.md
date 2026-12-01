# Rediseño de arquitectura de información y journeys · Iwagé

Fecha: 2026-12-01
Estado: aprobado en brainstorming, pendiente de plan de implementación
Alcance piloto: home matriz (iwage.co) + home granja (granja.iwage.co) + `/granja/sistema/`

## 1. Problema

El sitio (recién separado en 6 subdominios por marca, publicación 2026-11-24) no comunica de qué trata ni ofrece un camino claro al visitante:

- La home de granja tiene ~14 secciones al mismo nivel jerárquico, sin recorrido.
- Dos públicos (visitante/cliente e investigador/seguidor) están mezclados en el mismo scroll, con jerga interna ("subsistema", "gemelo digital", "cartera experimental") que no orienta al visitante nuevo.
- Redundancia: experimentos aparecen 3 veces, `BannerApoyo` 2 veces, el mapa del ecosistema duplica el de la matriz, y hay 5 puntos de CTA que se canibalizan.
- Predominio de texto: la sección Filosofía son dos modales de texto puro más un timeline de 5 tarjetas de texto; la única imagen real es el hero. No hay archivo fotográfico del predio ("casi nada").
- La matriz es un índice de marcas, no cuenta una historia ni enruta por intención.

## 2. Decisiones de negocio (input del propietario)

- **Viajes prioritarios:** visitas/reservas y apoyo/inversión. Venta de productos y difusión de investigación quedan accesibles pero secundarias.
- **Audiencias de apoyo:** comunidad y seguidores, aliados/grants, clientes recurrentes. Inversionistas en tierras NO es audiencia prioritaria de este rediseño.
- **Modelo de IA:** viajes dentro de las marcas. Se conserva la estructura de 6 subdominios y las URLs publicadas; la matriz se convierte en hub de viajes.
- **Alcance:** patrón piloto en granja + matriz. Las otras 4 marcas adoptan el patrón después, cada una con su propio ciclo spec → plan.
- **Capa visual:** ilustración propia + datos reales como protagonistas. Sin fotorealismo ni imágenes generadas que finjan fotos del predio.

## 3. Modelo de journeys: las tres puertas

Regla estructural: **toda sección de cualquier home pertenece a exactamente una puerta.** Lo que no encaja se mueve a su página destino o se elimina. Las tres puertas son fijas en todo el ecosistema (mismo vocabulario en las 6 marcas):

### Puerta 1 — Visitar ("Ven al territorio")
- Viaje: descubrir → elegir experiencia → reservar.
- Granja: visitas guiadas (`/granja/visitas`), talleres (`/granja/servicios/taller-*`).
- Matriz: enruta a granja/visitas, naturaleza/experiencias, hospeda.

### Puerta 2 — Aprender ("Mira cómo funciona y qué estamos descubriendo")
- Viaje: asomarse al laboratorio → profundizar con evidencia → suscribirse a la bitácora.
- Granja: proyectos, experimentos, bitácora, datos abiertos y el sistema completo (`/granja/sistema/` absorbe los mapas densos que hoy están en la home).
- Es la puerta que sostiene a aliados/grants: la evidencia y la transparencia son el argumento.
- Matriz: enruta a bitácora del ecosistema y al laboratorio de granja.

### Puerta 3 — Apoyar y comprar ("Llévate algo o sostén el proyecto")
- Viaje: comprar producto (tienda, café, miel) o apoyar directamente (BannerApoyo, máximo una vez por página).
- Granja: `/granja/tienda`, formas de apoyo.
- Matriz: enruta a tiendas de marca y tierras para inversión.

### Desempates
- Talleres = experiencias presenciales → puerta Visitar (no Comprar).
- Suscripción a la bitácora → puerta Aprender.
- "Nosotros" no es puerta: contexto transversal que vive en nav y footer, no ocupa secciones de home.

### Navegación de granja
Renombrar sin cambiar rutas: *Visitar* (hoy "Servicios"), *Laboratorio* (hoy "Investigación"), *Tienda*, *Más*. Cuatro ítems, igual que hoy. Se edita `src/config/brands/granja.ts` (campo `nav`).

## 4. Nueva home de granja (`src/pages/granja/index.astro`)

Seis bloques (hoy ~14):

1. **Hero** — se queda: ilustración/imagen + "Una granja regenerativa que se construye en público" + CTA principal *Reservar una visita* y secundario *Ver el laboratorio*. Se elimina el label redundante.
2. **Las tres puertas** — reemplaza la caja "Qué encontrarás aquí" y la sección "Rutas breves". Tres cards ilustradas (Visitar / Aprender / Apoyar), cada una con una línea de qué encontrarás y a dónde lleva.
3. **Franja de historia ilustrada** — reemplaza la sección Filosofía completa (2 modales de texto + timeline de 5 pasos). Tira visual horizontal de 4 viñetas ilustradas: *Necesidad real → Experimento → Evidencia publicada → Servicio o lección*, texto mínimo dentro de la ilustración. "Organismo" y "laboratorio vivo" pasan a expandibles/tooltips de una línea. Sin diálogos modales.
4. **Lo último del laboratorio** — fusiona StatGrid + Proyectos recientes + Experimentos documentados: cabecera con 3-4 cifras vivas (conteos reales desde Strapi, con "—" ante fallo, como hoy), grilla única de 4-6 cards mixtas con badge proyecto/experimento, link "Ver todo el laboratorio" → `/granja/sistema/`. Se conserva la nota metodológica de los conteos.
5. **Visitar la granja** — nuevo bloque de la puerta prioritaria: qué incluye la visita, para quién es, precio/duración si aplica, CTA *Reservar* → `/granja/visitas`. Si hay taller vigente, entra como card secundaria aquí; `BannerApoyo variante="taller"` se elimina y su contenido se absorbe.
6. **Apoyar + cierre** — fusiona BannerApoyo compacta + CTA "Del experimento al servicio" + ecosistema: un bloque con dos caminos (*Comprar en la tienda* / *Apoyar el laboratorio*) y una línea compacta de pertenencia al ecosistema Iwagé. `UltimasDeBitacora` se conserva al final (alimenta la puerta Aprender).

### Qué sale de la home
- `MapaOrganismo` y `MapaEstructuraInvestigacion` → se mudan a `/granja/sistema/` (rutas existentes: `/granja/subsistemas` y `/granja/sistema/[subsistema]`).
- Datos abiertos (CSV en `public/datos/` + JSON-LD Dataset) → sección de `/granja/sistema/` cuando existan archivos.
- Mapa "Cómo se conecta el ecosistema" → se elimina (duplica la matriz).
- Link BioCorral (gallinero.iwage.co) → footer de granja.
- Segundo `BannerApoyo` → eliminado.

## 5. Nueva home matriz (`src/pages/index.astro`)

Cinco bloques; principio rector: **la matriz no duplica contenido de marca, solo enruta.**

1. **Hero** — se queda sin cambios estructurales (CTAs de Strapi).
2. **Las tres puertas del corredor** — la sección suelta "Empieza por cualquiera de estas tres puertas" sube al segundo bloque y adopta el vocabulario del ecosistema: *Visitar el corredor* (granja/visitas, naturaleza/experiencias, hospeda) · *Aprender* (bitácora + laboratorio granja) · *Comprar y apoyar* (tiendas de marca, café, miel, tierras). Cada puerta muestra las marcas implicadas como chips pequeños.
3. **Las seis unidades** — la grilla de brand cards se reordena por viaje en vez de por antigüedad: experiencias (Naturaleza, Granja, Hospeda), productos (Café, Meliponario), territorio (Tierras). El bloque "Cómo se conecta el ecosistema" (cadena de 6 tarjetas) se elimina; la idea de ciclo queda en el orden agrupado y una frase.
4. **Vida del corredor** — fusión compacta de las listas "Bitácora" y "Eventos y talleres" en un bloque de dos columnas, posicionado debajo de las puertas. Mismos datos, menos densidad.
5. **Cierre único** — la sección "Fabricado en Espacios Plus" se elimina como bloque y pasa a una línea del footer (que ya menciona a Espacios Plus). `BannerApoyo variante="compacta"` una sola vez antes del footer. Los tres botones flotantes (tema, búsqueda, Mi Cuenta) se mantienen.

## 6. Sistema visual: ilustración + datos

**Estilo:** ilustración vectorial propia (SVG inline o assets en `public/illustrations/`), trazo simple, paleta derivada de los colores de cada marca. No fotorealismo, no IA disfrazada de foto. Cada ilustración se ancla en datos reales cuando existen. Las imágenes de hero actuales se mantienen; la ilustración entra en los bloques nuevos.

**Componentes nuevos en `src/components/shared/` (reutilizables por las 6 marcas):**

1. `JourneyDoors.astro` — sección de tres puertas. Props: puertas (título, descripción de una línea, icono/ilustración, href, marcas implicadas). Mismo componente en matriz y granja.
2. `StoryStrip.astro` — franja de historia ilustrada (4 viñetas con conectores animados, reutilizando la técnica de `metodo-recorrido` que ya respeta `prefers-reduced-motion`). Props: pasos y marca. Reemplaza modales de texto y timelines largos.
3. `EvidenceGrid.astro` — grilla mixta proyectos/experimentos con badges, cifras vivas en cabecera y nota metodológica. Envuelve `CatalogCardFrame`, no lo duplica.
4. `VisitBlock.astro` — bloque Visitar con qué incluye / para quién / CTA de reserva. En granja consume datos de visitas existentes; naturaleza/hospeda lo adaptarán después.

**Ilustraciones a producir (7):** tres puertas (visitar = recorrido por el predio, aprender = lupa sobre el laboratorio, apoyar = mano/canasta con producto) y cuatro viñetas de la franja de historia. Quedan versionadas en el repo.

**Datos como elemento visual:** StatGrid con `animateCountUp` se conserva dentro de `EvidenceGrid`; los mapas interactivos siguen siendo la pieza visual estrella, en `/granja/sistema/`.

**Accesibilidad:** ilustraciones decorativas con `aria-hidden`; las estructurales (puertas, franja) con `aria-label`; contraste verificado contra paletas de marca; toda animación respeta `prefers-reduced-motion`.

## 7. Migración, SEO y validación

**URLs:** no se crea ni se elimina ninguna URL pública. Los mapas se mudan dentro de rutas existentes. Los anchors `/granja/#organismo` y `/granja/#subsistemas` referenciados por antecedentes/documentación se re-mapean a las páginas destino; los antecedentes de Strapi con destino `/granja/#organismo` se actualizan a la nueva ruta del mapa. Si algún destino interno queda roto, redirect ligero siguiendo el patrón del ruleset v5 de Cloudflare.

**SEO:** los JSON-LD existentes se conservan y mudan con su contenido (Dataset → `/granja/sistema/` junto a los datos abiertos; SoftwareApplication "El Gallinero" se mantiene en la home de granja, como hoy). Titles/descriptions de las homes no cambian. Sitemap sin cambios. Verificar por página: canonical por host, H1 único, JSON-LD válido, sin enlaces relativos cross-brand.

**Contenido eliminado que se preserva en otro sitio:**
- Modales "Granja autosustentable" y "Laboratorio vivo" → su texto se destila en la franja de historia y en `/granja/nosotros`.
- Mapa del ecosistema en granja → ya existe en matriz; se elimina sin más.
- BioCorral → footer de granja.
- Espacios Plus en matriz → línea de footer.

**Validación:**
- Build de Astro sin errores.
- Crawl local de URLs tocadas con los criterios del plan de separación.
- Revisión visual en dev server: home matriz, home granja y `/granja/sistema/` en claro/oscuro y móvil/desktop.
- Lighthouse de accesibilidad en las dos homes.

## 8. Rollout y fuera de alcance

**Rollout:** piloto granja + matriz. El patrón (puertas, componentes, reglas) queda documentado para que las otras 4 marcas lo adopten en proyectos posteriores, cada una con su ciclo spec → plan.

**Fuera de alcance explícito:** nuevas URLs; cambios en flujos de reserva/carrito; producción de fotos reales; marcas distintas a granja y matriz; cambios en Strapi más allá del destino de antecedentes mencionado.

## 9. Éxito

- Un visitante nuevo entiende en el primer scroll qué es Iwagé y qué puede hacer (medible cualitativamente: las tres puertas visibles sin hacer scroll profundo).
- Cada home tiene un CTA dominante por puerta, sin duplicados (auditoría de secciones: cada una asignable a exactamente una puerta).
- La home de granja pasa de ~14 a 6 bloques; la matriz de ~7 a 5.
- La investigación profunda (mapas, datos abiertos) sigue pública y enlazada, en `/granja/sistema/`.
- Cero regressions en build, crawl y accesibilidad frente a la línea base del 2026-11-24.
