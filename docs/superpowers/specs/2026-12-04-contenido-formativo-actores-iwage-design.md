# Contenido formativo por actor y marca · Iwagé

Fecha: 2026-12-04
Estado: aprobado en brainstorming (tres decisiones de diseño cerradas), pendiente ADR-008 y plan de implementación
Alcance: `app_reservas` (roles), `app_formacion` (anclas y catálogo de actores), `app_iwage` (vinculación por página)

## 1. Problema

El ecosistema tiene seis marcas y dos actores por marca (quien ofrece y quien compra), pero el conocimiento que necesita cada uno no está direccionado:

- La formación en `app_formacion` se direcciona **solo por marca**. `VOCABULARIO-Y-ESTADOS.md` no define audiencia, actor ni destinatario (cero coincidencias en esos términos), y `/api/public/recursos` solo filtra por `marca` y `categoria`. Un propietario que opera Hospeda y Naturaleza no puede recibir lo suyo sin recibir lo demás.
- El sitio Iwagé enlaza a formación **por marca y desde 5 páginas** ([FormacionMarcaBanner.astro](../../../src/components/brand/FormacionMarcaBanner.astro)) más el footer ([BrandFooter.astro:116](../../../src/components/brand/BrandFooter.astro#L116)). No existe ancla página→recurso: `recurso-conocimiento` no tiene campo de ruta del sitio.
- Los roles están en tres lugares incompatibles: `aliado.tipo` (`operador | aliado | anfitrion | proveedor`, con `aliado` como comodín autorreferido), `recurso-reservable.origen` (línea de negocio, no persona) y `categoria_red` (solo en `microleccion-contextual`, que además es de avicultura: `module_key` RM01–RM14, `familia_insight` huevos/mortalidad/incubación).
- [docs/DISCOVERY.md](../../DISCOVERY.md) ya señala que el tipo actual de `aliado` no distingue propietario de operador.
- Café tiene CTA "¿Quieres ser proveedor?" sin requisitos ni flujo de alta ([cafe/proveedores/index.astro](../../../src/pages/cafe/proveedores/index.astro)); Hospeda incorpora propietarios sin ruta formativa post-firma.

## 2. Decisiones de negocio (input del propietario)

- **D1 — Repositorio único:** todo el contenido formativo reposa en `app_formacion` y se vincula desde cada página del sitio. No se crean cuerpos formativos dentro de `app_iwage`.
- **D2 — Doble vitrina:** el contenido de aliados aparece además en el portal de reservas. La integración ya existe y no se reconstruye: SSO en [src/pages/api/portal/sso-formacion.ts](../../../../app_reservas/src/pages/api/portal/sso-formacion.ts), matrícula en [formacion-enrollment-outbox.ts](../../../../app_reservas/src/lib/formacion-enrollment-outbox.ts), `origen: formacion_aliado` en el enum de `recurso-reservable`, y la sección "formacion" ya renderizada en [portal-ui.ts:359](../../../../app_reservas/src/lib/portal-ui.ts#L359).
- **D3 — Bloques separados por marca:** Naturaleza y Hospeda pueden compartir propietario, pero sus bloques de tarifa, agenda y reseñas se redactan aparte. La divergencia es material, no de matiz.
- **D4 — Roles en Reservas:** el rol se define en el registro `aliado` de `app_reservas` (fuente de verdad operativa) y `app_formacion` lo consume.
- **D5 — Reseñas de Hospeda bloqueadas:** el bloque no se escribe hasta que exista la entidad `reseña` y el flujo post-estadía. Se registra como dependiente y se activa y solicita post-estadía.
- **D6 — Ancla como campo explícito:** la vinculación página→recurso se modela en un campo nuevo de `recurso-conocimiento`, no dentro del JSON libre de `contextos_uso`.
- **Principio rector de contenido:** no se enseña al aliado su técnica (la trae y se reconoce: el escalafón de Naturaleza exige años, experiencias y certificaciones). Se enseña operación del negocio y calidad del servicio. Excepción explícita: sí se enseña la técnica cuyo resultado se cobra en factura propia — la polinización gestionada en [src/data/polinizacion-cultivos.ts](../../../src/data/polinizacion-cultivos.ts) es nuestra, la alianza turística no.

## 3. Modelo: tres dimensiones independientes

El direccionamiento de contenido se resuelve en tres ejes ortogonales. Solo el de marca está implementado hoy.

| Eje | Valores | Estado |
|---|---|---|
| **Marca** | `iwage_granja`, `iwage_meliponas`, `iwage_cafe`, `iwage_tierras`, `iwage_naturaleza`, `iwage_hospeda` | Implementado; `iwage_hospeda ↔ iwage_gestion` ya mapeado en [reservas-sync.ts:86](../../../../app_formacion/src/lib/reservas-sync.ts#L86) |
| **Actor** | `cliente` · `titular` · `operador` · `anfitrion_guia` · `proveedor` | **No existe** — se define aquí |
| **Momento** | `tramo_inicio` · `tramo_operacion` · `tramo_decisiones` · `tramo_colectivo` · `tramo_continuidad` | Implementado como `stage_key` en `microleccion-contextual`; se promueve a catálogo normativo reutilizable |

Regla: un recurso declara los campos nuevos `actores_objetivo` y `anclas_sitio` (§5.1), más opcionalmente `momentos`; la marca sigue en `marca`. La intersección (no la concatenación) decide qué ve cada persona. `momentos_necesidad` (`nuevo/mas/aplicar/cambiar/resolver`) y `contextos_uso` (`campo/taller/hogar_espacio/oficina_gestion/aula_digital/visita_fisica`) se conservan intactos: describen necesidad y situación física, no identidad ni ubicación digital.

## 4. Roles: fuente de verdad en `app_reservas`

### 4.1 Definición

Cuatro roles acumulables sobre una misma persona, no tipos excluyentes:

- **`titular`** — dueño del activo (predio, alojamiento, tierra). Decide objetivos y calendario de uso propio.
- **`operador`** — gestiona calendario, tarifas, liquidaciones y facturación. Puede no ser el dueño.
- **`anfitrion_guia`** — entrega la experiencia en persona. Es el rol que hace o rompe la marca.
- **`proveedor`** — suministra insumos a una marca de operación propia (Café, Meliponario, Granja).

El actor de demanda no es un `aliado`: es el `cliente` que ya existe en Reservas. El enum de sistema queda `cliente` + los cuatro roles.

### 4.2 Implementación

- Campo aditivo `roles: json` (lista validada) en `strapi/src/api/aliado/`. **No se toca `tipo`**: `TIPOS_ALIADO_ADMIN` en [src/pages/api/admin/aliados/index.ts:13](../../../../app_reservas/src/pages/api/admin/aliados/index.ts#L13) sigue operando. Coexistencia hasta que `roles` tenga cobertura completa.
- Catálogo `ROLES_ALIADO` en un módulo compartido de `app_reservas`, con la misma forma de validación que los catálogos de [kh-domain-core.mjs:52-62](../../../../app_formacion/src/lib/kh-domain-core.mjs#L52).
- **Backfill determinista** desde `tipo` y `origen` de los recursos del aliado:
  - `anfitrion` → `anfitrion_guia`; `proveedor` → `proveedor`; `operador` → `operador`
  - `aliado` (comodín) → se deriva por `origen`: `iwage_gestion`/`iwage_tierras` → `titular`; `iwage_naturaleza` → `anfitrion_guia`. Si un aliado comodín no tiene recursos, `roles` queda vacío y se marca `clasificacion_pendiente: true` en el `metadata` existente (no es un valor de `ROLES_ALIADO`): sin roles no recibe contenido direccionado.
  - Todo `titular` con recursos activos recibe además `operador` solo si Reservas registra que él mismo liquida; si liquida Iwagé, no.
- Un aliado con recursos de `iwage_gestion` e `iwage_naturaleza` recibe el núcleo transversal una sola vez y los dos bloques de marca. Esto ya es representable porque `origen` vive en el recurso, no en el aliado.

### 4.3 Consumo en formación

`app_formacion` refleja los roles en `marca-origen` (nodo que ya tiene `reservas_aliado_id`, según ADR-007) siguiendo el patrón de sincronización existente con campos `sincronizado_reservas_*`, en lugar de ampliar el payload HMAC del SSO. Evita claims obsoletos cuando cambia un rol y reutiliza un puente ya cerrado en GATE-KH-09.

## 5. Campos de direccionamiento en `recurso-conocimiento`

### 5.1 Definición

Dos campos aditivos, ambos listas validadas contra catálogo:

- **`actores_objetivo: json`** — valores de `ACTORES_OBJETIVO = ['cliente','titular','operador','anfitrion_guia','proveedor']`. Un recurso puede servir a varios (el núcleo transversal sirve a los cuatro de oferta).
- **`anclas_sitio: json`** — valores de `ANCLAS_SITIO` (§5.2). Vacio = recurso sin ancla, visible solo desde la vitrina de marca.

Ambos se validan con la misma regla que `contextos_uso` ([kh-domain-core.mjs:298-305](../../../../app_formacion/src/lib/kh-domain-core.mjs#L298)) y se editan con el mismo patrón de checkboxes de [operacion/recursos/[slug].astro:218-239](../../../../app_formacion/src/pages/operacion/recursos/[slug].astro#L218). Ninguno reemplaza a `contextos_uso` ni a `momentos_necesidad`: aquellos son situación física y necesidad; estos son identidad y ubicación digital.

### 5.2 Registro de claves

Una clave por página de lista o de rol, nunca por página con parámetro dinámico (`/hospeda/alojamientos/[slug]` no es ancla; `/hospeda/alojamientos` sí). El registro acotado es:

- `hospeda`: `hospeda/propietarios`, `hospeda/propietarios/modelo-alianzas`, `hospeda/propietarios/valoracion`, `hospeda/alojamientos`, `hospeda/ayuda`
- `naturaleza`: `naturaleza/se-anfitrion`, `naturaleza/anfitriones`, `naturaleza/experiencias`, `naturaleza/programas`, `naturaleza/ayuda`
- `tierras`: `tierras/comprar`, `tierras/vender`, `tierras/vender/recursos`, `tierras/protocolo-vap`, `tierras/territorio`, `tierras/lab`, `tierras/propiedades`
- `cafe`: `cafe/proveedores`, `cafe/menu`, `cafe/visitantes`, `cafe/recetas`
- `meliponas`: `meliponas/polinizacion`, `meliponas/tienda`, `meliponas/trazabilidad`, `meliponas/proyectos`
- `granja`: `granja/visitas`, `granja/servicios`, `granja/subsistemas`, `granja/tienda`

### 5.3 Lectura

- `GET /api/public/recursos` añade el filtro `ancla` junto a los existentes `marca` y `categoria` ([src/pages/api/public/recursos/index.ts:31-32](../../../../app_formacion/src/pages/api/public/recursos/index.ts#L31)).
- En `app_iwage`: `src/lib/formacion-anclas.ts` (resuelve path→clave, consulta, degrada a vacío en silencio con timeout como `fetchProgramasMarcaFormacion`) y `src/components/brand/FormacionParaPagina.astro`.
- `FormacionMarcaBanner` **no se elimina**: sigue siendo el acceso general por marca en las 5 páginas actuales y en el footer. `FormacionParaPagina` es el bloque contextual. Donde los dos coincidan, la página renderiza `FormacionParaPagina` y suprime el banner **solo si aquel devolvió contenido**; si la consulta falla, el banner queda y la página no pierde el acceso a formación.
- Fallo de la API: `FormacionParaPagina` no renderiza nada (ni estado vacío prometido ni enlace roto) y cede el paso al banner.

### 5.4 Línea de reparto

**Obligación → `/ayuda`; competencia → formación.** Las reglas citables y que cambian con política (las 12 de `REGLAS_PROPIETARIO_DOC`, umbrales del escalafón, políticas de cancelación) permanecen en [hospeda-recursos.ts](../../../src/data/hospeda-recursos.ts) y [naturaleza-recursos.ts](../../../src/data/naturaleza-recursos.ts). El "cómo se hace" y el kit descargable viven en formación, enlazados desde la página que los necesita. Sin esta línea, `/ayuda` se vacía o el contenido se duplica.

## 6. Núcleo transversal y bloques de marca

El núcleo se redacta **una vez** como recurso propio y se enlaza a cada marca con `relacion-recurso` tipo `part_of` (existente en el schema). Copiar el núcleo por marca garantiza divergencia y mensajes contradictorios al propietario doble.

Núcleo transversal (falla igual en los cinco mercados con oferta): **fijar y sostener precio** · **agenda y cumplimiento** (ventanas, confirmación, no-show, cupo mínimo) · **servicio y guion** (recibir, cerrar, qué no prometer) · **registro mínimo** (lo necesario para liquidar y mejorar) · **cumplimiento básico** (RUT, facturación, cancelación, datos personales).

## 7. Matriz por marca

| Marca | Actor oferta | No se enseña | Bloque propio (negocio y servicio) | Kit aliado | Kit comprador |
|---|---|---|---|---|---|
| **Hospeda** | `titular` + `operador` | Mantenimiento del predio, obras, manejo agropecuario (en [finca-productiva.astro](../../../src/pages/hospeda/propietarios/finca-productiva.astro) figuran como servicios contratados) | Elegir objetivo entre los cuatro de `tipo_gestion`; precio por occupancy y estacionalidad; comisión 20–25% y reparto 70/30; servicio sin presencia física | Calculadora de occupancy, guía de la casa, protocolo de incidencia en 3 niveles, instructivo de fotos, checklist de entrega de llaves | Qué preguntar antes de reservar rural (agua, señal, acceso, menores); cómo leer señales y aptitudes; cómo funciona el bloqueo a 15 días |
| **Naturaleza** | `anfitrion_guia` | La experiencia misma (el escalafón la acredita, no la otorga) | Estructura de tarifa y fondo comunitario 2%; agenda con ventana de confirmación y cupo mínimo; protocolo de reseñas 48h y promedio ponderado; guion de hospitalidad; emergencia y botiquín por nivel | Ficha de experiencia (duración, dificultad, incluye/no incluye), checklist pre-salida, registro de incidentes, guía de redacción honesta de "por qué este lugar" | Las 7 dificultades y cómo elegir; qué llevar por nivel; cómo armar recorrido de territorio en vez de experiencia suelta |
| **Tierras** | `titular` | Su historia con la tierra y el conocimiento empírico del predio (es insumo, no deficiencia) | Literacidad documental (escritura, matrícula, catastro, gravámenes); precio de afecto vs mercado; plazos reales de una venta rural; qué hace vendible un predio | Carpeta única de documentos con estado (ya la soporta el expediente VAP), checklist de visita de compradores | **Cómo recorrer un territorio para identificar los mejores lugares** (la necesidad menos servida hoy); qué mirar en persona que no sale en ficha; cómo usar [gastos-de-cierre](../../../src/pages/tierras/herramientas/gastos-de-cierre.astro) antes de negociar |
| **Café** | `proveedor` | Cultivo, tostión, fermentación (vive en `recetas.iwage.co`) | Condiciones comerciales de suministro: calidad constante por lote, volumen y frecuencia mínimo, empaque y etiquetado, trazabilidad finca/lote (promesa SEO de la marca) | Ficha de proveedor con especificaciones de recibo, plantilla de lote, acuerdo de precio base | Cómo leer un café de origen y por qué el lote importa; cómo reservar mesa |
| **Meliponario** | `proveedor` (insumos) y `cliente` (contratante de polinización) | Su manejo agrícola | Cómo se contrata y se mide la polinización; qué datos debe aportar la finca; expectativas de temporada | Ficha de finca para contratar polinización, registro post-ciclo | Cómo usar la polinización (excepción técnica legítima); cómo leer trazabilidad de un lote de miel; qué es y qué no es una caja INPA/AF |
| **Granja** | `titular` que replica | Nada de fondo: aquí **el activo formativo es el producto** (bitácora, experimentos, gemelo digital son la credencial) | Dimensionar antes de copiar: costo, horas, mantenimiento; por qué la matriz del [laboratorio vivo](../../../matriz-laboratorio-vivo.md) pide horas antes que dinero; qué pasa al instalar sin quién opere | Calculadora costo/hora por subsistema, checklist de viabilidad de predio, instructivo de registro abierto | Cómo aprovechar la visita guiada; qué incluye un taller; cómo leer un subsistema |

## 8. Bloque bloqueado: reseñas de Hospeda

Hospeda **no puede** escribir su bloque de gestión de reseñas: [docs/DISCOVERY.md](../../DISCOVERY.md) registra que no existe tipo `reseña` en Reservas y que `testimonio` (contenido editorial) no lo sustituye.

- Se registra el recurso con `estado_editorial: borrador`, `disponibilidad_comercial: pausada` y relación `requires` hacia la épica del flujo post-estadía. El `relacion-recurso` ya soporta ese tipo.
- **Activación:** al existir la entidad `reseña` con flujo post-estadía (consentimiento, moderación, vínculo a la reserva), el recurso pasa a `revision_tecnica` y se publica. La trazabilidad queda en `registro-editorial` (append-only, ya implementado en KH-07).
- **Solicitud:** el pedido de reseña se dispara después de la estadía, no antes de la reserva; el bloque formativo enseña cómo se responde, no cómo se provoca.
- Mientras esté pausado, el ancla `hospeda/propietarios` sirve tarifa y agenda, que sí están listos.

## 9. Gobierno

Este cambio toca modelos compartidos de tres aplicaciones regidas por la jerarquía de `docs/kh-00/`, donde un ADR en `Propuesto` no autoriza implementación y los conflictos se registran en lugar de interpretarse.

- **ADR-008 (nuevo, se propone):** `actor` como dimensión de direccionamiento, roles en `aliado` de Reservas como fuente de verdad, reflejo en `marca-origen` y anclas de sitio en `recurso-conocimiento`. Sin su aprobación formal, esto es diseño, no implementación.
- **Vocabulario normativo:** `ACTORES_OBJETIVO`, `ROLES_ALIADO` y `ANCLAS_SITIO` entran en `VOCABULARIO-Y-ESTADOS.md` (hoy no tiene ninguna sección de audiencia).
- **Plan Maestro y roadmap:** `docs/kh-00/PLAN-MAESTRO.md` termina en KH-09 (Gate V3). Esta épica se numera **KH-10** y se declara en el roadmap reconciliado. No se edita la copia de compatibilidad `docs/Plan Maestro de Iwagé Conocimiento.md` (regla `AJ-03`).
- **app_iwage** no introduce migraciones: solo un lib, un componente y su uso en las páginas del registro de anclas.

## 10. Rollout, fuera de alcance y éxito

**Orden:** (1) ADR-008 y vocabulario; (2) `roles` en Reservas + backfill; (3) `actores_objetivo` + `anclas_sitio` y el filtro `ancla` en formación; (4) `FormacionParaPagina` en el sitio; (5) contenido por marca.

**Contenido:** se produce marca por marca, cada una con su propio ciclo spec → plan. Pilotos sugeridos: **Café** (único CTA de alta sin flujo), **Hospeda** (incorporación sin ruta post-firma), **Naturaleza** (contenido ya denso pero atrapado en `/ayuda`, necesita itinerario y anclas).

**Fuera de alcance:** flujo de reseñas post-estadía (se declara dependencia, no se construye); retirar o reemplazar `tipo` de `aliado`; usar las taxonomías avícolas de `microleccion-contextual` como molde de las otras cinco marcas; nuevas URLs públicas; cambios en checkout, precios o sincronización de recursos; crear `reseña` o `activo` en este ciclo.

**Éxito:**
- Un aliado con recursos en dos marcas recibe el núcleo transversal una sola vez y los dos bloques propios, sin contradicción en tarifa, agenda ni reseñas.
- Cada página del registro de anclas muestra recursos formativos correctos para su actor, y degrada a nada visible si la API falla.
- Ninguna marca redacta su propia versión del núcleo (auditable vía `part_of`).
- `tipo` sigue funcionando sin regresión en el portal y en admin; el backfill deja cero aliados sin `roles` o explícitamente en `pendiente_clasificacion`.
- Cero contenido de reseñas de Hospeda visible en producción mientras el flujo post-estadía no exista.
- Build de Astro, suites de `app_formacion` y `app_reservas` y regresión KH-01/05/06/07/09 verdes.
