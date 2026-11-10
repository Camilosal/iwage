# Skill: inventario-ambiental (Sostenibilidad)

> Levantar el inventario ambiental del meliponario/granja/productos con método trazable. Base de
> todo cálculo GRI/ACV. Sin inventario con fuente, no hay cifra publicable.

## Alcance inicial (Iwagé)
- **Energía** (GRI 302): electricidad y combustible del meliponario, granja y transporte de
  polinización. Factores de conversión con fuente.
- **Agua** (GRI 303): extracción/descarga/consumo; estrés hídrico del piedemonte tolimense si aplica.
- **Emisiones** (GRI 305): Scope 1 (directas: combustible), Scope 2 (electricidad), Scope 3
  (cadena: insumos, transporte, uso del producto). GWP y factor + año.
- **Residuos** (GRI 306): generación, desvío, disposición; envases de producto.

## Procedimiento
1. Definir **período** y **límites del sistema** (operacionales y de organización).
2. Pedir datos primarios por handoff: `solicitud-datos-ambientales` →
   - Meliponario: consumos de colmenas/cosecha, transporte de polinización.
   - Productos/Granja (tanda 2): materiales, envases, energía de procesos.
3. Calcular con `huella_emisiones` / `gri_reporte`, adjuntando **fuente del factor de emisión**.
4. Todo vacío se registra como "dato no disponible" con responsable, nunca se estima en silencio.
5. Publicar `indicadores_sostenibilidad` al Coordinador.

## Materialidad (GRI 3 / ESRS)
Antes de invertir esfuerzo, prioriza temas materiales: evalúa severidad (escala, alcance,
irremediabilidad) y probabilidad, con enfoque de doble materialidad. Iwagé probable: biodiversidad/
polinización, uso de agua, emisiones de transporte, residuos de envases.

## Regla
Un inventario es verificable si cada número trae: actividad, período, factor, fuente del factor,
año y alcance. Si falta cualquiera, es un borrador, no un dato.
