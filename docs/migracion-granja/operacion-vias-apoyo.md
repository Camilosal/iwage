# Operación de las vías de apoyo a la investigación

Este procedimiento acompaña el modal público de proyectos y experimentos. El modal explica condiciones y dirige a formularios; una solicitud recibida todavía no es una aceptación, convenio, pago ni reserva.

## Entrada y registro

1. El formulario envía la consulta a `/api/contacto` con el tipo de vía, la ficha de origen y los datos específicos.
2. El endpoint valida los campos y condiciones obligatorias, envía aviso por correo e intenta guardar el registro en el CRM central. El CRM actual requiere correo electrónico; si la persona solo deja WhatsApp, llega el aviso interno, pero el equipo debe registrar el seguimiento manualmente. Si ningún canal confirma recepción, el endpoint devuelve error y no muestra éxito.
3. La suscripción a novedades por correo se ejecuta únicamente si la persona marca esa casilla opcional. El permiso de tratamiento de datos sigue siendo obligatorio para responder la consulta.
4. Al revisar el contacto, usar el tipo y la ficha de origen para abrir la ficha CMS y consultar su estado, pregunta, evidencia, costos y responsables antes de responder.

## Ruta por mecanismo

| Vía | Qué recibe el formulario | Revisión antes de confirmar | Qué permite confirmar |
|---|---|---|---|
| **Apadrinar** | Consulta de aporte y ficha relacionada | Comprobar que existe costo publicado y que el pago aprobado quedó registrado en reservas | Aporte verificado y actualización pública de uso/aprendizaje. La barra no avanza con promesas ni solicitudes. Sin costo publicado, se ofrece conversación de financiación, no cobro. |
| **Prácticas** | Institución, pregunta, período tentativo y aceptación de publicación abierta | Ajuste con la ficha, tutoría disponible, horas de supervisión, acuerdo con la institución y requisitos de seguridad/aseguramiento aplicables | Solo después del acuerdo escrito: cupo, tutor, pregunta delimitada, período y entregable público. |
| **Investigación** | Organización, pregunta, alcance propuesto y aceptación de publicación abierta | Evidencia y datos disponibles, tiempo de acompañamiento, recursos, costos y revisión de propiedad/uso de datos | Si procede, enviar propuesta escrita con alcance, precio, calendario, responsabilidades y forma de publicación antes de iniciar. No se cobra por solicitar. |
| **Minga** | Habilidades, disponibilidad e interés explícito sin reserva | Definir tarea concreta, fecha, cupos, inducción, bioseguridad y medidas de seguridad | Invitar a una jornada definida. El formulario por sí solo nunca confirma asistencia. |
| **Alianza, recursos o inversión** | Modalidad, organización, valor estimado opcional y condiciones esperadas | Encaje con el proyecto, uso de recursos, independencia de resultados, concentración de financiación y condiciones de publicación | Solo un acuerdo escrito puede definir compromisos. La consulta no promete rentabilidad, devolución, exclusividad ni aceptación de capital. |

## Condiciones que se conservan en cualquier acuerdo

- Los métodos y resultados de investigación se publican en abierto; puede acordarse una revisión previa breve, sin veto editorial.
- Una financiación apoya la pregunta y no compra una conclusión favorable.
- No ofrecer como recompensa productos, visitas, talleres ni servicios. Se venden por separado si están disponibles.
- No presentar investigación documental como trabajo de campo ni una práctica o colaboración como aprobada antes de firmar los acuerdos necesarios.
- Si una propuesta no es viable, responderlo y dejar la decisión registrada en el CRM con su motivo y fecha.

## Seguimiento

El flujo implementado envía cada consulta al correo de recepción e intenta guardarla en el CRM central. Durante la revisión, clasificarla como recibida, en evaluación, requiere aclaración, propuesta enviada, acordada o cerrada sin acuerdo; registrar responsable, próxima acción y fecha donde el equipo lleva el seguimiento. Si el CRM aún no ofrece esos campos o el contacto no dejó correo, conservarlos en la bitácora operativa vinculada al proyecto hasta habilitar un registro estructurado.
