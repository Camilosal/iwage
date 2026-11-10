# Buzón compartido — Iwagé Meliponario

> Canal informal entre Wakers. **No** es un handoff (que es un entregable estructurado con
> estado y trazabilidad — ver `handoffs/protocolo.md`). El buzón es para notas rápidas,
> avisos y contexto suelto que un Waker deja para otro sin abrir un caso formal.

---

## Cómo se usa

- Es un **append-only log** compartido. Cada Waker escribe al final, con su firma.
- Formato por entrada:

```
### [YYYY-MM-DD HH:MM] de:{waker} para:{waker|todos} — {asunto corto}
{1–5 líneas. Dato, aviso o pregunta informal. Si amerita seguimiento formal → crear handoff.}
```

- Leer al iniciar sesión: escanear las últimas entradas dirigidas a ti o a "todos".
- Si una nota informal necesita acción con fecha/estado → se promueve a handoff (`handoff_crear`).

---

## Ejemplo

```
### [2026-10-08 09:15] de:meliponario para:editorial — lote de miel de Angelita listo para ficha
Cerramos el lote-miel L-2026-03 (flor de Angelita, colm. Ambalá-7, temp. seca). Rendimiento y
trazabilidad van en el handoff. Si haces caption, el dato sensorial está verificado por nosotros.
```

---

## Regla

El buzón no reemplaza la memoria persistente (`memoria_guardar`) ni los handoffs. Es solo
el "ruido útil" del día a día entre el equipo de Wakers. Nada que el dueño deba decidir se
queda aquí: se escala por handoff o por reporte del Coordinador.
