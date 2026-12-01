# Recorridos de reserva desde la interfaz en preview local

Fecha: 19 de noviembre de 2026. Esta comprobación cubre la interfaz del build candidato en `astro preview`, en viewport móvil de 390 px. No es una prueba de APIs reales ni una compra o reserva comercial.

## Alcance y resultado

Se recorrieron los formularios de reserva y su estado de confirmación en estas páginas:

| Marca | Ruta | Recurso sintético usado |
| --- | --- | --- |
| Granja | `/granja/visitas` | `granja-visita-guiada` |
| Naturaleza | `/naturaleza/experiencias/jardin-medicinal-y-saberes-de-montana` | Experiencia de jardín medicinal |
| Tierras | `/tierras/propiedades/finca-productiva-ambala-5-ha` | `visita-finca-productiva-ambala-5-ha` |

Las respuestas de disponibilidad se prepararon en el navegador y cada `POST /api/reservas` se interceptó antes de salir del browser. Los tres recorridos presentaron confirmación y no produjeron errores JavaScript de página. Se usó `qa-ui-slot-1` como identificador de franja sintético. No se enviaron solicitudes a la API real, no se escribieron reservas ni clientes y no se invocaron pagos, correo o webhooks.

## Correcciones responsivas verificadas

La medición inicial había encontrado desbordamiento horizontal en Naturaleza (548 px de documento para viewport de 390 px) y Tierras (447 px). En Naturaleza, un menú de cuenta cerrado todavía desplazaba su panel absoluto fuera de pantalla; en Tierras, una tarjeta del ecosistema excedía el ancho de su columna.

En el lote de código se ajustó el anclaje del panel en `BrandNavbar.astro` y se permitió que las tarjetas y sus contenedores de la ficha de Tierras se encojan dentro de la cuadrícula. Tras compilar una vez el lote, el preview actualizado quedó en 390 px de ancho de documento para ambas páginas. El menú abierto de Naturaleza quedó dentro de x=58–378; la tarjeta de Tierras midió 292 px dentro de una columna de 292 px. Se comprobó que el menú abre y cierra sin reintroducir desbordamiento.

## Entorno y límites

El primer preview consultado retenía en memoria un manifiesto anterior y apuntaba a nombres CSS obsoletos; por eso se detuvo y se inició un preview nuevo desde el `dist` vigente. Con el proceso nuevo las páginas cargaron sus estilos. La compilación del lote terminó con código 0; durante prerender se registró `EPERM` al conectar con Redis local, además de avisos preexistentes sobre opciones de Vite y rutas dinámicas. Esta ejecución no demuestra conectividad con Redis de producción.

Las imágenes de `/uploads/...` devolvieron 404 en el preview local porque ese entorno no replica el proxy de uploads de Nginx. Esto no afectó los estilos ni los recorridos de formulario. Confirmar imágenes desde staging o desde el host público al validar el próximo despliegue.

La aprobación de interfaz no cierra disponibilidad comercial, cupos reales, pagos, confirmaciones externas ni deduplicación de conversiones. Estos flujos siguen sujetos a los gates de QA/producción descritos en la [línea base de inventario](linea-base-qa-inventario-2026-11-18.md).
