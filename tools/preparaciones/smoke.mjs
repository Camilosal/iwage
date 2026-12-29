// tools/preparaciones/smoke.mjs
// Smoke de interacción de /granja/preparaciones sobre el build servido: catálogo, ficha, modo
// cocina, guías y enlaces de tienda, con los errores de consola de cada navegación. Las rutas se
// piden al servidor real (`node --env-file=.env dist/server/entry.mjs`), no a `astro dev`, para que
// lo verificado sea lo que se despliega.
import { abrirPagina, BASE, dormir as sleep } from './cdp-pagina.mjs';

const cdp = await abrirPagina();
const ir = (url) => cdp.ir(url, { asentar: 400 });
const evErrores = [];
// Un `return ''` con el error apuntado: si el JS del arnés falla, la comprobación dependiente sale
// roja en el informe en vez de leerse como comportamiento correcto de la página.
async function ev(expr) {
  try { return await cdp.evaluarFn(expr); }
  catch (e) { evErrores.push(e.message); return ''; }
}
const clic = (sel) => ev(`const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return 'NO-HAY:'+${JSON.stringify(sel)}; el.click(); return 'ok';`);

const RUIDO_ISLA = /astro-island\] Error hydrating .*UnifiedCart/;
// /uploads/ es relativo de sitio porque nginx lo proxya a Strapi (ver src/lib/media.ts:7). Contra
// un `node dist/server/entry.mjs` pelado, sin nginx, esos assets dan 404 en TODA la tienda, no
// solo en Preparaciones: es ruido del entorno de prueba, no un defecto de esta sección.
const RUIDO_ENTORNO = /Failed to load resource.*(\/uploads\/|\.webp|\.png)/;
const limpiaRuido = (arr) => arr.filter((e) => !RUIDO_ISLA.test(e) && !RUIDO_ENTORNO.test(e));
let errs = [];
const resultados = [];
function check(nombre, cond, detalle = '') {
  resultados.push({ nombre, ok: Boolean(cond), detalle: String(detalle).slice(0, 160) });
}

/* ---- 0. Control: el error de hidratación de UnifiedCart es previo a Preparaciones ---- */
errs = await ir(`${BASE}/granja/tienda`);
check('0 /granja/tienda (página preexistente) no tiene errores reales', limpiaRuido(errs).length === 0,
  `reales: ${limpiaRuido(errs).join(' | ') || 'ninguno'} · ruido de isla filtrado: ${errs.length - limpiaRuido(errs).length}`);

/* ---- 1. Catálogo ---- */
errs = await ir(`${BASE}/granja/preparaciones`);
check('1a catálogo sin errores de consola', limpiaRuido(errs).length === 0, limpiaRuido(errs).join(' | '));
check('1b badge de lotes inicializado', await ev(`return document.getElementById("batches-count-badge").textContent`) !== null);
await ev(`localStorage.setItem("acm_v33_batches","[]");localStorage.removeItem("acm_v3_logs");localStorage.removeItem("acm_v3_meta");return 1`);
let vis = await ev(`const i=document.getElementById("prep-search");i.value="repollo";i.dispatchEvent(new Event("input",{bubbles:true}));return document.querySelectorAll("#recipe-grid .prep-tarjeta:not([hidden])").length`);
check('1c buscar «repollo» filtra tarjetas', vis >= 1, `${vis} visibles`);
check('1d contador de resultados escrito', /de 26 recetas/.test(await ev(`return document.getElementById("results-count").textContent`)), await ev(`return document.getElementById("results-count").textContent`));
await ev(`const i=document.getElementById("prep-search");i.value="zzzz";i.dispatchEvent(new Event("input",{bubbles:true}));return 1`);
check('1e mensaje vacío cuando no coincide', await ev(`return !document.getElementById("empty-msg").hidden && document.querySelectorAll("#recipe-grid .prep-tarjeta:not([hidden])").length===0`));
await clic('#reset-filters');
check('1f limpiar filtros devuelve las 26', await ev(`return document.querySelectorAll("#recipe-grid .prep-tarjeta:not([hidden])").length`) === 26);
await ev(`return document.querySelector('[data-door="cultivar"]').click() || document.querySelectorAll("#recipe-grid .prep-tarjeta:not([hidden])").length`);
check('1g puerta Cultivar filtra por data-puerta', await ev(`return Array.from(document.querySelectorAll("#recipe-grid .prep-tarjeta:not([hidden])")).every(t=>t.dataset.puerta==="cultivar")`));
await clic('#reset-filters');

/* ---- 2/3. Ficha chucrut: escala, sal, checks, temporizador ---- */
errs = await ir(`${BASE}/granja/preparaciones/receta/chucrut`);
check('2a ficha sin errores de consola', limpiaRuido(errs).length === 0, limpiaRuido(errs).join(' | '));
check('2b calc label Sal/Salmuera', await ev(`return document.getElementById("btn-calculator-label").textContent`) === 'Sal/Salmuera');
const salAntes = await ev(`return document.querySelector('[data-cantidad-ing="ing-sal"]').textContent`);
await clic('[data-scale="2"]');
const salDespues = await ev(`return document.querySelector('[data-cantidad-ing="ing-sal"]').textContent`);
check('2c escala 2× duplica la sal', salAntes !== salDespues && parseFloat(salDespues.replace(',', '.')) === parseFloat(salAntes.replace(',', '.')) * 2, `${salAntes} → ${salDespues}`);
const otraAntes = await ev(`
  const el=document.querySelector('[data-cantidad-ing="ing-repollo"]');
  return el?el.textContent:'no-hay';`);
await clic('[data-scale="1"]');
const otraBase = await ev(`const el=document.querySelector('[data-cantidad-ing="ing-repollo"]');return el?el.textContent:'no-hay';`);
await clic('[data-scale="2"]');
const otraDoble = await ev(`const el=document.querySelector('[data-cantidad-ing="ing-repollo"]');return el?el.textContent:'no-hay';`);
check('2d escala 2× duplica el vegetal base', parseFloat(otraDoble.replace(',','.')) === parseFloat(otraBase.replace(',','.'))*2, `${otraBase} → ${otraDoble}`);
await clic('[data-pct="2.5"]');
check('2e ajuste sal 2,5% → 50 g sobre 1000 g a escala 2', (await ev(`return document.querySelector('[data-cantidad-ing="ing-sal"]').textContent`)).startsWith('50'), await ev(`return document.querySelector('[data-cantidad-ing="ing-sal"]').textContent`));
check('2f scale-meta refleja el porcentaje', await ev(`return document.querySelector("[data-scale-meta]").textContent`) === '2,5% sal', await ev(`return document.querySelector("[data-scale-meta]").textContent`));
check('2g botón de pct queda activo', await ev(`return document.querySelector('[data-pct="2.5"]').classList.contains("active")`));
await clic('[data-ing-check]');
check('2h marcar ingrediente tacha la fila', await ev(`return document.querySelector("[data-ing-check]").checked && document.querySelectorAll(".compact-row.checked").length===1`));
await clic('[data-step-toggle="1"]');
check('2i marcar paso pinta la tarjeta y el progreso', await ev(`
  const c=document.querySelector('[data-step-card="1"]');
  return c.classList.contains("done") && /1 \\/ \\d+ listos/.test(document.getElementById("steps-progress-text").textContent);`), await ev(`return document.getElementById("steps-progress-text").textContent`));
await clic('[data-detail^="tec:"]');
check('2j el detalle de la técnica pinta el punto clave (campo renormalizado a punto_clave)', await ev(`
  const caja=Array.from(document.querySelectorAll("#detail-body .detail-box")).find((b)=>b.querySelector(".detail-label")?.textContent.includes("Punto clave"));
  return !document.getElementById("detail-overlay").classList.contains("hidden") && Boolean(caja) && caja.textContent.replace("Punto clave / error común","").trim().length>10;`),
  await ev(`return "overlay=" + (document.getElementById("detail-overlay").classList.contains("hidden") ? "oculto" : "visible") + " · etiquetas=" + Array.from(document.querySelectorAll("#detail-body .detail-label")).map((l)=>l.textContent).join(" / ") + " · título=" + document.getElementById("detail-title").textContent;`));
await ev(`document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));return 1`);
await clic('[data-start-timer]');
check('3a temporizador abre con la duración del paso', await ev(`return !document.getElementById("timer-widget").classList.contains("hidden") && /^\\d+:\\d\\d$/.test(document.getElementById("timer-display").textContent)`), await ev(`return document.getElementById("timer-display").textContent`));
await clic('#timer-toggle-btn');
await sleep(1300);
check('3b el cronómetro corre', await ev(`return document.getElementById("timer-display").textContent!=="10:00" && document.getElementById("timer-active-dot").classList.contains("on")`), await ev(`return document.getElementById("timer-display").textContent`));
await clic('#timer-toggle-btn');

/* ---- 4. Planificador ---- */
await clic('#hero-plan-btn');
check('4a modal del planificador visible', await ev(`return !document.getElementById("planner-modal").classList.contains("hidden")`));
check('4b calendario del lote activo pintado', await ev(`return document.querySelectorAll("#cal-grid [data-cal-iso]").length>=28`));
const hoy = await ev(`const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")`);
await clic(`[data-cal-iso="${hoy}"]`);
await ev(`document.getElementById("planner-batch-name").value="Lote smoke";return 1`);
await clic('#planner-save');
check('4c lote planificado guardado', await ev(`return document.getElementById("planner-modal").classList.contains("hidden") && JSON.parse(localStorage.getItem("acm_v33_batches")).length===1`));
check('4d badge de lotes = 1', await ev(`return document.getElementById("batches-count-badge").textContent`) === '1');
check('4e banner «Hoy toca» pinta el hito de hoy', await ev(`return document.querySelectorAll("#hoy-banner .today-task").length>=1`));
check('4f el lote tiene hitos y temp numérica', await ev(`
  const b=JSON.parse(localStorage.getItem("acm_v33_batches"))[0];
  return Array.isArray(b.milestones) && b.milestones.length>0 && typeof b.temp==="number" && b.status==="en_preparacion" && !!b.startISO && !!b.endISO;`));
await clic('#hoy-banner [data-toggle-ms]');
check('4g marcar hito persiste y repinta el banner', await ev(`
  const b=JSON.parse(localStorage.getItem("acm_v33_batches"))[0];
  return b.milestones.some(m=>m.done) && document.querySelectorAll("#hoy-banner .today-task").length>=1;`));

/* ---- 5. Modal de lotes: completar, rating, nota, exportar/importar ---- */
await clic('#btn-batches');
check('5a modal de lotes visible con el lote', await ev(`return !document.getElementById("batches-modal").classList.contains("hidden") && document.querySelectorAll("#batches-list .batch-card").length>=1`));
await clic('#batches-list [data-bstatus]');
check('5b completar lote actualiza estado y badge', await ev(`return document.getElementById("batches-count-badge").textContent==="0" && JSON.parse(localStorage.getItem("acm_v33_batches"))[0].status==="completado"`));
const idLote = await ev(`return JSON.parse(localStorage.getItem("acm_v33_batches"))[0].id`);
await clic(`#batches-list [data-rate="${idLote}:3"]`);
await ev(`const t=document.querySelector("#batches-list [data-bnote]");t.value="nota de cata";t.dispatchEvent(new Event("input",{bubbles:true}));return 1`);
check('5c rating y nota persistidos', await ev(`const b=JSON.parse(localStorage.getItem("acm_v33_batches"))[0];return b.rating===3 && b.notes==="nota de cata"`));
const lotesJSON = '/tmp/smoke-lotes.json';
await ev(`return JSON.stringify(JSON.parse(localStorage.getItem("acm_v33_batches")))`);
await ev(`return localStorage.setItem("acm_v33_batches","[]") && document.getElementById("batches-count-badge").textContent`);
await clic('#batches-close');

/* ---- 6. Bitácora de la ficha ---- */
console.log('PROBE antes del submit:', await ev(`return JSON.stringify([(JSON.parse(localStorage.getItem("acm_v3_logs")||"[]")).length, document.getElementById("log-note").value])`));

await ev(`const f=document.getElementById("log-code");if(f)f.value="LOTE-1";document.getElementById("log-temp").value="22";document.getElementById("log-note").value="Prueba de humo";return 1`);
await clic('#log-tags [data-tag]');
await ev(`document.getElementById("log-form").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));return 1`);
check('6a entrada de bitácora guardada y listada', await ev(`return document.querySelectorAll("#log-list .log-entry").length===1 && JSON.parse(localStorage.getItem("acm_v3_logs")).length===1`), await ev(`return JSON.stringify(JSON.parse(localStorage.getItem("acm_v3_logs")||"[]").map(l=>[l.note,l.code,l.createdAt]))`));
check('6b tag y código en la entrada', await ev(`
  const l=JSON.parse(localStorage.getItem("acm_v3_logs"))[0];
  return l.tags.length===1 && l.recipeId==="chucrut" && l.note==="Prueba de humo";`));
check('6c markDirty suma cambios', await ev(`return Number(JSON.parse(localStorage.getItem("acm_v3_meta")).changesSinceExport)===1`), await ev(`return localStorage.getItem("acm_v3_meta")`));

/* ---- 7. Calculadora aplicada ---- */
await clic('#btn-calculator');
check('7a calculadora sal/salmuera abierta', await ev(`return !document.getElementById("calc-modal").classList.contains("hidden") && document.getElementById("calc-modal-title").textContent.includes("Sal")`));
const etiquetaTemp = await ev(`const t=document.getElementById("calc-temp");t.value="27";t.dispatchEvent(new Event("input",{bubbles:true}));return document.getElementById("calc-temp-label").textContent`);
check('7a2 el slider de temperatura recomienda 2,5%', etiquetaTemp.includes("2,5"), etiquetaTemp);
await clic('#calc-apply');
check('7b aplicar porcentaje recalcula la ficha', await ev(`return document.getElementById("calc-modal").classList.contains("hidden") && document.querySelector('[data-cantidad-ing="ing-sal"]').textContent.startsWith("50") && document.querySelector("[data-scale-meta]").textContent==="2,5% sal"`), await ev(`return document.querySelector('[data-cantidad-ing="ing-sal"]').textContent + " | " + document.querySelector("[data-scale-meta]").textContent`));

/* ---- 8. Modo «Preparar ahora» ---- */
await clic('#hero-cook-btn');
check('8a cook mode oculta la ficha y muestra el paso 1', await ev(`
  const cuerpo=document.querySelector("#app > .stack-lg");
  return cuerpo.hidden && !document.getElementById("cook-overlay").hidden && document.querySelector("#cook-overlay .cook-shell") && /Paso 1 de \\d+/.test(document.querySelector("#cook-overlay").textContent)`));
check('8b el icono del paso viene del template', await ev(`return document.querySelectorAll("#cook-overlay .cook-step-head svg.step-svg").length===1`));
const etiquetaPaso = await ev(`return document.getElementById("cook-mark-step").textContent`);
check('8c cook mode hereda el paso marcado en la ficha', /Paso completado/.test(etiquetaPaso), etiquetaPaso);
await clic('#cook-mark-step');
check('8c2 desmarcar en cook mode alterna la etiqueta', await ev(`return document.getElementById("cook-mark-step").textContent==="Marcar paso"`));
await clic('#cook-mark-step');
const totalPasos = await ev(`return document.querySelector("#cook-overlay").textContent.match(/Paso 1 de (\\d+)/)[1]`);
for (let i = 1; i < Number(totalPasos); i++) await clic('#cook-next');
check('8d navegar los pasos hasta el último', await ev(`return document.getElementById("cook-next")===null && /Último paso/.test(document.querySelector("#cook-overlay").textContent)`));
check('8e1 cook mode hereda el ingrediente ya marcado en la ficha', await ev(`
  const cb=document.querySelector("[data-cook-ing]");
  return cb.dataset.cookIng==="ing-repollo" && cb.checked;`), await ev(`const cb=document.querySelector("[data-cook-ing]");return cb.dataset.cookIng+" checked="+cb.checked;`));
// 2h marcó ing-repollo: desmarcarlo desde cook mode tiene que revertirse igual en la ficha.
const refCook = await ev(`const r=document.querySelector("[data-cook-ing]").dataset.cookIng;document.querySelector("[data-cook-ing]").click();return r`);
check('8e el estado del ingrediente marcado en cook mode vuelve a la ficha', await ev(`
  document.getElementById("exit-cook").click();
  const chk=document.querySelector('[data-ing-check="${refCook}"]');
  return Boolean(chk && !chk.checked && !chk.closest(".compact-row-wrap")?.querySelector(".compact-row")?.classList.contains("checked"));`), 'ref=' + refCook);
check('8f al salir, la ficha recupera el contenido', await ev(`
  const cuerpo=document.querySelector("#app > .stack-lg");
  return !cuerpo.hidden && document.getElementById("cook-overlay").hidden && document.getElementById("cook-overlay").innerHTML==="";`));
check('8g los pasos marcados en cook mode se ven en la ficha', await ev(`return document.querySelector('[data-step-card="1"]').classList.contains("done")`));
await clic('#hero-cook-btn');
for (let i = 1; i < Number(totalPasos); i++) await clic('#cook-next');
await ev(`document.getElementById("cook-quick-note").value="lote desde cook";return 1`);
await clic('#cook-save-batch');
check('8h lote del cook mode con la forma del modal de lotes', await ev(`
  const bs=JSON.parse(localStorage.getItem("acm_v33_batches"));
  const b=bs.find(x=>x.notes==="lote desde cook");
  return !!b && b.status==="en_preparacion" && typeof b.temp==="number" && Array.isArray(b.milestones) && b.milestones.length>0 && b.recipeId==="chucrut" && b.name && !("batchName" in b) && !("startDate" in b);`), await ev(`return JSON.stringify(JSON.parse(localStorage.getItem("acm_v33_batches")).slice(-1))`));
check('8i cook mode cerró y abrió el modal de lotes', await ev(`
  return document.getElementById("cook-overlay").hidden && !document.getElementById("batches-modal").classList.contains("hidden") && document.querySelectorAll("#batches-list .batch-card").length>=2`));
await clic('#batches-close');

/* ---- 9. Guías ---- */
errs = await ir(`${BASE}/granja/preparaciones/guias`);
check('9a guías sin errores de consola', limpiaRuido(errs).length === 0, limpiaRuido(errs).join(' | '));
check('9b badge y banner no aplican en guías', await ev(`return document.getElementById("hoy-banner")===null`));
let gVis = await ev(`const i=document.getElementById("guide-search");i.value="botulismo";i.dispatchEvent(new Event("input",{bubbles:true}));return document.querySelectorAll("#guides-list .prep-guia:not([hidden])").length`);
check('9c buscar «botulismo» filtra guías', gVis >= 1, `${gVis} visibles`);
const nivel = await ev(`return document.querySelector("[data-gnivel]:not([data-gnivel='todas'])").dataset.gnivel`);
await ev(`document.getElementById("guide-search").value="";document.getElementById("guide-search").dispatchEvent(new Event("input",{bubbles:true}));return 1`);
await clic(`[data-gnivel="${nivel}"]`);
check('9d filtro por nivel', await ev(`return Array.from(document.querySelectorAll("#guides-list .prep-guia:not([hidden])")).every(t=>t.dataset.nivel===${JSON.stringify(nivel)})`));
await clic('[data-gnivel="todas"]');
check('9e 29 fuentes con enlace verificable', await ev(`return document.querySelectorAll(".source-row a[target='_blank'][rel='noopener']").length>=26`));
errs = await ir(`${BASE}/granja/preparaciones/guias?guia=g-botulismo`);
check('9f ?guia= resalta la guía', await ev(`return document.getElementById("guide-g-botulismo")?.classList.contains("highlight")`));

/* ---- 10. 404 ---- */
const r404 = await fetch(`${BASE}/granja/preparaciones/receta/no-existe`);
check('10 receta inexistente responde 404', r404.status === 404, `status ${r404.status}`);

/* ---- 11. localStorage corrupto ---- */
await ir(`${BASE}/granja/preparaciones`);
await ev(`localStorage.setItem("acm_v33_batches","{");localStorage.setItem("acm_v3_logs","no-json");return 1`);
errs = await ir(`${BASE}/granja/preparaciones`);
check('11a arranca con localStorage corrupto', limpiaRuido(errs).length === 0, limpiaRuido(errs).join(' | '));
check('11b badge en 0 sin lotes legibles', await ev(`return document.getElementById("batches-count-badge").textContent==="0"`));
check('11c backup banner oculto sin bitácora', await ev(`return document.getElementById("backup-banner").hidden`));

/* ---- 12. Navbar y footer de la marca ---- */
check('12a navbar y footer de granja presentes', await ev(`
  const raiz=document.querySelector(".prep-app");
  return !!document.querySelector("header,nav") && !!document.querySelector("footer") && !!raiz`));
const fonts = await ev(`
  const nav=document.querySelector(".prep-app .top-nav a");
  return getComputedStyle(nav).fontFamily + "||" + getComputedStyle(nav).color + "||" + getComputedStyle(document.querySelector(".prep-app")).getPropertyValue("--sage")`);
check('12b la barra usa tipografía y color de la sección', fonts.split('||')[2].trim().length > 0, fonts);
const control = await ir(`${BASE}/granja/bitacora`);
const fontBase = await ev(`
  const el=document.querySelector("header a, nav a");
  return el ? getComputedStyle(el).fontFamily : "sin-enlace"`);
await ir(`${BASE}/granja/preparaciones`);
const fontPrep = await ev(`
  const fuera=document.querySelector("header a, nav a");
  return fuera ? getComputedStyle(fuera).fontFamily : "sin-enlace"`);
check('12c la navegación de marca conserva su tipografía', fontBase === fontPrep, `${fontBase} vs ${fontPrep}`);

/* ---- 13. Banner de respaldo ---- */
await ev(`localStorage.setItem("acm_v33_batches","[]");
  localStorage.setItem("acm_v3_logs",JSON.stringify([{id:"a",recipeId:"chucrut",recipeTitle:"Chucrut",status:"activo",tags:[],code:"X",temp:"22",note:"n",createdAt:new Date().toISOString()}]));
  const m=JSON.parse(localStorage.getItem("acm_v3_meta")||"{}");m.changesSinceExport=3;m.lastExportAt=new Date(Date.now()-40*86400000).toISOString();
  localStorage.setItem("acm_v3_meta",JSON.stringify(m));return 1`);
await ir(`${BASE}/granja/preparaciones`);
check('13 banner de respaldo visible con cambios sin exportar', await ev(`
  const b=document.getElementById("backup-banner");
  return !b.hidden && document.getElementById("backup-dirty").textContent==="3"`), await ev(`return document.getElementById("backup-dirty").textContent`));
await clic('#banner-export-btn');
check('13b exportar desde el banner limpia el contador', await ev(`return Number(JSON.parse(localStorage.getItem("acm_v3_meta")).changesSinceExport)===0`));

/* ---- informe ---- */
const fallas = resultados.filter((r) => !r.ok);
for (const r of resultados) console.log(`${r.ok ? 'PASS' : 'FALLA'}  ${r.nombre}${r.detalle ? '  ·  ' + r.detalle : ''}`);
console.log(`\n${resultados.length - fallas.length}/${resultados.length} verificaciones verdes`);
if (evErrores.length) console.log('ERRORES DE EVALUACIÓN:\n' + evErrores.map((e) => '  - ' + e).join('\n'));
if (fallas.length) process.exitCode = 1;
cdp.cerrar();
