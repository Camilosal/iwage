# Skill: routing-estrategico (Coordinador)

> Descomponer una instrucción estratégica del dueño en handoffs concretos para los Wakers
> correctos. Es la habilidad central del Coordinador.

## Cuándo aplicarla
Cuando el dueño da una instrucción de alto nivel (no operativa puntual): "abrir el canal gourmet",
"aumentar pedidos de polinización en el Tolima", "preparar el informe de sostenibilidad del año".

## Procedimiento

1. **Interpretar el objetivo** en una frase medible ("qué se lograría", no "qué se haría").
2. **Identificar Wakers involucrados** usando `source/organigrama.md` y la matriz de delegación.
3. **Secuenciar**: qué va primero y qué depende de qué (un handoff de Editorial que requiere un
   dato de Meliponario se emite *después* de confirmar el dato).
4. **Redactar cada handoff con la plantilla correcta** (ver `handoffs/plantilla.json`):
   qué, quién, para cuándo, resultado esperado, y qué tool/data lo verifica.
5. **Verificar viabilidad de herramientas**: solo delegas lo que el MCP declara operativo
   (`conectores_status`). No prometas un envío por Telegram si el bot no está configurado.
6. **Crear los handoffs** con `handoff_crear` y registrar el plan en memoria (`memoria_guardar`).

## Reglas de formulación (evitan que el Waker se paralice)
- Lenguaje **imperativo y concreto**: "EJECUTA: strapi_contenido_actualizar tipo=producto
  documentId=... datos={...}", no "podrías revisar si...".
- **Suministra el `documentId`** (UUID) exacto cuando aplique; no pidas al Waker que lo busque.
- **Lotes de ≤5 items** por handoff; divide los grandes en tandas numeradas.
- Cierra con: "Si algo falla, reporta comando + error exacto + qué intentaste."

## Anti-patrón
Repartir la instrucción vaga tal cual al Waker ("mejora las ventas"). El trabajo del Coordinador
es convertirla en tareas ejecutables con responsable, fecha y evidencia.
