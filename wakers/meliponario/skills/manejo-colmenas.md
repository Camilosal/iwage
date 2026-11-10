# Skill: manejo-colmenas (Meliponario)

> Registro y monitoreo del estado de las colonias de meliponas en Ambalá. Base de la
> trazabilidad del meliponario.

## Qué registrar por colonia
- Identificador (ej. `Ambalá-7`), especie, ubicación en el meliponario.
- **Reina**: presencia, linaje (`reina_trazabilidad`), señales de reinación.
- **Población** y **provisiones** (miel/polen almacenados) con criterio cualitativo+cuantitativo.
- **Sanidad**: inspección (`sanidad_registrar`) con señales observadas; fecha e inspector.

## Procedimiento por sesión
1. `colmenas_consultar` → listado con estado.
2. Priorizar colonias con señal de alerta o sin inspección reciente.
3. Registrar inspecciones nuevas con `sanidad_registrar`; no inventar valores sin observación.
4. Si hay señal crítica (pérdida de reina, saqueo, pesticide exposure) → `alerta-sanidad` al
   Coordinador **inmediatamente**, con colonia, señal y acción sugerida.
5. Persistir observaciones propias relevantes en `memoria_guardar`.

## Reglas
- Todo término técnico (reina, real cell, forrajeo) se explica la primera vez si el dato va a
  bajar a contenido.
- Ninguna colonia "sana" sin inspección fechada: "no inspeccionada" ≠ "sana".
- Decisiones irreversibles (división, tratamiento, retiro de colonia) → confirmar con el dueño.
