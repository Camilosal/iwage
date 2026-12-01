export interface GuiaCultivo {
  nombreCientifico: string;
  resumen: string;
  biologiaFloral: string;
  lecturaDelServicio: string;
  recomendaciones: string[];
  indicadores: string[];
  limiteDeLaEvidencia: string;
  fuente: { nombre: string; url: string };
  proyectoRelacionado?: { slug: string; nombre: string };
}

/**
 * Guías técnicas de las seis fichas públicas de polinización.
 * Cada una distingue la biología documentada del cultivo de los resultados
 * registrados por Iwagé; los resultados de otros polinizadores no se atribuyen
 * automáticamente a las meliponas.
 */
export const guiasCultivo: Readonly<Record<string, GuiaCultivo>> = {
  cafe: {
    nombreCientifico: 'Coffea arabica',
    resumen: 'En café, la floración llega en pulsos y las flores duran pocos días. El caso de Caturra de Finca La Esperanza permite mostrar cómo se relacionan floración, árboles de sombra y colonias en un lote concreto.',
    biologiaFloral: 'El café arábigo puede autopolinizarse. Eso no vuelve irrelevantes a los visitantes: el libro de Cenicafé sobre insectos visitantes florales resume estudios colombianos donde los insectos contribuyeron al cuajamiento, la producción de café cereza y el peso de las almendras. Esos resultados describen visitantes florales en general; no miden por separado el efecto de las colonias de Iwagé ni de Tetragonisca angustula.',
    lecturaDelServicio: 'La pregunta práctica es si las colonias coinciden con la floración y aportan visitas al lote sin quedar expuestas a un manejo que las perjudique. En Finca La Esperanza, Coello, el registro de referencia corresponde a café Caturra, ocho colonias en los bordes y sombra de guamo y carbonero.',
    recomendaciones: [
      'Comparte variedad, mapa o extensión del lote y las fechas de las floraciones principales; en café no hay una sola fecha anual que represente todos los predios.',
      'Señala los árboles de sombra y las franjas con guamo, carbonero u otras plantas que florecen junto al cafetal.',
      'Describe aplicaciones fitosanitarias, fechas, productos y horarios para planear el trabajo con las colonias.',
      'Durante el seguimiento, registra flores abiertas, visitas por franja horaria y frutos formados en ramas comparables.',
    ],
    indicadores: ['Visitas a flores durante la antesis', 'Cuajamiento por rama o bloque', 'Retención de frutos y cosecha por lote'],
    limiteDeLaEvidencia: 'La literatura colombiana respalda la importancia de los insectos visitantes en café; no permite prometer que una especie de melipona produzca el mismo efecto en cualquier variedad o finca.',
    fuente: { nombre: 'Los insectos visitantes florales del cultivo de café · Cenicafé', url: 'https://www.cenicafe.org/es/publications/LIBRO_VisitantesFlorales.pdf' },
    proyectoRelacionado: { slug: 'finca-la-esperanza', nombre: 'Finca La Esperanza · café Caturra' },
  },
  aguacate: {
    nombreCientifico: 'Persea americana',
    resumen: 'En Hass, el horario de apertura de las flores y la combinación de variedades del huerto cambian la oportunidad de transferir polen. El caso de Finca El Carmen parte de doce colonias registradas en un sistema con aguacate y vegetación de borde.',
    biologiaFloral: 'Las flores del aguacate pasan por fases funcionales femenina y masculina. En los tipos florales A y B esas fases se distribuyen de manera distinta; la temperatura puede alterar su coincidencia. AGROSAVIA documenta abejas y otros insectos visitantes de Hass en Colombia, junto con la importancia de la flora que rodea el cultivo.',
    lecturaDelServicio: 'En Finca El Carmen, vereda El Carmen, Ibagué, el registro enlaza aguacate Hass con doce colonias en bordes y áreas con vegetación. Para llevar el servicio a otro huerto hay que revisar primero sus variedades, floración efectiva y manejo; el número de cajas del caso no funciona como una dosis universal.',
    recomendaciones: [
      'Entrega el plano de siembra con variedad y ubicación de cada bloque; indicar solo «Hass» no describe por completo la composición del huerto.',
      'Observa y registra las fases florales por bloque y hora, además de las variedades polinizantes presentes.',
      'Identifica las franjas de bosque, guamo y otras plantas en flor que pueden sostener visitantes fuera del pico del aguacate.',
      'Acuerda cómo se medirán visitas, cuajado inicial y retención de frutos, y cómo se coordinarán las aplicaciones del cultivo.',
    ],
    indicadores: ['Traslape de fases florales y variedades', 'Visitantes por bloque y franja horaria', 'Cuajado inicial y retención de fruto'],
    limiteDeLaEvidencia: 'La investigación colombiana describe la diversidad de visitantes de aguacate; no demuestra que todas las meliponas polinicen Hass con la misma eficiencia ni sustituye el diagnóstico del huerto.',
    fuente: { nombre: 'Insectos polinizadores del aguacate Hass en Colombia · AGROSAVIA', url: 'https://editorial.agrosavia.co/index.php/publicaciones/catalog/book/57' },
    proyectoRelacionado: { slug: 'finca-el-carmen', nombre: 'Finca El Carmen · aguacate Hass' },
  },
  mora: {
    nombreCientifico: 'Rubus glaucus',
    resumen: 'La mora de Castilla forma un fruto compuesto: cada drupéola depende de una parte de la flor. Por eso el seguimiento observa tanto cuántos frutos se forman como su uniformidad.',
    biologiaFloral: 'La guía técnica de AGROSAVIA para mora de Castilla describe su polinización por insectos y advierte que una fecundación incompleta puede dejar botones sin cuajar o frutos de calidad desigual. La investigación colombiana citada en esa guía estudia abejas melíferas; sus resultados no se pueden atribuir sin más a Tetragonisca angustula u otra melipona.',
    lecturaDelServicio: 'La consulta de mora se centra en variedad, estado de la flor, acceso de insectos y manejo del cultivo. Iwagé revisa si las colonias disponibles y el entorno pueden complementar a los visitantes presentes, y propone un seguimiento de flores marcadas y frutos por racimo. La cifra de referencia que acompaña esta ficha es +18% de frutos, asociada al registro «Vereda El Carmen, 2023».',
    recomendaciones: [
      'Indica variedad, edad de las plantas, extensión del lote y calendario de poda y cosecha.',
      'Marca racimos que estén en una etapa floral similar y registra visitantes durante la apertura de las flores.',
      'Cuenta frutos por racimo y revisa uniformidad, deformaciones y proporción de frutos comerciales.',
      'Registra lluvias, aplicaciones y labores que coincidan con la floración para interpretar los cambios.',
    ],
    indicadores: ['Visitantes florales por racimo', 'Cuajamiento y drupéolas desarrolladas', 'Forma, peso y proporción comercial del fruto'],
    limiteDeLaEvidencia: 'La referencia colombiana disponible para este cultivo estudia insectos y abejas melíferas. La respuesta de una melipona se debe medir en el predio y no se deduce de ese resultado.',
    fuente: { nombre: 'La polinización y el cultivo de mora de Castilla · AGROSAVIA / Biblioteca Agropecuaria de Colombia', url: 'https://biblioteca.sena.edu.co/images/PDF/Agrosavia_202104_36632.pdf' },
  },
  citricos: {
    nombreCientifico: 'Citrus spp.',
    resumen: '«Cítricos» reúne especies y cultivares con respuestas distintas: en unos importa la compatibilidad con otra variedad y en otros se busca conservar frutos sin semillas.',
    biologiaFloral: 'La necesidad de polinización cruzada cambia entre especies y cultivares de cítricos. Algunas variedades son autofértiles o producen fruto sin fecundación; otras requieren polen compatible. La polinización cruzada también puede aumentar semillas, un rasgo no deseado en ciertos mercados.',
    lecturaDelServicio: 'La ficha de consulta no parte de una dosis de colonias: primero identifica si se trata de mandarina, naranja, limón u otro cítrico, el cultivar, sus vecinos y el objetivo comercial. Con esa información se decide si conviene favorecer el intercambio de polen, proteger una condición de baja semilla o limitar una intervención.',
    recomendaciones: [
      'Especifica especie y cultivar; «cítricos» o Citrus sp. no basta para decidir una intervención.',
      'Comparte la distribución de variedades del huerto y la distancia entre bloques compatibles.',
      'Aclara si el mercado prioriza cuajado, calibre, ausencia de semillas o una combinación de estos criterios.',
      'Registra floración, visitas, cuajado y número de semillas por fruto en una muestra representativa.',
    ],
    indicadores: ['Compatibilidad entre cultivares', 'Cuajado y calibre por variedad', 'Semillas por fruto según el objetivo comercial'],
    limiteDeLaEvidencia: 'No existe una recomendación universal para todos los cítricos. Una intervención que mejora el cuajado de un cultivar puede aumentar semillas en otro.',
    fuente: { nombre: 'Australian Mandarin Production Manual · NSW Department of Primary Industries', url: 'https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0004/820624/Australian-mandarin-production-manual.pdf' },
  },
  tomate: {
    nombreCientifico: 'Solanum lycopersicum',
    resumen: 'En tomate, la salida del polen depende de la vibración de las anteras. Bajo cubierta hay que revisar ventilación, humedad, manejo y método de polinización antes de proponer colonias.',
    biologiaFloral: 'El tomate puede autopolinizarse, pero sus anteras liberan el polen cuando vibran. Un ensayo colombiano bajo invernadero evaluó el abejorro nativo Bombus atratus. Ese antecedente demuestra un método con Bombus; no demuestra que una especie de melipona, incluida Tetragonisca angustula, produzca el mismo efecto.',
    lecturaDelServicio: 'La consulta de tomate revisa el tipo de cubierta, la variedad, las condiciones de temperatura y humedad, la vibración que ya se usa y las visitas observadas. Con esos datos se determina si hay una función concreta para las meliponas disponibles o si el predio necesita otro método de polinización. No se recomienda instalar una colonia solo porque el cultivo esté floreciendo.',
    recomendaciones: [
      'Indica variedad, área, altura y tipo de cubierta, ventilación y calendario de floración.',
      'Describe si se usa vibración manual o mecánica, abejorros u otro método y con qué frecuencia.',
      'Registra temperatura, humedad, apertura floral, polen liberado y cuajado por racimo.',
      'Revisa las aplicaciones fitosanitarias y las condiciones de acceso y salida de las colonias en el invernadero.',
    ],
    indicadores: ['Liberación de polen y visitas efectivas', 'Cuajado por racimo', 'Peso y calidad de fruto frente al método actual'],
    limiteDeLaEvidencia: 'El estudio colombiano disponible ensayó Bombus atratus, no meliponas. La compatibilidad de la especie es el punto técnico principal de esta consulta.',
    fuente: { nombre: 'Integración de tecnologías de polinización para tomate bajo invernadero · MinCiencias', url: 'https://repositorio.minciencias.gov.co/entities/publication/80cfec5e-4750-4bd4-ae76-8be7b277c9f8' },
  },
  fresa: {
    nombreCientifico: 'Fragaria × ananassa',
    resumen: 'La fresa tiene muchos pistilos en una misma flor. La distribución de aquenios fecundados se relaciona con la forma del fruto, pero la variedad, el ambiente y el método de polinización cambian el resultado.',
    biologiaFloral: 'Cada pequeño aquenio visible en la superficie de la fresa corresponde a un ovario fecundado. Estudios de exclusión y visita de insectos han encontrado diferencias de forma y calidad bajo condiciones específicas; otros ensayos muestran que el efecto depende del cultivar y del ambiente. Esos trabajos no equivalen a una medición de meliponas de Iwagé.',
    lecturaDelServicio: 'La consulta de fresa distingue cultivo a cielo abierto y bajo cubierta, variedad, densidad, circulación de aire y acceso de insectos. Iwagé define el seguimiento por camas y flores marcadas, y compara uniformidad, peso y proporción comercial con el método que ya utiliza la finca.',
    recomendaciones: [
      'Indica variedad, número de camas, tipo de cubierta y continuidad de la floración.',
      'Describe los métodos actuales de polinización y si las flores reciben visitas durante todo el día.',
      'Marca flores por etapa y registra cuajado, deformaciones, peso y calibre en la cosecha.',
      'Anota temperatura, humedad, riego y aplicaciones durante la floración para interpretar el seguimiento.',
    ],
    indicadores: ['Visitas y aquenios desarrollados', 'Frutos deformes frente a frutos uniformes', 'Peso, calibre y proporción comercial'],
    limiteDeLaEvidencia: 'Los estudios publicados se realizaron con variedades y polinizadores determinados. La respuesta de las meliponas debe comprobarse para la variedad y el sistema de producción de cada predio.',
    fuente: { nombre: 'Bee pollination improves crop quality, shelf life and commercial value · estudio abierto en PMC', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3866401/' },
  },
};
