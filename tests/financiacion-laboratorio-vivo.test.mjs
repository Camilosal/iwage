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
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { costoDocumentado, aportesVerificados, enlaceApadrinar } from '../src/lib/granja-experimentos.ts';
import { COSTOS_DOCUMENTADOS, obtenerCostoDocumentado } from '../src/lib/costos-laboratorio.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lee = (p) => readFileSync(join(RAIZ, p), 'utf8');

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

  it('el enlace manual lleva tipo + experimento y monto opcional', () => {
    assert.equal(enlaceApadrinar('meliponario-iwage'), '/granja/contacto?tipo=apadrinar&experimento=meliponario-iwage');
    assert.ok(enlaceApadrinar('meliponario-iwage', 150000).includes('monto=150000'));
  });

  it('el meliponario cuesta 380 mil al mes, con incluidos y excluidos', () => {
    const doc = obtenerCostoDocumentado('meliponario-iwage');
    assert.ok(doc, 'falta el costo documentado del meliponario');
    assert.equal(doc.costo_operativo_mensual, 380000);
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

  it('el bloque usa la cifra documentada como respaldo del dato de Strapi', () => {
    const bloque = lee('src/components/granja/ApoyoExperimento.astro');
    assert.ok(bloque.includes('obtenerCostoDocumentado'), 'el bloque no lee costos-laboratorio');
    assert.ok(bloque.includes('costoDocumentado(experimento) ??'), 'el dato de Strapi debe mandar primero');
  });

  it('el índice ofrece la guía de apoyo con su modal y reglas', () => {
    const idx = lee('src/pages/granja/experimentos/index.astro');
    assert.ok(idx.includes('data-modal-open="modal-apoyo"'), 'falta la tercera tarjeta');
    assert.ok(idx.includes('id="modal-apoyo"'), 'falta el modal de apoyo');
    assert.ok(idx.includes('/granja/bitacora/reglamento-laboratorio-vivo'), 'el modal no enlaza el reglamento');
    assert.ok(idx.includes('/granja/contacto?tipo=apadrinar'), 'el modal no enlaza el contacto');
    for (const m of ['Apadrina', 'Practica', 'Investiga', 'Minga']) {
      assert.ok(idx.includes(m), `el modal no menciona ${m}`);
    }
  });

  it('la ficha cierra con conocer, analizar y apoyar con candado', () => {
    const ficha = lee('src/pages/granja/experimentos/[slug].astro');
    assert.ok(ficha.includes('Conoce, analiza, apoya'), 'la ficha no usa el cierre común');
    assert.ok(ficha.includes('enlaceApadrinar(exp.slug)'), 'el apoyo no viaja con el slug del experimento');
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
    assert.ok(bloque.includes('Quiero apadrinar'), 'falta el CTA manual');
    assert.ok(bloque.includes('role="progressbar"'), 'falta la barra de aportes verificados');
    assert.ok(bloque.includes('Financias la pregunta'), 'falta el principio de pregunta abierta');
  });
});

describe('formulario de interés por mecanismo', () => {
  it('ofrece los 4 mecanismos del plan', () => {
    const form = lee('src/pages/granja/contacto/index.astro');
    for (const v of ['value="apadrinar"', 'value="practicas"', 'value="investigacion"', 'value="voluntariado"']) {
      assert.ok(form.includes(v), `falta la opción ${v}`);
    }
  });

  it('pide monto solo para apadrinar y consentimiento de habeas data', () => {
    const form = lee('src/pages/granja/contacto/index.astro');
    assert.ok(form.includes('id="campo-monto"'), 'falta el campo de monto');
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
      'src/pages/gestion/contacto.astro',
      'src/pages/naturaleza/contacto.astro',
      'src/pages/naturaleza/se-anfitrion.astro',
    ];
    for (const f of formularios) {
      const fuente = lee(f);
      assert.ok(fuente.includes('name="acepta_datos"'), `${f} no pide consentimiento`);
      assert.ok(fuente.includes('/legal/tratamiento-de-datos'), `${f} no enlaza la política`);
    }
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
