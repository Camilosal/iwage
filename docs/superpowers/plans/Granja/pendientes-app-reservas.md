# Pendientes en app_reservas — inventario único

Todo lo que el laboratorio vivo necesita de `app_reservas`, en orden de aplicación.
Documentos de diseño: `PARCHE-orden-unificada-reservas.md` (paso 1) y
`panel-aportante-portal.md` (pasos 2-4). Estado a 2026-10-09: nada aplicado.

## 1. Orden unificada con aportes (base de todo)

Aplicar `PARCHE-orden-unificada-reservas.md`: líneas `aporte-<slug>` en
`POST /api/ordenes` (edits 2a-2g) + `GET /api/aportes/suma?experimento=<slug>`.
Reglas: la suma cuenta solo `pago.estado === 'aprobado'`; sin IVA en el aporte
(concepto contador 2026-10-09: patrocinio). Sin esto no hay barra verificada ni códigos.

## 2. Emisión del Código Amigo en el webhook

Al aprobarse una orden con líneas `aporte-*`, generar un código por línea:
formato `IVG` + experimento corto + 6 aleatorios criptográficos (reintento si
colisiona). Guardar: hash del código, experimento, monto, email del aportante,
tramo calculado, estado `activo`, fechas de emisión y verificación. Mostrar en la
confirmación y enviar por correo. Tramo = suma de aprobados por email +
experimento, recalculado solo.

## 3. Endpoints del portal

| Método | Ruta | Paso |
|---|---|---|
| `GET` | `/api/codigos/mios` | Cara aportante |
| `GET` | `/api/codigos/:codigo` | Estado público del código |
| `POST` | `/api/codigos/redimir` | Valida y registra redención |
| `GET` | `/api/codigos/pendientes` | Cola de H (filtros estado/tipo; MVP: CSV semanal) |
| `PATCH` | `/api/codigos/:codigo/entrega` | H marca entrega (fecha, canal, evidencia) o anulación |

Anulación excepcional (contracargo/fraude): código a `anulado`, el aporte
descuenta de la suma y del tramo.

## 4. Reporte mensual para el contador

Agregado por mes: reconocimientos entregados por tipo y costo. Soporte del gasto
de atención/cortesía. Concepto del contador recibido 2026-10-09: (1) el aporte
es patrocinio; (2) el detalle va como gasto de atención, sin factura de venta;
(3) no es donación certificada, sin deducción; (4) Código Valor no se activa.

## 5. Claves Bold sandbox + prueba de punta a punta

Obtener `BOLD_API_KEY_SANDBOX` y probar: `POST /api/ordenes` con
`aporte-meliponario-iwage` → `checkout_url` → pago → webhook → emisión del
código → `GET /api/aportes/suma` movido. Sin esta prueba, todo lo anterior es
diseño sin verificar.

## Orden sugerido

1 → 5 (base verificada) → 2 (emisión) → 3 (portal) → 4 (reporte).
