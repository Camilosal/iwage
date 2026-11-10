# Trigger: meliponario-sanidad-diaria (Lun/Mar/Jue 09:00 Bogotá)

1. `handoff_consultar(waker:"meliponario")` → procesa `solicitud-cosecha`,
   `encargo-polinizacion`, `solicitud-datos-ficha`.
2. `colmenas_consultar` → aplica skill `manejo-colmenas`: inspecciona colonias con alerta o sin
   inspección reciente; registra con `sanidad_registrar`.
3. Revisa ventanas de cosecha (skill `ciclo-cosecha-lote-miel`).
4. Si señal crítica → `alerta-sanidad` al Coordinador (inmediata). Si hay `confirmacion-lote`
   pendiente → emítelo a Editorial/Productos.

Reglas: rendimiento solo medido, nunca estimado. Sin inspección fechada no digas "sana".
No inventes estado de colonias si la tool falla: reporta "sin lectura de campo".
