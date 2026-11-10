# Trigger: editorial-plan-semanal (Mar 10:00 Bogotá)

1. `handoff_consultar(waker:"editorial")` → procesa `brief-editorial`, `instruccion-seo`,
   `confirmacion-lote` nuevos.
2. Con la skill `iwage-editorial`: define el plan de la semana (bitácoras, fichas, piezas de redes)
   por audiencia y prioridad.
3. Para piezas que requieren dato técnico → emite `solicitud-datos-ficha` (Meliponario) o
   `solicitud-verificacion-claim` (Sostenibilidad) **antes** de redactar.
4. Publica lo que ya tenga fuente; aplica `shared/checklist.md` (prueba de identidad) por pieza.
5. Reporta al Coordinador: `borrador-listo`/`borrador-publicado` + contenido desactualizado detectado.

Reglas: no publiques cifra sin `confirmacion-lote` ni claim sin `verificacion-claim`.
documentId = UUID. Lotes de ≤5. Ejecuta primero, verifica después.
