import { propiedadTieneRegistroVAPPublicable, type Propiedad } from './tierras.ts';

export type EstadoSenalPotencial = 'reportada' | 'sin_dato';
export type AjusteSenalPotencial = 'coincide' | 'condicion' | 'informativa' | 'sin_dato';

export interface SenalPotencial {
  id: string;
  nombre: string;
  valor: string | null;
  criterio: string;
  estado: EstadoSenalPotencial;
  ajuste: AjusteSenalPotencial;
}

export interface LecturaPotencial {
  id: 'productivo' | 'campestre' | 'nomada' | 'turistico' | 'patrimonial';
  nombre: string;
  enfoque: string;
  lectura: string;
  resumen: string;
  senales: SenalPotencial[];
  registradas: number;
  coincidencias: number;
  condiciones: number;
  faltantes: number;
}

type DefinicionSenal = {
  id: string;
  nombre: string;
  criterio: string;
  coincide?: (prop: Propiedad) => boolean;
};

const texto = (value: unknown): string | null => {
  if (value == null || value === '') return null;
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return String(value).trim() || null;
};

const area = (value: number | null) => value != null && value >= 0
  ? `${value.toLocaleString('es-CO', { maximumFractionDigits: 3 })} ha`
  : null;

function normalizar(value: unknown): string {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-CO');
}

function esNegativo(value: unknown): boolean {
  const normalized = normalizar(value);
  return /\b(no|sin|ausente|inexistente|ningun[oa]s?|carece|insuficiente|intermitente|suspendid[oa])\b/.test(normalized);
}

function contiene(value: unknown, terms: string[]): boolean {
  const normalized = normalizar(value);
  return terms.some((term) => normalized.includes(term));
}

function criteriosVapPredio(prop: Propiedad) {
  return prop.verificacion_vap?.criterios_tecnicos ?? (prop.evaluacion_vap as any)?.criterios_tecnicos ?? null;
}

function valorAgua(prop: Propiedad): string | null {
  const detalle = prop.detalle_rural;
  const b5 = prop.ficha_bloques?.agua_servicios;
  const fuentesB5 = b5?.fuentes_agua?.length
    ? b5.fuentes_agua.map((f) => f.replace(/_/g, ' ')).join(', ')
    : null;
  const concesionBool =
    typeof detalle?.tiene_concesion_agua === 'boolean'
      ? detalle.tiene_concesion_agua
      : typeof b5?.tiene_concesion_car === 'boolean'
        ? b5.tiene_concesion_car
        : null;
  const caudal = detalle?.caudal_autorizado_ls ?? b5?.caudal_concesion_ls ?? null;
  const baseAgua = prop.disponibilidad_agua || fuentesB5;
  return [
    baseAgua,
    b5?.permanencia_agua && !baseAgua?.toLowerCase().includes(b5.permanencia_agua.split('_')[0])
      ? `Permanencia: ${b5.permanencia_agua.replace(/_/g, ' ')}`
      : null,
    concesionBool !== null && !baseAgua?.toLowerCase().includes('concesi')
      ? `Concesión: ${concesionBool ? 'sí' : 'no'}`
      : null,
    detalle?.tipo_concesion_agua,
    caudal != null ? `${caudal} L/s` : null,
  ].filter(Boolean).join(' · ') || null;
}

function aguaReportadaDisponible(prop: Propiedad): boolean | null {
  const b5 = prop.ficha_bloques?.agua_servicios;
  if (b5?.permanencia_agua === 'seco') return false;
  if (prop.disponibilidad_agua) {
    if (esNegativo(prop.disponibilidad_agua)) return false;
    if (contiene(prop.disponibilidad_agua, ['disponible', 'nacimiento', 'quebrada', 'acueducto', 'pozo', 'aljibe', 'riego', 'manantial'])) return true;
    if (prop.detalle_rural?.tiene_concesion_agua === true || b5?.tiene_concesion_car === true) return true;
    return null;
  }
  if (Array.isArray(b5?.fuentes_agua) && b5.fuentes_agua.length > 0) return true;
  if (typeof prop.detalle_rural?.tiene_concesion_agua === 'boolean') return prop.detalle_rural.tiene_concesion_agua;
  if (typeof b5?.tiene_concesion_car === 'boolean') return b5.tiene_concesion_car;
  return null;
}

function valorCasa(prop: Propiedad): string | null {
  const partes = [
    prop.area_construida != null ? `${prop.area_construida.toLocaleString('es-CO')} m² construidos` : null,
    prop.numero_habitaciones != null ? `${prop.numero_habitaciones} habitaciones` : null,
    prop.numero_banos != null ? `${prop.numero_banos} baños` : null,
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : null;
}

function valorAcceso(prop: Propiedad): string | null {
  const b4 = prop.ficha_bloques?.acceso_predio;
  const viasSeen = new Set<string>();
  const vias = [prop.detalle_rural?.tipo_via_acceso, prop.tipo_via]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.replace(/_/g, ' ').trim())
    .filter((v) => {
      const k = normalizar(v);
      if (viasSeen.has(k)) return false;
      viasSeen.add(k);
      return true;
    });
  const distUrbanoMin = prop.detalle_rural?.distancia_casco_urbano_min ?? b4?.tiempo_casco_urbano_min ?? null;
  const partes = [
    ...vias,
    b4?.estado_ultimo_tramo ? `Estado tramo: ${b4.estado_ultimo_tramo.replace(/_/g, ' ')}` : null,
    b4?.transporte_minimo ? `Vehículo mínimo: ${b4.transporte_minimo.replace(/_/g, ' ')}` : null,
    b4?.derecho_de_paso ? `Paso: ${b4.derecho_de_paso.replace(/_/g, ' ')}` : null,
    prop.distancia_via_principal_m != null ? `${prop.distancia_via_principal_m} m hasta vía principal` : null,
    distUrbanoMin != null ? `${distUrbanoMin} min al casco urbano` : null,
    prop.distancia_centro_poblado != null ? `${prop.distancia_centro_poblado} km al centro poblado` : null,
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : null;
}

function valorCultivos(prop: Propiedad): string | null {
  const cultivos = prop.cultivos || [];
  if (cultivos.length > 0) {
    return cultivos.map((cultivo) => `${cultivo.nombre}${cultivo.area_hectareas != null ? ` · ${cultivo.area_hectareas.toLocaleString('es-CO', { maximumFractionDigits: 3 })} ha` : ''}`).join(', ');
  }
  const cob = prop.ficha_bloques?.uso_actual_y_productivo?.coberturas_ha;
  if (!cob) return null;
  const partes = [
    cob.agricola_ha > 0 ? `Agrícola: ${cob.agricola_ha.toLocaleString('es-CO', { maximumFractionDigits: 3 })} ha` : null,
    cob.pastos_forrajes_ha > 0 ? `Pastos/forrajes: ${cob.pastos_forrajes_ha.toLocaleString('es-CO', { maximumFractionDigits: 3 })} ha` : null,
    cob.bosque_conservacion_ha > 0 ? `Bosque/conservación: ${cob.bosque_conservacion_ha.toLocaleString('es-CO', { maximumFractionDigits: 3 })} ha` : null,
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : null;
}

function valoresUsoSuelo(prop: Propiedad): string[] {
  const ct = criteriosVapPredio(prop);
  const neta = ct?.zonificacion_y_legal?.area_productiva_neta_ha;
  return [
    prop.detalle_rural?.uso_suelo_permitido,
    prop.detalle_rural?.vocacion_suelo_pbot,
    ct?.suelo?.resumen || (ct?.suelo?.vocacion_agrologica ? ct.suelo.vocacion_agrologica.replace(/_/g, ' ') : null),
    ct?.zonificacion_y_legal?.instrumento_ordenamiento ? `Instrumento: ${ct.zonificacion_y_legal.instrumento_ordenamiento}` : null,
    neta != null ? `${neta} ha productivas netas` : null,
  ].filter((value): value is string => Boolean(value?.trim()));
}

function campo(prop: Propiedad, id: string): string | null {
  const dr = prop.detalle_rural;
  const ct = criteriosVapPredio(prop);
  switch (id) {
    case 'area': return area(prop.area_hectareas ?? (prop.area_total != null ? prop.area_total / 10_000 : null));
    case 'cultivos': return valorCultivos(prop);
    case 'agua': return valorAgua(prop);
    case 'suelo': return valoresUsoSuelo(prop).join(' · ') || null;
    case 'topografia': return [
      dr?.inclinacion_topografica,
      dr?.porcentaje_area_plana != null ? `${dr.porcentaje_area_plana}% área plana` : null,
      (!dr?.inclinacion_topografica && ct?.suelo?.resumen) ? ct.suelo.resumen : null,
    ].filter(Boolean).join(' · ') || null;
    case 'acceso': return valorAcceso(prop);
    case 'casa': return valorCasa(prop);
    case 'energia': return prop.energia_electrica == null ? null : prop.energia_electrica ? 'Disponibilidad eléctrica reportada' : 'No hay disponibilidad eléctrica reportada';
    case 'saneamiento': return prop.sistema_saneamiento?.replace(/_/g, ' ') || null;
    case 'telefonia': return [prop.senal_telefonia, prop.operadores_telefonia].filter(Boolean).join(' · ') || null;
    case 'internet': return [dr?.velocidad_internet_mbps != null ? `${dr.velocidad_internet_mbps} Mbps` : null, dr?.cobertura_starlink_verificada == null ? null : dr.cobertura_starlink_verificada ? 'Cobertura satelital reportada' : 'Sin cobertura satelital reportada'].filter(Boolean).join(' · ') || null;
    case 'turismo': return [dr?.pre_viabilidad_turistica, dr?.apta_glamping_agroturismo == null ? null : dr.apta_glamping_agroturismo ? 'Uso turístico señalado' : 'Uso turístico no señalado'].filter(Boolean).join(' · ') || null;
    case 'vista': return prop.descripcion_vista || (prop.tiene_vista_panoramica == null ? null : prop.tiene_vista_panoramica ? 'Vista panorámica reportada' : 'Sin vista panorámica reportada') || (dr?.tiene_mirador_natural == null ? null : dr.tiene_mirador_natural ? 'Mirador natural reportado' : 'Sin mirador natural reportado');
    case 'legal': return [
      dr?.estado_legal
        ? `Estado legal reportado: ${dr.estado_legal.replace(/_/g, ' ')}`
        : ct?.zonificacion_y_legal?.situacion_tradicion
          ? `Tradición VAP: ${ct.zonificacion_y_legal.situacion_tradicion.replace(/_/g, ' ')}`
          : null,
      ct?.zonificacion_y_legal?.nivel_liquidez ? `Certidumbre ${ct.zonificacion_y_legal.nivel_liquidez.replace(/_/g, ' ')}` : null,
      dr?.analisis_pbot_realizado == null ? null : `Análisis PBOT reportado: ${dr.analisis_pbot_realizado ? 'Sí' : 'No'}`,
      dr?.observaciones_legales ? `Observaciones: ${dr.observaciones_legales}` : null,
    ].filter(Boolean).join(' · ') || null;
    case 'precio': return prop.precio != null ? `$${Math.round(prop.precio).toLocaleString('es-CO')} ${prop.moneda}` : null;
    case 'ubicacion': return [prop.ubicacion_municipio, prop.ubicacion_departamento].filter(Boolean).join(', ') || null;
    case 'alojamientos': {
      const alojamientos = prop.propiedades_gestion?.filter((stay) => stay.publicado && stay.estado === 'activa' && !stay.es_demo && (stay.precio_noche || stay.precio_mensual)) || [];
      return alojamientos.length
        ? alojamientos.map((stay) => `${stay.titulo}${stay.precio_noche ? ` · desde $${stay.precio_noche.toLocaleString('es-CO')}/noche` : ''}`).join('; ')
        : null;
    }
    default: return null;
  }
}

const USOS: Array<{
  id: LecturaPotencial['id'];
  nombre: string;
  enfoque: string;
  senales: DefinicionSenal[];
}> = [
  {
    id: 'productivo',
    nombre: 'Producción agropecuaria',
    enfoque: 'Lee la base productiva, recursos y condiciones de acceso del predio.',
    senales: [
      { id: 'area', nombre: 'Área del predio', criterio: 'Dimensiona la escala; por sí sola no determina capacidad productiva.' },
      { id: 'cultivos', nombre: 'Cultivos registrados', criterio: 'Un cultivo presente o cobertura agropecuaria es una señal productiva concreta.', coincide: (prop) => Boolean(prop.cultivos?.length) || ((prop.ficha_bloques?.uso_actual_y_productivo?.coberturas_ha?.agricola_ha || 0) + (prop.ficha_bloques?.uso_actual_y_productivo?.coberturas_ha?.pastos_forrajes_ha || 0) > 0) },
      { id: 'agua', nombre: 'Agua y concesión', criterio: 'La disponibilidad o autorización reportada orienta; el caudal y uso deben corresponder a la actividad.', coincide: (prop) => aguaReportadaDisponible(prop) === true },
      { id: 'suelo', nombre: 'Uso del suelo publicado', criterio: 'Compara los usos consignados en la ficha con el uso productivo buscado; la compatibilidad normativa debe confirmarse para el predio.', coincide: (prop) => valoresUsoSuelo(prop).some((valor) => contiene(valor, ['agricola', 'agropecuario', 'cultivo', 'pecuario', 'silvopastoril', 'agroforestal'])) },
      { id: 'topografia', nombre: 'Topografía y área plana', criterio: 'Describe el terreno; el diseño productivo define qué pendientes son compatibles.' },
      { id: 'acceso', nombre: 'Acceso', criterio: 'Aporta contexto logístico; la necesidad depende del producto y la operación.' },
    ],
  },
  {
    id: 'campestre',
    nombre: 'Vivienda campestre',
    enfoque: 'Lee habitabilidad, servicios básicos, saneamiento y condiciones urbanísticas reportadas.',
    senales: [
      { id: 'casa', nombre: 'Construcción', criterio: 'Una construcción registrada es una señal de infraestructura residencial.', coincide: (prop) => (prop.area_construida ?? 0) > 0 || (prop.numero_habitaciones ?? 0) > 0 || (prop.numero_banos ?? 0) > 0 },
      { id: 'agua', nombre: 'Agua', criterio: 'La disponibilidad o concesión reportada es una señal de contexto; el uso doméstico debe corresponder con fuente y caudal.', coincide: (prop) => aguaReportadaDisponible(prop) === true },
      { id: 'energia', nombre: 'Energía', criterio: 'La disponibilidad eléctrica reportada es una señal de servicio instalado.', coincide: (prop) => prop.energia_electrica === true },
      { id: 'saneamiento', nombre: 'Saneamiento', criterio: 'Un sistema identificado permite caracterizar la infraestructura sanitaria.', coincide: (prop) => Boolean(prop.sistema_saneamiento) && !esNegativo(prop.sistema_saneamiento) },
      { id: 'acceso', nombre: 'Acceso', criterio: 'Aporta contexto de acceso cotidiano y de emergencias.' },
      { id: 'suelo', nombre: 'Uso del suelo publicado', criterio: 'Compara los usos consignados en la ficha con la vivienda campestre; la compatibilidad normativa debe confirmarse para el predio.', coincide: (prop) => valoresUsoSuelo(prop).some((valor) => contiene(valor, ['vivienda', 'residencial', 'campestre', 'habitacional'])) },
    ],
  },
  {
    id: 'nomada',
    nombre: 'Trabajo remoto',
    enfoque: 'Lee conectividad, energía, espacio habitable y acceso.',
    senales: [
      { id: 'telefonia', nombre: 'Señal móvil', criterio: 'La cobertura u operadores registrados son señales de conectividad móvil.', coincide: (prop) => Boolean(prop.senal_telefonia || prop.operadores_telefonia) && !esNegativo(`${prop.senal_telefonia || ''} ${prop.operadores_telefonia || ''}`) },
      { id: 'internet', nombre: 'Internet y cobertura satelital', criterio: 'Una velocidad o cobertura reportada aporta una señal de conectividad.', coincide: (prop) => (prop.detalle_rural?.velocidad_internet_mbps || 0) > 0 || prop.detalle_rural?.cobertura_starlink_verificada === true },
      { id: 'energia', nombre: 'Energía', criterio: 'La disponibilidad eléctrica reportada es una señal de servicio instalado.', coincide: (prop) => prop.energia_electrica === true },
      { id: 'casa', nombre: 'Espacio construido', criterio: 'Un área construida o habitación registrada aporta contexto de habitabilidad.', coincide: (prop) => (prop.area_construida ?? 0) > 0 || (prop.numero_habitaciones ?? 0) > 0 || (prop.numero_banos ?? 0) > 0 },
      { id: 'acceso', nombre: 'Acceso', criterio: 'Aporta contexto logístico para ocupación y conectividad física.' },
    ],
  },
  {
    id: 'turistico',
    nombre: 'Turismo rural',
    enfoque: 'Lee atributos del lugar, servicios, saneamiento, acceso y uso del suelo.',
    senales: [
      { id: 'alojamientos', nombre: 'Estancias vinculadas activas', criterio: 'Un alojamiento real, activo, publicado y con tarifa registrada es evidencia de una operación existente.', coincide: (prop) => Boolean(prop.propiedades_gestion?.some((stay) => stay.publicado && stay.estado === 'activa' && !stay.es_demo && (stay.precio_noche || stay.precio_mensual))) },
      { id: 'turismo', nombre: 'Antecedente de uso turístico', criterio: 'Un antecedente o evaluación registrada es una señal de actividad, no una autorización.', coincide: (prop) => prop.detalle_rural?.apta_glamping_agroturismo === true || Boolean(prop.detalle_rural?.pre_viabilidad_turistica) },
      { id: 'vista', nombre: 'Vista o mirador', criterio: 'Un atributo paisajístico reportado puede formar parte de una experiencia turística.', coincide: (prop) => prop.tiene_vista_panoramica === true || prop.detalle_rural?.tiene_mirador_natural === true || Boolean(prop.descripcion_vista) },
      { id: 'agua', nombre: 'Agua', criterio: 'La disponibilidad o concesión reportada es una señal de contexto; debe corresponder con la operación y demanda de visitantes.', coincide: (prop) => aguaReportadaDisponible(prop) === true },
      { id: 'energia', nombre: 'Energía', criterio: 'La disponibilidad eléctrica reportada es una señal de infraestructura.', coincide: (prop) => prop.energia_electrica === true },
      { id: 'saneamiento', nombre: 'Saneamiento', criterio: 'Un sistema identificado permite caracterizar la infraestructura sanitaria.', coincide: (prop) => Boolean(prop.sistema_saneamiento) && !esNegativo(prop.sistema_saneamiento) },
      { id: 'acceso', nombre: 'Acceso', criterio: 'Aporta contexto de llegada para visitantes y operación.' },
      { id: 'suelo', nombre: 'Uso del suelo publicado', criterio: 'Compara los usos consignados en la ficha con la actividad turística; estos datos no sustituyen los requisitos aplicables al predio.', coincide: (prop) => valoresUsoSuelo(prop).some((valor) => contiene(valor, ['turismo', 'recreacion', 'agroturismo', 'hospedaje'])) },
    ],
  },
  {
    id: 'patrimonial',
    nombre: 'Patrimonio e inversión',
    enfoque: 'Lee precio, escala, ubicación y soporte documental disponible.',
    senales: [
      { id: 'precio', nombre: 'Precio publicado', criterio: 'Permite comparar el precio solicitado con un presupuesto definido por el interesado.' },
      { id: 'area', nombre: 'Área del predio', criterio: 'Permite dimensionar el activo y compararlo con el objetivo patrimonial.' },
      { id: 'ubicacion', nombre: 'Ubicación', criterio: 'Ubica el activo dentro del territorio.' },
      { id: 'legal', nombre: 'Estado legal reportado', criterio: 'La descripción es contexto; el estado documental depende de los soportes revisados.' },
    ],
  },
];

function estadoSenal(dato: string | null): EstadoSenalPotencial {
  return dato ? 'reportada' : 'sin_dato';
}

function ajusteSenal(
  prop: Propiedad,
  definicion: DefinicionSenal,
  dato: string | null
): AjusteSenalPotencial {
  if (!dato) return 'sin_dato';
  if (definicion.id === 'energia' && prop.energia_electrica === false) return 'condicion';
  if (definicion.id === 'internet' && prop.detalle_rural?.cobertura_starlink_verificada === false && (prop.detalle_rural?.velocidad_internet_mbps == null || prop.detalle_rural.velocidad_internet_mbps <= 0)) return 'condicion';
  if (definicion.id === 'vista' && prop.tiene_vista_panoramica === false && prop.detalle_rural?.tiene_mirador_natural !== true) return 'condicion';
  if (esNegativo(dato)) return 'condicion';
  if (definicion.coincide?.(prop)) return 'coincide';
  return 'informativa';
}

export function leerPotenciales(prop: Propiedad): LecturaPotencial[] {
  return USOS.map((uso) => {
    const senales = uso.senales.map((definicion) => {
      const valor = campo(prop, definicion.id);
      const estado = estadoSenal(valor);
      return {
        ...definicion,
        valor,
        estado,
        ajuste: ajusteSenal(prop, definicion, valor),
      } satisfies SenalPotencial;
    });
    const registradas = senales.filter((senal) => senal.estado !== 'sin_dato').length;
    const coincidencias = senales.filter((senal) => senal.ajuste === 'coincide').length;
    const condiciones = senales.filter((senal) => senal.ajuste === 'condicion').length;
    const faltantes = senales.length - registradas;
    const lectura = registradas === 0
      ? 'Sin base para estimar'
      : condiciones > 0
        ? 'Potencial con condiciones registradas'
        : coincidencias >= 2
          ? 'Potencial preliminar con señales compatibles'
          : coincidencias === 1
            ? 'Una señal compatible · lectura inicial'
            : 'Datos publicados · ajuste por determinar';
    const vapPublicado = propiedadTieneRegistroVAPPublicable(prop);
    const estadoVap = vapPublicado
      ? `revisión VAP publicada (${prop.sello_vap})`
      : 'datos reportados, sin revisión VAP publicada';
    const resumen = `${coincidencias} señales compatibles · ${condiciones} condiciones registradas · ${faltantes} sin dato · ${estadoVap}.`;
    return { ...uso, lectura, resumen, senales, registradas, coincidencias, condiciones, faltantes };
  });
}

export function valorSenalPotencial(prop: Propiedad, id: string): string | null {
  return texto(campo(prop, id));
}
