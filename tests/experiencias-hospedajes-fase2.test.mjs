import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('../strapi/node_modules/typescript');

function loadTs(relPath) {
  const src = fs.readFileSync(new URL(relPath, import.meta.url), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  runInNewContext(js, { exports: mod.exports, module: mod, require, Date, console });
  return mod.exports;
}

const { evaluarCompuertaAlojamiento } = loadTs('../strapi/src/utils/alojamientos-compuerta.ts');
const { evaluarCompuertaExperiencia } = loadTs('../strapi/src/utils/experiencias-compuerta.ts');

test('compuerta Hospeda: RNT opcional (pendiente / no_aplica / vacío) no bloquea publicación si lo demás es válido', () => {
  const now = new Date('2026-11-19T12:00:00.000Z');
  const baseProp = {
    imagen_principal: { id: 12, url: '/uploads/portada.webp' },
    ubicacion_municipio: 'Ibagué',
    capacidad_huespedes: 4,
    rnt_estado: 'pendiente',
    estado_revision: 'aprobado',
    verificada_por: 'Ana Validadora',
    aliado_reservas_document_id: 'aliado-xyz',
  };
  const aptitudes = [{ estado_verificacion: 'verificada', aptitud: 2, verificada_en: '2026-11-10T00:00:00.000Z' }];
  const senales = [{ estado: 'certificada', evidencia_url: 'https://iwage.co/uploads/med.jpg', medida_en: '2026-11-10T00:00:00.000Z' }];

  const resPendiente = evaluarCompuertaAlojamiento({ property: baseProp, aptitudes, senales, now });
  assert.equal(resPendiente.publicable, true);

  const resNoAplica = evaluarCompuertaAlojamiento({ property: { ...baseProp, rnt_estado: 'no_aplica' }, aptitudes, senales, now });
  assert.equal(resNoAplica.publicable, true);

  // RNT vigente vencido o sin número sí bloquea coherencia
  const resVigenteVencido = evaluarCompuertaAlojamiento({
    property: { ...baseProp, rnt_estado: 'vigente', rnt_numero: '12345', rnt_vigente_hasta: '2025-01-01' },
    aptitudes,
    senales,
    now,
  });
  assert.equal(resVigenteVencido.publicable, false);
  assert.match(resVigenteVencido.errores.join(' '), /RNT/);

  // Moderación simple: aliado no puede auto-aprobarse
  const resAuto = evaluarCompuertaAlojamiento({
    property: { ...baseProp, verificada_por: 'aliado-xyz' },
    aptitudes,
    senales,
    now,
  });
  assert.equal(resAuto.publicable, false);
});

test('compuerta Experiencias: schema default publicado=false y moderación simple exige validador distinto al aliado', () => {
  const schema = JSON.parse(
    fs.readFileSync(new URL('../strapi/src/api/experiencia/content-types/experiencia/schema.json', import.meta.url), 'utf8'),
  );
  assert.equal(schema.attributes.publicado.default, false);
  assert.equal(schema.attributes.verificada_por.private, true);

  const incomplete = evaluarCompuertaExperiencia({ titulo: 'Ruta', publicado: true, estado_revision: 'aprobado' });
  assert.equal(incomplete.publicable, false);
  assert.ok(incomplete.errores.length >= 4);

  const sameAliado = evaluarCompuertaExperiencia({
    titulo: 'Ruta',
    imagen_hero: { id: 5 },
    resumen: 'Caminata interpretativa en el bosque de niebla',
    duracion: '4 horas',
    cupo_maximo_desc: '8 personas',
    safety_content: { protocolo: 'Botiquín y radio VHF' },
    etiquetas_personalizadas: { aliado: 'Guía Pedro' },
    estado_revision: 'aprobado',
    verificada_por: 'Guía Pedro',
  });
  assert.equal(sameAliado.publicable, false);

  const valid = evaluarCompuertaExperiencia({
    titulo: 'Ruta',
    imagen_hero: { id: 5 },
    resumen: 'Caminata interpretativa en el bosque de niebla',
    duracion: '4 horas',
    cupo_maximo_desc: '8 personas',
    safety_content: { protocolo: 'Botiquín y radio VHF' },
    etiquetas_personalizadas: { aliado: 'Guía Pedro' },
    estado_revision: 'aprobado',
    verificada_por: 'Validadora Marta',
  });
  assert.equal(valid.publicable, true);
});
