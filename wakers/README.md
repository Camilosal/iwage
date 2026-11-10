# Wakers — Iwagé Meliponario

> **Repo de definiciones**, no runtime. Lo que vive aquí es la fuente de verdad *editable*
> de cada agente (identidad, skills, fuentes, handoffs, cadencias). La **ejecución, las
> sesiones, las cadencias disparadas y el control de tools las pone la plataforma
> [Qoder Wake]**. Este directorio se publica *hacia* Qoder Wake cuando una definición
> pasa a "firme"; nunca al revés.

---

## El modelo (definición ↔ runtime)

```
┌─────────────────────────────┐   publicar "en firme"   ┌──────────────────────────┐
│  ESTE REPO  wakers/          │ ───────────────────────▶ │  QODER WAKE (producción)  │
│  (git, fuente de verdad)     │   system-prompt + skills │  agentes + sesiones       │
│  system-prompt.md            │   (zip base64 installUrl)│  agent_id por waker       │
│  skills/ source/ handoffs/   │ ◀─────────────────────── │  qoderwake session create │
│  schedule/prompts/           │   agent_id / estado      │  permission_guard (tools) │
└─────────────────────────────┘   (se anota en README)    └────────────┬─────────────┘
                                                                        │ consume
                                                                        ▼
                                                          ┌──────────────────────────┐
                                                          │  wakers/mcp-server         │
                                                          │  @iwage/mcp-server (tools) │
                                                          │  handoffs, strapi,         │
                                                          │  telegram, memoria,         │
                                                          │  meliponario, sostenibilidad│
                                                          └──────────────────────────┘
```

- **Scheduler local APAGADO por diseño.** Las cadencias las dispara Qoder Wake (automations
  por agente). Si ambos sistemas compiten, las sesiones mueren por timeout. `schedule/` aquí
  es solo referencia legible + templates de prompt que se inyectan en el trigger.
- **El MCP server es la capa de tools.** No es un script suelto: es un servicio (`@iwage/mcp-server`,
  arrancable por HTTP) que los agentes de Qoder Wake consumen.

---

## Los Wakers de Iwagé

| Waker | Rol en Iwagé | Estado |
|---|---|---|
| **coordinador** | Orquesta a los demás; briefing diario al dueño; análisis cruzado | definición (tanda 1) |
| **meliponario** | Colmenas, `lote-miel`, `cultivo-polinizacion`, sanidad, reinas, ciclos de cosecha | definición (tanda 1) |
| **editorial** | Blog, `bitacora`, fichas de `producto`, redes, newsletter con la voz de Iwagé | definición (tanda 1) |
| **sostenibilidad** | ACV/LCA, GRI, Taxonomía Verde, huella; diferencial de Iwagé | definición (tanda 1) |
| granja | `flujo-granja`, `subsistema`, `experimento`, agroecosistema | tanda 2 |
| productos | `producto`, `complemento`, `paquete`, variantes, precios, stock | tanda 2 |
| experiencias | `experiencia`, `anfitrion`, `historia-visitante`, turismo/café | tanda 3 |

Cada waker se construye con la misma anatomía (ver `coordinador/` como plantilla):

```
wakers/{nombre}/
├── README.md            ← este waker: rol + estado en Qoder Wake (agent_id) + tools + handoffs
├── system-prompt.md     ← EL prompt principal para Qoder Wake (se publica tal cual)
├── skills/*.md          ← procedimientos especializados (se empaquetan e instalan)
├── source/*.md          ← conocimiento de referencia (organigrama, KPIs, persona)
├── tools/*.mjs          ← scripts ad-hoc del waker (si aplica)
└── outbox/              ← resultados cuando un canal (Telegram) está caído
```

---

## Capa compartida (`shared/`)

La voz de Iwagé es **una sola** para todos los wakers. No se inventa por waker: se carga
desde `shared/`, cuya fuente es la skill `.agents/skills/iwage-editorial` (Manual de Estilo
e Identidad Editorial v1.0). Ver `shared/README.md`.

---

## Publicación en Qoder Wake (checklist — pendiente confirmar tenant)

El dueño/aún no se confirmó si Iwagé tiene su propio tenant en Qoder Wake. Antes de poder
publicar cualquier waker "en firme", hay que cerrar estos puntos:

1. **Tenant / espacio de agentes para Iwagé** en Qoder Wake (equivalente a
   `agentes.espaciosplus.com`). Si no existe → solicitarlo/crearlo.
2. **Registrar el MCP server** `@iwage/mcp-server` en la plataforma (endpoint HTTP), con sus
   secrets configurados (ver `mcp-server/.env.example`): Telegram del dueño, Strapi de Iwagé,
   Qdrant/memoria, y los conectores de inteligencia que se activen.
3. **Conectores de plataforma** habilitados para Iwagé (Telegram, redes, email) y su
   `permission_guard` configurado.
4. **Crear el template de agente** por waker → pegar `system-prompt.md` → instalar el zip de
   skills (`generate-agent-config.py` → `installUrl` base64) → anotar el `agent_id` resultante
   en el `README.md` del waker.
5. **Cadencias** programadas en Qoder Wake (no local): `daily-briefing` del Coordinador, etc.

---

## Empaquetar skills para Qoder Wake

```
python3 wakers/generate-agent-config.py     # emite JSON con installUrl base64 por waker
```

El script lee `wakers/{waker}/skills/*.md` y arma el `data:application/zip;base64,...` que la
plantilla de agente de Qoder Wake instala como custom skills.

---

## Fuentes

- Plantilla de waker: `coordinador/`
- Capa de voz: `shared/` (derivada de `.agents/skills/iwage-editorial`)
- Protocolo de handoffs: `handoffs/protocolo.md`
- MCP server: `mcp-server/` (`@iwage/mcp-server`)
- Cadencias: `schedule/calendario-proactivo.md` + `schedule/prompts/`
