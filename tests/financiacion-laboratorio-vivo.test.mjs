/**
 * Financiación del laboratorio vivo — Fase 1 manual.
 *
 * Contrato:
 * 1. Sin costo documentado no hay botón de apadrinar (candado).
 * 2. La barra solo avanza con aportes verificados.
 * 3. El contacto ofrece los 4 mecanismos + habeas data (Ley 1581).
 * 4. /api/contacto exige allowlist de tipo y consentimiento explícito.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { costoDocumentado, aportesVerificados, ENLACE_APOYO_FICHA } from '../src/lib/granja-experimentos.ts';
import { COSTOS_DOCUMENTADOS, obtenerCostoDocumentado } from '../src/lib/costos-laboratorio.ts';
import { validarSlug, validarMonto, resolverAportesVerificados, recursoAporte, APORTE_PREFIJO } from '../src/lib/aportes.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');
const existe = (p) => existsSync(join(RAIZ, p));

describe('candados de apadrinamiento', () => {
  it('sin costo no hay botón: costoDocumentado es null', () => {
    assert.equal(costoDocumentado({}), null);
    assert.equal(costoDocumentado({ costo_operativo_mensual: 0, meta_apadrinamiento: 0 }), null);
  });

  it('con costo mensual o meta puntual hay cifra', () => {
    assert.equal(costoDocumentado({ costo_operativo_mensual: 850000, meta_apadrinamiento: null }), 850000);
    assert.equal(costoDocumentado({ costo_operativo_mensual: null, meta_apadrinamiento: 1200000 }), 1200000);
  });

  it('la barra solo cuenta aportes verificados positivos', () => {
    assert.equal(aportesVerificados({}), 0);
    assert.equal(aportesVerificados({ aportes_verificados: -5 }), 0);
    assert.equal(aportesVerificados({ aportes_verificados: 150000 }), 150000);
  });

  it('el aporte viaja como ítem del carro con prefijo propio', () => {
    assert.equal(recursoAporte('meliponario-iwage'), 'aporte-meliponario-iwage');
    assert.ok(recursoAporte('x').startsWith(APORTE_PREFIJO));
    assert.equal(ENLACE_APOYO_FICHA, '#apoyo-experimento');
  });

  it('la ficha agrega el aporte al carro y abre el drawer', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('data-agregar'), 'falta el botón de agregar al carro');
    assert.ok(bloque.includes("tipo: 'aporte'"), 'el ítem no va marcado como aporte');
    assert.ok(bloque.includes('iwage:open-cart'), 'no se abre el drawer tras agregar');
    assert.ok(bloque.includes("origen: 'iwage_granja'"), 'falta el origen granja');
  });

  it('el carro unificado manda precio y nombre en líneas de aporte', () => {
    const cart = lee('src/components/cart/UnifiedCart.tsx');
    assert.ok(cart.includes("i.tipo === 'aporte'"), 'el checkout no distingue aportes');
    assert.ok(cart.includes('precio: i.precio'), 'el monto elegido no viaja a reservas');
  });

  it('el bloque pide monto y muestra el periodo de necesidad', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('data-monto'), 'falta el campo de monto');
    assert.ok(bloque.includes('data-agregar'), 'falta el botón de agregar al carro');
    assert.ok(bloque.includes('Se necesita durante'), 'falta la tarjeta de periodo');
    assert.ok(bloque.includes('periodo_apoyo'), 'el periodo no sale de Strapi ni del mapa');
  });

  it('el meliponario cuesta 380 mil al mes, con incluidos y excluidos', () => {
    const doc = obtenerCostoDocumentado('meliponario-iwage');
    assert.ok(doc, 'falta el costo documentado del meliponario');
    assert.equal(doc.costo_operativo_mensual, 380000);
    assert.ok(doc.periodo_apoyo && doc.periodo_apoyo.length > 0, 'falta el periodo de necesidad');
    assert.equal(COSTOS_DOCUMENTADOS['meliponario-iwage'].costo_operativo_mensual, 380000);
    for (const parte of ['insumos', 'personal de apoyo', 'transporte', 'logística']) {
      assert.ok(doc.desglose_costo.toLowerCase().includes(parte), `el desglose no menciona ${parte}`);
    }
    assert.ok(/no incluye/i.test(doc.desglose_costo), 'el desglose no aclara lo excluido');
    for (const parte of ['proyectos', 'talleres', 'actividades']) {
      assert.ok(doc.desglose_costo.toLowerCase().includes(parte), `lo excluido no menciona ${parte}`);
    }
  });

  it('sin cifra documentada no hay costo: el candado sigue en pie', () => {
    assert.equal(obtenerCostoDocumentado('experimento-inexistente'), null);
    assert.equal(obtenerCostoDocumentado(null), null);
  });

  it('el apoyo no exige validado: lo dice según el estado', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('cuando más se necesita'), 'falta el mensaje para experimentos en curso');
    assert.ok(bloque.includes('sostiene un servicio probado'), 'falta el mensaje para validados');
  });

  it('el bloque usa la cifra documentada como respaldo del dato de Strapi', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('obtenerCostoDocumentado'), 'el bloque no lee costos-laboratorio');
    assert.ok(bloque.includes('costoDocumentado(experimento) ??'), 'el dato de Strapi debe mandar primero');
  });

  it('el índice ofrece la guía de apoyo con reglas y mecanismos', () => {
    const idx = lee('src/pages/granja/experimentos/index.astro');
    const opciones = lee('src/components/granja/ModalFormasApoyo.astro');
    assert.ok(idx.includes('<details') && idx.includes('Cómo apoyar'));
    assert.ok(idx.includes('/granja/bitacora/reglamento-laboratorio-vivo'));
    for (const m of ["id: 'apadrinar'", 'Proponer una práctica', 'Investigar o colaborar técnicamente', 'Sumarte a una minga', 'Ofrecer recursos, financiación o inversión']) assert.ok(opciones.includes(m));
  });

  it('la ficha cierra con una sola puerta de colaboración y conserva condiciones', () => {
    const ficha = lee('src/pages/granja/experimentos/[slug].astro');
    assert.ok(ficha.includes('<ModalFormasApoyo'), 'la ficha no usa el modal común de colaboración');
    assert.ok(!ficha.includes('Conoce, analiza, apoya'), 'la ficha conserva un cierre repetido');
    assert.ok(ficha.includes('hayCostoApadrinable'), 'falta el candado de costo en el cierre');
    assert.ok(ficha.includes('/granja/bitacora/reglamento-laboratorio-vivo'), 'el cierre no enlaza el reglamento');
  });

  it('la ficha monta el bloque de apoyo', () => {
    const ficha = lee('src/pages/granja/experimentos/[slug].astro');
    assert.ok(ficha.includes('ApoyoExperimento'), 'la ficha no monta ApoyoExperimento');
  });

  it('el bloque esconde botón y barra sin costo', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('costo !== null'), 'el botón debe depender del costo');
    assert.ok(bloque.includes('Agregar aporte al carro'), 'falta el CTA al carro');
    assert.ok(bloque.includes('role="progressbar"'), 'falta la barra de aportes verificados');
    assert.ok(bloque.includes('financia la pregunta abierta'), 'falta el principio de pregunta abierta');
  });
});

describe('formulario de interés por mecanismo', () => {
  it('ofrece los 4 mecanismos del plan', () => {
    const form = lee('src/pages/granja/contacto/index.astro');
    for (const v of ['value="apadrinar"', 'value="practicas"', 'value="investigacion"', 'value="voluntariado"']) {
      assert.ok(form.includes(v), `falta la opción ${v}`);
    }
  });

  it('la consulta de apadrinamiento permite indicar monto y pide consentimiento', () => {
    const form = lee('src/pages/granja/contacto/index.astro');
    assert.ok(form.includes('id="monto"'), 'falta el monto opcional de interés');
    assert.ok(form.includes('name="experimento"'), 'falta el campo de experimento');
    assert.ok(form.includes('acepta_datos'), 'falta la casilla de consentimiento');
    assert.ok(form.includes('/legal/tratamiento-de-datos'), 'falta el enlace a la política');
    assert.ok(form.includes('Ley 1581'), 'falta la mención a la Ley 1581');
  });

  it('los 8 formularios que usan /api/contacto piden consentimiento', () => {
    const formularios = [
      'src/pages/granja/contacto/index.astro',
      'src/pages/cafe/contacto.astro',
      'src/pages/meliponas/contacto/index.astro',
      'src/pages/tierras/contacto.astro',
      'src/pages/tierras/vender.astro',
      'src/pages/hospeda/contacto.astro',
      'src/pages/naturaleza/contacto.astro',
      'src/pages/naturaleza/se-anfitrion.astro',
    ];
    for (const f of formularios) {
      const fuente = lee(f);
      assert.ok(fuente.includes('name="acepta_datos"'), `${f} no pide consentimiento`);
      assert.ok(fuente.includes('/legal/tratamiento-de-datos'), `${f} no enlaza la política`);
    }
  });

  it('el aporte valida slug y monto con las mismas cotas en ambos lados', () => {
    assert.ok(validarSlug('meliponario-iwage'));
    assert.ok(!validarSlug('../otro'));
    assert.ok(!validarSlug(''));
    assert.equal(validarMonto(150000), 150000);
    assert.equal(validarMonto('150000'), 150000);
    assert.equal(validarMonto(999), null);
    assert.equal(validarMonto(-5), null);
    assert.equal(validarMonto('abc'), null);
  });

  it('la barra prefiere la suma verificada y nunca suma doble', () => {
    const exp = { aportes_verificados: 50000 };
    assert.equal(resolverAportesVerificados(exp, { total_verificado: 120000, aportes: 2 }), 120000);
    assert.equal(resolverAportesVerificados(exp, null), 50000);
    assert.equal(resolverAportesVerificados({}, null), 0);
  });

  it('no queda flujo separado de aporte (vive en el carro)', () => {
    for (const f of ['src/pages/granja/apadrinar.astro', 'src/pages/granja/apadrinar/gracias.astro', 'src/pages/api/aporte.ts']) {
      assert.ok(!existe(f), `${f} debió retirarse con el pivote al carro`);
    }
  });

  it('el cliente habla el contrato del parche (orden APO, suma de aprobados)', () => {
    const lib = lee('src/lib/aportes.ts');
    assert.ok(lib.includes('/api/aportes'), 'falta el endpoint de creación');
    assert.ok(lib.includes('/api/aportes/suma'), 'falta el endpoint de suma');
    assert.ok(lib.includes('Nunca se suman'), 'falta la regla anti-doble-conteo');
  });

  it('el endpoint exige allowlist y consentimiento, y acota monto y slug', () => {
    const api = lee('src/pages/api/contacto.ts');
    assert.ok(api.includes('TIPOS_VALIDOS'), 'falta la allowlist de tipos');
    assert.ok(api.includes("'apadrinar'"), 'la allowlist no incluye apadrinar');
    assert.ok(api.includes('acepta_datos'), 'el endpoint no lee el consentimiento');
    assert.ok(api.includes('Debes autorizar el tratamiento'), 'falta el 400 sin consentimiento');
    assert.ok(api.includes('1_000_000_000'), 'el monto no está acotado');
    assert.ok(api.includes('a-z0-9'), 'el slug de experimento no se valida');
  });
});

describe('visibilidad del apoyo (banners y marca)', () => {
  it('BannerApoyo ofrece completa, compacta y ficha con cifras reales', () => {
    const c = lee('src/components/granja/BannerApoyo.astro');
    assert.ok(c.includes("variante === 'completa'"), 'falta la variante completa');
    assert.ok(c.includes("variante === 'compacta'"), 'falta la variante compacta');
    assert.ok(c.includes("variante === 'ficha'"), 'falta la variante de ficha');
    assert.ok(c.includes('/granja/experimentos'), 'el banner no lleva a los experimentos');
    assert.ok(c.includes('#apoyo-experimento'), 'la ficha no enlaza al bloque de aporte');
    assert.ok(c.includes('toLocaleString'), 'el costo no se formatea en COP');
  });

  it('el inicio del hub declara el resumen antes de usarlo (500 si no)', () => {
    const hub = lee('src/pages/index.astro');
    const declara = hub.indexOf('const resumen =');
    assert.ok(declara > 0, 'el hub no declara el resumen');
    for (const uso of ['resumen.recientes', 'conteoDe(resumen']) {
      const posicion = hub.indexOf(uso);
      assert.ok(posicion === -1 || posicion > declara, `uso de ${uso} antes de declarar el resumen`);
    }
  });

  it('el home de granja cierra con puerta de apoyo y el inicio del hub conserva el banner', () => {
    const home = lee('src/pages/granja/index.astro');
    // Rediseño de las tres puertas: la home ya no monta BannerApoyo; el apoyo
    // es una puerta del cierre que lleva a los experimentos.
    assert.ok(!home.includes('<BannerApoyo'), 'el home de granja sigue montando el banner');
    assert.ok(home.includes('Apoyar el laboratorio'), 'falta la puerta de apoyo en el cierre del home');
    assert.ok(home.includes('href="/granja/experimentos"'), 'la puerta de apoyo no lleva a los experimentos');
    assert.ok(!home.includes('<BannerTaller'), 'el banner del taller sigue separado sobre el hero');
    assert.ok(lee('src/pages/index.astro').includes('<BannerApoyo variante="compacta" />'), 'falta el banner en el inicio del hub');
  });

  it('la franja combinada distingue taller y apoyo, y el taller expira solo', () => {
    const c = lee('src/components/granja/BannerApoyo.astro');
    assert.ok(c.includes("variante === 'combinada'"), 'falta la variante combinada');
    assert.ok(c.includes('Reservar cupo'), 'falta la mitad del taller');
    assert.ok(c.includes('Ver experimentos'), 'falta la mitad del apoyo');
    assert.ok(c.includes('divide-white/30') || c.includes('divide-'), 'las mitades no se distinguen');
    assert.ok(c.includes('tallerVigente()'), 'el taller no se condiciona a vigencia');
    assert.ok(c.includes('data-banner-taller'), 'falta la segunda red de expiración en cliente');
  });

  it('la ficha conserva el apoyo al inicio y reúne las invitaciones en un único cierre', () => {
    const ficha = lee('src/pages/granja/experimentos/[slug].astro');
    const cierre = ficha.slice(ficha.lastIndexOf('<section class="py-12">'));
    assert.ok(ficha.indexOf('<ModalFormasApoyo') < ficha.indexOf('<FichaExperimentoContenido'), 'el modal de colaboración no aparece al inicio');
    assert.ok(ficha.indexOf('<ApoyoExperimento') < ficha.indexOf('<FichaExperimentoContenido'), 'el aporte documentado no aparece al inicio');
    assert.ok(ficha.includes('hayCostoApadrinable'), 'el apoyo no está tras el candado');
    assert.ok(ficha.includes('<BannerApoyo variante="ficha"'), 'falta el resumen de apoyo en la cabecera');
    assert.ok(cierre.includes('Conoce, analiza y participa'), 'falta el cierre unificado');
    assert.ok(!cierre.includes('<ModalFormasApoyo'), 'el modal de colaboración se duplicó al final');
    assert.ok(cierre.includes('EcosistemaInvita') && cierre.includes('compacto'), 'faltan los enlaces relacionados dentro del cierre unificado');
  });

  it('el listado marca Apoyo abierto con el mismo candado de la ficha', () => {
    const lista = lee('src/pages/granja/experimentos/index.astro');
    assert.ok(lista.includes('Apoyo abierto'), 'falta la marca en el listado');
    assert.ok(lista.includes('costoDocumentado(exp) !== null || obtenerCostoDocumentado(exp.slug) !== null'), 'la marca no usa el candado completo');
  });

  it('la guía de apoyo describe el flujo del carro', () => {
    const lista = lee('src/pages/granja/experimentos/index.astro');
    assert.ok(lista.includes('agregas tu aporte al carro'));
    assert.ok(!lista.includes('Escribes con el monto'));
  });

  it('el monto ofrece predefinidos + abierto, sin fatiga de decisión', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('data-preset'), 'faltan los montos predefinidos');
    assert.ok(bloque.includes('Otro monto'), 'falta la opción de monto abierto');
    assert.ok(bloque.includes('data-monto'), 'falta el campo de monto abierto');
    assert.ok(bloque.includes('aria-pressed'), 'los chips no marcan selección');
    assert.ok(bloque.includes('overflow-x-auto'), 'los montos no van en una sola fila');
    assert.ok(!bloque.includes('flex flex-wrap gap-2 mb-3'), 'los montos aún se parten en varias filas');
    assert.ok(bloque.includes('validarMonto(campo.value)'), 'el mínimo de $1.000 no se valida');
  });

  it('la interfaz deja claro que el aporte es desinteresado + Código Amigo', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('voluntario y desinteresado'), 'la ficha no declara el aporte desinteresado');
    assert.ok(bloque.toLowerCase().includes('no lo ofrece como donación certificada'), 'la ficha no niega la donación');
    assert.ok(bloque.includes('Código Amigo'), 'la ficha no explica el Código Amigo');
    assert.ok(bloque.includes('no es un precio'), 'la ficha no blinda la cortesía');
    assert.ok(bloque.includes('puede asociar un Código Amigo'), 'la ficha promete el código sin garantizar la integración operativa');
    const lista = lee('src/pages/granja/experimentos/index.astro');
    assert.ok(lista.includes('Código Amigo'), 'la guía no menciona el reconocimiento');
    const cart = lee('src/components/cart/UnifiedCart.tsx');
    assert.ok(!/donante/i.test(cart), 'el carro aún habla de donantes');
  });
});
