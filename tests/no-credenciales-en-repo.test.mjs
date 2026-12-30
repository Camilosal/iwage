// Guarda anti-credenciales. El repo es público y la medición del 2026-09-27 encontró la contraseña
// de PostgreSQL publicada en 4 archivos trackeados, en cuatro formas distintas: valor de un campo
// en un login, dentro de una connection string de respaldo, en un comentario de documentación y
// detrás de `process.env.X ||`. Cada forma tiene su regla, más un digesto que detecta el valor
// aunque aparezca en un lugar que ningún patrón cubre.
//
// Se mide contra `git ls-files`, no contra el disco: lo que no está trackeado no está publicado.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname } from 'node:path';

const EXT = new Set(['.mjs', '.js', '.ts', '.py', '.sh', '.sql', '.json', '.yml', '.yaml', '.md']);
const YO = 'tests/no-credenciales-en-repo.test.mjs';

const patrones = [
  // `://usuario:PASS@host` — el grupo perezoso es porque la contraseña publicada lleva `@` adentro
  ['connection-string', /(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s/@]+:(\S{6,}?)@[^\s/]+/gi],
  // Campo de credencial con literal: forma JS, forma JSON (`"password": "…"`) y forma
  // `process.env.X || 'literal'`, que es exactamente cómo quedó publicada la contraseña del DB.
  // El intermedio prohíbe `=` y paréntesis para que una comparación (`apiKey === 'claude'`) o el
  // nombre de una cabecera (`headers.get('x-api-key')`) no cuenten como credencial.
  ['campo-credencial', /(?<![A-Za-z0-9_-])(?<campo>PGPASSWORD|(?:(?:DB|DATABASE|POSTGRES|MYSQL|REDIS|STRAPI|AWS|GCP|AZURE)_)*(?:PASSWORD|PASSWD|CONTRASENA|CLAVE)|CLIENT_SECRET|API_?KEY|ACCESS_KEY)(?![A-Za-z0-9_-])["']?\s*[:=]\s*[^;"'\n=()]{0,48}?["'](?<valor>[^"']{6,})["']/gi],
  ['bearer', /(?:Bearer|STRAPI_TOKEN|API_TOKEN)\s*[:=]?\s*["']?([A-Za-z0-9._-]{20,})["']?/g],
];

const CLAVES_FUNCIONALES = new Set([
  'contrastado', 'observacion', 'diferencia', 'no_aplica', 'pendiente',
  'intencion', 'senal', 'ficha_basica', 'rnt', 'moderacion_simple',
]);
// El prototipo congelado de Preparaciones usa `clave` con el sentido de «punto clave» en sus fichas
// de técnica (ver docs/fermentos-brotes/README.md). La copia publicada se renombró a `punto_clave`
// para pasar esta guarda; al prototipo no se le edita el contenido porque es evidencia de origen.
// La excepción cubre SOLO el campo `clave` bajo ESA ruta: las demás reglas —la de connection string,
// la de bearer y el digesto quemado— siguen aplicando sobre esos mismos archivos.
const RUTA_CLAVE_EDITORIAL = 'docs/fermentos-brotes/src/content/tecnicas/';
// Las claves de material de Preparaciones son identificadores, no secretos: el campo del content type
// `api::medio-preparacion` se llama `clave` y su valor es el prefijo de la entidad más el id
// versionado (`receta:yogur`, `paso:kefir#3`). Se excepciona por FORMATO y no valor por valor porque
// son 124 y porque el formato ya es la definición del contrato: dos familias, las únicas con hueco de
// imagen en la página. Un secreto real no empieza con uno de esos prefijos seguidos de `:`; si alguna
// vez pasa, se quita la excepción y se renombra el fixture.
const CLAVES_DERIVADAS = /^(?:receta|paso):[a-z0-9][a-z0-9#-]*$/;
// Valores que son literatura o fixture, no secreto.
const FALSOS = /^(password|contrasena|secreto|secret|changeme|cambiar|admin|postgres|root|iwage|strapi|example|dummy|test|null|undefined|true|false|x{6,})$/i;
const FIXTURE = /^(media-\w+-?\w*|iwg-\w+|[a-z]+-fixture-\d+|[a-z0-9-]+-for-test|REDACTADO\w*)$/i;
const REFERENCIA = /^(process\.env(?:\.[A-Z0-9_]+)*|os\.environ(?:\[[^\]]+\])?|env\([^)]*\)|[A-Z][A-Z0-9_]{5,}|[A-Za-z][A-Za-z0-9]*(?:Token|Secret|Key))$/;

// sha256 del valor publicado el 2026-09-27 (contraseña de PostgreSQL del servidor compartido).
// Está quemado: el digesto permite reconocerlo sin reproducirlo, y la guarda lo ve reaparecer en
// cualquier forma, en la ruta que sea.
const QUEMADOS = new Set([
  'baa1c561d6887c170275fb3f9ed13c4e013850bf33bddccc46b651de42e5eea6',
]);

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function credencialesEnLinea(linea, archivo = null) {
  const valores = [];
  for (const [nombre, re] of patrones) {
    for (const m of linea.matchAll(re)) {
      const v = m.groups?.valor ?? m[1];
      if (FALSOS.test(v) || FIXTURE.test(v) || REFERENCIA.test(v) || /[<>${}«*]/.test(v)) continue;
      const campo = m.groups?.campo ?? '';
      if (nombre === 'campo-credencial' && /^CLAVE$/i.test(campo) && CLAVES_FUNCIONALES.has(v)) continue;
      if (nombre === 'campo-credencial' && /^CLAVE$/i.test(campo) && CLAVES_DERIVADAS.test(v)) continue;
      if (nombre === 'campo-credencial' && /^CLAVE$/i.test(campo) && String(archivo).startsWith(RUTA_CLAVE_EDITORIAL)) continue;
      valores.push({ nombre, valor: v });
    }
  }
  return valores;
}

function ofensas() {
  const list = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const out = [];
  const candidatos = new Map();
  for (const f of list) {
    if (!EXT.has(extname(f)) || f === YO) continue;
    let txt;
    try { txt = readFileSync(f, 'utf8'); } catch { continue; }
    txt.split('\n').forEach((l, i) => {
      for (const { nombre, valor } of credencialesEnLinea(l, f)) {
        out.push(`${f}:${i + 1} [${nombre}] len=${valor.length}`);
      }
      // Candidatos al digesto: todo token de 8+ con un dígito o un símbolo, dentro o fuera de
      // comillas. Solo-comillas no alcanza: el valor publicado escrito suelto debe aparecer.
      for (const m of l.matchAll(/["'`]([^"'`\s]{8,})["'`]/g)) candidatos.set(m[1], `${f}:${i + 1}`);
      for (const m of l.matchAll(/[A-Za-z0-9@#%._+-]{8,}/g)) {
        if (/[0-9]/.test(m[0]) || /[^A-Za-z0-9]/.test(m[0])) candidatos.set(m[0], `${f}:${i + 1}`);
      }
    });
  }
  for (const [v, donde] of candidatos) {
    let decode = v;
    try { decode = decodeURIComponent(v); } catch { /* no es un percent-encoding */ }
    if (QUEMADOS.has(v) || QUEMADOS.has(sha256(v)) || QUEMADOS.has(sha256(decode))) {
      out.push(`${donde} [digesto-quemado] len=${v.length}`);
    }
  }
  return [...new Set(out)].sort();
}

test('el detector reconoce credenciales reales, incluida una CLAVE literal', () => {
  for (const linea of [
    "const CLAVE = 'supersecreto123';",
    "const CLAVE: 'sk_live_abc123456';",
    "password: 'supersecreto123'",
    "API_KEY = 'sk_live_abc123456'",
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
  ]) {
    assert.ok(credencialesEnLinea(linea).length > 0, `la aguja dejó pasar: ${linea}`);
  }
});

test('el detector no confunde las claves funcionales del wizard con secretos', () => {
  assert.equal(CLAVES_FUNCIONALES.size, 10);
  for (const clave of CLAVES_FUNCIONALES) {
    assert.deepEqual(credencialesEnLinea(`clave: '${clave}',`), [], `falso positivo: ${clave}`);
  }
});

test('las claves derivadas de Preparaciones no son secretos, pero un secreto disfrazado sí', () => {
  for (const v of ['receta:yogur', 'paso:kefir#3']) {
    assert.deepEqual(credencialesEnLinea(`clave: '${v}',`), [], `falso positivo en la clave ${v}`);
  }
  // Retiradas las cuatro familias sin hueco de imagen, su forma vuelve a ser texto arbitrario: si
  // alguien la usa para una credencial, la guarda tiene que verla.
  assert.ok(credencialesEnLinea("clave: 'ingrediente:sk_live_abc123456'").length === 1,
    'la excepción se ensanchó otra vez a familias que no existen');
  // Acotada al formato: un valor de `clave` que no sea prefijo+id sigue siendo credencial, y un
  // prefijo válido con un secreto adentro también (el guion bajo no está en la gramática).
  assert.ok(credencialesEnLinea("clave: 'sk_live_abc123456'").length === 1, 'se apagó la regla de CLAVE');
  assert.ok(credencialesEnLinea("clave: 'receta:sk_live_abc123456'").length === 1, 'un prefijo válido no cubre el secreto');
});

test('la excepción del prototipo está acotada a la ruta y al campo', () => {
  const linea = '"clave": "Pesar la sal a ojo es el error habitual"';
  assert.deepEqual(credencialesEnLinea(linea, `${RUTA_CLAVE_EDITORIAL}tec-salado.json`), [], 'la excepción no aplica');
  // Fuera de esa ruta sigue siendo credencial.
  assert.ok(credencialesEnLinea(linea, 'src/data/alimento/tecnicas/tec-salado.json').length === 1,
    'la excepción se escapó de la ruta del prototipo');
  // Dentro de la ruta, las demás reglas siguen vivas.
  assert.ok(credencialesEnLinea("const PASSWORD = 'supersecreto123';", `${RUTA_CLAVE_EDITORIAL}x.json`).length > 0,
    'otra regla se apagó dentro del prototipo');
  assert.ok(credencialesEnLinea('url: "redis://user:supersecreto123@host:6379"', `${RUTA_CLAVE_EDITORIAL}x.json`).length > 0,
    'la connection string se dejó pasar dentro del prototipo');
});

test('el repo no publica credenciales en claro', () => {
  const o = ofensas();
  assert.deepEqual(o, [], `credenciales en archivos trackeados:\n  ${o.join('\n  ')}`);
});
