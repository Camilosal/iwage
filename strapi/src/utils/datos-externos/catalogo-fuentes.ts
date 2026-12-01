type FuenteCatalogo = {
  codigo: string;
  nombre: string;
  institucion: string;
  documentacion_url: string;
  atribucion: string;
  licencia: string;
  nota_metodologica: string;
  metodo_acceso: 'api' | 'archivo' | 'geoservicio' | 'consulta_manual' | 'capa_geografica';
  estado_integracion: 'catalogada' | 'pendiente_mapeo' | 'pendiente_transformacion' | 'requiere_revision_licencia' | 'lista_para_prueba' | 'conectada';
  aplicaciones: string[];
  indicadores_candidatos: Array<{ codigo: string; nombre: string; unidad: string; nivel_geografico: string }>;
  cobertura_geografica: string;
  resolucion_geografica: string;
  frecuencia_publicacion: string;
  limitaciones: string;
  terminos_url?: string;
  endpoint_url?: string;
  perfil_sincronizacion?: {
    tipo_conector: 'json_api';
    endpoint_url: string;
    configuracion: Record<string, unknown>;
    frecuencia_minutos: number;
    vigencia_horas: number;
  };
};

const fuentes: FuenteCatalogo[] = [
  {
    codigo: 'dane-divipola', nombre: 'DIVIPOLA', institucion: 'DANE',
    documentacion_url: 'https://www.dane.gov.co/index.php/sistema-estadistico-nacional-sen/normas-y-estandares/nomenclaturas-y-clasificaciones/nomenclaturas/codificacion-de-la-division-politica-administrativa-de-colombia-divipola',
    atribucion: 'DANE · División Político Administrativa de Colombia', licencia: 'Consultar condiciones vigentes del DANE.',
    nota_metodologica: 'Catálogo de códigos oficiales para unir registros por departamento, municipio y centro poblado.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_mapeo', aplicaciones: ['tierras', 'naturaleza', 'hospeda'],
    indicadores_candidatos: [{ codigo: 'territorio.codigo_divipola', nombre: 'Código territorial oficial', unidad: 'código', nivel_geografico: 'municipio' }],
    cobertura_geografica: 'Colombia', resolucion_geografica: 'Departamento, municipio y centro poblado', frecuencia_publicacion: 'Cuando el DANE actualice la nomenclatura',
    limitaciones: 'Es una clave de integración geográfica; no es un indicador de potencial, mercado o demanda.',
  },
  {
    codigo: 'upra-eva', nombre: 'Evaluaciones Agropecuarias Municipales (EVA)', institucion: 'UPRA · Ministerio de Agricultura y Desarrollo Rural',
    documentacion_url: 'https://upra.gov.co/es-co/eva/eva-2026', atribucion: 'UPRA · Evaluaciones Agropecuarias Municipales',
    licencia: 'Revisar atribución y condiciones de reutilización de cada producto publicado por UPRA.',
    nota_metodologica: 'Producción, área sembrada/cosechada y rendimiento agropecuario agregado por municipio y cultivo.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_mapeo', aplicaciones: ['tierras'],
    indicadores_candidatos: [
      { codigo: 'agro.eva.produccion', nombre: 'Producción municipal por cultivo', unidad: 'toneladas', nivel_geografico: 'municipio' },
      { codigo: 'agro.eva.rendimiento', nombre: 'Rendimiento municipal por cultivo', unidad: 'unidad oficial de la serie', nivel_geografico: 'municipio' },
      { codigo: 'agro.eva.area_cosechada', nombre: 'Área cosechada por cultivo', unidad: 'hectáreas', nivel_geografico: 'municipio' },
    ],
    cobertura_geografica: 'Municipios de Colombia', resolucion_geografica: 'Municipio y cultivo', frecuencia_publicacion: 'Por publicación anual de EVA',
    limitaciones: 'Es referencia municipal, no rendimiento observado del predio. La serie y unidad deben conservar el año y la metodología de cada publicación.',
  },
  {
    codigo: 'upra-primer-mercado', nombre: 'Precios en primer mercado', institucion: 'UPRA · Ministerio de Agricultura y Desarrollo Rural',
    documentacion_url: 'https://upra.gov.co/es-co/precios-en-primer-mercado', atribucion: 'UPRA · Precios en primer mercado',
    licencia: 'Revisar condiciones de uso indicadas por UPRA para cada producto.',
    nota_metodologica: 'Referencia de precios de primera comercialización para productos agropecuarios donde exista cobertura.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_mapeo', aplicaciones: ['tierras'],
    indicadores_candidatos: [{ codigo: 'agro.primer_mercado.precio', nombre: 'Precio en primer mercado', unidad: 'COP por unidad publicada', nivel_geografico: 'mercado o municipio' }],
    cobertura_geografica: 'Según producto y mercado publicado', resolucion_geografica: 'Mercado/localidad y producto', frecuencia_publicacion: 'Según actualización del producto',
    limitaciones: 'No es una oferta garantizada ni el precio neto que recibirá una finca; debe conservar producto, presentación, mercado y fecha.',
  },
  {
    codigo: 'dane-sipsa-mayorista', nombre: 'SIPSA-P · Precios mayoristas', institucion: 'DANE',
    documentacion_url: 'https://www.dane.gov.co/index.php/estadisticas-por-tema/agropecuario/sistema-de-informacion-de-precios-sipsa/servicio-web-para-consulta-de-la-base-de-datos-de-sipsa',
    atribucion: 'DANE · Sistema de Información de Precios y Abastecimiento del Sector Agropecuario (SIPSA-P)',
    licencia: 'Revisar términos del servicio y del conjunto de datos antes de republicar.',
    nota_metodologica: 'Precios mayoristas por producto, mercado y periodo; sirve para comparar referencias de cadena, no como precio de finca.',
    metodo_acceso: 'api', estado_integracion: 'pendiente_mapeo', aplicaciones: ['tierras'],
    indicadores_candidatos: [{ codigo: 'agro.sipsa.precio_mayorista', nombre: 'Precio mayorista', unidad: 'COP por unidad reportada', nivel_geografico: 'mercado mayorista' }],
    cobertura_geografica: 'Mercados mayoristas con cobertura SIPSA', resolucion_geografica: 'Mercado, producto y periodo', frecuencia_publicacion: 'Diaria, semanal o mensual según serie',
    limitaciones: 'El precio mayorista no equivale al precio en finca. No mezclar presentaciones, calidades ni unidades de medida.',
  },
  {
    codigo: 'dane-sipsa-insumos', nombre: 'SIPSA-I · Insumos y factores de producción', institucion: 'DANE',
    documentacion_url: 'https://www.datos.gov.co/dataset/Sistema-de-Informaci-n-de-Precios-y-Abastecimiento/9ka4-3qbp',
    atribucion: 'DANE · SIPSA-I', licencia: 'La ficha del conjunto indica licencia CC BY-SA 4.0; confirmar licencia en cada archivo descargado.',
    nota_metodologica: 'Precios de insumos y factores agropecuarios por cobertura y periodo publicados.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_mapeo', aplicaciones: ['tierras'],
    indicadores_candidatos: [{ codigo: 'agro.sipsa_insumos.precio', nombre: 'Precio de insumo o factor', unidad: 'COP por unidad reportada', nivel_geografico: 'municipio o departamento' }],
    cobertura_geografica: 'Municipios y departamentos cubiertos por la operación', resolucion_geografica: 'Producto/insumo, ubicación y periodo', frecuencia_publicacion: 'Según archivo anual publicado',
    limitaciones: 'La canasta y cobertura pueden cambiar; no representa el costo real de producción de una explotación particular.',
    terminos_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    codigo: 'upra-sipra-aptitud', nombre: 'SIPRA · Aptitud y condicionantes agropecuarios', institucion: 'UPRA · Ministerio de Agricultura y Desarrollo Rural',
    documentacion_url: 'https://sipra.upra.gov.co/', atribucion: 'UPRA · Sistema de Información para la Planificación Rural Agropecuaria (SIPRA)',
    licencia: 'Consultar metadatos y condiciones del servicio/capa específica.',
    nota_metodologica: 'Capas de aptitud, restricciones y condicionantes; el portal admite consultas por predio, polígono o punto en los productos disponibles.',
    metodo_acceso: 'capa_geografica', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras', 'naturaleza'],
    indicadores_candidatos: [{ codigo: 'territorio.sipra.aptitud_uso', nombre: 'Aptitud cartográfica por uso', unidad: 'clase de aptitud', nivel_geografico: 'polígono' }],
    cobertura_geografica: 'Colombia; depende de cadena, producto y capa', resolucion_geografica: 'Capa espacial; escala declarada en cada producto', frecuencia_publicacion: 'Según actualización de cada capa UPRA',
    limitaciones: 'No garantiza viabilidad económica ni autorización normativa del predio. Requiere procesamiento geoespacial y conservar escala, producto y versión.',
  },
  {
    codigo: 'upra-frontera-agricola', nombre: 'Frontera agrícola y áreas condicionadas', institucion: 'UPRA · Ministerio de Agricultura y Desarrollo Rural',
    documentacion_url: 'https://upra.gov.co/es-co/planificacion-del-ordenamiento-agropecuario/sistemas-de-informacion',
    atribucion: 'UPRA · Frontera agrícola nacional', licencia: 'Consultar metadatos y condiciones de la capa vigente.',
    nota_metodologica: 'Capa de frontera agrícola y condicionantes para lectura territorial preliminar.',
    metodo_acceso: 'capa_geografica', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras', 'naturaleza'],
    indicadores_candidatos: [{ codigo: 'territorio.upra.frontera_agricola', nombre: 'Condición de frontera agrícola', unidad: 'categoría cartográfica', nivel_geografico: 'polígono' }],
    cobertura_geografica: 'Colombia', resolucion_geografica: 'Cartografía nacional; consultar escala y versión de capa', frecuencia_publicacion: 'Según actualización de UPRA',
    limitaciones: 'Es una señal de planificación, no un concepto de uso del suelo ni una certificación predial.',
  },
  {
    codigo: 'upra-precios-tierra-rural', nombre: 'Referencias de precios de tierra rural', institucion: 'UPRA · Ministerio de Agricultura y Desarrollo Rural',
    documentacion_url: 'https://geoservicios.upra.gov.co/arcgis/rest/services/mercado_tierras_rurales/rango_precios_nacional/MapServer/0',
    atribucion: 'UPRA · Mercado de tierras rurales', licencia: 'Revisar metadatos y condiciones de la capa antes de reutilizarla.',
    nota_metodologica: 'Rangos de referencia comercial de tierra rural construidos para zonas con estudio disponible.',
    metodo_acceso: 'capa_geografica', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras'],
    indicadores_candidatos: [{ codigo: 'tierras.upra.rango_referencia', nombre: 'Rango de referencia de tierra rural', unidad: 'COP/ha según producto', nivel_geografico: 'zona o municipio' }],
    cobertura_geografica: 'Parcial; consultar cobertura vigente de la capa', resolucion_geografica: 'Zona de referencia, municipio o escala cartográfica del estudio', frecuencia_publicacion: 'Por actualización del estudio',
    limitaciones: 'No son comparables inmobiliarios ni avalúo del predio. El servicio puede no estar disponible; no publicar valores hasta revisar fecha, cobertura y método.',
  },
  {
    codigo: 'igac-suelos-agrologia', nombre: 'Estudios de suelos y agrología', institucion: 'IGAC',
    documentacion_url: 'https://www.igac.gov.co/datos-abiertos/datos-abiertos-geoespaciales', atribucion: 'Instituto Geográfico Agustín Codazzi (IGAC)',
    licencia: 'Revisar licencia y metadatos de cada estudio descargado.',
    nota_metodologica: 'Estudios generales, semidetallados y agrológicos con coberturas y escalas diferentes.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras', 'naturaleza'],
    indicadores_candidatos: [{ codigo: 'territorio.igac.capacidad_uso', nombre: 'Capacidad o vocación cartográfica del suelo', unidad: 'clase cartográfica', nivel_geografico: 'polígono' }],
    cobertura_geografica: 'Cobertura variable por estudio', resolucion_geografica: 'Escala indicada en el metadato de cada estudio', frecuencia_publicacion: 'Irregular, según publicación de estudios',
    limitaciones: 'No toda Colombia tiene estudio detallado. La cartografía no sustituye muestreo ni diagnóstico de suelos del predio.',
  },
  {
    codigo: 'ideam-estaciones', nombre: 'Catálogo Nacional de Estaciones IDEAM', institucion: 'IDEAM',
    documentacion_url: 'https://www.datos.gov.co/es/Ambiente-y-Desarrollo-Sostenible/Cat-logo-Nacional-de-Estaciones-del-IDEAM/hp9r-jxuu',
    endpoint_url: 'https://www.datos.gov.co/resource/hp9r-jxuu.json', atribucion: 'IDEAM · Catálogo Nacional de Estaciones',
    licencia: 'Datos abiertos; confirmar condiciones y metadatos del conjunto antes de publicación derivada.',
    nota_metodologica: 'Inventario de estaciones con código, clase, categoría y localización; permite buscar estaciones cercanas a un predio.',
    metodo_acceso: 'api', estado_integracion: 'pendiente_mapeo', aplicaciones: ['tierras', 'naturaleza', 'hospeda'],
    indicadores_candidatos: [{ codigo: 'territorio.ideam.estacion_cercana', nombre: 'Estación hidrometeorológica de referencia', unidad: 'estación', nivel_geografico: 'coordenada/municipio' }],
    cobertura_geografica: 'Nacional', resolucion_geografica: 'Estación y coordenada', frecuencia_publicacion: 'Diaria según ficha del conjunto',
    limitaciones: 'El catálogo identifica estaciones, no valida por sí mismo mediciones. Debe contrastarse con disponibilidad, distancia y calidad de la serie.',
  },
  {
    codigo: 'ideam-dhime-clima', nombre: 'Series hidrometeorológicas DHIME', institucion: 'IDEAM',
    documentacion_url: 'https://www.ideam.gov.co/dhime', atribucion: 'IDEAM · DHIME',
    licencia: 'Consultar condiciones de descarga y reutilización de cada producto.',
    nota_metodologica: 'Series históricas por estación de precipitación, temperatura, caudal y otras variables disponibles.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_mapeo', aplicaciones: ['tierras', 'naturaleza', 'hospeda'],
    indicadores_candidatos: [
      { codigo: 'clima.ideam.precipitacion', nombre: 'Precipitación observada', unidad: 'mm', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.temperatura_media', nombre: 'Temperatura media observada', unidad: '°C', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.radiacion', nombre: 'Radiación global', unidad: 'unidad del producto IDEAM', nivel_geografico: 'estación o grilla' },
    ],
    cobertura_geografica: 'Estaciones disponibles en Colombia', resolucion_geografica: 'Estación y periodo de observación', frecuencia_publicacion: 'Variable por estación, serie y producto',
    limitaciones: 'Las estaciones tienen periodos, distancias y calidad distintos. No interpolar automáticamente al predio sin declarar el método.',
  },
  {
    codigo: 'ideam-normales-tolima', nombre: 'Normales climatológicas IDEAM · Tolima', institucion: 'IDEAM',
    documentacion_url: 'https://www.datos.gov.co/es/Ambiente-y-Desarrollo-Sostenible/Normales-Climatol-gicas-de-Colombia/nsz2-kzcq/about_data',
    endpoint_url: 'https://www.datos.gov.co/resource/nsz2-kzcq.json',
    atribucion: 'IDEAM · Normales Climatológicas de Colombia · Portal Nacional de Datos Abiertos',
    licencia: 'Aplican la licencia y las condiciones indicadas en la ficha del conjunto; conservar atribución y metadatos.',
    terminos_url: 'https://herramientas.datos.gov.co/terminos',
    nota_metodologica: 'Referencias mensuales y anuales por estación para los periodos climatológicos publicados. Es una normal histórica, no una medición actual ni un dato observado dentro del predio.',
    metodo_acceso: 'api', estado_integracion: 'lista_para_prueba', aplicaciones: ['tierras', 'naturaleza', 'hospeda'],
    indicadores_candidatos: [
      { codigo: 'clima.ideam.precipitacion_normal', nombre: 'Precipitación normal', unidad: 'mm', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.dias_lluvia_normal', nombre: 'Días con precipitación normal', unidad: 'días', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.temperatura_media_normal', nombre: 'Temperatura media normal', unidad: '°C', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.temperatura_maxima_normal', nombre: 'Temperatura máxima media normal', unidad: '°C', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.temperatura_minima_normal', nombre: 'Temperatura mínima media normal', unidad: '°C', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.brillo_solar_normal', nombre: 'Brillo solar normal', unidad: 'h', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.humedad_relativa_normal', nombre: 'Humedad relativa normal', unidad: '%', nivel_geografico: 'estación' },
      { codigo: 'clima.ideam.evaporacion_normal', nombre: 'Evaporación normal', unidad: 'mm/día', nivel_geografico: 'estación' },
    ],
    cobertura_geografica: 'Estaciones IDEAM en el departamento del Tolima', resolucion_geografica: 'Estación, municipio y periodo normal', frecuencia_publicacion: 'Revisión mensual; el conjunto se actualiza anualmente',
    limitaciones: 'La normal de 30 años describe el clima de referencia de una estación; no es pronóstico, medición reciente ni sustituto de datos del predio. La distancia y el relieve deben considerarse antes de usarla como contexto local.',
    perfil_sincronizacion: {
      tipo_conector: 'json_api',
      endpoint_url: 'https://www.datos.gov.co/resource/nsz2-kzcq.json',
      configuracion: {
        consulta: { '$where': "departamento='Tolima'", '$limit': '10000' },
        separador_decimal: '.',
        expandir_normales_climatologicas: true,
      },
      frecuencia_minutos: 43_200,
      vigencia_horas: 8_760,
    },
  },
  {
    codigo: 'ideam-coberturas-ecosistemas', nombre: 'Coberturas y ecosistemas', institucion: 'IDEAM',
    documentacion_url: 'https://www.ideam.gov.co/nuestra-entidad/ecosistemas-e-informacion-ambiental/coberturas-de-la-tierra',
    atribucion: 'IDEAM · Coberturas de la Tierra y ecosistemas', licencia: 'Consultar metadatos y licencia del archivo/capa específica.',
    nota_metodologica: 'Mapas nacionales de coberturas y ecosistemas, con escala y año de referencia declarados por producto.',
    metodo_acceso: 'capa_geografica', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras', 'naturaleza'],
    indicadores_candidatos: [
      { codigo: 'naturaleza.ideam.cobertura', nombre: 'Cobertura de tierra alrededor del predio', unidad: 'clase cartográfica', nivel_geografico: 'polígono' },
      { codigo: 'naturaleza.ideam.cambio_cobertura', nombre: 'Cambio de cobertura', unidad: 'clase/área según producto', nivel_geografico: 'polígono y periodo' },
    ],
    cobertura_geografica: 'Colombia; escala y años variables por capa', resolucion_geografica: 'Capa geográfica; varios productos a escala 1:100.000', frecuencia_publicacion: 'Por edición del mapa o monitoreo publicado',
    limitaciones: 'El mapa puede tener varios años de desfase y escala insuficiente para límites de finca; no prueba el estado actual de un lote.',
  },
  {
    codigo: 'sib-registros-biodiversidad', nombre: 'Registros biológicos SiB Colombia', institucion: 'SiB Colombia · Instituto Humboldt',
    documentacion_url: 'https://sibcolombia.net/para-desarrolladores-y-disenadores/', atribucion: 'Citar al publicador y conjunto de datos de cada registro; SiB Colombia como red de acceso.',
    licencia: 'La licencia depende del publicador y conjunto; revisar metadatos registro por registro o dataset por dataset.',
    nota_metodologica: 'API REST documentada para consultar registros biológicos en GeoJSON.',
    metodo_acceso: 'api', estado_integracion: 'requiere_revision_licencia', aplicaciones: ['naturaleza', 'hospeda'],
    indicadores_candidatos: [
      { codigo: 'naturaleza.sib.registros_cercanos', nombre: 'Registros biológicos en el área de consulta', unidad: 'registros', nivel_geografico: 'radio o polígono' },
      { codigo: 'naturaleza.sib.taxa_cercanos', nombre: 'Taxones documentados en el área de consulta', unidad: 'taxones', nivel_geografico: 'radio o polígono' },
    ],
    cobertura_geografica: 'Registros publicados con cobertura para Colombia', resolucion_geografica: 'Coordenada y fecha del registro, sujetas a generalización', frecuencia_publicacion: 'Según incorporación de registros por publicadores',
    limitaciones: 'No equivale a inventario del predio ni demuestra presencia/ausencia. Respetar licencias particulares y ocultamiento de localizaciones sensibles.',
    terminos_url: 'https://biodiversidad.co/terminos-y-condiciones/politica-de-uso',
  },
  {
    codigo: 'runap-areas-protegidas', nombre: 'Registro Único Nacional de Áreas Protegidas (RUNAP)', institucion: 'Parques Nacionales Naturales de Colombia',
    documentacion_url: 'https://www.parquesnacionales.gov.co/sistema-nacional-de-areas-protegidas/',
    endpoint_url: 'https://mapas.parquesnacionales.gov.co/arcgis/rest/services/pnn/runap/MapServer/0',
    atribucion: 'Parques Nacionales Naturales de Colombia · RUNAP', licencia: 'Consultar condiciones y metadatos de la capa vigente.',
    nota_metodologica: 'Capa poligonal de áreas inscritas en el RUNAP, expuesta como servicio ArcGIS con salida GeoJSON.',
    metodo_acceso: 'geoservicio', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras', 'naturaleza', 'hospeda'],
    indicadores_candidatos: [{ codigo: 'territorio.runap.relacion_area_protegida', nombre: 'Relación espacial con área protegida inscrita', unidad: 'intersección/distancia', nivel_geografico: 'polígono' }],
    cobertura_geografica: 'Áreas inscritas en RUNAP en Colombia', resolucion_geografica: 'Polígono multiescalar', frecuencia_publicacion: 'Según actualización y sincronización del RUNAP',
    limitaciones: 'Los límites son multiescalares y pueden variar con actualizaciones. La consulta cartográfica no reemplaza certificación oficial.',
  },
  {
    codigo: 'sgc-geoamenazas', nombre: 'Geoamenazas y movimientos en masa', institucion: 'Servicio Geológico Colombiano (SGC)',
    documentacion_url: 'https://datos.sgc.gov.co/', atribucion: 'Servicio Geológico Colombiano (SGC)',
    licencia: 'Revisar metadatos y licencia de cada producto geocientífico.',
    nota_metodologica: 'Visores y conjuntos geográficos de amenaza/susceptibilidad; cobertura y escala varían por producto.',
    metodo_acceso: 'capa_geografica', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras', 'naturaleza', 'hospeda'],
    indicadores_candidatos: [{ codigo: 'territorio.sgc.movimiento_masa', nombre: 'Categoría cartográfica de amenaza o susceptibilidad', unidad: 'clase del producto', nivel_geografico: 'polígono' }],
    cobertura_geografica: 'Variable por mapa y estudio', resolucion_geografica: 'Escala indicada en cada capa', frecuencia_publicacion: 'Por publicación/actualización de producto',
    limitaciones: 'La susceptibilidad nacional es filtro inicial; no sustituye estudios de amenaza, vulnerabilidad o riesgo del predio.',
  },
  {
    codigo: 'dane-ema-alojamiento', nombre: 'Encuesta Mensual de Alojamiento (EMA)', institucion: 'DANE',
    documentacion_url: 'https://www.dane.gov.co/index.php/estadisticas-por-tema/servicios/encuesta-mensual-de-alojamiento-ema',
    atribucion: 'DANE · Encuesta Mensual de Alojamiento (EMA)', licencia: 'Revisar términos de uso y condiciones de publicación del DANE.',
    nota_metodologica: 'Ocupación, tarifas e indicadores de establecimientos de alojamiento a nivel nacional y por 12 dominios regionales.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_mapeo', aplicaciones: ['hospeda'],
    indicadores_candidatos: [
      { codigo: 'turismo.ema.ocupacion', nombre: 'Ocupación de alojamiento', unidad: '%', nivel_geografico: 'dominio regional' },
      { codigo: 'turismo.ema.tarifa_sencilla', nombre: 'Variación de tarifa sencilla', unidad: '% o COP según tabla', nivel_geografico: 'dominio regional' },
      { codigo: 'turismo.ema.tarifa_doble', nombre: 'Variación de tarifa doble', unidad: '% o COP según tabla', nivel_geografico: 'dominio regional' },
    ],
    cobertura_geografica: 'Nacional y 12 dominios; Tolima está en Región Central', resolucion_geografica: 'Dominio regional, no municipio ni propiedad', frecuencia_publicacion: 'Mensual',
    limitaciones: 'Benchmark regional; no predice tarifa, ocupación ni ingreso de un alojamiento rural individual.',
  },
  {
    codigo: 'mincit-estadisticas-turismo', nombre: 'Estadísticas e informes de turismo', institucion: 'Ministerio de Comercio, Industria y Turismo (MinCIT)',
    documentacion_url: 'https://www.mincit.gov.co/estudios-economicos/estadisticas-e-informes/informes-de-turismo',
    atribucion: 'Ministerio de Comercio, Industria y Turismo (MinCIT)', licencia: 'Consultar condiciones de cada serie e informe.',
    nota_metodologica: 'Compilación mensual de flujos, turismo interno, conectividad, visitas a parques y alojamiento, con fuentes y coberturas distintas.',
    metodo_acceso: 'archivo', estado_integracion: 'pendiente_mapeo', aplicaciones: ['naturaleza', 'hospeda'],
    indicadores_candidatos: [
      { codigo: 'turismo.mincit.flujo_visitantes', nombre: 'Flujo de visitantes', unidad: 'personas', nivel_geografico: 'nacional/departamental según serie' },
      { codigo: 'turismo.mincit.visitas_parques', nombre: 'Visitas a áreas de parques', unidad: 'visitas', nivel_geografico: 'parque/periodo según serie' },
    ],
    cobertura_geografica: 'Nacional; desagregación variable por indicador', resolucion_geografica: 'Nacional, departamento, parque o región según producto', frecuencia_publicacion: 'Mensual, con excepciones por serie',
    limitaciones: 'Es un compendio de series; conservar fuente original, metodología, unidad, fecha y granularidad de cada indicador.',
  },
  {
    codigo: 'mincit-rnt', nombre: 'Registro Nacional de Turismo (RNT)', institucion: 'MinCIT',
    documentacion_url: 'https://www.mincit.gov.co/minturismo/analisis-sectorial-y-promocion/registro-nacional-de-turismo',
    atribucion: 'MinCIT · Registro Nacional de Turismo', licencia: 'Aplicar condiciones del portal y del registro oficial.',
    nota_metodologica: 'Consulta de prestadores turísticos registrados y vigencia según información oficial disponible.',
    metodo_acceso: 'consulta_manual', estado_integracion: 'catalogada', aplicaciones: ['hospeda', 'naturaleza'],
    indicadores_candidatos: [{ codigo: 'turismo.rnt.estado_prestador', nombre: 'Estado de inscripción del prestador', unidad: 'estado', nivel_geografico: 'prestador' }],
    cobertura_geografica: 'Prestadores turísticos inscritos en Colombia', resolucion_geografica: 'Prestador y sede registrada', frecuencia_publicacion: 'Actualizar/verificar en consulta oficial',
    limitaciones: 'No se presume una API o descarga pública vigente. El RNT no prueba calidad, disponibilidad, precio ni cumplimiento de otros requisitos.',
  },
  {
    codigo: 'mintic-conectividad', nombre: 'Conectividad y cobertura TIC', institucion: 'MinTIC',
    documentacion_url: 'https://ontic.mintic.gov.co/portal/Secciones/Geoportal/', atribucion: 'MinTIC · Geoportal/CMIC',
    licencia: 'Consultar metadatos y condiciones de cada capa.',
    nota_metodologica: 'Cartografía sectorial de conectividad e infraestructura; las áreas modeladas difieren de la recepción comprobada en una vivienda.',
    metodo_acceso: 'capa_geografica', estado_integracion: 'pendiente_transformacion', aplicaciones: ['tierras', 'hospeda'],
    indicadores_candidatos: [{ codigo: 'conectividad.mintic.cobertura_movil', nombre: 'Cobertura cartográfica por tecnología/operador', unidad: 'categoría de servicio', nivel_geografico: 'área/coordenada' }],
    cobertura_geografica: 'Colombia según capa disponible', resolucion_geografica: 'Capa geográfica y tecnología', frecuencia_publicacion: 'Según actualización de MinTIC/CMIC',
    limitaciones: 'Usar como estimación territorial. La ficha del predio debe priorizar pruebas de señal en sitio y operador, dispositivo, fecha y punto medido.',
  },
];

type StrapiSeed = {
  db: { query: (uid: string) => { findOne: (args: unknown) => Promise<any>; create: (args: unknown) => Promise<any>; update: (args: unknown) => Promise<any> } };
  log: { info: (message: string) => void; warn: (message: string) => void };
};

/** Seeds catalog records once. Existing editorial or operational configuration is preserved. */
export async function seedCatalogoFuentesExternas(strapi: StrapiSeed): Promise<void> {
  let creadas = 0;
  let activadas = 0;
  try {
    for (const fuente of fuentes) {
      const existing = await strapi.db.query('api::integracion-externa.integracion-externa').findOne({ where: { codigo: fuente.codigo } });
      if (existing) {
        // Curated source profiles upgrade only a row that is still catalog-only.
        // A manually configured connector keeps its credentials and editorial decisions.
        if (fuente.perfil_sincronizacion && existing.tipo_conector === 'catalogo') {
          const profile = fuente.perfil_sincronizacion;
          await strapi.db.query('api::integracion-externa.integracion-externa').update({
            where: { id: existing.id },
            data: {
              tipo_conector: profile.tipo_conector,
              endpoint_url: profile.endpoint_url,
              configuracion: profile.configuracion,
              activa: true,
              publicar_datos: true,
              frecuencia_minutos: profile.frecuencia_minutos,
              vigencia_horas: profile.vigencia_horas,
              estado_integracion: 'lista_para_prueba',
              ultima_intentada: null,
              proxima_sincronizacion: null,
              ultimo_estado: 'pendiente',
              fallos_consecutivos: 0,
              ultimo_error_operativo: null,
            },
          });
          activadas += 1;
        }
        continue;
      }
      const profile = fuente.perfil_sincronizacion;
      const metadata = { ...fuente };
      delete metadata.perfil_sincronizacion;
      await strapi.db.query('api::integracion-externa.integracion-externa').create({
        data: {
          ...metadata,
          tipo_conector: profile?.tipo_conector || 'catalogo',
          endpoint_url: profile?.endpoint_url || fuente.endpoint_url || null,
          configuracion: profile?.configuracion || null,
          activa: Boolean(profile),
          publicar_datos: Boolean(profile),
          catalogo_publico: true,
          frecuencia_minutos: profile?.frecuencia_minutos || 1440,
          vigencia_horas: profile?.vigencia_horas || 168,
          ultimo_estado: 'pendiente',
          fallos_consecutivos: 0,
        },
      });
      creadas += 1;
    }
    if (creadas || activadas) strapi.log.info(`[datos-externos] Se agregaron ${creadas} fuentes; ${activadas} perfiles sincronizables se activaron o actualizaron.`);
  } catch (error) {
    strapi.log.warn(`[datos-externos] No se pudo completar el catálogo de fuentes: ${(error as Error).message}`);
  }
}
