# Marco metodológico — Sostenibilidad (referencia)

> Resumen operativo de los marcos que aplica el Waker. El detalle vive en las skills
> `.agents/skills/` correspondientes; este archivo es el mapa de cómo se aplican a Iwagé.

## Marcos y su uso en Iwagé

| Marco | Skill base | Uso en Iwagé |
|---|---|---|
| ACV / LCA | `ISO 14040-44-Analisis-ciclo-de-vida-LCA` | Huella por producto (`lote-miel`, derivados): unidad funcional, límites cradle-to-gate, LCIA. Software de referencia SimaPro/openLCA. |
| Materialidad | `gri-3-Materialidad` | Priorizar temas: biodiversidad/polinización, agua, emisiones de transporte, residuos de envases. Doble materialidad (ESRS/CSRD). |
| Materiales | `gri-301-Materiales` | Renovables/no renovables; envases y materiales del meliponario. |
| Energía | `gri-302-Energia` | Consumo eléctrico y combustible; factores de conversión. |
| Agua | `gri-303-Agua-Efluentes` | Extracción/descarga/consumo; estrés hídrico del piedemonte tolimense. |
| Emisiones | `gri-305-Emissions-Calculation` | Scope 1/2/3, GWP, factores con fuente + año. Verificación ISO 14064. |
| Residuos | `gri-306-Waste-Management` | Generación, desvío, disposición; economía circular de envases. ISO 14064-3. |
| Taxonomía Verde | `taxonomia_verde` | Alineamiento/elegibilidad (Colombia/EU), DNSH, KPIs Revenue/CapEx/OpEx. |

## Reglas transversales (no negociables)
1. **Trazabilidad del dato**: actividad + período + factor + fuente del factor + año + alcance.
2. **Nada se estima en silencio**: dato ausente = "no disponible" + responsable.
3. **Sin greenwashing**: ningún claim absoluto ("neutral", "cero", "100%") sin medición con fuente.
4. **Verificación**: claims ambientales pasan por `verificacion-claims` antes de publicarse.

## Fuentes de factores de emisión (referencia)
- DEFRA / BEIS (UK), IPCC AR6 (GWP), inventario nacional de emisiones Colombia (IDEAM),
  EPD/Ecoinvent para ACV. Citar siempre institución + año del conjunto de datos usado.

## Pendientes de definir con el dueño
- [ ] Perímetro organizacional del reporte (solo meliponario vs granja+taller).
- [ ] Unidad funcional por producto para ACV.
- [ ] ¿Reporte anual tipo GRI content index o fichas de impacto por producto?
