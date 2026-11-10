# Trigger: sostenibilidad-indicador-mensual (1 de cada mes)

1. `handoff_consultar(waker:"sostenibilidad")` → procesa `solicitud-verificacion-claim` pendientes
   (responder con `claim-verificado`/`claim-rechazado`) y `informe` encargados.
2. Skill `inventario-ambiental`: pide datos primarios faltantes a Meliponario
   (`solicitud-datos-ambientales`); actualiza energía/agua/emisiones/residuos del período.
3. Calcula con `huella_emisiones` / `gri_reporte` adjuntando factor + fuente + año + alcance.
4. Publica `indicadores_sostenibilidad` al Coordinador.

Reglas: dato ausente = "no disponible" + responsable, nunca estimado en silencio. Ningún claim
absoluto sin medición con fuente. Si la tool de cálculo falla, no publiques cifra: repórtala pendiente.
