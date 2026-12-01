import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

describe('cierre de Alojamientos en staging', () => {
  it('asocia cada etiqueta del buscador de estadías con su control', () => {
    const source = read('src/components/hospeda/SearchBar.astro');
    for (const id of ['gestion-home-municipio', 'gestion-home-huespedes']) {
      assert.match(source, new RegExp(`<label\\s+for="${id}"`), `falta etiqueta para ${id}`);
      assert.match(source, new RegExp(`<(?:select|input)\\b[^>]*id="${id}"`), `falta control ${id}`);
    }

    assert.match(source, /<StayDatePicker idPrefix="gestion-home"/);
    const datePicker = read('src/components/hospeda/StayDatePicker.astro');
    assert.match(datePicker, /const arrivalId = `\$\{idPrefix\}-arrival`/);
    assert.match(datePicker, /const departureId = `\$\{idPrefix\}-departure`/);
    assert.match(datePicker, /<label for=\{arrivalId\}[\s\S]*?<input id=\{arrivalId\} type="date"/);
    assert.match(datePicker, /<label for=\{departureId\}[\s\S]*?<input id=\{departureId\} type="date"/);
  });

  it('da nombre accesible a búsqueda global y controles del asistente', () => {
    const search = read('src/components/SearchOverlay.astro');
    const chat = read('src/components/ChatWidget.astro');
    assert.match(search, /id="search-input"[\s\S]*?aria-label="Buscar en Iwagé"/);
    assert.match(chat, /id="chat-close"[^>]*aria-label="Cerrar asistente"/);
    assert.match(chat, /id="chat-input"[\s\S]*?aria-label="Escribe tu pregunta para el asistente"/);
    assert.match(chat, /type="submit" aria-label="Enviar mensaje"/);
  });

  it('no lanza error si el proveedor Swetrix no llega a cargar', () => {
    for (const path of ['src/layouts/BaseLayout.astro', 'src/layouts/BrandLayout.astro']) {
      const source = read(path);
      assert.match(source, /typeof window\.swetrix !== 'undefined'[\s\S]*?window\.swetrix\.init/);
    }
  });

  it('permite saltar el menú y enfocar el contenido principal con teclado', () => {
    const layout = read('src/layouts/BrandLayout.astro');
    assert.match(layout, /href="#main-content"[\s\S]*?Saltar al contenido principal/);
    assert.match(layout, /<main id="main-content"[^>]*tabindex="-1"/);
  });

  it('permite dirigir los medios de staging al CMS aislado sin cambiar el valor por defecto', () => {
    const dockerfile = read('Dockerfile');
    const compose = read('docker-compose.staging.yml');
    assert.match(dockerfile, /ARG IWAGE_STRAPI_SERVICE=iwage_strapi/);
    assert.match(dockerfile, /http:\/\/iwage_strapi:1337\|http:\/\/\$\{IWAGE_STRAPI_SERVICE\}:1337/);
    const appService = compose.split('  iwage_app_stage:')[1]?.split('\n  [a-z_]+_stage:')[0] || '';
    assert.match(appService, /IWAGE_STRAPI_SERVICE: iwage_strapi_stage/);
  });
});
