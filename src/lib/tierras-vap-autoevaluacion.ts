export const ESTADOS_AUTOEVALUACION_VAP = [
  { id: 'con_soporte', label: 'Respuesta anterior: contaba con soporte' },
  { id: 'sin_soporte', label: 'Respuesta anterior: no contaba con soporte' },
  { id: 'en_tramite', label: 'Respuesta anterior: en trámite' },
  { id: 'no_aplica', label: 'Respuesta anterior: no aplica' },
] as const;

export type ResultadoAspectoAutoevaluacionVap =
  | 'conforme'
  | 'condicionado'
  | 'en_tramite'
  | 'brecha'
  | 'sin_informacion'
  | 'por_precisar'
  | 'no_aplica';
export type PrioridadAspectoVap = 'determinante' | 'alta' | 'media';
export type TipoVariableVap = 'select' | 'number' | 'text' | 'date';

export interface VariableAutoevaluacionVap {
  id: string;
  label: string;
  tipo: TipoVariableVap;
  ayuda: string;
  placeholder?: string;
  unidad?: string;
  opciones?: Array<{ valor: string; etiqueta: string }>;
  min?: number;
  step?: number;
}

type ValoresAspecto = Record<string, unknown>;
type ReglaAspecto = {
  prioridad: PrioridadAspectoVap;
  criterio: string;
  siguientePaso: string;
  variables: VariableAutoevaluacionVap[];
  evaluar: (valores: ValoresAspecto) => ResultadoAspectoAutoevaluacionVap;
};

const opciones = (items: Array<[string, string]>) => items.map(([valor, etiqueta]) => ({ valor, etiqueta }));
const campo = (
  id: string,
  label: string,
  ayuda: string,
  values?: Array<[string, string]>,
  config: Partial<VariableAutoevaluacionVap> = {},
): VariableAutoevaluacionVap => ({
  id,
  label,
  tipo: values ? 'select' : 'text',
  ayuda,
  ...(values ? { opciones: opciones(values) } : {}),
  ...config,
});
const numero = (id: string, label: string, unidad: string, ayuda: string): VariableAutoevaluacionVap => ({
  id, label, tipo: 'number', unidad, ayuda, min: 0, step: 0.01, placeholder: 'Ingresa el dato disponible',
});
const v = (valores: ValoresAspecto, id: string) => String(valores[id] ?? '');
const esUnoDe = (valor: string, lista: string[]) => lista.includes(valor);
const tieneValores = (valores: ValoresAspecto) => Object.values(valores).some((valor) =>
  Array.isArray(valor) ? valor.length > 0 : valor !== undefined && valor !== null && String(valor).trim() !== '',
);

/** Cada aspecto presenta variables propias y una regla de interpretación independiente. */
export const CRITERIOS_AUTOEVALUACION_VAP: Record<string, ReglaAspecto> = {
  doc_titulo_propiedad: {
    prioridad: 'determinante',
    criterio: 'El título debe permitir reconocer cómo se adquirió el predio y quién puede ofrecerlo.',
    siguientePaso: 'Comparar el título inscrito con la identidad de titulares o las autorizaciones de representación.',
    variables: [
      campo('clase_titulo', 'Documento que explica la titularidad', 'Selecciona el documento o situación que conoces.', [
        ['escritura_inscrita', 'Escritura pública inscrita'], ['acto_inscrito', 'Adjudicación o acto administrativo inscrito'],
        ['falsa_tradicion', 'Documento con falsa tradición'], ['posesion', 'Posesión o derechos y acciones'],
        ['sucesion', 'Sucesión o adjudicación en curso'], ['sin_titulo', 'No tengo título o antecedente disponible'], ['desconocido', 'No conozco el estado'],
      ]),
      campo('relacion_oferente', 'Relación de quien ofrece con los titulares', 'No ingreses nombres ni datos personales.', [
        ['titular', 'Quien ofrece figura como titular'], ['representacion', 'Tiene autorización o representación identificada'],
        ['tercero', 'Hay titulares o autorizaciones por aclarar'], ['en_acuerdo', 'La autorización o acuerdo está en trámite'], ['desconocido', 'No lo he confirmado'],
      ]),
    ],
    evaluar: (a) => {
      const titulo = v(a, 'clase_titulo'); const relacion = v(a, 'relacion_oferente');
      if (titulo === 'sin_titulo') return 'brecha';
      if (titulo === 'sucesion' || relacion === 'en_acuerdo') return 'en_tramite';
      if (esUnoDe(titulo, ['falsa_tradicion', 'posesion']) || relacion === 'tercero') return 'condicionado';
      if (esUnoDe(titulo, ['escritura_inscrita', 'acto_inscrito']) && esUnoDe(relacion, ['titular', 'representacion'])) return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  doc_certificado_libertad: {
    prioridad: 'determinante',
    criterio: 'Se requiere conocer la fecha del certificado y las anotaciones registrales relevantes.',
    siguientePaso: 'Solicitar un certificado actualizado y revisar sus anotaciones junto con el título.',
    variables: [
      campo('disponibilidad_certificado', 'Estado del certificado', 'Indica si está disponible para consulta.', [
        ['vigente', 'Disponible y actualizado'], ['desactualizado', 'Disponible, pero desactualizado'], ['solicitado', 'Solicitado; pendiente de entrega'], ['no_disponible', 'No está disponible'], ['desconocido', 'No sé si existe'],
      ]),
      campo('hallazgo_registral', 'Anotación que requiere atención', 'Describe el contenido, no copies datos sensibles.', [
        ['sin_hallazgo', 'No identifico anotaciones pendientes'], ['gravamen', 'Hipoteca u otro gravamen'], ['medida', 'Embargo, demanda o medida inscrita'],
        ['titularidad', 'Diferencia de titularidad o tradición'], ['otra', 'Otra anotación por revisar'], ['no_revisado', 'Aún no he revisado el contenido'],
      ]),
    ],
    evaluar: (a) => {
      const doc = v(a, 'disponibilidad_certificado'); const hallazgo = v(a, 'hallazgo_registral');
      if (doc === 'no_disponible') return 'brecha';
      if (doc === 'solicitado') return 'en_tramite';
      if (doc === 'desactualizado' || esUnoDe(hallazgo, ['gravamen', 'medida', 'titularidad', 'otra'])) return 'condicionado';
      if (doc === 'vigente' && hallazgo === 'sin_hallazgo') return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  doc_predial: {
    prioridad: 'alta',
    criterio: 'El estado de cuenta debe permitir identificar la obligación y si hay pagos pendientes.',
    siguientePaso: 'Consultar el estado de cuenta municipal con la identificación predial.',
    variables: [
      campo('estado_cuenta_municipal', 'Estado del impuesto predial', 'Selecciona la situación del último periodo que consultaste.', [
        ['al_dia', 'Pago al día según el último estado de cuenta'], ['pendiente', 'Hay saldo pendiente'], ['acuerdo_pago', 'Existe acuerdo de pago'],
        ['consulta', 'Consulta o pago en curso'], ['sin_recibo', 'No tengo recibo o estado de cuenta'], ['desconocido', 'No conozco el estado'],
      ]),
      numero('saldo_predial_cop', 'Saldo pendiente reportado', 'COP', 'Si hay saldo, ingresa el monto aproximado. Puedes dejarlo vacío si no lo conoces.'),
      numero('periodo_predial', 'Año del último recibo consultado', 'año', 'Registra el año que aparece en el recibo o consulta.'),
    ],
    evaluar: (a) => {
      const estado = v(a, 'estado_cuenta_municipal');
      if (estado === 'pendiente') return 'condicionado';
      if (estado === 'acuerdo_pago') return 'en_tramite';
      if (estado === 'consulta') return 'en_tramite';
      if (estado === 'sin_recibo') return 'brecha';
      if (estado === 'al_dia') return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  doc_cedula_catastral: {
    prioridad: 'determinante',
    criterio: 'La ficha debe identificar el predio y permitir comparar cabida con el título y la descripción.',
    siguientePaso: 'Obtener la ficha catastral y aclarar las diferencias de identificación o cabida.',
    variables: [
      campo('estado_ficha_catastral', 'Disponibilidad de la ficha catastral', 'Elige el estado de la fuente catastral.', [
        ['actual', 'Disponible y consultada'], ['desactualizada', 'Disponible, requiere actualización'], ['solicitada', 'Actualización solicitada'], ['no_disponible', 'No tengo ficha o identificación catastral'], ['desconocida', 'No conozco su estado'],
      ]),
      campo('coincidencia_catastral_titulo', 'Coincidencia con el título', 'Compara área y datos de identificación.', [
        ['coincide', 'Coincide en los datos principales'], ['diferencia', 'Hay diferencia de área o identificación'], ['no_comparada', 'Aún no las he comparado'], ['desconocida', 'No conozco el dato del título'],
      ]),
    ],
    evaluar: (a) => {
      const ficha = v(a, 'estado_ficha_catastral'); const coincide = v(a, 'coincidencia_catastral_titulo');
      if (ficha === 'no_disponible') return 'brecha';
      if (ficha === 'solicitada') return 'en_tramite';
      if (ficha === 'desactualizada' || coincide === 'diferencia') return 'condicionado';
      if (ficha === 'actual' && coincide === 'coincide') return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  doc_estado_juridico: {
    prioridad: 'determinante',
    criterio: 'Los trámites, sucesiones o litigios abiertos y el acuerdo entre titulares condicionan la operación.',
    siguientePaso: 'Aclarar acuerdos entre titulares y gestiones pendientes antes de publicar condiciones de venta.',
    variables: [
      campo('estado_procesos_o_litigios', 'Sucesiones, saneamientos o litigios pendientes', 'El título ya lo indicaste arriba; aquí reporta únicamente procesos o disputas abiertas.', [
        ['sin_procesos', 'Sin sucesión, litigio ni proceso pendiente'],
        ['sucesion_en_curso', 'Sucesión o partición en trámite'],
        ['saneamiento_en_curso', 'Aclaración o saneamiento en trámite'],
        ['litigio_activo', 'Litigio, embargo o disputa activa'],
        ['desconocido', 'No se ha revisado'],
      ]),
      campo('acuerdo_titulares', 'Acuerdo entre titulares', 'Indica si quienes deben autorizar la venta están identificados.', [
        ['completo', 'Titulares y autorizaciones identificados'], ['pendiente', 'Falta acuerdo o autorización'], ['en_gestion', 'Acuerdo en gestión'], ['no_aplica', 'No hay otros titulares según lo revisado'], ['desconocido', 'No lo conozco'],
      ]),
    ],
    evaluar: (a) => {
      const proceso = v(a, 'estado_procesos_o_litigios') || v(a, 'situacion_tradicion');
      const acuerdo = v(a, 'acuerdo_titulares');
      if (proceso === 'saneamiento_en_curso' || proceso === 'sucesion_en_curso' || proceso === 'saneamiento' || acuerdo === 'en_gestion') return 'en_tramite';
      if (esUnoDe(proceso, ['litigio_activo', 'falsa', 'posesion', 'sucesion', 'litigio']) || acuerdo === 'pendiente') return 'condicionado';
      if ((proceso === 'sin_procesos' || proceso === 'plena') && esUnoDe(acuerdo, ['completo', 'no_aplica'])) return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  doc_restricciones_ambientales: {
    prioridad: 'determinante',
    criterio: 'Se revisan determinantes ambientales conocidos en el predio; el cruce exacto con POT/RUNAP lo hace el sistema GIS.',
    siguientePaso: 'Informar si conoces rondas hídricas, reservas o afectaciones; nuestro cruce GIS confirmará la capa oficial.',
    variables: [
      campo('conocimiento_restriccion_ambiental', 'Conocimiento previo de restricciones', 'Indica si ya consultaste o conoces si existen áreas protegidas o rondas.', [
        ['conocida_revisada', 'Revisada en ficha o entidad territorial'],
        ['en_revision', 'Consulta solicitada o en curso'],
        ['no_revisada', 'No se ha consultado'],
        ['desconocida', 'No conozco su estado'],
      ]),
      campo('resultado_restricciones', 'Afectaciones o limitantes observadas', 'Una restricción conocida no es falta de información: regístrala como condición.', [
        ['sin_restriccion', 'No se identificó restricción conocida'], ['area_restringida', 'Hay áreas de reserva, ronda o protección'],
        ['uso_condicionado', 'Hay usos condicionados o incompatibles'], ['no_concluyente', 'El resultado requiere interpretación'], ['desconocido', 'No conozco el resultado'],
      ]),
    ],
    evaluar: (a) => {
      const conocimiento = v(a, 'conocimiento_restriccion_ambiental') || v(a, 'consulta_ordenamiento');
      const resultado = v(a, 'resultado_restricciones');
      if (conocimiento === 'en_revision' || conocimiento === 'en_curso') return 'en_tramite';
      if (esUnoDe(resultado, ['area_restringida', 'uso_condicionado', 'no_concluyente'])) return 'condicionado';
      if (esUnoDe(conocimiento, ['no_revisada', 'pendiente', 'sin_fuente'])) return 'brecha';
      if (esUnoDe(conocimiento, ['conocida_revisada', 'consultada']) && resultado === 'sin_restriccion') return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_visita_realizada: {
    prioridad: 'alta',
    criterio: 'La visita debe tener fecha y un resultado que contraste la descripción con lo observado en el terreno.',
    siguientePaso: 'Registrar fecha, recorrido y diferencias relevantes observadas durante la visita.',
    variables: [
      campo('fecha_visita', 'Fecha de la última visita', 'Selecciona la fecha del recorrido más reciente.', undefined, { tipo: 'date' }),
      campo('resultado_visita', 'Resultado del recorrido', 'Compara lo observado con lo que dice la ficha.', [
        ['coincide', 'Lo observado coincide con la descripción'], ['diferencia', 'Encontré diferencias por aclarar'], ['restriccion', 'Observé una limitación de acceso o uso'],
        ['programada', 'Está programada'], ['no_realizada', 'No se ha realizado'], ['no_registrada', 'Se visitó, pero no quedó registro'],
      ]),
    ],
    evaluar: (a) => {
      const r = v(a, 'resultado_visita');
      if (r === 'programada') return 'en_tramite';
      if (r === 'no_realizada' || r === 'no_registrada') return 'brecha';
      if (r === 'diferencia' || r === 'restriccion') return 'condicionado';
      if (r === 'coincide' && v(a, 'fecha_visita')) return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_fotografias: {
    prioridad: 'media',
    criterio: 'Las fotos recientes deben mostrar las zonas y elementos relevantes que se describen en la ficha.',
    siguientePaso: 'Completar fotos fechadas de acceso, áreas, construcciones y recursos mencionados.',
    variables: [
      campo('cobertura_fotografica', 'Elementos que muestran las fotos', 'Elige el alcance real de la galería.', [
        ['completa', 'Acceso, áreas, construcciones y recursos'], ['parcial', 'Solo algunas zonas o elementos'], ['insuficiente', 'No muestran lo que se anuncia'], ['ninguna', 'No hay fotos útiles'],
      ]),
      campo('actualidad_fotografica', 'Antigüedad del registro', 'Considera si las imágenes representan el estado actual.', [
        ['reciente', 'Representa el estado actual'], ['antigua', 'Puede estar desactualizado'], ['actualizando', 'Se está renovando'], ['desconocida', 'No conozco la fecha'],
      ]),
      campo('fecha_fotografias', 'Fecha aproximada de las fotos', 'Registra cuándo se actualizó la galería, si lo sabes.', undefined, { tipo: 'date' }),
    ],
    evaluar: (a) => {
      const cobertura = v(a, 'cobertura_fotografica'); const actualidad = v(a, 'actualidad_fotografica');
      if (actualidad === 'actualizando') return 'en_tramite';
      if (cobertura === 'ninguna' || cobertura === 'insuficiente') return 'brecha';
      if (cobertura === 'parcial' || actualidad === 'antigua') return 'condicionado';
      if (cobertura === 'completa' && actualidad === 'reciente') return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_gps_linderos: {
    prioridad: 'alta',
    criterio: 'El perímetro georreferenciado debe poder contrastarse con catastro, título y referencias visibles.',
    siguientePaso: 'Obtener o actualizar el plano georreferenciado y comparar sus linderos con catastro y escritura.',
    variables: [
      campo('tipo_levantamiento', 'Levantamiento disponible', 'Selecciona qué clase de información espacial existe.', [
        ['topografico', 'Levantamiento topográfico'], ['gps', 'Puntos o recorrido GPS'], ['plano', 'Plano con coordenadas'], ['contratado', 'Trabajo contratado'], ['ninguno', 'No hay levantamiento'], ['desconocido', 'No lo conozco'],
      ]),
      campo('coincidencia_linderos', 'Cruce con los linderos documentales', 'Indica el resultado de la comparación.', [
        ['coincide', 'Coincide con los documentos disponibles'], ['diferencia', 'Hay diferencias de perímetro'], ['no_comparado', 'Aún no se ha comparado'], ['desconocido', 'No conozco el resultado'],
      ]),
      campo('fecha_levantamiento', 'Fecha del levantamiento', 'Indica cuándo se tomó o actualizó la información.', undefined, { tipo: 'date' }),
    ],
    evaluar: (a) => {
      const levantamiento = v(a, 'tipo_levantamiento'); const cruce = v(a, 'coincidencia_linderos');
      if (levantamiento === 'contratado') return 'en_tramite';
      if (levantamiento === 'ninguno') return 'brecha';
      if (cruce === 'diferencia') return 'condicionado';
      if (esUnoDe(levantamiento, ['topografico', 'gps', 'plano']) && cruce === 'coincide') return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_verificacion_area: {
    prioridad: 'determinante',
    criterio: 'Se comparan por separado las áreas de escritura, catastro y medición, y se explica toda diferencia.',
    siguientePaso: 'Comparar las tres áreas, aclarar diferencias y calcular el área productiva neta.',
    variables: [
      numero('area_escritura_ha', 'Área en la escritura', 'hectáreas', 'Transcribe la cabida de la escritura.'),
      numero('area_catastro_ha', 'Área en catastro', 'hectáreas', 'Transcribe la cabida catastral.'),
      numero('area_medicion_ha', 'Área medida en campo', 'hectáreas', 'Usa el levantamiento disponible; si no hay, déjalo vacío.'),
      campo('resultado_cruce_areas', 'Resultado de la comparación', 'Explica si las cifras coinciden o si hay diferencias abiertas.', [
        ['coinciden', 'Las áreas comparadas coinciden'], ['diferencia_explicada', 'Hay diferencias, pero están explicadas'], ['diferencia_pendiente', 'Hay una diferencia sin resolver'],
        ['en_medicion', 'La medición o comparación está en curso'], ['sin_comparar', 'Aún no se han comparado'],
      ]),
    ],
    evaluar: (a) => {
      const cruce = v(a, 'resultado_cruce_areas');
      if (cruce === 'en_medicion') return 'en_tramite';
      if (cruce === 'diferencia_pendiente') return 'condicionado';
      if (cruce === 'sin_comparar') return 'brecha';
      if (esUnoDe(cruce, ['coinciden', 'diferencia_explicada'])) return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_suelo_agrologia: {
    prioridad: 'alta',
    criterio: 'El propietario reporta relieve y estudios propios; la clase agrológica IGAC (I–VIII) se cruza luego vía modelo GIS.',
    siguientePaso: 'Registrar la topografía observada y si existe análisis fisicoquímico reciente del predio.',
    variables: [
      campo('topografia_percibida', 'Relieve / topografía predominante del predio', 'La clasificación técnica IGAC (I–VIII) la cruzamos por capa GIS; aquí basta lo que observas en campo.', [
        ['plano_ondulado', 'Predominantemente plano o suavemente ondulado'],
        ['quebrado', 'Ondulado a quebrado (ladera moderada)'],
        ['escarpado', 'Fuerte pendiente o escarpado'],
        ['desconocida', 'No la conozco'],
      ]),
      campo('analisis_suelo', 'Análisis fisicoquímico del predio', 'Indica si hay una muestra o estudio propio del predio.', [
        ['vigente', 'Disponible y reciente'], ['antiguo', 'Disponible, pero antiguo'], ['en_curso', 'Muestra o análisis en curso'], ['no_existe', 'No existe'], ['desconocido', 'No lo conozco'],
      ]),
      campo('compatibilidad_uso_suelo', 'Relación observada con la actividad actual', 'Considera si el terreno sostiene la actividad actual sin degradación visible.', [
        ['compatible', 'El terreno responde bien a ese uso'], ['condicionada', 'Requiere prácticas o manejo específico'], ['incompatible', 'Presenta limitaciones visibles para ese uso'], ['no_evaluada', 'Aún no se ha evaluado'],
      ]),
    ],
    evaluar: (a) => {
      const topo = v(a, 'topografia_percibida');
      const claseLegada = v(a, 'clase_agrologica_igac');
      const analisis = v(a, 'analisis_suelo');
      const uso = v(a, 'compatibilidad_uso_suelo');
      if (analisis === 'en_curso') return 'en_tramite';
      if (esUnoDe(uso, ['condicionada', 'incompatible']) || analisis === 'antiguo' || topo === 'escarpado') return 'condicionado';
      if ((esUnoDe(topo, ['plano_ondulado', 'quebrado']) || esUnoDe(claseLegada, ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'])) && esUnoDe(analisis, ['vigente', 'no_existe']) && uso === 'compatible') return 'conforme';
      if (analisis === 'no_existe' || claseLegada === 'sin_consulta') return 'brecha';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_fuentes_agua: {
    prioridad: 'alta',
    criterio: 'La fuente, su disponibilidad estacional y la autorización aplicable son datos distintos y se registran por separado.',
    siguientePaso: 'Identificar fuente y disponibilidad por temporada; comprobar si el uso requiere concesión o autorización.',
    variables: [
      campo('fuente_hidrica_principal', 'Fuente de agua identificada', 'Selecciona la fuente más relevante; puedes describir fuentes adicionales en la nota.', [
        ['nacimiento', 'Nacimiento o manantial'], ['quebrada', 'Quebrada o río'], ['pozo', 'Pozo'], ['acueducto', 'Acueducto veredal o municipal'], ['riego', 'Distrito o sistema de riego'],
        ['lluvia', 'Captación de lluvia'], ['ninguna', 'No hay fuente identificada'], ['desconocida', 'No conozco la fuente'],
      ]),
      campo('disponibilidad_hidrica', 'Disponibilidad por temporada', 'Describe cómo cambia el acceso al agua durante el año.', [
        ['permanente', 'Disponible todo el año según lo observado'], ['estacional', 'Disminuye o cambia por temporada'], ['limitada', 'Caudal o volumen limitado'], ['sin_medicion', 'No se ha medido'], ['desconocida', 'No lo conozco'],
      ]),
      campo('estado_permiso_agua', 'Concesión o autorización de uso', 'No confundas existencia de una fuente con permiso para usarla.', [
        ['vigente', 'Autorización vigente'], ['no_requerida', 'Se identificó que no se requiere para el uso declarado'], ['en_tramite', 'Solicitud o renovación en trámite'], ['requerida', 'Se requiere y aún no está resuelta'], ['desconocida', 'No se ha confirmado'],
      ]),
    ],
    evaluar: (a) => {
      const fuente = v(a, 'fuente_hidrica_principal'); const disponibilidad = v(a, 'disponibilidad_hidrica'); const permiso = v(a, 'estado_permiso_agua');
      if (permiso === 'en_tramite') return 'en_tramite';
      if (permiso === 'requerida') return 'brecha';
      if (fuente === 'ninguna' || disponibilidad === 'estacional' || disponibilidad === 'limitada') return 'condicionado';
      if (esUnoDe(fuente, ['nacimiento', 'quebrada', 'pozo', 'acueducto', 'riego', 'lluvia']) && esUnoDe(disponibilidad, ['permanente', 'sin_medicion']) && esUnoDe(permiso, ['vigente', 'no_requerida'])) return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_conectividad_servicios: {
    prioridad: 'media',
    criterio: 'Se identifica por separado energía, cobertura móvil y acceso a internet; la falta de servicio es una condición, no un dato faltante.',
    siguientePaso: 'Anotar servicios instalados, operador o tecnología y zonas donde funciona la señal.',
    variables: [
      campo('suministro_energia', 'Suministro de energía', 'Selecciona lo que existe actualmente en el predio.', [
        ['red', 'Red eléctrica conectada'], ['solar', 'Sistema solar instalado'], ['generador', 'Generador u otra fuente'], ['sin_servicio', 'No hay suministro'], ['conexion_tramite', 'Conexión en trámite'], ['desconocido', 'No conozco el estado'],
      ]),
      campo('cobertura_telefonia', 'Cobertura de telefonía', 'Usa la señal observada dentro del predio.', [
        ['estable', 'Señal estable'], ['parcial', 'Señal en algunas zonas'], ['intermitente', 'Señal intermitente'], ['sin_cobertura', 'Sin señal'], ['no_medida', 'No se ha comprobado'],
      ]),
      campo('tipo_internet', 'Acceso a internet', 'Indica el tipo de conexión disponible, si existe.', [
        ['fibra', 'Fibra o conexión fija'], ['movil', 'Internet móvil'], ['satelital', 'Internet satelital'], ['sin_servicio', 'No hay internet'], ['en_instalacion', 'Instalación en curso'], ['desconocido', 'No conozco la cobertura'],
      ]),
    ],
    evaluar: (a) => {
      const energia = v(a, 'suministro_energia'); const telefono = v(a, 'cobertura_telefonia'); const internet = v(a, 'tipo_internet');
      if (energia === 'conexion_tramite' || internet === 'en_instalacion') return 'en_tramite';
      if (energia === 'sin_servicio' || telefono === 'sin_cobertura' || internet === 'sin_servicio' || telefono === 'intermitente') return 'condicionado';
      if (esUnoDe(energia, ['red', 'solar', 'generador']) && esUnoDe(telefono, ['estable', 'parcial']) && esUnoDe(internet, ['fibra', 'movil', 'satelital'])) return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_acceso_vial: {
    prioridad: 'alta',
    criterio: 'Se registra el tipo y estado de la vía, el tiempo de llegada y el fundamento del derecho de paso.',
    siguientePaso: 'Precisar trayecto y tiempos; reunir el soporte del acceso público o la servidumbre correspondiente.',
    variables: [
      campo('tipo_rodadura', 'Tipo de vía hasta el predio', 'Elige el tramo final que mejor describe el acceso.', [
        ['pavimentada', 'Pavimentada'], ['placa_huella', 'Placa huella'], ['afirmado', 'Afirmado o recebo'], ['trocha', 'Trocha o camino'], ['sin_via', 'No hay acceso vehicular'], ['desconocida', 'No lo conozco'],
      ]),
      numero('tiempo_casco_urbano', 'Tiempo hasta el casco urbano', 'minutos', 'Usa un tiempo habitual y aclara variaciones en la nota.'),
      campo('derecho_de_paso', 'Fundamento del derecho de paso', 'Un camino físico no siempre confirma un derecho de acceso.', [
        ['publico', 'Vía pública'], ['predio_propio', 'Acceso dentro del predio'], ['servidumbre_registrada', 'Servidumbre identificada o inscrita'], ['acuerdo', 'Acuerdo documentado con terceros'],
        ['informal', 'Paso usado sin soporte claro'], ['en_tramite', 'Acuerdo o servidumbre en trámite'], ['desconocido', 'No se ha confirmado'],
      ]),
    ],
    evaluar: (a) => {
      const via = v(a, 'tipo_rodadura'); const paso = v(a, 'derecho_de_paso');
      if (paso === 'en_tramite') return 'en_tramite';
      if (paso === 'informal' || via === 'sin_via') return 'condicionado';
      if (paso === 'publico' || paso === 'predio_propio' || paso === 'servidumbre_registrada' || paso === 'acuerdo') return via === 'desconocida' ? 'sin_informacion' : 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  campo_colindantes: {
    prioridad: 'alta',
    criterio: 'Los acuerdos de lindero, servidumbres y relaciones con colindantes se separan de las franjas ambientales.',
    siguientePaso: 'Dejar por escrito acuerdos de paso o delimitación; registrar diferencias sin publicar datos personales.',
    variables: [
      campo('acuerdo_linderos', 'Estado de los linderos con colindantes', 'Indica si hay acuerdo o diferencias abiertas.', [
        ['acordados', 'Reconocidos y sin desacuerdo reportado'], ['diferencia', 'Hay una diferencia por resolver'], ['concertacion', 'Concertación en curso'], ['sin_contacto', 'No se han revisado con colindantes'], ['desconocido', 'No conozco el estado'],
      ]),
      campo('servidumbre_colindante', 'Servidumbres o pasos de terceros', 'Indica si se identificaron derechos de terceros que atraviesan o sirven al predio.', [
        ['ninguna', 'No se identificaron servidumbres'], ['documentada', 'Servidumbre documentada'], ['acuerdo_informal', 'Existe acuerdo verbal o informal'], ['formalizacion', 'Formalización en curso'], ['desconocida', 'No se ha revisado'],
      ]),
      campo('franja_ronda', 'Franjas de ronda o protección observadas', 'Selecciona si existen o si falta delimitarlas.', [
        ['delimitada', 'Identificada y delimitada'], ['por_delimitar', 'Se observa, falta delimitar'], ['no_observada', 'No se identificó en la revisión'], ['no_revisada', 'No se ha revisado'],
      ]),
    ],
    evaluar: (a) => {
      const linderos = v(a, 'acuerdo_linderos'); const servidumbre = v(a, 'servidumbre_colindante'); const ronda = v(a, 'franja_ronda');
      if (linderos === 'concertacion' || servidumbre === 'formalizacion') return 'en_tramite';
      if (linderos === 'diferencia' || servidumbre === 'acuerdo_informal' || ronda === 'por_delimitar') return 'condicionado';
      if (linderos === 'acordados' && esUnoDe(servidumbre, ['ninguna', 'documentada']) && esUnoDe(ronda, ['delimitada', 'no_observada'])) return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  informe_diagnostico_juridico: {
    prioridad: 'alta',
    criterio: 'Los hallazgos ya reportados en titularidad o cabida requieren una ruta de solución y un costo estimado cuando aplique.',
    siguientePaso: 'Indicar si requiere saneamiento, en qué etapa va la gestión y su costo estimado si existe.',
    variables: [
      campo('ruta_saneamiento', 'Ruta para resolver hallazgos pendientes', 'Si identificaste alguna novedad en título o cabida, indica si ya tiene ruta o trámite definido.', [
        ['no_requiere', 'No requiere saneamiento según lo revisado'], ['definida', 'Ruta definida'], ['en_curso', 'Gestión en curso'], ['sin_ruta', 'Aún no hay ruta definida'], ['desconocida', 'No se conoce'],
      ]),
      numero('costo_saneamiento', 'Costo estimado de saneamiento', 'COP', 'Registra el costo si fue estimado; déjalo vacío si no aplica o no lo conoces.'),
    ],
    evaluar: (a) => {
      const ruta = v(a, 'ruta_saneamiento');
      const riesgoLegado = v(a, 'riesgo_juridico_principal');
      if (ruta === 'en_curso') return 'en_tramite';
      if (ruta === 'no_requiere') return 'conforme';
      if (ruta === 'definida') return 'condicionado';
      if (ruta === 'sin_ruta' || (esUnoDe(riesgoLegado, ['tradicion', 'cabida', 'gravamen', 'sucesion', 'litigio']) && ruta === 'desconocida')) return 'brecha';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  informe_nota_transparencia: {
    prioridad: 'media',
    criterio: 'La ficha diferencia datos de fuente consultada, declaraciones, contradicciones conocidas y limitaciones publicadas.',
    siguientePaso: 'Vincular cada dato importante con su fuente y publicar las limitaciones que conozcas.',
    variables: [
      campo('nivel_trazabilidad_fuentes', 'Trazabilidad de las fuentes', 'Indica si se puede identificar de dónde viene cada dato.', [
        ['completa', 'Fuentes identificadas para los datos clave'], ['parcial', 'Solo algunos datos tienen fuente'], ['sin_fuentes', 'No se registraron fuentes'], ['compilando', 'La lista se está completando'],
      ]),
      campo('divulgacion_limitaciones', 'Divulgación de restricciones y pendientes', 'Considera lo publicado y las observaciones conocidas.', [
        ['completa', 'Las limitaciones conocidas están descritas'], ['parcial', 'Hay limitaciones que aún no aparecen'], ['ninguna', 'No se describen limitaciones conocidas'], ['actualizando', 'La ficha se está actualizando'], ['sin_revision', 'No se ha revisado'],
      ]),
      campo('contradicciones_ficha', 'Diferencias entre ficha y documentos', 'No publiques como confirmado un dato que contradice una fuente.', [
        ['ninguna', 'No se conocen contradicciones'], ['identificadas', 'Hay contradicciones descritas'], ['por_aclarar', 'Se detectaron y están en aclaración'], ['sin_contraste', 'Aún no se compararon'],
      ]),
    ],
    evaluar: (a) => {
      const fuentes = v(a, 'nivel_trazabilidad_fuentes'); const limites = v(a, 'divulgacion_limitaciones'); const contrad = v(a, 'contradicciones_ficha');
      if (fuentes === 'compilando' || limites === 'actualizando' || contrad === 'por_aclarar') return 'en_tramite';
      if (contrad === 'identificadas' || limites === 'parcial' || limites === 'ninguna') return 'condicionado';
      if (fuentes === 'sin_fuentes' || contrad === 'sin_contraste') return 'brecha';
      if (fuentes === 'completa' && limites === 'completa' && contrad === 'ninguna') return 'conforme';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
  informe_sello_propuesto: {
    prioridad: 'media',
    criterio: 'Cada pendiente debe convertirse en acción, responsable y próximo hito; esta herramienta no asigna un sello.',
    siguientePaso: 'Definir qué falta, quién lo gestionará y para cuándo se espera el siguiente hito.',
    variables: [
      campo('estado_plan_accion', 'Estado del plan de acciones', 'Indica si hay asuntos abiertos y si están priorizados.', [
        ['sin_pendientes', 'No quedan acciones abiertas según lo revisado'], ['priorizado', 'Pendientes priorizados'], ['sin_priorizar', 'Hay pendientes sin ordenar'], ['en_preparacion', 'El plan está en preparación'], ['no_identificados', 'No se han identificado'],
      ]),
      campo('responsable_siguiente_paso', 'Responsable del próximo paso', 'No es necesario anotar un nombre; indica el rol.', [
        ['propietario', 'Propietario o representante'], ['gestor', 'Gestor del predio'], ['especialista', 'Especialista o autoridad'], ['varios', 'Responsabilidad compartida'], ['sin_asignar', 'Aún no está asignado'], ['no_aplica', 'No quedan pasos pendientes'],
      ]),
      campo('fecha_siguiente_hito', 'Fecha del próximo hito', 'Si hay acciones abiertas, indica una fecha o deja en blanco si no está definida.', undefined, { tipo: 'date' }),
    ],
    evaluar: (a) => {
      const plan = v(a, 'estado_plan_accion'); const responsable = v(a, 'responsable_siguiente_paso');
      if (plan === 'en_preparacion') return 'en_tramite';
      if (plan === 'sin_priorizar' || plan === 'no_identificados') return 'brecha';
      if (plan === 'sin_pendientes' && responsable === 'no_aplica') return 'conforme';
      if (plan === 'priorizado' && esUnoDe(responsable, ['propietario', 'gestor', 'especialista', 'varios']) && v(a, 'fecha_siguiente_hito')) return 'conforme';
      if (plan === 'priorizado' && responsable === 'sin_asignar') return 'brecha';
      return tieneValores(a) ? 'sin_informacion' : 'sin_respuesta';
    },
  },
};

export const NIVELES_AUTOEVALUACION_VAP = [
  { nivel: 0, label: 'Sin información suficiente', descripcion: 'No hay respuestas que permitan interpretar los aspectos del predio.' },
  { nivel: 1, label: 'Brecha determinante declarada', descripcion: 'Se reporta sin resolver un aspecto jurídico, de titularidad, área u ordenamiento que puede cambiar la decisión de venta.' },
  { nivel: 2, label: 'Aspecto determinante por resolver', descripcion: 'Un aspecto determinante está condicionado, en trámite, desconocido o requiere precisar una respuesta anterior.' },
  { nivel: 3, label: 'Pendientes de seguimiento', descripcion: 'Los aspectos determinantes se declaran conformes, pero hay condiciones, trámites o brechas en otros aspectos.' },
  { nivel: 4, label: 'Condiciones organizadas según lo declarado', descripcion: 'Todos los aspectos aplicables se declaran conformes. Es una lectura preliminar, no una verificación.' },
] as const;

export const CATEGORIAS_AUTOEVALUACION_VAP = [
  { id: 'sin_informacion', label: 'Sin información suficiente', descripcion: 'No hay respuestas para establecer una lectura preliminar.' },
  { id: 'brecha_determinante', label: 'Brecha determinante declarada', descripcion: 'Un aspecto jurídico, de titularidad, área u ordenamiento se reporta sin resolver.' },
  { id: 'condicion_determinante', label: 'Condición determinante identificada', descripcion: 'Se reporta una limitación o riesgo relevante en un aspecto determinante; debe quedar explicado en la ficha.' },
  { id: 'tramite_determinante', label: 'Gestión determinante en curso', descripcion: 'Un trámite o revisión clave está abierto; el resultado depende de su cierre.' },
  { id: 'determinantes_por_precisar', label: 'Aspectos determinantes por precisar', descripcion: 'Faltan datos o precisión para interpretar un aspecto determinante.' },
  { id: 'pendientes_seguimiento', label: 'Pendientes de seguimiento', descripcion: 'Los aspectos determinantes se declaran conformes; otros aspectos requieren atención.' },
  { id: 'condiciones_organizadas', label: 'Condiciones organizadas según lo declarado', descripcion: 'Los aspectos aplicables se declaran conformes con sus criterios particulares.' },
] as const;

export interface AspectoAutoevaluacionVap { key: string; fase: number }
export interface RespuestasAspectoVap { [variable: string]: string | string[] }
export interface AspectoEvaluadoAutoevaluacionVap {
  key: string;
  prioridad: PrioridadAspectoVap;
  estado: string;
  resultado: ResultadoAspectoAutoevaluacionVap | 'sin_respuesta';
  resultadoLabel: string;
  criterio: string;
  siguientePaso: string;
  respuestas: RespuestasAspectoVap;
}
export interface ResultadoAutoevaluacionVap {
  done: number;
  total: number;
  pct: number;
  counts: Record<ResultadoAspectoAutoevaluacionVap | 'sin_respuesta', number>;
  sinRespuesta: number;
  aspectosEvaluados: AspectoEvaluadoAutoevaluacionVap[];
  prioridades: AspectoEvaluadoAutoevaluacionVap[];
  nivel: number;
  nivelLabel: string;
  nivelDescripcion: string;
  categoria: string;
  categoriaDescripcion: string;
}

const ETIQUETAS_RESULTADO: Record<ResultadoAspectoAutoevaluacionVap | 'sin_respuesta', string> = {
  conforme: 'Conforme según lo declarado', condicionado: 'Condición o riesgo identificado', en_tramite: 'En trámite o revisión',
  brecha: 'Brecha declarada', sin_informacion: 'Sin información suficiente', por_precisar: 'Respuesta anterior por precisar',
  no_aplica: 'No aplica declarado', sin_respuesta: 'Sin clasificar',
};
const ORDEN_PRIORIDAD: Record<PrioridadAspectoVap, number> = { determinante: 0, alta: 1, media: 2 };

export function sanitizarRespuestasAspectosVap(raw: unknown): Record<string, RespuestasAspectoVap> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const limpio: Record<string, RespuestasAspectoVap> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const regla = CRITERIOS_AUTOEVALUACION_VAP[key];
    if (!regla || !value || typeof value !== 'object' || Array.isArray(value)) continue;
    const entrada = value as Record<string, unknown>;
    const respuestas: RespuestasAspectoVap = {};
    for (const variable of regla.variables) {
      const dato = entrada[variable.id];
      if (variable.tipo === 'select') {
        if (typeof dato === 'string' && variable.opciones?.some(({ valor }) => valor === dato)) respuestas[variable.id] = dato;
      } else if (variable.tipo === 'number') {
        if (typeof dato === 'string' && dato.trim() && Number.isFinite(Number(dato))) respuestas[variable.id] = dato.slice(0, 24);
        else if (typeof dato === 'number' && Number.isFinite(dato)) respuestas[variable.id] = String(dato);
      } else if ((variable.tipo === 'text' || variable.tipo === 'date') && typeof dato === 'string') {
        const max = variable.tipo === 'date' ? 10 : 300;
        if (dato.trim()) respuestas[variable.id] = dato.trim().slice(0, max);
      }
    }
    // Compatibilidad con borradores legados guardados en localStorage
    if (key === 'doc_estado_juridico' && !respuestas.estado_procesos_o_litigios && typeof entrada.situacion_tradicion === 'string') {
      const legMap: Record<string, string> = {
        plena: 'sin_procesos',
        sucesion: 'sucesion_en_curso',
        saneamiento: 'saneamiento_en_curso',
        litigio: 'litigio_activo',
        falsa: 'saneamiento_en_curso',
        posesion: 'saneamiento_en_curso',
        desconocida: 'desconocido',
      };
      if (legMap[entrada.situacion_tradicion]) {
        respuestas.estado_procesos_o_litigios = legMap[entrada.situacion_tradicion];
      }
    }
    if (key === 'doc_restricciones_ambientales' && !respuestas.conocimiento_restriccion_ambiental && typeof entrada.consulta_ordenamiento === 'string') {
      const legAmb: Record<string, string> = {
        consultada: 'conocida_revisada',
        en_curso: 'en_revision',
        pendiente: 'no_revisada',
        sin_fuente: 'no_revisada',
      };
      if (legAmb[entrada.consulta_ordenamiento]) {
        respuestas.conocimiento_restriccion_ambiental = legAmb[entrada.consulta_ordenamiento];
      }
    }
    if (key === 'campo_suelo_agrologia' && typeof entrada.clase_agrologica_igac === 'string' && entrada.clase_agrologica_igac.trim()) {
      respuestas.clase_agrologica_igac = entrada.clase_agrologica_igac.trim().slice(0, 24);
    }
    if (Object.keys(respuestas).length) limpio[key] = respuestas;
  }
  return limpio;
}

function resultadoLegado(estado: unknown, tieneNota: boolean): ResultadoAspectoAutoevaluacionVap | 'sin_respuesta' {
  if (estado === 'en_tramite') return 'en_tramite';
  if (estado === 'no_aplica') return tieneNota ? 'no_aplica' : 'por_precisar';
  if (['con_soporte', 'sin_soporte', 'completado', 'pendiente', 'sin_datos'].includes(String(estado))) return 'por_precisar';
  return 'sin_respuesta';
}

export function estimarAutoevaluacionVap(
  respuestas: Record<string, RespuestasAspectoVap> | null | undefined,
  aspectos: readonly AspectoAutoevaluacionVap[],
  notas?: Record<string, unknown> | null,
  respuestasAntiguas?: Record<string, unknown> | null,
): ResultadoAutoevaluacionVap {
  const aspectosEvaluados = aspectos.map((aspecto): AspectoEvaluadoAutoevaluacionVap => {
    const regla = CRITERIOS_AUTOEVALUACION_VAP[aspecto.key];
    const valores = respuestas?.[aspecto.key] || {};
    const nota = typeof notas?.[aspecto.key] === 'string' && Boolean(String(notas[aspecto.key]).trim());
    const legacy = respuestasAntiguas?.[aspecto.key];
    const tieneRespuestaNueva = tieneValores(valores);
    const resultado = regla && tieneRespuestaNueva
      ? regla.evaluar(valores)
      : resultadoLegado(legacy, nota);
    const pendientesDeJustificar = legacy === 'no_aplica' && !nota;
    return {
      key: aspecto.key,
      prioridad: regla?.prioridad || 'media',
      estado: tieneRespuestaNueva ? 'respuestas_especificas' : typeof legacy === 'string' ? legacy : 'sin_respuesta',
      resultado: pendientesDeJustificar ? 'por_precisar' : resultado,
      resultadoLabel: pendientesDeJustificar ? 'No aplica anterior, falta motivo' : ETIQUETAS_RESULTADO[resultado],
      criterio: regla?.criterio || 'No hay criterio específico definido para este aspecto.',
      siguientePaso: regla?.siguientePaso || 'Definir las variables y el criterio para este aspecto.',
      respuestas: valores,
    };
  });

  const counts: Record<ResultadoAspectoAutoevaluacionVap | 'sin_respuesta', number> = {
    conforme: 0, condicionado: 0, en_tramite: 0, brecha: 0, sin_informacion: 0, por_precisar: 0, no_aplica: 0, sin_respuesta: 0,
  };
  for (const aspecto of aspectosEvaluados) counts[aspecto.resultado] += 1;
  const total = aspectos.length;
  const done = total - counts.sin_respuesta;
  const determinantes = aspectosEvaluados.filter(({ prioridad }) => prioridad === 'determinante');
  const pendientes = (item: AspectoEvaluadoAutoevaluacionVap) => item.resultado !== 'conforme' && item.resultado !== 'no_aplica';
  const abiertos = aspectosEvaluados.filter(pendientes);

  let categoriaId: (typeof CATEGORIAS_AUTOEVALUACION_VAP)[number]['id'];
  let nivel: number;
  if (done === 0) { categoriaId = 'sin_informacion'; nivel = 0; }
  else if (determinantes.some(({ resultado }) => resultado === 'brecha')) { categoriaId = 'brecha_determinante'; nivel = 1; }
  else if (determinantes.some(({ resultado }) => resultado === 'condicionado')) { categoriaId = 'condicion_determinante'; nivel = 2; }
  else if (determinantes.some(({ resultado }) => resultado === 'en_tramite')) { categoriaId = 'tramite_determinante'; nivel = 2; }
  else if (determinantes.some(pendientes)) { categoriaId = 'determinantes_por_precisar'; nivel = 2; }
  else if (abiertos.length > 0) { categoriaId = 'pendientes_seguimiento'; nivel = 3; }
  else { categoriaId = 'condiciones_organizadas'; nivel = 4; }

  const categoria = CATEGORIAS_AUTOEVALUACION_VAP.find(({ id }) => id === categoriaId)!;
  const nivelMeta = NIVELES_AUTOEVALUACION_VAP[nivel];
  const prioridades = abiertos.sort((a, b) => ORDEN_PRIORIDAD[a.prioridad] - ORDEN_PRIORIDAD[b.prioridad]);
  return {
    done, total, pct: total ? Math.round((done / total) * 100) : 0, counts, sinRespuesta: counts.sin_respuesta,
    aspectosEvaluados, prioridades, nivel, nivelLabel: nivelMeta.label, nivelDescripcion: nivelMeta.descripcion,
    categoria: categoria.label, categoriaDescripcion: categoria.descripcion,
  };
}
