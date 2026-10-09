# Panel del aportante y cola de entregas — Portal de clientes (app_reservas)

Especificación para implementar en `app_reservas`. Requiere el parche de aportes
(orden unificada + `GET /api/aportes/suma`) ya aplicado: el panel lee de esos datos,
no crea otra fuente.

## 1. Cara del aportante (`/mi-cuenta/apoyo`)

Autenticado con el mismo email de la orden. Secciones:

1. **Mis aportes.** Tabla: experimento, fecha, monto, estado del pago. Solo pagos
   aprobados cuentan; los rechazados o pendientes se muestran como tales, sin sumar.
2. **Mis códigos.** Código (`IVG-XXXXXX`), experimento, tramo actual, fecha de emisión.
   El tramo se recalcula solo: suma de aprobados por email + experimento.
3. **Mis reconocimientos.** Por código: pendiente / en espera de disponibilidad
   (con motivo honesto: "en espera de cosecha", no "pronto") / en preparación /
   entregado (fecha + canal). Tabla de tramos publicada al lado, para que el
   "qué me falta" se responda solo.
4. **Historial.** Redenciones y entregas con fecha. Evidencia mínima visible
   (nota o foto) cuando H la registre.

## 2. Cara de H (`/mi-cuenta/gestion-apoyo` o admin existente)

1. **Cola de entregas.** Un listado ordenado por antigüedad: código, aportante y
   contacto, tramo, reconocimiento, estado, días esperando. Filtros por estado y
   por tipo (digital vs. físico). Lo digital se resuelve en minutos; lo físico se
   agrupa por jornada (placas el mismo día, visitas en bloque, miel con cosecha).
2. **Marcar entrega.** Botón por fila: registra fecha, canal y evidencia mínima.
   Sin evidencia no cierra.
3. **Anular.** Solo excepcional (contracargo, fraude): el código pasa a `anulado`
   y el aporte descuenta de la barra y del tramo.
4. **Reporte mensual.** Agregado por mes: reconocimientos entregados por tipo y
   costo. Soporte del gasto de atención/cortesía para el contador.

## 3. Endpoints

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/api/codigos/mios` | Códigos + tramos del email autenticado |
| `GET` | `/api/codigos/:codigo` | Estado público del código (tramo, pendientes, entregados) |
| `POST` | `/api/codigos/redimir` | Valida (existe, activo, vigente) y registra la redención |
| `GET` | `/api/codigos/pendientes` | Cola de H (filtros: estado, tipo) |
| `PATCH` | `/api/codigos/:codigo/entrega` | H marca entrega (fecha, canal, evidencia) o anulación |

## 4. Reglas duras

- El código nace solo del webhook con pago aprobado; promesa o rechazo no generan nada.
- Un aporte, un código; el tramo acumula por email + experimento (solo aprobados).
- El código no vale dinero, va atado al email (no transferible) y no se compra directo.
- Cambio de reconocimiento por indisponibilidad solo con aceptación del aportante.
- Lo digital máximo 7 días; lo físico en el siguiente ciclo disponible. Más de 60 días
  en espera de disponibilidad dispara la oferta de equivalente.
- Toda redención y entrega queda en el historial de la orden.

## 5. Orden de implementación

1. Emisión en el webhook + `GET /api/codigos/mios` y `/api/codigos/:codigo` (cara aportante).
2. `GET /api/codigos/pendientes` + `PATCH .../entrega` (cola de H; MVP: CSV semanal si el admin tarda).
3. `POST /api/codigos/redimir` + reporte mensual.
