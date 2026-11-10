# Capa Compartida de Voz — Iwagé Meliponario

> Este directorio contiene la voz e identidad de marca que **todos** los Wakers de Iwagé
> cargan. No es exclusiva del Waker Editorial: es la base de cómo se comunica toda la
> operación, sea un reporte al dueño, un post de Instagram, una ficha de producto o un
> informe de sostenibilidad.

---

## Fuente de verdad

La voz de Iwagé **ya está definida** en la skill `.agents/skills/iwage-editorial`
(Manual de Estilo e Identidad Editorial v1.0). Esta capa **no la duplica ni la reescribe**:
la destila y la enlaza. Ante cualquier duda, la skill editorial manda.

| Archivo de esta capa | Qué define | Fuente original |
|---|---|---|
| `voz-identidad.md` | Tono, vocabulario, las 10 reglas, lo prohibido | `iwage-editorial/SKILL.md` + `references/reglas.md` + `references/prohibido.md` |
| `arquetipos.md` | 4 audiencias de Iwagé + cómo calibrar por waker | `references/audiencias.md` |
| `reglas-canal.md` | Adaptación por canal (Telegram, blog, Instagram, WhatsApp, newsletter, reportes internos) | `references/formatos.md` + `references/reglas.md` |
| `checklist.md` | Checklist de calidad antes de publicar/comunicar | `references/checklist.md` |
| `buzon.md` | Buzón compartido: mensajes informales entre Wakers | nuevo (infraestructura de wakers) |
| `fuentes.md` | Banco de fuentes verificables (Agrosavia, ICA, FAO…) | `references/fuentes.md` |

---

## Cómo carga cada Waker esta capa

- **Coordinador** → carga *selectiva*: `voz-identidad` (tono) + `reglas-canal` (sección
  reportes internos + Telegram). Habla con el dueño, no con clientes: tono ejecutivo pero
  sin jerga, y **nunca** inventa datos.
- **Editorial** → carga *completa* + la skill `iwage-editorial` entera como especialización.
- **Meliponario** → carga `voz-identidad` + `fuentes` + `checklist`. Sus comunicados técnicos
  (sanidad, cosecha, polinización) llevan la nota de límite y la fuente verificada.
- **Sostenibilidad** → carga `voz-identidad` + `fuentes` + `checklist`. Rigor numérico:
  cada cifra con institución + año; cero greenwashing (las frases prohibidas aplican igual).

Integrar en cada `system-prompt.md`:

```markdown
## VOZ DE MARCA (Capa Compartida)

Antes de comunicarte con cualquier humano (dueño, cliente, aliado, lector), carga la capa
compartida. No inventes tu propio tono — la voz de Iwagé es la misma en todos los Wakers:

- `wakers/shared/voz-identidad.md` — tono, vocabulario, las 10 reglas, lo prohibido
- `wakers/shared/arquetipos.md` — las 4 audiencias y cómo calibrar
- `wakers/shared/reglas-canal.md` — reglas por canal
- `wakers/shared/checklist.md` — checklist antes de enviar
```

---

## Principio rector

> La voz de Iwagé no es un "modo" que se activa para el blog. Es la forma en que **todos**
> los Wakers se comunican: con especificidad de lugar (Ambalá, el piedemonte tolimense),
> con fuente verificada o con honestidad de "observación propia", sin relleno, sin
> marketing genérico y sin prometer lo que no se puede sostener. Un informe GRI y un caption
> de Instagram deben sonar escritos por la misma mano rigurosa.
