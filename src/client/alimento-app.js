/*
 * Capa interactiva de /granja/preparaciones (port de docs/fermentos-brotes/public/app.js).
 * Las tres vistas las pinta el servidor: sin JavaScript el catálogo, la ficha y las guías se leen,
 * se indexan y se comparten. Este archivo solo añade comportamiento al DOM ya servido — filtra con
 * hidden, escribe textos con textContent y clona los <template id="ico-paso-*"> —; no reintroduce
 * el router de hash ni el repintado completo de #app.
 */
(function () {
    "use strict";
    // Datos: cada página embebe en #alimento-data lo que el cliente necesita. En la ficha se añaden
    // además `receta` (completa: pasos e ingredientes) y `diccionarios` (solo las entradas usadas).
    const DB = JSON.parse(document.getElementById("alimento-data").textContent);
    const RECETAS = DB.catalogo;
    const DIC = DB.diccionarios || {};
    const ING = DIC.ing || {};
    const HER = DIC.her || {};
    const TEC = DIC.tec || {};
    const TIPS = DIC.tips || {};
    const FUENTES = DIC.fuentes || {};

    const BATCHES_KEY = "acm_v33_batches";
    const LOGS_KEY = "acm_v3_logs";
    const META_KEY = "acm_v3_meta";

    const PUERTAS = DB.puertas;
    const DOOR_COLOR = Object.fromEntries(PUERTAS.map((p) => [p.id, p.color]));

    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
    const fmt = (v) => Number.isInteger(v) ? String(v) : (Math.round(v * 10) / 10).toString().replace(/\.0$/, "").replace(".", ",");
    // Un preset (2,5% de sal, 1,25× de dulzor) es un número declarado, no una medición: pasado por fmt()
    // se achica a una decimal y el botón promete 1,3× mientras aplica 1,25×.
    const fmtDeclarado = (v) => String(v).replace(".", ",");
    const toISODate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const addDays = (iso, days) => {
      const [y,m,d] = iso.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      dt.setDate(dt.getDate() + days);
      return toISODate(dt);
    };
    const formatShortDate = (iso) => {
      const [y,m,d] = iso.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
    };

    function pickStepIcon(step) {
      const t = `${step.titulo} ${step.texto}`.toLowerCase();
      if (/pica|corta|lamina|ralla|machaca/.test(t)) return "chop";
      if (/sal|sala|salmuera/.test(t)) return "salt";
      if (/enjuag|remoj|escurr|lava|hidrata|agua/.test(t)) return "rinse";
      if (/herv|hierv|calor|vapor|tuest|cocina|cuece|seca|deshidrat|fuego/.test(t)) return "heat";
      if (/cosech|brote|luz|verde|sirve|enfria|enfría/.test(t)) return "sprout";
      if (/ferment|gas|burbuj|incuba|reposa/.test(t)) return "bubbles";
      return "jar";
    }

    function parseCycleDays(str) {
      const s = String(str || "").toLowerCase();
      const m = s.match(/(\d+(?:[.,]\d+)?)/);
      if (!m) return 1;
      const n = parseFloat(m[1].replace(",", "."));
      if (/día|dia/.test(s)) return Math.max(1, Math.round(n));
      return 1;
    }

    function buildTempProfiles(recipe) {
      const baseDays = parseCycleDays(recipe.tiempoTotal);
      if (recipe.usaSalmuera) {
        const fast = Math.max(2, Math.round(baseDays * 0.6));
        const slow = Math.round(baseDays * 1.4);
        return [
          {
            tempC: 18, label: "18 °C · Fresco", durationLabel: `${slow} días aprox.`,
            milestones: [
              { dayOffset: 0, type: "start", label: "Elaboración y prensado" },
              { dayOffset: Math.max(2, Math.round(slow * 0.35)), type: "check", label: "Desgasificar y revisar nivel" },
              { dayOffset: Math.max(4, Math.round(slow * 0.7)), type: "taste", label: "Primera cata" },
              { dayOffset: slow, type: "finish", label: "Paso a nevera" }
            ]
          },
          {
            tempC: 24, label: "24 °C · Templado", durationLabel: `${baseDays} días aprox.`,
            milestones: [
              { dayOffset: 0, type: "start", label: "Elaboración y prensado" },
              { dayOffset: Math.max(1, Math.round(baseDays * 0.4)), type: "check", label: "Desgasificar y revisar nivel" },
              { dayOffset: Math.max(2, Math.round(baseDays * 0.75)), type: "taste", label: "Primera cata" },
              { dayOffset: baseDays, type: "finish", label: "Paso a nevera" }
            ]
          },
          {
            tempC: 28, label: "28 °C · Cálido", durationLabel: `${fast} días aprox.`,
            milestones: [
              { dayOffset: 0, type: "start", label: "Elaboración y prensado" },
              { dayOffset: 1, type: "check", label: "Revisar gas y sumergir" },
              { dayOffset: Math.max(2, fast - 1), type: "taste", label: "Cata rápida" },
              { dayOffset: fast, type: "finish", label: "Paso a nevera" }
            ]
          }
        ];
      }
      if (baseDays <= 1) {
        return [
          { tempC: 18, label: "18 °C · Fresco", durationLabel: recipe.tiempoTotal, milestones: [{ dayOffset: 0, type: "start", label: "Preparación" }, { dayOffset: 1, type: "finish", label: "Revisar / consumir" }] },
          { tempC: 24, label: "24 °C · Templado", durationLabel: recipe.tiempoTotal, milestones: [{ dayOffset: 0, type: "start", label: "Preparación" }, { dayOffset: 1, type: "finish", label: "Revisar / consumir" }] },
          { tempC: 28, label: "28 °C · Cálido", durationLabel: recipe.tiempoTotal, milestones: [{ dayOffset: 0, type: "start", label: "Preparación" }, { dayOffset: 1, type: "finish", label: "Refrigerar pronto" }] }
        ];
      }
      const mid = Math.max(1, Math.floor(baseDays / 2));
      return [
        { tempC: 18, label: "18 °C · Fresco", durationLabel: `${baseDays + 1} días aprox.`, milestones: [{ dayOffset: 0, type: "start", label: "Inicio del lote" }, { dayOffset: mid, type: "check", label: "Seguimiento / agitar o enjuagar" }, { dayOffset: baseDays + 1, type: "finish", label: "Cosecha / nevera" }] },
        { tempC: 24, label: "24 °C · Templado", durationLabel: `${baseDays} días aprox.`, milestones: [{ dayOffset: 0, type: "start", label: "Inicio del lote" }, { dayOffset: mid, type: "taste", label: "Control intermedio" }, { dayOffset: baseDays, type: "finish", label: "Cosecha / nevera" }] },
        { tempC: 28, label: "28 °C · Cálido", durationLabel: `${Math.max(1, baseDays - 1)} días aprox.`, milestones: [{ dayOffset: 0, type: "start", label: "Inicio del lote" }, { dayOffset: Math.max(1, baseDays - 1), type: "finish", label: "Cosecha temprana / nevera" }] }
      ];
    }

    // Un respaldo exportado antes de que existiera `destino` no lo trae. La regla vive en un solo
    // sitio y la usan las dos entradas de lotes —leer del teléfono e importar un archivo—, para que
    // el resto del código pueda asumir que el campo existe.
    const normalizarLote = (x) => ({ ...x, destino: x.destino === "animal" ? "animal" : "humano" });
    const loadBatches = () => { try { return JSON.parse(localStorage.getItem(BATCHES_KEY) || "[]").map(normalizarLote); } catch { return []; } };
    const getBatchStatus = (b) => b?.status || "en_preparacion";
    const STATUS_META = DB.estadosLote;
    const countActiveBatches = (list) => (list || []).filter((b) => getBatchStatus(b) === "en_preparacion").length;
    const saveBatches = (list) => {
      localStorage.setItem(BATCHES_KEY, JSON.stringify(list));
      document.getElementById("batches-count-badge").textContent = countActiveBatches(list);
      // La fila de insumos muestra los lotes de la receta y cambia de ancho según haya: cualquier
      // mutation de lotes (planificador, modo cocina, modal, import) pasa por acá.
      pintarLotesReceta();
    };
    const loadLogs = () => { try { return JSON.parse(localStorage.getItem(LOGS_KEY) || "[]"); } catch { return []; } };
    const saveLogs = (logs) => localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
    const loadMeta = () => { try { return JSON.parse(localStorage.getItem(META_KEY) || "{}"); } catch { return {}; } };
    const markDirty = () => {
      const m = loadMeta();
      m.changesSinceExport = (Number(m.changesSinceExport) || 0) + 1;
      localStorage.setItem(META_KEY, JSON.stringify(m));
    };
    const exportLogs = () => {
      const m = loadMeta();
      m.lastExportAt = new Date().toISOString();
      m.changesSinceExport = 0;
      localStorage.setItem(META_KEY, JSON.stringify(m));
      const blob = new Blob([JSON.stringify(loadLogs(), null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "bitacora-alimento-como-medicina-" + new Date().toISOString().slice(0, 10) + ".json";
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("Bitácora JSON exportada");
    };

    const state = {
      door: "todas",
      dificultad: "todas",
      evidencia: "todas",
      query: "",
      slug: null,
      scaleFactor: 1,
      saltPctOverride: null,
      dulzorFactor: 1,
      tipsTab: "prep",
      completedSteps: {},
      checkedIngs: {},
      guideQuery: "",
      guideNivel: "todas",
      // Planner
      calYear: new Date().getFullYear(),
      calMonth: new Date().getMonth(),
      selectedStartISO: toISODate(new Date()),
      plannerRecipeId: RECETAS[0].id,
      plannerTemp: 24,
      // Timer
      timerTotalSec: 300,
      timerRemainingSec: 300,
      timerRunning: false,
      timerInterval: null,
      // Cook mode ("Preparar ahora")
      cookMode: false,
      cookStepIdx: 0,
      // Batches
      batches: loadBatches(),
      batchFilter: "todos"
    };

    const app = document.getElementById("app");
    const getRecipe = (id = state.slug) => RECETAS.find((r) => r.id === id) || RECETAS[0];

    let toastTimer = null;
    function showToast(msg) {
      const el = document.getElementById("toast");
      el.textContent = msg;
      el.classList.remove("hidden");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
    }

    function playChime() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.65);
      } catch {}
    }


    /* ===== BANNER "HOY TOCA" ===== */
    function renderTodayBannerHTML() {
      const todayISO = toISODate(new Date());
      const tasks = [];
      state.batches.filter((b) => getBatchStatus(b) === "en_preparacion").forEach((b) => {
        const rec = RECETAS.find((r) => r.id === b.recipeId);
        (b.milestones || []).forEach((m, idx) => {
          if (m.dateISO === todayISO) tasks.push({ b, rec, m, idx });
        });
      });
      if (!tasks.length) return "";
      const dateStr = new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
      return `
        <section class="today-banner">
          <div class="today-banner-head">
            <div>
              <h2 style="font-size:1.15rem;font-weight:500;">Hoy toca en tus lotes</h2>
              <span style="font-size:0.76rem;color:var(--muted);text-transform:capitalize;">${esc(dateStr)}</span>
            </div>
            <button type="button" class="btn-link" data-open-batches="1">Ver todos los lotes →</button>
          </div>
          <div class="today-grid">
            ${tasks.map(({ b, rec, m, idx }) => `
              <button type="button" class="today-task ${m.done ? "done" : ""}" data-toggle-ms="${esc(b.id)}:${idx}">
                <span class="check-circle ${m.done ? "done" : ""}">✓</span>
                <div style="min-width:0;flex:1;">
                  <div style="font-size:0.82rem;font-weight:700;${m.done ? "text-decoration:line-through;color:var(--muted);" : ""}">${esc(m.label)}</div>
                  <div style="font-size:0.72rem;color:var(--muted);display:flex;align-items:center;gap:5px;">
                    <span class="door-dot" style="width:7px;height:7px;border-radius:50%;background:${DOOR_COLOR[rec?.puerta] || "var(--sage)"};display:inline-block;"></span>
                    ${esc(b.name)}
                  </div>
                </div>
              </button>`).join("")}
          </div>
        </section>`;
    }

    function bindTodayBannerEvents() {
      app.querySelectorAll("[data-open-batches]").forEach((el) => el.addEventListener("click", openBatchesModal));
      app.querySelectorAll("[data-toggle-ms]").forEach((el) => el.addEventListener("click", () => {
        const [bid, idxStr] = el.dataset.toggleMs.split(":");
        toggleMilestoneDone(bid, Number(idxStr));
        paintHoyBanner();
      }));
    }

    /* ===== DRAWER DETALLE UNIFICADO ===== */
    function openDetail(key, recipe) {
      const [type, id] = key.split(":");
      const badge = document.getElementById("detail-category-badge");
      const titleEl = document.getElementById("detail-title");
      const bodyEl = document.getElementById("detail-body");
      const relWrap = document.getElementById("detail-related-wrap");
      const relChips = document.getElementById("detail-related-chips");
      let related = [];
      if (!recipe) recipe = { tecnicas: [] };

      if (type === "ing" && ING[id]) {
        const it = ING[id];
        badge.textContent = "Ingrediente";
        titleEl.textContent = it.titulo;
        bodyEl.innerHTML = `
          <div class="detail-box"><p class="detail-label">Rol funcional</p><p style="margin:0;">${esc(it.rol)}</p></div>
          <div style="margin-bottom:12px;"><p class="detail-label dark">Biodisponibilidad</p><p style="margin:0;color:var(--muted);">${esc(it.biodisponibilidad)}</p></div>
          <div style="margin-bottom:12px;"><p class="detail-label amber">Selección y conservación</p><p style="margin:0;color:var(--muted);">${esc(it.seleccion)}</p></div>
          ${it.sustitutos && it.sustitutos.length ? `<div style="padding-top:10px;border-top:1px solid var(--border);"><p class="detail-label dark">Sustitutos</p><p style="margin:0;color:var(--muted);">${esc(it.sustitutos.join(" · "))}</p></div>` : ""}
        `;
        related = (recipe.tecnicas || []).slice(0, 2).map((tid) => ({ key: `tec:${tid}`, title: TEC[tid]?.titulo }));
      } else if (type === "her" && HER[id]) {
        const it = HER[id];
        badge.textContent = "Herramienta";
        titleEl.textContent = it.titulo;
        bodyEl.innerHTML = `
          <div class="detail-box"><p class="detail-label">Uso principal</p><p style="margin:0;">${esc(it.uso)}</p></div>
          <div style="margin-bottom:12px;"><p class="detail-label dark">Detalle e higiene</p><p style="margin:0;color:var(--muted);">${esc(it.detalle)}</p></div>
          <div class="detail-box amber"><p class="detail-label amber">Alternativa casera</p><p style="margin:0;">${esc(it.alternativa)}</p></div>
        `;
      } else if (type === "tec" && TEC[id]) {
        const it = TEC[id];
        badge.textContent = "Técnica";
        titleEl.textContent = it.titulo;
        bodyEl.innerHTML = `
          <div class="detail-box sage"><p class="detail-label">Por qué funciona</p><p style="margin:0;">${esc(it["por-que"])}</p></div>
          <div style="margin-bottom:12px;"><p class="detail-label dark">Resumen</p><p style="margin:0;color:var(--muted);">${esc(it.resumen)}</p></div>
          <div class="detail-box amber"><p class="detail-label amber">Punto clave / error común</p><p style="margin:0;">${esc(it.punto_clave)}</p></div>
        `;
      } else if (type === "tip" && TIPS[id]) {
        const it = TIPS[id];
        badge.textContent = "Recomendación / Tip";
        titleEl.textContent = it.titulo;
        bodyEl.innerHTML = `
          <p style="margin:0 0 12px;">${esc(it.detalle)}</p>
          <div class="detail-box sage"><p class="detail-label">Nivel de evidencia</p><p style="margin:0;">${esc(it.evidencia || it.tipo)}</p></div>
          ${it.sources && it.sources.length ? `<div class="detail-box"><p class="detail-label dark">Fuentes</p>${it.sources.map((sid) => FUENTES[sid] ? `<div style="margin-top:4px;"><a href="${esc(FUENTES[sid].url)}" target="_blank" rel="noopener" style="color:var(--sage);font-weight:700;font-size:0.82rem;">${esc(FUENTES[sid].nombre)} ↗</a></div>` : "").join("")}</div>` : ""}
        `;
        related = (it.ingIds || []).filter((x) => ING[x]).slice(0, 3).map((x) => ({ key: `ing:${x}`, title: ING[x].titulo }));
      } else return;

      related = related.filter((x) => x.title);
      if (related.length) {
        relChips.innerHTML = related.map((rel) => `<button type="button" class="tech-chip" data-rel="${esc(rel.key)}">${esc(rel.title)}</button>`).join("");
        relChips.querySelectorAll("[data-rel]").forEach((b) => b.addEventListener("click", () => openDetail(b.dataset.rel, recipe)));
        relWrap.classList.remove("hidden");
      } else {
        relWrap.classList.add("hidden");
      }

      document.getElementById("detail-overlay").classList.remove("hidden");
      document.body.style.overflow = "hidden";
    }
    function closeDetail() {
      document.getElementById("detail-overlay").classList.add("hidden");
      document.body.style.overflow = "";
    }
    document.getElementById("detail-close").addEventListener("click", closeDetail);
    document.getElementById("detail-overlay").addEventListener("click", (e) => { if (e.target.id === "detail-overlay") closeDetail(); });

    /* ===== PROGRAMADOR MULTI-RECETA + .ICS ===== */
    function expandMilestones(startISO, profile) {
      return (profile.milestones || []).map((m) => ({
        dateISO: addDays(startISO, m.dayOffset),
        dayOffset: m.dayOffset,
        type: m.type,
        label: m.label,
        done: false
      })).sort((a, b) => a.dayOffset - b.dayOffset);
    }

    function openPlannerModal() {
      if (DB.receta) state.plannerRecipeId = DB.receta.id;
      const sel = document.getElementById("planner-recipe-select");
      sel.innerHTML = RECETAS.map((r) => `<option value="${esc(r.id)}" ${r.id === state.plannerRecipeId ? "selected" : ""}>${esc(r.titulo)} (${esc(r.tiempoTotal)})</option>`).join("");
      renderPlannerTempButtons();
      renderCalendar();
      renderPlannerPreview();
      document.getElementById("planner-modal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
    }
    function closePlannerModal() {
      document.getElementById("planner-modal").classList.add("hidden");
      document.body.style.overflow = "";
    }
    function renderPlannerTempButtons() {
      const r = getRecipe(state.plannerRecipeId);
      const profiles = buildTempProfiles(r);
      const prof = profiles.find((p) => p.tempC === state.plannerTemp) || profiles[1];
      document.getElementById("planner-duration-pill").textContent = prof.durationLabel;
      const wrap = document.getElementById("planner-temp-buttons");
      wrap.innerHTML = profiles.map((p) => `<button type="button" class="temp-btn ${p.tempC === prof.tempC ? "active" : ""}" data-ptemp="${p.tempC}">${esc(p.label)}</button>`).join("");
      wrap.querySelectorAll("[data-ptemp]").forEach((b) => b.addEventListener("click", () => {
        state.plannerTemp = Number(b.dataset.ptemp);
        renderPlannerTempButtons();
        renderCalendar();
        renderPlannerPreview();
      }));
    }
    function renderPlannerPreview() {
      const r = getRecipe(state.plannerRecipeId);
      const profiles = buildTempProfiles(r);
      const prof = profiles.find((p) => p.tempC === state.plannerTemp) || profiles[1];
      const ms = expandMilestones(state.selectedStartISO, prof);
      document.getElementById("planner-milestones-preview").innerHTML = ms.map((m) => `<span class="pill ${m.type === "start" ? "pill-sage" : m.type === "taste" ? "pill-amber" : ""}"><strong>${formatShortDate(m.dateISO)}</strong> · ${esc(m.label)}</span>`).join("");
    }
    function renderCalendar() {
      const monthDate = new Date(state.calYear, state.calMonth, 1);
      document.getElementById("cal-month-label").textContent = monthDate.toLocaleDateString("es-CO", { month: "long", year: "numeric" });
      const firstWeekday = (monthDate.getDay() + 6) % 7;
      const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
      const r = getRecipe(state.plannerRecipeId);
      const profiles = buildTempProfiles(r);
      const prof = profiles.find((p) => p.tempC === state.plannerTemp) || profiles[1];
      const byDate = {};
      expandMilestones(state.selectedStartISO, prof).forEach((m) => { byDate[m.dateISO] = m.type; });
      const existingDates = new Set();
      state.batches.forEach((b) => (b.milestones || []).forEach((m) => existingDates.add(m.dateISO)));

      let html = "";
      for (let i = 0; i < firstWeekday; i++) html += `<div></div>`;
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${state.calYear}-${String(state.calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const t = byDate[iso] || "";
        const dot = existingDates.has(iso) ? `<span class="cal-dot"></span>` : "";
        html += `<button type="button" class="cal-day ${t}" data-cal-iso="${iso}">${d}${dot}</button>`;
      }
      const grid = document.getElementById("cal-grid");
      grid.innerHTML = html;
      grid.querySelectorAll("[data-cal-iso]").forEach((b) => b.addEventListener("click", () => {
        state.selectedStartISO = b.dataset.calIso;
        renderCalendar();
        renderPlannerPreview();
      }));
    }
    // Un solo lugar donde nace un lote. Programador, duplicar y modo cocina armaban el mismo literal
    // por separado: agregar un campo era olvidarlo en dos de tres.
    function nuevoLote({ recipeId, recipeTitle, startISO, prof, name, notes = "", destino = "humano" }) {
      const milestones = expandMilestones(startISO, prof);
      return {
        id: Date.now().toString(),
        recipeId,
        recipeTitle,
        name: name || `${recipeTitle} · ${formatShortDate(startISO)}`,
        startISO,
        endISO: milestones.length ? milestones[milestones.length - 1].dateISO : startISO,
        temp: prof.tempC,
        status: "en_preparacion",
        closedAt: null,
        milestones,
        // A dónde va: 'humano' (mesa) o 'animal' (comedero) — el vínculo con BioCorral, fijado desde el nacimiento.
        destino,
        notes
      };
    }
    function savePlannedBatch() {
      const r = getRecipe(state.plannerRecipeId);
      const profiles = buildTempProfiles(r);
      const prof = profiles.find((p) => p.tempC === state.plannerTemp) || profiles[1];
      const nameInput = document.getElementById("planner-batch-name");
      const batch = nuevoLote({
        recipeId: r.id, recipeTitle: r.titulo, startISO: state.selectedStartISO, prof,
        name: nameInput.value.trim(),
      });
      state.batches.unshift(batch);
      saveBatches(state.batches);
      nameInput.value = "";
      closePlannerModal();
      paintHoyBanner();
      showToast(`Lote de ${r.titulo} programado`);
    }
    function toggleMilestoneDone(batchId, idx) {
      const b = state.batches.find((x) => x.id === batchId);
      if (b && b.milestones && b.milestones[idx]) {
        b.milestones[idx].done = !b.milestones[idx].done;
        saveBatches(state.batches);
      }
    }
    // En la ficha de receta el planificador vive en su barra de herramientas como «Planificar lote»,
    // así que #btn-planner solo existe en catálogo y guías. Un getElementById null aquí tumbaría todo
    // lo que viene después en el enhancer.
    const btnPlanner = document.getElementById("btn-planner");
    if (btnPlanner) btnPlanner.addEventListener("click", openPlannerModal);
    document.getElementById("planner-close").addEventListener("click", closePlannerModal);
    document.getElementById("planner-cancel").addEventListener("click", closePlannerModal);
    document.getElementById("planner-save").addEventListener("click", savePlannedBatch);
    document.getElementById("planner-modal").addEventListener("click", (e) => { if (e.target.id === "planner-modal") closePlannerModal(); });
    document.getElementById("planner-recipe-select").addEventListener("change", (e) => {
      state.plannerRecipeId = e.target.value;
      renderPlannerTempButtons();
      renderCalendar();
      renderPlannerPreview();
    });
    document.getElementById("cal-prev").addEventListener("click", () => {
      state.calMonth--; if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; } renderCalendar();
    });
    document.getElementById("cal-next").addEventListener("click", () => {
      state.calMonth++; if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; } renderCalendar();
    });

    /* ===== MODAL LOTES EN CURSO ===== */
    function openBatchesModal() {
      renderBatchesList();
      document.getElementById("batches-modal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
    }
    function closeBatchesModal() {
      document.getElementById("batches-modal").classList.add("hidden");
      document.body.style.overflow = "";
    }
    function setBatchStatus(id, newStatus) {
      const b = state.batches.find((x) => x.id === id);
      if (!b) return;
      b.status = newStatus;
      b.closedAt = newStatus === "en_preparacion" ? null : toISODate(new Date());
      saveBatches(state.batches);
      renderBatchesList();
      paintHoyBanner();
      showToast(`Estado: ${STATUS_META[newStatus].label}`);
    }
    function duplicateBatch(id) {
      const b = state.batches.find((x) => x.id === id);
      if (!b) return;
      const startISO = toISODate(new Date());
      const r = RECETAS.find((x) => x.id === b.recipeId) || RECETAS[0];
      const profiles = buildTempProfiles(r);
      const prof = profiles.find((p) => p.tempC === b.temp) || profiles[1];
      // El duplicado conserva el destino: si el lote era para el comedero, el nuevo también lo es.
      state.batches.unshift(nuevoLote({
        recipeId: b.recipeId, recipeTitle: b.recipeTitle, startISO, prof, destino: b.destino,
      }));
      saveBatches(state.batches);
      state.batchFilter = "en_preparacion";
      renderBatchesList();
      paintHoyBanner();
      showToast("Lote duplicado como En preparación");
    }
    function renderBatchesList() {
      const wrap = document.getElementById("batches-list");
      const counts = { en_preparacion: 0, completado: 0, descartado: 0 };
      state.batches.forEach((b) => { counts[getBatchStatus(b)]++; });

      const summaryHtml = `
        <div class="batch-summary">
          <div class="batch-stat amber"><div class="lbl">En preparación</div><div class="num">${counts.en_preparacion}</div></div>
          <div class="batch-stat sage"><div class="lbl">Completados</div><div class="num">${counts.completado}</div></div>
          <div class="batch-stat danger"><div class="lbl">Descartados</div><div class="num">${counts.descartado}</div></div>
        </div>
        <div class="batch-toolbar">
          <div class="batch-filters">
            ${[["todos","Todos"], ["en_preparacion","En preparación"], ["completado","Completados"], ["descartado","Descartados"]].map(([id, lbl]) =>
              `<button type="button" class="door-btn ${state.batchFilter === id ? "active" : ""}" data-bfilter="${id}">${lbl}</button>`
            ).join("")}
          </div>
        </div>`;

      const filtered = state.batches.filter((b) => state.batchFilter === "todos" || getBatchStatus(b) === state.batchFilter);

      if (!filtered.length) {
        wrap.innerHTML = summaryHtml + `<div style="text-align:center;padding:28px 10px;"><h4 style="font-size:1.15rem;font-weight:500;">${state.batches.length ? "No hay lotes con este estado" : "Aún no tienes lotes programados"}</h4><p style="font-size:0.84rem;color:var(--muted);">Usa <strong>+ Nuevo lote</strong> o <strong>Planifica</strong> para agendar cualquiera de las 26 recetas.</p></div>`;
      } else {
        wrap.innerHTML = summaryHtml + filtered.map((b) => {
          const rec = RECETAS.find((r) => r.id === b.recipeId);
          const st = getBatchStatus(b);
          const stMeta = STATUS_META[st];
          const total = (b.milestones || []).length || 1;
          const done = (b.milestones || []).filter((m) => m.done).length;
          const pct = Math.round((done / total) * 100);
          return `
            <div class="batch-card ${st}">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="door-dot" style="width:9px;height:9px;border-radius:50%;background:${DOOR_COLOR[rec?.puerta] || "var(--sage)"};display:inline-block;"></span>
                  <h4 style="font-size:1.15rem;font-weight:500;">${esc(b.name)}</h4>
                  <span class="pill ${stMeta.cls}">${stMeta.label}</span>
                </div>
                  <p style="margin:3px 0 0;font-size:0.76rem;color:var(--muted);">${esc(b.recipeTitle)} · ${formatShortDate(b.startISO)} → ${formatShortDate(b.endISO)} · ${b.temp} °C${b.closedAt ? ` · Cierre: ${formatShortDate(b.closedAt)}` : ""}</p>
                </div>
              <div style="margin-top:10px;">
                <div style="display:flex;justify-content:space-between;font-size:0.74rem;font-weight:600;"><span>Hitos completados (${done}/${total})</span><span>${pct}%</span></div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              </div>
              <div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">
                ${(b.milestones || []).map((m, idx) => `
                  <button type="button" class="milestone-row" data-bms="${esc(b.id)}:${idx}">
                    <span style="display:flex;align-items:center;gap:8px;min-width:0;">
                      <span class="check-circle ${m.done ? "done" : ""}" style="width:18px;height:18px;font-size:0.65rem;">✓</span>
                      <span style="font-size:0.8rem;${m.done ? "text-decoration:line-through;color:var(--muted);" : ""}">${esc(m.label)}</span>
                    </span>
                    <span style="font-size:0.72rem;color:var(--muted);font-weight:600;">${formatShortDate(m.dateISO)}</span>
                  </button>`).join("")}
              </div>
              <div style="display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap;">
                <span style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted);">Destino</span>
                <button type="button" class="tech-chip ${b.destino === "humano" ? "selected" : ""}" aria-pressed="${b.destino === "humano"}" data-bdestino="${esc(b.id)}:humano">Mesa</button>
                <button type="button" class="tech-chip ${b.destino === "animal" ? "selected" : ""}" aria-pressed="${b.destino === "animal"}" data-bdestino="${esc(b.id)}:animal">Comedero</button>
                <span style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted);margin-left:auto;">Notas / Resultado</span>
              </div>
              <textarea rows="2" placeholder="Notas de cata, textura, aroma o motivo de descarte..." data-bnote="${esc(b.id)}" style="width:100%;margin-top:6px;padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--surface);font-size:0.8rem;">${esc(b.notes || "")}</textarea>
              <div class="batch-actions">
                ${st === "en_preparacion" ? `
                  <button type="button" class="btn btn-primary btn-sm" data-bstatus="${esc(b.id)}:completado">Completar</button>
                  <button type="button" class="btn btn-sm btn-danger" data-bstatus="${esc(b.id)}:descartado">Descartar</button>
                ` : `
                  <button type="button" class="btn btn-sm" data-bstatus="${esc(b.id)}:en_preparacion">Reabrir</button>
                `}
                <button type="button" class="btn btn-sm" data-bdup="${esc(b.id)}">Duplicar</button>
                <button type="button" class="btn btn-sm btn-danger" data-del-batch="${esc(b.id)}">Eliminar</button>
              </div>
            </div>`;
        }).join("");
      }

      wrap.querySelectorAll("[data-bfilter]").forEach((b) => b.addEventListener("click", () => {
        state.batchFilter = b.dataset.bfilter;
        renderBatchesList();
      }));
      wrap.querySelectorAll("[data-bstatus]").forEach((b) => b.addEventListener("click", () => {
        const [bid, st] = b.dataset.bstatus.split(":");
        setBatchStatus(bid, st);
      }));
      wrap.querySelectorAll("[data-bdup]").forEach((b) => b.addEventListener("click", () => duplicateBatch(b.dataset.bdup)));
      wrap.querySelectorAll("[data-del-batch]").forEach((b) => b.addEventListener("click", () => {
        if (!confirm("¿Eliminar este lote? Esta acción no se puede deshacer.")) return;
        state.batches = state.batches.filter((x) => x.id !== b.dataset.delBatch);
        saveBatches(state.batches);
        renderBatchesList();
        paintHoyBanner();
      }));
      wrap.querySelectorAll("[data-bms]").forEach((b) => b.addEventListener("click", () => {
        const [bid, idx] = b.dataset.bms.split(":");
        toggleMilestoneDone(bid, Number(idx));
        renderBatchesList();
      }));
      wrap.querySelectorAll("[data-bdestino]").forEach((b) => b.addEventListener("click", () => {
        const [bid, destino] = b.dataset.bdestino.split(":");
        const batch = state.batches.find((x) => x.id === bid);
        if (batch) { batch.destino = destino; saveBatches(state.batches); renderBatchesList(); }
      }));
      wrap.querySelectorAll("[data-bnote]").forEach((t) => t.addEventListener("input", () => {
        const batch = state.batches.find((x) => x.id === t.dataset.bnote);
        if (batch) { batch.notes = t.value; saveBatches(state.batches); }
      }));
    }
    document.getElementById("batches-export-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state.batches, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "lotes-alimento-como-medicina-" + toISODate(new Date()) + ".json";
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("Lotes exportados en JSON");
    });
    document.getElementById("batches-import-input").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!Array.isArray(parsed)) throw new Error();
          if (confirm(`Se importarán ${parsed.length} lote(s) y reemplazarán la lista actual. ¿Continuar?`)) {
            state.batches = parsed.map(normalizarLote);
            saveBatches(state.batches);
            renderBatchesList();
            paintHoyBanner();
            showToast("Lotes importados");
          }
        } catch {
          showToast("Archivo JSON inválido");
        }
        e.target.value = "";
      };
      reader.readAsText(file);
    });
    document.getElementById("btn-batches").addEventListener("click", openBatchesModal);
    document.getElementById("batches-close").addEventListener("click", closeBatchesModal);
    document.getElementById("batches-new-btn").addEventListener("click", () => { closeBatchesModal(); openPlannerModal(); });
    document.getElementById("batches-modal").addEventListener("click", (e) => { if (e.target.id === "batches-modal") closeBatchesModal(); });

    /* ===== CALCULADORA ADAPTATIVA ===== */
    // Dueña del ajuste de sal y de dulzor: antes el porcentaje tenía dos dueños (los botones rápidos
    // del hero y la temperatura de la calculadora) y la temperatura ganaba siempre, así que escribir
    // un porcentaje era imposible. Ahora la temperatura recomienda, el campo se edita, y nada toca la
    // receta hasta «Aplicar». El dulzor solo aparece si la receta declaró un edulcorante.
    function openCalcModal() {
      // En la ficha manda el JSON completo: `DB.catalogo` es compacto (id, puerta, salPct, basePesoG,
      // usaSalmuera) y no trae `endulzante`, así que con getRecipe() el bloque de dulzor no nacía nunca.
      const r = DB.receta || getRecipe();
      const conReceta = Boolean(DB.receta);
      const conSal = conReceta && r.usaSalmuera;
      const conDulzor = conReceta && Boolean(r.endulzante);
      const body = document.getElementById("calc-modal-body");
      document.getElementById("calc-modal-eyebrow").textContent = conSal ? "Lactofermentación" : "Escala general";
      document.getElementById("calc-modal-title").textContent = conSal ? "Calculadora Sal / Salmuera" : "Calculadora de sal / proporción";

      const baseW = Math.round((r.basePesoG || 0) * state.scaleFactor);
      let pct = state.saltPctOverride ?? r.salPct ?? 2;
      let dulzor = state.dulzorFactor || 1;

      const salHtml = conSal ? `
        <div class="calc-block">
          <div class="field" style="margin-bottom:14px;">
            <label for="calc-weight">Peso neto del vegetal (g)</label>
            <input id="calc-weight" type="number" min="100" step="50" value="${baseW}" />
          </div>
          <div class="field" style="margin-bottom:14px;">
            <div class="calc-pct-head">
              <label for="calc-pct">Porcentaje de sal</label>
              <span class="pill pill-sage" id="calc-pct-flag">coincide con el recomendado</span>
            </div>
            <input id="calc-pct" type="number" min="0.5" max="10" step="0.1" value="${pct}" />
            <div class="pct-row" role="group" aria-label="Porcentajes habituales">
              ${(DB.presetsSal || []).map((p) => {
                const on = Math.abs(p - pct) < 0.05 ? " on" : "";
                return `<button type="button" class="pct-btn${on}" data-pct=${p}>${fmtDeclarado(p)}%</button>`;
              }).join("")}
            </div>
          </div>
          <div class="field">
            <div style="display:flex;justify-content:space-between;font-size:0.76rem;font-weight:700;margin-bottom:6px;">
              <span>Temperatura ambiente</span>
              <span id="calc-temp-label" style="color:var(--sage);">24 °C</span>
            </div>
            <input id="calc-temp" type="range" min="15" max="32" value="24" style="width:100%;accent-color:var(--sage);" />
          </div>
          <div class="calc-tiles">
            <div class="calc-tile sage"><div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;color:var(--sage);">Salado en seco</div><div class="val" id="calc-dry">—</div><div style="font-size:0.72rem;color:var(--muted);">sal sin yodo</div></div>
            <div class="calc-tile amber"><div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;color:var(--amber);">Salmuera extra</div><div class="val" id="calc-brine">—</div><div style="font-size:0.72rem;color:var(--muted);">en 250 ml agua</div></div>
          </div>
        </div>` : "";

      const dulzorHtml = conDulzor ? `
        <div class="calc-block">
          <div class="calc-pct-head">
            <label for="calc-dulzor">Dulzor del ${esc((ING[r.endulzante] || {}).titulo || "edulcorante")}</label>
            <span class="pill" id="calc-dulzor-label">${DB.etiquetasDulzor[dulzor] || "Estándar"}</span>
          </div>
          <div class="pct-row" id="calc-dulzor" role="group" aria-label="Factores de dulzor">
            ${(DB.presetsDulzor || []).map((f) => {
              const on = f === dulzor ? " on" : "";
              return `<button type="button" class="pct-btn${on}" data-dulzor=${f}>${fmtDeclarado(f)}×</button>`;
            }).join("")}
          </div>
          <p style="margin:8px 0 0;font-size:0.78rem;color:var(--muted);">
            Mueve solo la cantidad de edulcorante de la ficha. Es gusto del comensal, no una dosis.
          </p>
        </div>` : "";

      const aplicarHtml = (conSal || conDulzor)
        ? `<button type="button" class="btn btn-primary" style="width:100%;" id="calc-apply">Aplicar a la receta</button>`
        : "";

      const libreHtml = `
        <div class="calc-block calc-libre">
          <div class="field" style="margin-bottom:14px;">
            <label for="calc-gen-w">Peso o volumen base (g o ml)</label>
            <input id="calc-gen-w" type="number" min="50" step="50" value="1000" />
          </div>
          <div class="field">
            <label for="calc-gen-p">Porcentaje (ej. 2% salmuera, 5% kéfir)</label>
            <input id="calc-gen-p" type="number" min="0.5" max="20" step="0.5" value="2.0" />
          </div>
          <div class="calc-tiles">
            <div class="calc-tile sage" style="grid-column:span 2;"><div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;color:var(--sage);">Cantidad exacta</div><div class="val" id="calc-gen-out">20 g</div><div style="font-size:0.72rem;color:var(--muted);">sobre la base ingresada</div></div>
          </div>
        </div>`;

      body.innerHTML = [salHtml, dulzorHtml, aplicarHtml, libreHtml].filter(Boolean).join("");

      const recomendadoPorTemp = (t) => (t > 25 ? 2.5 : t >= 22 ? 2.2 : 2);
      const pintarSal = () => {
        const w = Math.max(50, Number(document.getElementById("calc-weight").value) || 1000);
        const t = Number(document.getElementById("calc-temp").value) || 24;
        const rec = recomendadoPorTemp(t);
        document.getElementById("calc-temp-label").textContent = `${t} °C · recomendado ${fmt(rec)}%`;
        const flag = document.getElementById("calc-pct-flag");
        const coincide = Math.abs(pct - rec) < 0.05;
        flag.textContent = coincide ? "coincide con el recomendado" : "porcentaje escrito a mano";
        flag.className = `pill ${coincide ? "pill-sage" : "pill-amber"}`;
        document.getElementById("calc-dry").textContent = `${fmt(w * pct / 100)} g`;
        document.getElementById("calc-brine").textContent = `${fmt(250 * pct / 100)} g`;
        body.querySelectorAll("[data-pct]").forEach((b) => b.classList.toggle("on", Math.abs(Number(b.dataset.pct) - pct) < 0.05));
      };
      if (conSal) {
        document.getElementById("calc-weight").addEventListener("input", pintarSal);
        document.getElementById("calc-temp").addEventListener("input", pintarSal);
        document.getElementById("calc-pct").addEventListener("input", () => {
          pct = Number(document.getElementById("calc-pct").value) || 0;
          pintarSal();
        });
        body.querySelectorAll("[data-pct]").forEach((btn) => btn.addEventListener("click", () => {
          pct = Number(btn.dataset.pct);
          document.getElementById("calc-pct").value = String(pct);
          pintarSal();
        }));
        pintarSal();
      }
      const pintarDulzor = () => {
        document.getElementById("calc-dulzor-label").textContent = DB.etiquetasDulzor[dulzor] || "Estándar";
        body.querySelectorAll("[data-dulzor]").forEach((b) => b.classList.toggle("on", Number(b.dataset.dulzor) === dulzor));
      };
      if (conDulzor) {
        body.querySelectorAll("[data-dulzor]").forEach((btn) => btn.addEventListener("click", () => {
          dulzor = Number(btn.dataset.dulzor);
          pintarDulzor();
        }));
        pintarDulzor();
      }
      const aplicar = document.getElementById("calc-apply");
      if (aplicar) aplicar.addEventListener("click", () => {
        state.saltPctOverride = conSal ? pct : state.saltPctOverride;
        state.dulzorFactor = conDulzor ? dulzor : state.dulzorFactor;
        closeCalcModal();
        aplicarEscala();
        const partes = [];
        if (conSal) partes.push(`${fmtDeclarado(pct)}% de sal`);
        if (conDulzor) partes.push(`dulzor ${fmtDeclarado(dulzor)}×`);
        showToast(`Ajustado: ${partes.join(" y ")}`);
      });

      const upd = () => {
        const w = Number(document.getElementById("calc-gen-w").value) || 0;
        const p = Number(document.getElementById("calc-gen-p").value) || 0;
        document.getElementById("calc-gen-out").textContent = `${fmt(w * p / 100)} g`;
      };
      document.getElementById("calc-gen-w").addEventListener("input", upd);
      document.getElementById("calc-gen-p").addEventListener("input", upd);
      document.getElementById("calc-modal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
    }
    function closeCalcModal() {
      document.getElementById("calc-modal").classList.add("hidden");
      document.body.style.overflow = "";
    }
    document.getElementById("btn-calculator").addEventListener("click", openCalcModal);
    document.getElementById("calc-close").addEventListener("click", closeCalcModal);
    document.getElementById("calc-modal").addEventListener("click", (e) => { if (e.target.id === "calc-modal") closeCalcModal(); });

    /* ===== CRONÓMETRO FLOTANTE ===== */
    function updateTimerDisplay() {
      const m = String(Math.floor(state.timerRemainingSec / 60)).padStart(2, "0");
      const s = String(state.timerRemainingSec % 60).padStart(2, "0");
      document.getElementById("timer-display").textContent = `${m}:${s}`;
    }
    function showTimerWidget() { document.getElementById("timer-widget").classList.remove("hidden"); }
    function toggleTimerWidget() { document.getElementById("timer-widget").classList.toggle("hidden"); }
    function setTimerPreset(mins, label) {
      clearInterval(state.timerInterval);
      state.timerRunning = false;
      state.timerTotalSec = mins * 60;
      state.timerRemainingSec = mins * 60;
      document.getElementById("timer-label").textContent = label || "Cronómetro";
      document.getElementById("timer-toggle-btn").textContent = "Iniciar";
      document.getElementById("timer-active-dot").classList.remove("on");
      updateTimerDisplay();
    }
    document.getElementById("timer-presets").innerHTML = [1, 5, 10, 15].map((m) => `<button type="button" class="btn btn-sm" data-tp="${m}">${m} min</button>`).join("");
    document.getElementById("timer-presets").querySelectorAll("[data-tp]").forEach((b) => b.addEventListener("click", () => setTimerPreset(Number(b.dataset.tp), `${b.dataset.tp} min`)));
    document.getElementById("btn-timer").addEventListener("click", toggleTimerWidget);
    document.getElementById("timer-close").addEventListener("click", toggleTimerWidget);
    document.getElementById("timer-reset-btn").addEventListener("click", () => setTimerPreset(Math.max(1, Math.round(state.timerTotalSec / 60)), document.getElementById("timer-label").textContent));
    document.getElementById("timer-toggle-btn").addEventListener("click", () => {
      if (state.timerRunning) {
        clearInterval(state.timerInterval);
        state.timerRunning = false;
        document.getElementById("timer-toggle-btn").textContent = "Reanudar";
        document.getElementById("timer-active-dot").classList.remove("on");
      } else {
        if (state.timerRemainingSec <= 0) state.timerRemainingSec = state.timerTotalSec;
        state.timerRunning = true;
        document.getElementById("timer-toggle-btn").textContent = "Pausar";
        document.getElementById("timer-active-dot").classList.add("on");
        state.timerInterval = setInterval(() => {
          state.timerRemainingSec--;
          updateTimerDisplay();
          if (state.timerRemainingSec <= 0) {
            clearInterval(state.timerInterval);
            state.timerRunning = false;
            document.getElementById("timer-toggle-btn").textContent = "Iniciar";
            document.getElementById("timer-active-dot").classList.remove("on");
            playChime();
            showToast("¡Tiempo completado!");
          }
        }, 1000);
      }
    });

    /* ===== ESCAPE & RENDER ===== */
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDetail();
        closePlannerModal();
        closeCalcModal();
        closeBatchesModal();
        cerrarBitacora();
      }
    });

    /* ===== ENHANCERS DE VISTA ===== */
    // El prototipo leía la vista de <body>; acá la porta el contenedor de la sección porque
    // BrandLayout es dueño del <body> compartido de la marca.
    const contenedorSeccion = document.querySelector(".prep-app");
    const VISTA = (contenedorSeccion && contenedorSeccion.dataset.prepVista) || "";
    const paramsURL = new URLSearchParams(window.location.search);

    // Mismo normalizador que normalizarBusqueda() en src/lib/alimento-reglas.ts: data-buscar ya
    // viene normalizado del servidor, así que solo falta emparejar la consulta escrita por el usuario.
    const normalizar = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");

    function setPasoHecho(idReceta) {
      if (!state.completedSteps[idReceta]) state.completedSteps[idReceta] = new Set();
      return state.completedSteps[idReceta];
    }
    function setIngMarcado(idReceta) {
      if (!state.checkedIngs[idReceta]) state.checkedIngs[idReceta] = new Set();
      return state.checkedIngs[idReceta];
    }

    // Regla única de cantidad (espejo de cantidadEscalada en src/lib/alimento-reglas.ts): la sal de
    // una salmuera se pesa sobre el vegetal en fresco al porcentaje vigente; lo demás multiplica.
    function cantidadAlCliente(entry, receta) {
      const escala = state.scaleFactor || 1;
      if (entry.cantidad == null) return entry.nota || "Al gusto";
      if (entry.ref === "ing-sal" && receta.usaSalmuera && state.saltPctOverride !== null) {
        const pct = state.saltPctOverride ?? receta.salPct ?? 2.0;
        return `${fmt((receta.basePesoG || 0) * escala * (pct / 100))} ${entry.unidad || "g"}`;
      }
      if (entry.ref === receta.endulzante && state.dulzorFactor !== 1) {
        return `${fmt(Math.round(entry.cantidad * escala * state.dulzorFactor * 10) / 10)} ${entry.unidad || "g"}`;
      }
      return `${fmt(Number(entry.cantidad) * escala)} ${entry.unidad || "g"}`;
    }

    // Espejo de rendimiento() en src/lib/alimento-reglas.ts. La capa cliente se sirve con `?url` y no
    // pasa por el bundler, así que no puede importar la regla: se copia y el texto del cálculo queda
    // fijado literalmente en tests/alimento-porcion.test.mjs para que las dos no se separen.
    function rendimientoCliente(escala) {
      const r = DB.receta;
      if (!r) return null;
      const cantidad = Math.round((r.basePesoG || 0) * escala * 10) / 10;
      if (r.sinDosis) return { cantidad, unidad: "", porcion: undefined, porciones: undefined, sinDosis: true };
      const porcion = r.porcionG || r.porcionMl;
      const unidad = r.porcionG ? "g" : r.porcionMl ? "ml" : "";
      const porciones = porcion && cantidad >= porcion ? Math.floor((r.basePesoG || 0) * escala / porcion) : undefined;
      return { cantidad, unidad, porcion, porciones, sinDosis: false };
    }

    // «Hoy toca» vive en el catálogo y en la ficha; los hitos se re pintan tras cualquier cambio
    // de lotes porque el prototipo repintaba la vista entera con render().
    function paintHoyBanner() {
      const cont = document.getElementById("hoy-banner");
      if (!cont) return;
      cont.innerHTML = renderTodayBannerHTML();
      bindTodayBannerEvents();
    }

    function activarVista() {
      if (VISTA === "catalogo") activarCatalogo();
      else if (VISTA === "receta") activarReceta();
      else if (VISTA === "guias") activarGuias();
    }

    function activarCatalogo() {
      const grid = document.getElementById("recipe-grid");
      if (!grid) return;
      const tarjetas = Array.from(grid.querySelectorAll(".prep-tarjeta"));
      const vacio = document.getElementById("empty-msg");

      const activosPorReceta = {};
      state.batches.forEach((b) => {
        if (getBatchStatus(b) !== "en_preparacion") return;
        activosPorReceta[b.recipeId] = (activosPorReceta[b.recipeId] || 0) + 1;
      });
      tarjetas.forEach((t) => {
        const n = activosPorReceta[t.dataset.receta] || 0;
        if (!n) return;
        const pill = document.createElement("span");
        pill.className = "pill pill-slate";
        pill.textContent = `${n} lote(s)`;
        t.querySelector("div").appendChild(pill);
      });

      const pintaGrid = () => {
        const q = normalizar(state.query.trim());
        let visibles = 0;
        tarjetas.forEach((t) => {
          const pasa =
            (state.door === "todas" || t.dataset.puerta === state.door) &&
            (state.dificultad === "todas" || t.dataset.dificultad === state.dificultad) &&
            (state.evidencia === "todas" || t.dataset.evidencia === state.evidencia) &&
            (!q || t.dataset.buscar.includes(q));
          t.hidden = !pasa;
          if (pasa) visibles += 1;
        });
        document.getElementById("results-count").textContent = `${visibles} de ${tarjetas.length} recetas`;
        vacio.hidden = visibles !== 0;
      };

      const entrada = document.getElementById("prep-search");
      const dif = document.getElementById("filter-dif");
      const ev = document.getElementById("filter-ev");
      entrada.addEventListener("input", (e) => { state.query = e.target.value; pintaGrid(); });
      dif.addEventListener("change", (e) => { state.dificultad = e.target.value; pintaGrid(); });
      ev.addEventListener("change", (e) => { state.evidencia = e.target.value; pintaGrid(); });
      document.getElementById("reset-filters").addEventListener("click", () => {
        state.query = ""; state.door = "todas"; state.dificultad = "todas"; state.evidencia = "todas";
        entrada.value = ""; dif.value = "todas"; ev.value = "todas";
        document.querySelectorAll("[data-door]").forEach((b) => b.classList.toggle("active", b.dataset.door === "todas"));
        pintaGrid();
      });
      document.querySelectorAll("[data-door]").forEach((btn) => btn.addEventListener("click", () => {
        state.door = btn.dataset.door;
        document.querySelectorAll("[data-door]").forEach((b) => b.classList.toggle("active", b === btn));
        pintaGrid();
      }));

      const logs = loadLogs();
      const meta = loadMeta();
      const lastExp = meta.lastExportAt ? Date.parse(meta.lastExportAt) : 0;
      const dirty = Number(meta.changesSinceExport) || 0;
      const showBackup = logs.length > 0 && (dirty >= 2 || (lastExp ? (Date.now() - lastExp) / 86400000 : 999) >= 7);
      if (showBackup) {
        document.getElementById("backup-dirty").textContent = dirty;
        document.getElementById("backup-banner").hidden = false;
        document.getElementById("banner-export-btn").addEventListener("click", exportLogs);
      }

      pintaGrid();
    }

    // Escala, sal y dulzor: reescribe solo los textos que cambian con el lote (cantidades, tamaño del
    // lote y porciones) y el estado de los botones. El porcentaje ya no se pinta acá: vive dentro de la
    // calculadora, que es donde se elige.
    function aplicarEscala() {
      const r = DB.receta;
      if (!r) return;
      const escala = state.scaleFactor || 1;
      const salPct = state.saltPctOverride ?? r.salPct ?? 2.0;
      document.querySelectorAll("[data-cantidad-ing]").forEach((el) => {
        const entrada = (r.ingredientes || []).find((i) => i.ref === el.dataset.cantidadIng);
        if (!entrada || entrada.cantidad == null) return;
        el.textContent = cantidadAlCliente(entrada, r);
      });
      const rend = rendimientoCliente(escala);
      const meta = document.querySelector("[data-scale-meta]");
      if (meta) meta.textContent = r.usaSalmuera ? `${fmt(salPct)}% sal` : `${fmt(escala)}×`;
      const rendido = document.querySelector("[data-rendido]");
      // Sin porción numérica no hay unidad que ponerle al lote: se dice como múltiplo de la base.
      if (rendido) rendido.textContent = rend.unidad ? `${fmt(rend.cantidad)} ${rend.unidad}` : `${fmt(escala)}× ${r.baseUnidad || ""}`;
      const porcion = document.querySelector("[data-porcion]");
      if (porcion) porcion.textContent = `${fmt(rend.porcion)} ${rend.unidad}`;
      const porciones = document.querySelector("[data-porciones]");
      if (porciones) porciones.textContent = rend.porciones ? `≈${rend.porciones} porciones` : "la base no alcanza una porción";
      document.querySelectorAll("[data-scale]").forEach((b) => b.classList.toggle("active", Number(b.dataset.scale) === escala));
    }

    // «Tus lotes de esta receta» es la media de la fila de insumos. data-lotes en la fila es lo que
    // decide si los insumos van a una columna (sin lotes) o se parten el ancho con la lista.
    function pintarLotesReceta() {
      const fila = document.querySelector(".insumos-row");
      const cont = document.getElementById("lotes-receta");
      const lista = cont && cont.querySelector("[data-lotes-lista]");
      if (!fila || !lista || !DB.receta) return;
      const r = DB.receta;
      const lotes = state.batches.filter((b) => b.recipeId === r.id);
      const activos = lotes.filter((b) => getBatchStatus(b) === "en_preparacion");
      fila.dataset.lotes = activos.length ? "si" : "no";
      if (!lotes.length) {
        lista.innerHTML = `<p class="lotes-empty" style="margin:0;font-size:0.86rem;color:var(--muted);">
          Los lotes que lleves en este dispositivo aparecen acá. Aún no hay ninguno de ${esc(r.titulo)}:
          se planifican desde el botón de la barra.
        </p>`;
        return;
      }
      lista.innerHTML = lotes.map((b) => {
        const stMeta = STATUS_META[getBatchStatus(b)];
        const total = (b.milestones || []).length || 1;
        const done = (b.milestones || []).filter((m) => m.done).length;
        return `
          <div class="lote-mini ${getBatchStatus(b)}">
            <div class="lote-mini-top">
              <strong>${esc(b.name)}</strong>
              <span class="pill ${stMeta.cls}">${stMeta.label}</span>
            </div>
            <p>${formatShortDate(b.startISO)} → ${formatShortDate(b.endISO)} · ${b.temp} °C · hitos ${done}/${total}</p>
          </div>`;
      }).join("");
    }

    function pintarPasosFicha() {
      const r = DB.receta;
      if (!r) return;
      const hechos = setPasoHecho(r.id);
      document.querySelectorAll("[data-step-card]").forEach((card) => {
        const num = Number(card.dataset.stepCard);
        card.classList.toggle("done", hechos.has(num));
        const btn = card.querySelector("[data-step-toggle]");
        if (btn) btn.classList.toggle("done", hechos.has(num));
      });
      const progreso = document.getElementById("steps-progress-text");
      if (progreso) progreso.textContent = `${hechos.size} / ${(r.pasos || []).length} listos`;
    }

    function pintarIngredientesFicha() {
      const r = DB.receta;
      if (!r) return;
      const marcados = setIngMarcado(r.id);
      document.querySelectorAll("[data-ing-check]").forEach((chk) => {
        chk.checked = marcados.has(chk.dataset.ingCheck);
        const fila = chk.closest(".compact-row-wrap")?.querySelector(".compact-row");
        if (fila) fila.classList.toggle("checked", chk.checked);
      });
    }

    function pintarTipsFicha() {
      const panel = state.tipsTab === "use" ? "tips-use" : "tips-prep";
      ["tips-prep", "tips-use"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.hidden = id !== panel;
      });
      document.querySelectorAll("[data-tips-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tipsTab === state.tipsTab));
    }

    function activarReceta() {
      const r = DB.receta;
      if (!r) return;

      document.querySelectorAll("[data-scale]").forEach((btn) => btn.addEventListener("click", () => {
        state.scaleFactor = Number(btn.dataset.scale);
        aplicarEscala();
      }));
      document.querySelectorAll("[data-ing-check]").forEach((chk) => chk.addEventListener("change", () => {
        const marcados = setIngMarcado(r.id);
        if (chk.checked) marcados.add(chk.dataset.ingCheck); else marcados.delete(chk.dataset.ingCheck);
        const fila = chk.closest(".compact-row-wrap")?.querySelector(".compact-row");
        if (fila) fila.classList.toggle("checked", chk.checked);
      }));
      document.querySelectorAll("[data-detail]").forEach((btn) => btn.addEventListener("click", () => openDetail(btn.dataset.detail, r)));
      document.querySelectorAll("[data-step-toggle]").forEach((btn) => btn.addEventListener("click", () => {
        const hechos = setPasoHecho(r.id);
        const num = Number(btn.dataset.stepToggle);
        if (hechos.has(num)) hechos.delete(num); else hechos.add(num);
        pintarPasosFicha();
      }));
      document.querySelectorAll("[data-start-timer]").forEach((btn) => btn.addEventListener("click", () => {
        setTimerPreset(Number(btn.dataset.startTimer), btn.dataset.timerLabel);
        showTimerWidget();
      }));
      document.querySelectorAll("[data-tips-tab]").forEach((btn) => btn.addEventListener("click", () => {
        state.tipsTab = btn.dataset.tipsTab;
        pintarTipsFicha();
      }));

      document.getElementById("hero-plan-btn").addEventListener("click", openPlannerModal);
      document.getElementById("hero-cook-btn").addEventListener("click", entrarCookMode);

      pintarPasosFicha();
      pintarIngredientesFicha();
      pintarTipsFicha();
      aplicarEscala();
      pintarLotesReceta();
      activarBitacora(r);
    }

    // La bitácora es un modal (BitacoraModal.astro) montado por el esqueleto de la sección. Los modales
    // son hermanos de #app, así que las consultas van al documento: buscándolos dentro del main no los
    // ve y el formulario quedaba mudo. El estado sigue siendo de localStorage, dueño único = acá.
    function activarBitacora(r) {
      const modal = document.getElementById("bitacora-modal");
      if (!modal) return;
      const selectedTags = new Set();
      const pintarBadge = () => {
        const n = loadLogs().filter((x) => x.recipeId === r.id).length;
        document.getElementById("bitacora-count-badge").textContent = n;
      };
      document.querySelectorAll("#log-tags [data-tag]").forEach((btn) => btn.addEventListener("click", () => {
        const t = btn.dataset.tag;
        if (selectedTags.has(t)) selectedTags.delete(t); else selectedTags.add(t);
        btn.classList.toggle("selected", selectedTags.has(t));
      }));
      const paintLogs = () => {
        const items = loadLogs().filter((x) => x.recipeId === r.id);
        const el = document.getElementById("log-list");
        el.innerHTML = items.length ? items.map((l) => `
          <div class="log-entry">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;">
              <div><strong>${esc(l.code)}</strong>${l.temp ? " · " + esc(l.temp) : ""} <span class="pill">${l.status === "archivado" ? "Archivado" : "Activo"}</span></div>
              <button type="button" class="btn btn-sm btn-danger" data-del-log="${esc(l.id)}">Eliminar</button>
            </div>
            <p style="margin:6px 0 0;">${esc(l.note)}</p>
            ${Array.isArray(l.tags) && l.tags.length ? `<div class="tag-picker" style="margin-top:6px;">${l.tags.map((t) => `<span class="pill">${esc(t)}</span>`).join("")}</div>` : ""}
          </div>`).join("") : `<p style="font-size:0.82rem;color:var(--muted);margin:8px 0 0;">Aún no hay entradas guardadas para esta receta.</p>`;
        el.querySelectorAll("[data-del-log]").forEach((b) => b.addEventListener("click", () => {
          saveLogs(loadLogs().filter((x) => x.id !== b.dataset.delLog));
          markDirty();
          paintLogs();
        }));
        pintarBadge();
      };
      paintLogs();
      document.getElementById("log-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const all = loadLogs();
        all.unshift({
          id: Date.now().toString(36),
          recipeId: r.id,
          recipeTitle: r.titulo,
          status: "activo",
          tags: Array.from(selectedTags),
          code: document.getElementById("log-code").value.trim(),
          temp: document.getElementById("log-temp").value.trim(),
          note: document.getElementById("log-note").value.trim(),
          createdAt: new Date().toISOString()
        });
        saveLogs(all);
        markDirty();
        selectedTags.clear();
        document.querySelectorAll("#log-tags [data-tag]").forEach((b) => b.classList.remove("selected"));
        document.getElementById("log-note").value = "";
        paintLogs();
        showToast("Entrada guardada en bitácora");
      });
      document.getElementById("export-json").addEventListener("click", exportLogs);
      document.getElementById("import-json").addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        const msg = document.getElementById("import-status");
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            if (!Array.isArray(parsed)) throw new Error();
            const clean = parsed.filter((x) => x && typeof x.recipeId === "string" && typeof x.note === "string");
            saveLogs(clean);
            paintLogs();
            msg.textContent = `Importadas ${clean.length} entrada(s).`;
          } catch {
            msg.textContent = "Archivo JSON inválido.";
          }
        };
        reader.readAsText(file);
      });
      document.getElementById("btn-bitacora").addEventListener("click", abrirBitacora);
      document.getElementById("bitacora-close").addEventListener("click", cerrarBitacora);
      modal.addEventListener("click", (e) => { if (e.target.id === "bitacora-modal") cerrarBitacora(); });
    }
    function abrirBitacora() {
      document.getElementById("bitacora-modal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
    }
    // Escape corre en las tres vistas y la bitácora solo se monta en la ficha.
    function cerrarBitacora() {
      const m = document.getElementById("bitacora-modal");
      if (m) m.classList.add("hidden");
      document.body.style.overflow = "";
    }

    function activarGuias() {
      const lista = document.getElementById("guides-list");
      if (!lista) return;
      const tarjetas = Array.from(lista.querySelectorAll(".prep-guia"));
      const vacio = document.getElementById("guides-empty");

      const pintaGuias = () => {
        const q = normalizar(state.guideQuery.trim());
        let visibles = 0;
        tarjetas.forEach((t) => {
          const pasa = (state.guideNivel === "todas" || t.dataset.nivel === state.guideNivel) &&
            (!q || t.dataset.buscar.includes(q));
          t.hidden = !pasa;
          if (pasa) visibles += 1;
        });
        if (vacio) vacio.hidden = visibles !== 0;
      };
      document.getElementById("guide-search").addEventListener("input", (e) => {
        state.guideQuery = e.target.value;
        pintaGuias();
      });
      document.querySelectorAll("[data-gnivel]").forEach((btn) => btn.addEventListener("click", () => {
        state.guideNivel = btn.dataset.gnivel;
        document.querySelectorAll("[data-gnivel]").forEach((b) => b.classList.toggle("active", b === btn));
        pintaGuias();
      }));
      pintaGuias();

      // El resaltado llega como query param para que la URL sea compartible e indexable.
      const destacada = paramsURL.get("guia");
      if (destacada) document.getElementById("guide-" + destacada)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    /* ===== MODO "PREPARAR AHORA" ===== */
    // El prototipo pintaba este modo sobre #app y guardaba el lote con campos propios que el modal
    // de lotes no sabía leer. Acá el lote se arma EXACTAMENTE como savePlannedBatch y el paso
    // marcado comparte el mismo Set 1-based que la ficha, para que ambos modos no se pisen.
    function entrarCookMode() {
      state.cookMode = true;
      state.cookStepIdx = 0;
      const cuerpo = document.querySelector("#app > .stack-lg");
      if (cuerpo) cuerpo.hidden = true;
      renderCookMode();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function salirCookMode() {
      state.cookMode = false;
      const cont = document.getElementById("cook-overlay");
      if (cont) { cont.hidden = true; cont.innerHTML = ""; }
      const cuerpo = document.querySelector("#app > .stack-lg");
      if (cuerpo) cuerpo.hidden = false;
      pintarPasosFicha();
      pintarIngredientesFicha();
      aplicarEscala();
    }
    function iconoPaso(step) {
      const tpl = document.getElementById("ico-paso-" + pickStepIcon(step));
      return tpl ? tpl.innerHTML : "";
    }
    function renderCookMode() {
      const r = DB.receta;
      const cont = document.getElementById("cook-overlay");
      if (!r || !cont) return;

      const steps = r.pasos || [];
      const idx = Math.max(0, Math.min(state.cookStepIdx, Math.max(0, steps.length - 1)));
      const step = steps[idx] || { titulo: "Listo", texto: "Preparación completada." };
      const pct = steps.length ? Math.round(((idx + 1) / steps.length) * 100) : 100;
      const escala = state.scaleFactor || 1;
      const hechos = setPasoHecho(r.id);
      const marcados = setIngMarcado(r.id);

      const timeMatch = `${step.titulo || ""} ${step.texto || ""}`.match(/(\d+)\s*(min|minuto|minutos)/i);
      const minsSugeridas = timeMatch ? Number(timeMatch[1]) : 5;

      cont.hidden = false;
      cont.innerHTML = `
        <div class="cook-shell">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="exit-cook">← Volver a la ficha completa</button>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" id="cook-timer-btn">⏱ Cronómetro (${minsSugeridas} min)</button>
              <button type="button" class="btn btn-sm" id="cook-plan-btn">+ Planificar lote</button>
            </div>
          </div>

          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="pill pill-sage">Preparar ahora · ${esc(r.titulo)}</span>
              <span style="font-size:0.84rem;font-weight:700;color:var(--muted);">Paso ${idx + 1} de ${steps.length}</span>
            </div>
            <div class="cook-progress-track"><div class="cook-progress-fill" style="width:${pct}%"></div></div>
          </div>

          <section class="cook-step-box">
            <div class="cook-step-head">
              ${iconoPaso(step)}
              <h2>${esc(step.titulo || `Paso ${idx + 1}`)}</h2>
            </div>
            <p>${esc(step.texto || "")}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:22px;flex-wrap:wrap;">
              <button type="button" class="btn" id="cook-prev" ${idx === 0 ? "disabled" : ""}>← Anterior</button>
              <button type="button" class="btn btn-sm" id="cook-mark-step">${hechos.has(idx + 1) ? "✓ Paso completado" : "Marcar paso"}</button>
              ${idx < steps.length - 1
                ? `<button type="button" class="btn btn-primary" id="cook-next">Siguiente paso →</button>`
                : `<span class="pill pill-sage">Último paso ✓</span>`}
            </div>
          </section>

          <section class="card" style="padding:20px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <h3 style="font-size:1.2rem;font-weight:500;">Ingredientes (escala ×${fmt(escala)})</h3>
              <button type="button" class="btn btn-sm" id="cook-reset-checks">Desmarcar</button>
            </div>
            ${(r.ingredientes || []).map((ing) => {
              const info = ING[ing.ref];
              const nombre = info ? info.titulo : ing.ref;
              const activo = marcados.has(ing.ref);
              return `
                <label class="cook-check-row ${activo ? "done" : ""}">
                  <input type="checkbox" data-cook-ing="${esc(ing.ref)}" ${activo ? "checked" : ""} />
                  <span style="flex:1;">${esc(nombre)}</span>
                  <strong style="color:var(--sage-dark);">${esc(cantidadAlCliente(ing, r))}</strong>
                </label>`;
            }).join("")}
          </section>

          ${idx === steps.length - 1 ? `
            <section class="card" style="padding:20px;display:flex;flex-direction:column;gap:12px;">
              <h3 style="font-size:1.25rem;font-weight:500;">Guardar en la Bitácora de lotes</h3>
              <label for="cook-quick-note" style="font-size:0.86rem;font-weight:600;color:var(--muted);">Nota rápida de este lote (aroma, textura, temperatura, ajustes)</label>
              <textarea id="cook-quick-note" rows="3" style="width:100%;border:1px solid var(--border);border-radius:10px;padding:10px;font-family:inherit;font-size:0.95rem;" placeholder="Ej. Quedó bien sumergido con peso de vidrio, temperatura ambiente ~22 °C..."></textarea>
              <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-primary" id="cook-save-batch">Guardar lote activo y abrir bitácora</button>
              </div>
            </section>` : ""}
        </div>
      `;

      document.getElementById("exit-cook").addEventListener("click", salirCookMode);
      document.getElementById("cook-timer-btn").addEventListener("click", () => {
        showTimerWidget();
        setTimerPreset(minsSugeridas, `${r.titulo} · Paso ${idx + 1}`);
      });
      document.getElementById("cook-plan-btn").addEventListener("click", openPlannerModal);
      const prev = document.getElementById("cook-prev");
      if (prev) prev.addEventListener("click", () => { state.cookStepIdx = Math.max(0, idx - 1); renderCookMode(); });
      const next = document.getElementById("cook-next");
      if (next) next.addEventListener("click", () => { state.cookStepIdx = Math.min(steps.length - 1, idx + 1); renderCookMode(); });
      const marca = document.getElementById("cook-mark-step");
      if (marca) marca.addEventListener("click", () => {
        if (hechos.has(idx + 1)) hechos.delete(idx + 1); else hechos.add(idx + 1);
        renderCookMode();
      });
      document.getElementById("cook-reset-checks").addEventListener("click", () => {
        marcados.clear();
        renderCookMode();
      });
      cont.querySelectorAll("[data-cook-ing]").forEach((cb) => cb.addEventListener("change", () => {
        if (cb.checked) marcados.add(cb.dataset.cookIng); else marcados.delete(cb.dataset.cookIng);
        cb.closest(".cook-check-row").classList.toggle("done", cb.checked);
      }));

      const guarda = document.getElementById("cook-save-batch");
      if (guarda) guarda.addEventListener("click", () => {
        const nota = (document.getElementById("cook-quick-note").value || "").trim();
        const startISO = toISODate(new Date());
        const profiles = buildTempProfiles(r);
        const prof = profiles.find((p) => p.tempC === state.plannerTemp) || profiles[1] || profiles[0];
        state.batches.unshift(nuevoLote({
          recipeId: r.id, recipeTitle: r.titulo, startISO, prof, notes: nota,
        }));
        saveBatches(state.batches);
        showToast("Lote guardado en la bitácora");
        salirCookMode();
        openBatchesModal();
      });
    }

    /* ===== INIT ===== */
    document.getElementById("batches-count-badge").textContent = countActiveBatches(state.batches);
    if (DB.receta) {
      state.slug = DB.receta.id;
    }
    paintHoyBanner();
    activarVista();
  })();
