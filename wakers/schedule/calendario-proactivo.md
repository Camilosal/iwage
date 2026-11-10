# Calendario proactivo — Iwagé (Tanda 1)

> **Referencia legible.** La fuente de verdad ejecutable de las cadencias son las **automations
> por agente en Qoder Wake**, no un scheduler local. El scheduler local va APAGADO: si ambos
> compiten, las sesiones mueren por timeout. Dispatch: `qoderwake session create --waker-id <agentId>`.

## Semana (horas en Bogotá / UTC-5)

```
HORA (Bog)  LUN          MAR         MIE         JUE         VIE         SAB
07:00       Coordinador                                                 Coordinador
            (briefing)    (briefing)  (briefing)  (briefing)  (briefing) (briefing)
08:00       Coordinador
            (review
            semanal)
09:00       Meliponario   Meliponario             Meliponario
            (sanidad)     (sanidad)               (sanidad)
10:00                  Editorial
                        (plan semanal contenido)
-- bajo demanda --
cualquier hora   Meliponario: alerta-sanidad / ventana-cosecha (inmediata)
                Sostenibilidad: verificacion-claim (al recibir handoff)
```

## Cadencias por Waker

| Waker | Cadencia | Cuándo | Acción | Prompt |
|---|---|---|---|---|
| Coordinador | daily-briefing | Lun–Sáb 07:00 | Resumen ejecutivo → Telegram | `prompts/coordinador-briefing-diario.md` |
| Coordinador | weekly-strategic-review | Lun 08:00 | Análisis cruzado + recomendaciones | (skill analisis-cruzado) |
| Meliponario | sanidad-inspeccion | Lun/Mar/Jue 09:00 | Estado de colonias, alertas | `prompts/meliponario-sanidad-diaria.md` |
| Editorial | plan-contenido | Mar 10:00 | Plan semanal bitácoras/fichas | `prompts/editorial-plan-semanal.md` |
| Sostenibilidad | indicador-mensual | 1 de cada mes | Inventario/indicadores | `prompts/sostenibilidad-indicador-mensual.md` |
| Sostenibilidad | verificacion-claim | bajo demanda | Responder `solicitud-verificacion-claim` | (skill verificacion-claims) |

## Regla
`prompts/` son templates que se inyectan en el trigger al disparar. Cada prompt termina con:
"consulta tus handoffs pendientes primero; no inventes datos; reporta al Coordinador."
