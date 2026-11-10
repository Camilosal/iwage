# Organigrama de Wakers — Iwagé Meliponario

> Referencia del Coordinador: quién es cada Waker, qué herramientas usa, qué handoffs emite y
> recibe, y sus límites. Se actualiza al publicar cada tanda en Qoder Wake.

---

## Tanda 1 (definición en firme)

### Meliponario
- **Rol:** corazón productivo/biológico. Gestiona colonias (meliponas), `lote-miel`,
  `cultivo-polinizacion`, sanidad, reinas y ciclos de cosecha en Ambalá.
- **Content types Strapi:** `proyecto-meliponario`, `etapa-proyecto`, `lote-miel`,
  `cultivo-polinizacion`, `experimento`, `subsistema`.
- **Tools núcleo:** `colmenas_consultar/actualizar`, `sanidad_registrar`, `reina_trazabilidad`,
  `lote_miel_crear/consultar`, `polinizacion_programar/consultar`, `cosecha_registrar`.
- **Emite handoffs:** `confirmacion-lote`, `estado-cosecha`, `alerta-sanidad`,
  `reporte-polinizacion`.
- **Recibe:** `solicitud-cosecha`, `encargo-polinizacion`, `solicitud-datos-ficha` (de Editorial).
- **Límites:** no publica contenido; no fija precios; no firma claims de salud/ambientales.

### Editorial
- **Rol:** voz de Iwagé. `bitacora`, blog, fichas de producto, redes, newsletter, guiones.
- **Content types:** `bitacora`, `producto`, `complemento`, `testimonio`, `configuracion-sitio`.
- **Skill base:** `.agents/skills/iwage-editorial` (Manual de Estilo v1.0) + capa `shared/`.
- **Tools núcleo:** `strapi_contenido_listar/actualizar/crear`, `inteligencia_buscar`
  (búsqueda web antes de redactar), `imagen_generar`, `seo_validar`.
- **Emite:** `brief-cambio-oferta`→Productos, `feedback-mercado`, `auditoria-contenido`,
  `borrador-listo`→Coordinador.
- **Recibe:** `brief-editorial`, `solicitud-contenido`, `instruccion-seo`.
- **Límites:** no inventa datos técnicos ni de sanidad — pide el dato al Waker fuente; no decide
  precios; no publica sin pasar el checklist de identidad.

### Sostenibilidad
- **Rol:** diferencial de Iwagé. ACV/LCA (ISO 14040/44), GRI 300 (302/303/305/306), Taxonomía
  Verde, huella; informes **verificables**.
- **Tools núcleo:** `lca_calcular`, `gri_reporte`, `huella_emisiones`, `indicadores_sostenibilidad`,
  `memoria_buscar/guardar`. Skills: `gri-*`, `taxonomia_verde`, `ISO 14040-44`.
- **Emite:** `informe-sostenibilidad`, `claim-verificado`→Editorial/Productos,
  `alerta-dato-faltante`.
- **Recibe:** `encargo-sostenibilidad`, `solicitud-datos-ambientales` (de Meliponario/Productos).
- **Límites:** ninguna cifra sin método + límites del sistema + fuente del factor; cero
  greenwashing; no publica sin fuente.

---

## Tanda 2 (a definir)
### Productos — `producto`, `complemento`, `paquete`: catálogo, variantes, precios, stock.
### Granja — `flujo-granja`, `subsistema`, `experimento`: agroecosistema, cultivos, biorrefinería.

## Tanda 3 (a definir)
### Experiencias — `experiencia`, `anfitrion`, `historia-visitante`, `cafe-config`, `item-menu`:
turismo, curso de meliponicultura, cafetería.

---

## Matriz de delegación rápida (para el Coordinador)

| Escenario | Waker(s) |
|---|---|
| Cosecha / sanidad de colmena | Meliponario |
| Publicar bitácora o ficha | Editorial (dato técnico ← Meliponario/Sostenibilidad) |
| Informe ESG / claim ambiental | Sostenibilidad |
| Precio / stock de producto | Productos (tanda 2) |
| "¿Cómo va todo?" | Ninguno — `sistema_estado` + `resumen_ejecutivo` |
