(function () {
    "use strict";
    const DB = JSON.parse(document.getElementById("acm-data").textContent);
    const RECETAS = DB.recetas;
    const ING = DB.ingredientes;
    const HER = DB.herramientas;
    const TEC = DB.tecnicas;
    const TIPS = DB.tips;
    const GUIAS = DB.guias;
    const FUENTES = DB.fuentes;

    const BATCHES_KEY = "acm_v33_batches";
    const LOGS_KEY = "acm_v3_logs";
    const META_KEY = "acm_v3_meta";

    const PUERTAS = [
      { id: "todas", nombre: "Todas", color: "#3F5E4D" },
      { id: "cultivar", nombre: "Cultivar", color: "#3F5E4D" },
      { id: "activar", nombre: "Activar y combinar", color: "#3E5C76" },
      { id: "extraer", nombre: "Extraer", color: "#B87B3B" },
      { id: "conservar", nombre: "Conservar", color: "#5D6660" }
    ];
    const DOOR_COLOR = Object.fromEntries(PUERTAS.map((p) => [p.id, p.color]));

    const ARCHIVE_TAGS = [
      "En su punto", "Muy ácido", "Suave", "Crujiente",
      "Blando", "Muy salado", "Falto de sal", "Con buen gas", "Repetir"
    ];

    const SAFETY_BY_DOOR = {
      cultivar: {
        ok: ["Aroma fresco a planta o tierra húmeda limpia", "Pelitos blancos finos en la raíz (pelos radiculares)", "Burbujas suaves o color uniforme"],
        warn: ["Superficie seca o germinación lenta: ajustar enjuagues o humedad", "Drenaje lento: inclinar el recipiente para evitar encharque"],
        bad: ["Olor agrio, amoniacal o a humedad podrida", "Babosidad pegajosa o moho algodonoso gris/negro/verde"]
      },
      activar: {
        ok: ["Aroma limpio, color vivo y textura firme según la preparación", "Integración homogénea de grasas, cítricos o especias"],
        warn: ["No sobrecalentar enzimas sensibles (ajo, mostaza, limón)", "Respetar tiempos de enfriado rápido (≤ 2 h) antes de refrigerar"],
        bad: ["Olor rancio, agrio no deseado o presencia de moho", "Alimentos con almidón dejados toda la noche fuera de la nevera"]
      },
      extraer: {
        ok: ["Aroma fresco característico de la planta/ingrediente", "Color natural estable y sedimentos finos al fondo"],
        warn: ["Separación de fases o enturbiamiento leve: agitar o filtrar nuevamente", "Exposición a calor o luz directa: mover a lugar fresco y oscuro"],
        bad: ["Moho visible en superficie o cuello del frasco", "Olor fermentado no deseado o rancio intenso"]
      },
      conservar: {
        ok: ["Sólidos completamente sumergidos bajo el medio de conservación", "Aroma limpio, ácido o especiado según la receta"],
        warn: ["Descenso del nivel de líquido: rellenar con medio fresco para cubrir", "Temperatura ambiente alta (>26 °C): vigilar antes o refrigerar"],
        bad: ["Moho peludo de cualquier color sobre la superficie", "Olor fétido, viscosidad anormal o tapa abombada con mal olor"]
      }
    };

    const STEP_SVGS = {
      chop: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#EDF2EE"/><path d="M22 46c0-11 8-20 18-20s18 9 18 20H22z" fill="#FFFFFF" stroke="#3F5E4D" stroke-width="2"/><path d="M30 33l4 13M40 28v18M50 33l-4 13" stroke="#B87B3B" stroke-width="1.8" stroke-linecap="round"/><path d="M18 52h44" stroke="#3F5E4D" stroke-width="2" stroke-linecap="round"/></svg>`,
      salt: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#FBF3EA"/><path d="M24 38c0 12 7 18 16 18s16-6 16-18H24z" fill="#FFFFFF" stroke="#3F5E4D" stroke-width="2"/><circle cx="33" cy="25" r="2" fill="#B87B3B"/><circle cx="41" cy="21" r="1.8" fill="#B87B3B"/><circle cx="48" cy="27" r="2" fill="#B87B3B"/><circle cx="39" cy="31" r="1.5" fill="#3F5E4D"/></svg>`,
      jar: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#FBF3EA"/><rect x="27" y="22" width="26" height="38" rx="5" fill="#FFFFFF" stroke="#3F5E4D" stroke-width="2"/><rect x="30" y="34" width="20" height="23" rx="2" fill="#EDF2EE"/><line x1="30" y1="30" x2="50" y2="30" stroke="#B87B3B" stroke-width="3" stroke-linecap="round"/><path d="M31 18h18" stroke="#3F5E4D" stroke-width="2.5" stroke-linecap="round"/></svg>`,
      bubbles: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#EDF2EE"/><rect x="27" y="22" width="26" height="38" rx="5" fill="#FFFFFF" stroke="#3F5E4D" stroke-width="2"/><circle cx="35" cy="46" r="2.2" fill="#B87B3B"/><circle cx="44" cy="40" r="1.8" fill="#B87B3B"/><circle cx="39" cy="33" r="1.4" fill="#3F5E4D"/><circle cx="46" cy="50" r="1.6" fill="#3F5E4D"/><path d="M31 18h18" stroke="#3F5E4D" stroke-width="2.5" stroke-linecap="round"/></svg>`,
      rinse: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#EEF3F7"/><path d="M40 20c5 8 11 15 11 22a11 11 0 1 1-22 0c0-7 6-14 11-22z" fill="#FFFFFF" stroke="#3E5C76" stroke-width="2"/><path d="M34 45a6 6 0 0 0 6 6" stroke="#B87B3B" stroke-width="2" stroke-linecap="round"/></svg>`,
      heat: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#FBF3EA"/><path d="M24 38h32v14a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8V38z" fill="#FFFFFF" stroke="#B87B3B" stroke-width="2"/><path d="M32 30c0-4 3-5 3-9M40 30c0-4 3-5 3-9M48 30c0-4 3-5 3-9" stroke="#3F5E4D" stroke-width="2" stroke-linecap="round"/></svg>`,
      sprout: `<svg viewBox="0 0 80 80" class="step-svg" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#EDF2EE"/><path d="M40 56V32" stroke="#3F5E4D" stroke-width="2.5" stroke-linecap="round"/><path d="M40 38c0-9 10-14 16-12-2 8-8 14-16 12z" fill="#3F5E4D" opacity="0.2" stroke="#3F5E4D" stroke-width="2"/><path d="M40 42c0-8-9-12-15-10 2 7 7 12 15 10z" fill="#B87B3B" opacity="0.25" stroke="#B87B3B" stroke-width="2"/></svg>`
    };

    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
    const fmt = (v) => Number.isInteger(v) ? String(v) : (Math.round(v * 10) / 10).toString().replace(/\.0$/, "").replace(".", ",");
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

    const loadBatches = () => { try { return JSON.parse(localStorage.getItem(BATCHES_KEY) || "[]"); } catch { return []; } };
    const getBatchStatus = (b) => b?.status || "en_preparacion";
    const STATUS_META = {
      en_preparacion: { label: "En preparación", cls: "pill-amber" },
      completado: { label: "Completado", cls: "pill-sage" },
      descartado: { label: "Descartado", cls: "pill-danger" }
    };
    const countActiveBatches = (list) => (list || []).filter((b) => getBatchStatus(b) === "en_preparacion").length;
    const saveBatches = (list) => {
      localStorage.setItem(BATCHES_KEY, JSON.stringify(list));
      document.getElementById("batches-count-badge").textContent = countActiveBatches(list);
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

    const getRelatedGuides = (recipe) => {
      const rSources = new Set(recipe.sources || []);
      if (!rSources.size) return [];
      return Object.values(GUIAS).filter((g) => (g.sources || []).some((sid) => rSources.has(sid)));
    };

    const DIFFS = Array.from(new Set(RECETAS.map((r) => r.dificultad).filter(Boolean)));
    const EVIDENCIAS = Array.from(new Set(RECETAS.map((r) => r.evidencia).filter(Boolean)));

    const state = {
      view: "catalogo",
      door: "todas",
      dificultad: "todas",
      evidencia: "todas",
      query: "",
      slug: null,
      scaleFactor: 1,
      saltPctOverride: null,
      tipsTab: "prep",
      completedSteps: {},
      checkedIngs: {},
      guideQuery: "",
      guideNivel: "todas",
      guideHighlight: null,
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

    /* ===== ROUTING ===== */
    function updateNavActive() {
      document.getElementById("nav-catalogo").classList.toggle("active", state.view === "catalogo" || state.view === "receta");
      document.getElementById("nav-guias").classList.toggle("active", state.view === "guias");
      const r = getRecipe();
      document.getElementById("btn-calculator-label").textContent = (state.view === "receta" && r.usaSalmuera) ? "Sal/Salmuera" : "Calculadora";
    }

    function syncHash() {
      let target = "#catalogo";
      if (state.view === "receta" && state.slug) target = "#receta/" + encodeURIComponent(state.slug);
      else if (state.view === "guias") target = state.guideHighlight ? "#guias/" + encodeURIComponent(state.guideHighlight) : "#guias";
      if (window.location.hash !== target) history.pushState(null, "", target);
    }

    function applyHash(hashStr) {
      const h = (hashStr || "").replace(/^#/, "");
      if (h.startsWith("receta/")) {
        const slug = decodeURIComponent(h.slice(7));
        if (RECETAS.some((x) => x.id === slug)) {
          state.view = "receta";
          state.slug = slug;
          state.scaleFactor = 1;
          state.saltPctOverride = null;
          state.tipsTab = "prep";
          render();
          return;
        }
      } else if (h === "guias" || h.startsWith("guias/")) {
        state.view = "guias";
        state.guideHighlight = h.startsWith("guias/") ? decodeURIComponent(h.slice(6)) : null;
        render();
        return;
      }
      state.view = "catalogo";
      render();
    }

    function go(view, opts = {}) {
      state.view = view;
      if (opts.slug !== undefined) {
        state.slug = opts.slug;
        state.scaleFactor = 1;
        state.saltPctOverride = null;
        state.tipsTab = "prep";
        state.cookStepIdx = 0;
        if (opts.cookMode === undefined) state.cookMode = false;
      }
      if (opts.cookMode !== undefined) {
        state.cookMode = Boolean(opts.cookMode);
      }
      if (opts.guideHighlight !== undefined) state.guideHighlight = opts.guideHighlight;
      else if (view !== "guias") state.guideHighlight = null;
      syncHash();
      render();
      if (!opts.guideHighlight) window.scrollTo({ top: 0, behavior: "auto" });
    }

    window.addEventListener("hashchange", () => applyHash(window.location.hash));
    document.getElementById("brand-home").addEventListener("click", (e) => { e.preventDefault(); go("catalogo"); });
    document.getElementById("nav-catalogo").addEventListener("click", () => go("catalogo"));
    document.getElementById("nav-guias").addEventListener("click", () => go("guias", { guideHighlight: null }));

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
                    <span style="width:7px;height:7px;border-radius:50%;background:${DOOR_COLOR[rec?.puerta] || "#3F5E4D"};display:inline-block;"></span>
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
        render();
      }));
    }

    /* ===== VISTA CATALOGO ===== */
    function renderCatalogo() {
      const activeByRecipe = {};
      state.batches.forEach((b) => { activeByRecipe[b.recipeId] = (activeByRecipe[b.recipeId] || 0) + 1; });
      const logs = loadLogs();
      const meta = loadMeta();
      const lastExp = meta.lastExportAt ? Date.parse(meta.lastExportAt) : 0;
      const dirty = Number(meta.changesSinceExport) || 0;
      const showBackup = logs.length > 0 && (dirty >= 2 || (lastExp ? (Date.now()-lastExp)/86400000 : 999) >= 7);

      app.innerHTML = `
        <div class="stack-lg">
          <section class="card paper-subtle catalog-hero">
            <div class="eyebrow"><span class="eyebrow-dot"></span>Recetario vivo por evidencia</div>
            <h1>Alimento como medicina</h1>
            <p class="catalog-lead">Cuatro puertas conceptuales y 26 recetas actualizadas con la ficha editorial compacta: bloques interactivos, drawer técnico lateral, escala en vivo, pasos con cronómetro, semáforo de inocuidad y programador de lotes.</p>
            <div class="stats-row">
              <span class="pill pill-sage">${RECETAS.length} recetas</span>
              <span class="pill">${Object.keys(ING).length} ingredientes</span>
              <span class="pill">${Object.keys(HER).length} herramientas</span>
              <span class="pill">${Object.keys(TEC).length} técnicas</span>
              <span class="pill">${Object.keys(TIPS).length} micro-tips</span>
              <span class="pill">${Object.keys(GUIAS).length} guías</span>
              <span class="pill">${Object.keys(FUENTES).length} fuentes</span>
            </div>
            <input id="search-input" class="search-input" type="search" placeholder="Buscar por receta, ingrediente, técnica u objetivo..." value="${esc(state.query)}" />
            <div class="doors-row" role="group" aria-label="Puertas conceptuales">
              ${PUERTAS.map((p) => `<button type="button" class="door-btn ${state.door === p.id ? "active" : ""}" data-door="${p.id}">${esc(p.nombre)}</button>`).join("")}
            </div>
            <div class="filters-row">
              <select id="filter-dif" class="filter-select" aria-label="Filtrar por dificultad">
                <option value="todas">Dificultad: Todas</option>
                ${DIFFS.map((d) => `<option value="${esc(d)}" ${state.dificultad === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
              </select>
              <select id="filter-ev" class="filter-select" aria-label="Filtrar por evidencia">
                <option value="todas">Evidencia: Todas</option>
                ${EVIDENCIAS.map((ev) => `<option value="${esc(ev)}" ${state.evidencia === ev ? "selected" : ""}>${esc(ev)}</option>`).join("")}
              </select>
              <button type="button" class="btn-link" id="reset-filters">Limpiar filtros</button>
              <span id="results-count" style="font-size:0.78rem;color:var(--muted);margin-left:auto;"></span>
            </div>
          </section>

          ${showBackup ? `
            <div class="card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:var(--amber-light);border-color:rgba(184,123,59,0.35);">
              <span style="font-size:0.84rem;">Respaldo sugerido: <strong>${dirty}</strong> cambio(s) en tu bitácora sin exportar.</span>
              <button type="button" class="btn btn-primary btn-sm" id="banner-export-btn">Exportar JSON</button>
            </div>` : ""}

          ${renderTodayBannerHTML()}

          <section id="recipe-grid" class="recipe-grid"></section>
        </div>
      `;

      bindTodayBannerEvents();
      document.getElementById("banner-export-btn")?.addEventListener("click", exportLogs);

      const paintGrid = () => {
        const q = state.query.trim().toLowerCase();
        const filtered = RECETAS.filter((r) => {
          if (state.door !== "todas" && r.puerta !== state.door) return false;
          if (state.dificultad !== "todas" && r.dificultad !== state.dificultad) return false;
          if (state.evidencia !== "todas" && r.evidencia !== state.evidencia) return false;
          if (!q) return true;
          const ingText = (r.ingredientes || []).map((i) => ING[i.ref]?.titulo || "").join(" ");
          const tecText = (r.tecnicas || []).map((id) => TEC[id]?.titulo || "").join(" ");
          const tipText = (r.tips || []).map((id) => TIPS[id]?.titulo || "").join(" ");
          return `${r.titulo} ${r.subtitulo} ${(r.objetivos||[]).join(" ")} ${ingText} ${tecText} ${tipText}`.toLowerCase().includes(q);
        });
        document.getElementById("results-count").textContent = `${filtered.length} de ${RECETAS.length} recetas`;
        const grid = document.getElementById("recipe-grid");
        grid.innerHTML = filtered.length ? filtered.map((r) => {
          const nActive = activeByRecipe[r.id] || 0;
          return `
            <button type="button" class="recipe-card" data-open="${esc(r.id)}">
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <span class="pill pill-sage">${esc(r.puertaLabel)}</span>
                <span class="pill pill-amber">${esc(r.evidencia)}</span>
                ${nActive ? `<span class="pill pill-slate">${nActive} lote(s)</span>` : ""}
              </div>
              <h3>${esc(r.titulo)}</h3>
              <p>${esc(r.subtitulo)}</p>
              <div class="recipe-card-foot">
                <span>${esc(r.dificultad)} · ${esc(r.tiempoActivo)}</span>
                <span>${esc(r.tiempoTotal)}</span>
              </div>
            </button>`;
        }).join("") : `<p style="color:var(--muted);">No hay recetas que coincidan con tu búsqueda.</p>`;
        grid.querySelectorAll("[data-open]").forEach((btn) => btn.addEventListener("click", () => go("receta", { slug: btn.dataset.open })));
      };
      paintGrid();

      document.getElementById("search-input").addEventListener("input", (e) => { state.query = e.target.value; paintGrid(); });
      document.getElementById("filter-dif").addEventListener("change", (e) => { state.dificultad = e.target.value; paintGrid(); });
      document.getElementById("filter-ev").addEventListener("change", (e) => { state.evidencia = e.target.value; paintGrid(); });
      document.getElementById("reset-filters").addEventListener("click", () => {
        state.door = "todas"; state.dificultad = "todas"; state.evidencia = "todas"; state.query = "";
        renderCatalogo();
      });
      app.querySelectorAll("[data-door]").forEach((btn) => btn.addEventListener("click", () => {
        state.door = btn.dataset.door;
        app.querySelectorAll("[data-door]").forEach((b) => b.classList.toggle("active", b === btn));
        paintGrid();
      }));
    }

    /* ===== VISTA FICHA DE RECETA (FORMATO V2 COMPLETO) ===== */
    function renderReceta(slug) {
      const r = RECETAS.find((x) => x.id === slug);
      if (!r) return go("catalogo");

      const currentSaltPct = state.saltPctOverride !== null ? state.saltPctOverride : (r.salPct || 2.0);
      const doneSteps = state.completedSteps[r.id] || new Set();
      state.completedSteps[r.id] = doneSteps;
      const checkedIngs = state.checkedIngs[r.id] || new Set();
      state.checkedIngs[r.id] = checkedIngs;

      const doorColor = DOOR_COLOR[r.puerta] || "#3F5E4D";
      const doorSafety = SAFETY_BY_DOOR[r.puerta] || SAFETY_BY_DOOR.conservar;
      const relatedGuides = getRelatedGuides(r);

      const useTips = (r.tips || []).filter((id) => {
        const tip = TIPS[id];
        return tip && /serv|plat|bebid|toma|com|guard|nevera|frío|frio|arroz|calor|conserv/i.test(`${tip.titulo} ${tip.detalle}`);
      });
      const prepTips = (r.tips || []).filter((id) => !useTips.includes(id));
      const activeTipsList = state.tipsTab === "use" ? (useTips.length ? useTips : []) : prepTips;

      const scaledText = (entry) => {
        const isSalt = entry.ref === "ing-sal" && r.usaSalmuera && state.saltPctOverride !== null;
        const qty = isSalt
          ? (r.basePesoG * state.scaleFactor * (currentSaltPct / 100))
          : (entry.cantidad * state.scaleFactor);
        return `${fmt(qty)} ${entry.unidad}`;
      };

      const iconDot = `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style="color:var(--sage)"><circle cx="12" cy="12" r="6"/></svg>`;
      const iconSq = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--charcoal)"><rect x="4" y="4" width="16" height="16" rx="3"/></svg>`;
      const iconStar = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--amber)"><path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8l5.5-.8L12 3z"/></svg>`;
      const iconInfo = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--sage)"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>`;
      const chevSvg = `<span class="chev-circle"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg></span>`;

      app.innerHTML = `
        <button type="button" class="back-btn" id="btn-back">← Volver al catálogo</button>

        <div class="stack-lg">
          <!-- 1. CABECERA DE LA RECETA -->
          <section class="card paper-subtle recipe-hero">
            <div class="recipe-hero-main">
              <div class="eyebrow">
                <span class="eyebrow-dot" style="background:${doorColor}"></span>
                <span>${esc(r.puertaLabel)} · ${esc(r.evidencia)}</span>
              </div>
              <h1>${esc(r.titulo)}</h1>
              <p class="recipe-subtitle">${esc(r.subtitulo)}</p>
              <div class="chips-row">
                <span class="pill">Dificultad: ${esc(r.dificultad)}</span>
                <span class="pill">Activo: ${esc(r.tiempoActivo)}</span>
                <span class="pill">Ciclo: ${esc(r.tiempoTotal)}</span>
                <span class="pill">Temp: ${esc(r.tempIdeal)}</span>
                <span class="pill pill-sage">Base: ${esc(r.baseUnidad)}</span>
              </div>
            </div>

            <!-- Escala en vivo -->
            <div class="scale-card">
              <div class="scale-card-head">
                <span class="scale-title">Escala del lote</span>
                <span class="scale-meta">${r.usaSalmuera ? `${fmt(currentSaltPct)}% sal` : `${fmt(state.scaleFactor)}×`}</span>
              </div>
              <div class="scale-presets" role="group" aria-label="Escala de la receta">
                ${[0.5, 1, 2, 3].map((f) => `<button type="button" class="scale-btn ${state.scaleFactor === f ? "active" : ""}" data-scale="${f}">${f}×</button>`).join("")}
              </div>
              <div class="scale-quick">
                ${r.usaSalmuera
                  ? `<span>Ajuste sal:</span><div>${[2.0, 2.2, 2.5].map((p) => `<button type="button" class="quick-pct-btn ${Math.abs(currentSaltPct - p) < 0.05 ? "active" : ""}" data-pct="${p}">${fmt(p)}%</button>`).join("")}</div>`
                  : `<span>Rinde:</span><strong style="color:var(--charcoal);">${fmt(r.basePesoG * state.scaleFactor)} (${esc(r.baseUnidad)})</strong>`}
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
                <button type="button" class="btn btn-primary btn-sm" id="hero-cook-btn" style="width:100%;">▶ Preparar ahora (paso a paso)</button>
                <button type="button" class="btn btn-sm" id="hero-plan-btn" style="width:100%;">+ Planificar este lote</button>
              </div>
            </div>
          </section>

          ${renderTodayBannerHTML()}

          <!-- 2. BLOQUES COMPACTOS (2x2) -->
          <section class="grid-2x2" aria-label="Elementos de la receta">
            <!-- INGREDIENTES -->
            <div class="card" style="padding:20px 22px;">
              <div class="block-head">
                <div class="block-title-wrap">
                  <span class="block-icon" style="background:var(--sage-light);color:var(--sage);">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3a6 6 0 0 0-6 6c0 4.5 6 12 6 12s6-7.5 6-12a6 6 0 0 0-6-6z"/><circle cx="12" cy="9" r="2"/></svg>
                  </span>
                  <h2>Ingredientes</h2>
                </div>
                <span class="block-hint">Toca para detalle</span>
              </div>
              <ul class="compact-list">
                ${(r.ingredientes || []).map((entry) => {
                  const ing = ING[entry.ref];
                  if (!ing) return "";
                  const chk = checkedIngs.has(entry.ref);
                  return `
                    <li>
                      <div class="compact-row-wrap">
                        <input type="checkbox" class="ing-check" data-ing-check="${esc(entry.ref)}" ${chk ? "checked" : ""} aria-label="Marcar ${esc(ing.titulo)}" />
                        <button type="button" class="compact-row ${chk ? "checked" : ""}" data-detail="ing:${esc(entry.ref)}">
                          <span class="compact-row-left">${iconDot}<span class="compact-row-title">${esc(ing.titulo)}</span></span>
                          <span class="compact-row-right"><span class="compact-row-meta">${esc(scaledText(entry))}</span>${chevSvg}</span>
                        </button>
                      </div>
                    </li>`;
                }).join("")}
              </ul>
            </div>

            <!-- HERRAMIENTAS -->
            <div class="card" style="padding:20px 22px;">
              <div class="block-head">
                <div class="block-title-wrap">
                  <span class="block-icon" style="background:var(--ivory);border:1px solid var(--border);color:var(--charcoal);">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                  </span>
                  <h2>Herramientas</h2>
                </div>
                <span class="block-hint">Toca para detalle</span>
              </div>
              <ul class="compact-list">
                ${(r.herramientas || []).map((hid) => {
                  const h = HER[hid];
                  if (!h) return "";
                  return `
                    <li>
                      <button type="button" class="compact-row" data-detail="her:${esc(hid)}">
                        <span class="compact-row-left">${iconSq}<span class="compact-row-title">${esc(h.titulo)}</span></span>
                        <span class="compact-row-right"><span class="compact-row-meta">Equipo</span>${chevSvg}</span>
                      </button>
                    </li>`;
                }).join("")}
              </ul>
            </div>

            <!-- TÉCNICAS -->
            <div class="card" style="padding:20px 22px;">
              <div class="block-head">
                <div class="block-title-wrap">
                  <span class="block-icon" style="background:var(--amber-light);color:var(--amber);">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
                  </span>
                  <h2>Técnicas</h2>
                </div>
                <span class="block-hint">Toca para detalle</span>
              </div>
              <ul class="compact-list">
                ${(r.tecnicas || []).map((tid) => {
                  const t = TEC[tid];
                  if (!t) return "";
                  return `
                    <li>
                      <button type="button" class="compact-row" data-detail="tec:${esc(tid)}">
                        <span class="compact-row-left">${iconStar}<span class="compact-row-title">${esc(t.titulo)}</span></span>
                        <span class="compact-row-right"><span class="compact-row-meta">${esc(t.evidencia)}</span>${chevSvg}</span>
                      </button>
                    </li>`;
                }).join("")}
              </ul>
            </div>

            <!-- RECOMENDACIONES Y TIPS -->
            <div class="card" style="padding:20px 22px;">
              <div class="block-head">
                <div class="block-title-wrap">
                  <span class="block-icon" style="background:var(--sage-light);color:var(--sage);">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>
                  </span>
                  <h2>Recomendaciones y Tips</h2>
                </div>
                <div class="mini-tabs" role="tablist">
                  <button type="button" class="mini-tab ${state.tipsTab === "prep" ? "active" : ""}" data-tips-tab="prep">Preparación</button>
                  <button type="button" class="mini-tab ${state.tipsTab === "use" ? "active" : ""}" data-tips-tab="use">Uso y consumo</button>
                </div>
              </div>
              <ul class="compact-list">
                ${activeTipsList.length ? activeTipsList.map((tipId) => {
                  const tip = TIPS[tipId];
                  if (!tip) return "";
                  return `
                    <li>
                      <button type="button" class="compact-row" data-detail="tip:${esc(tipId)}">
                        <span class="compact-row-left">${iconInfo}<span class="compact-row-title">${esc(tip.titulo)}</span></span>
                        <span class="compact-row-right"><span class="compact-row-meta">${esc(tip.evidencia || tip.tipo)}</span>${chevSvg}</span>
                      </button>
                    </li>`;
                }).join("") : `<li style="padding:14px 4px;font-size:0.84rem;color:var(--muted);">No hay tips específicos en esta pestaña para esta receta.</li>`}
              </ul>
            </div>
          </section>

          <!-- 3. PASOS DE PREPARACIÓN -->
          <section class="stack-md" aria-label="Pasos de preparación">
            <div class="steps-head">
              <div>
                <h2>Pasos de preparación</h2>
                <p>Instrucciones directas. Pulsa cualquier chip para abrir su ficha técnica en el panel lateral.</p>
              </div>
              <span id="steps-progress-text" class="pill pill-sage">${doneSteps.size} / ${(r.pasos||[]).length} listos</span>
            </div>

            <div class="stack-sm">
              ${(r.pasos || []).map((st, idx) => {
                const num = idx + 1;
                const done = doneSteps.has(num);
                const iconId = pickStepIcon(st);
                const mins = st.timerSeg > 0 ? Math.max(1, Math.round(st.timerSeg / 60)) : 0;
                const stepChips = [];
                const txt = `${st.titulo} ${st.texto}`.toLowerCase();
                (r.ingredientes || []).forEach((e) => {
                  const item = ING[e.ref];
                  if (item && txt.includes(item.titulo.toLowerCase().split(" ")[0])) stepChips.push({ key: `ing:${e.ref}`, title: item.titulo });
                });
                (r.herramientas || []).forEach((hid) => {
                  const item = HER[hid];
                  if (item && txt.includes(item.titulo.toLowerCase().split(" ")[0])) stepChips.push({ key: `her:${hid}`, title: item.titulo });
                });
                (r.tecnicas || []).forEach((tid) => {
                  const item = TEC[tid];
                  if (item && txt.includes(item.titulo.toLowerCase().split(" ")[0])) stepChips.push({ key: `tec:${tid}`, title: item.titulo });
                });
                const uniqueChips = stepChips.slice(0, 5);
                return `
                  <article class="step-card ${done ? "done" : ""}" data-step-card="${num}">
                    <div class="step-left">
                      <button type="button" class="check-circle ${done ? "done" : ""}" data-step-toggle="${num}" aria-label="Marcar paso ${num} como listo" style="width:28px;height:28px;cursor:pointer;">✓</button>
                      ${STEP_SVGS[iconId] || STEP_SVGS.jar}
                    </div>
                    <div class="step-body">
                      <div class="step-top">
                        <h3><span class="step-num">0${num}</span>${esc(st.titulo)}</h3>
                        ${mins ? `<button type="button" class="timer-inline-btn" data-start-timer="${mins}" data-timer-label="${esc(st.titulo)}">⏱ ${mins} min</button>` : ""}
                      </div>
                      <p class="step-text">${esc(st.texto)}</p>
                      ${uniqueChips.length ? `<div class="step-chips">${uniqueChips.map((c) => `<button type="button" class="tech-chip" data-detail="${esc(c.key)}">${esc(c.title)} <span class="plus">+</span></button>`).join("")}</div>` : ""}
                    </div>
                  </article>`;
              }).join("")}
            </div>
          </section>

          <!-- 4. CUIDAR E INOCUIDAD (SEMÁFORO) -->
          <section class="card stack-sm">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <h2 style="font-size:1.45rem;font-weight:500;">Control e inocuidad</h2>
              <span class="pill pill-sage">Semáforo · ${esc(r.puertaLabel)}</span>
            </div>
            <div class="semaforo-grid">
              <div class="sem-box sem-ok">
                <strong class="sem-head">Normal / esperado</strong>
                <p style="margin:0 0 6px;">${esc(r.cuidar.senalesOk)}</p>
                <ul>${doorSafety.ok.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
              </div>
              <div class="sem-box sem-warn">
                <strong class="sem-head">Precaución / vigilar</strong>
                <p style="margin:0 0 6px;"><strong>Conservación:</strong> ${esc(r.cuidar.conservacion)}</p>
                <ul>${doorSafety.warn.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
              </div>
              <div class="sem-box sem-bad">
                <strong class="sem-head">Descartar de inmediato</strong>
                <ul>
                  <li>${esc(r.cuidar.senalesAlerta)}</li>
                  ${(r.inocuidad || []).map((l) => `<li>${esc(l)}</li>`).join("")}
                  ${doorSafety.bad.map((l) => `<li>${esc(l)}</li>`).join("")}
                </ul>
              </div>
            </div>
          </section>

          <!-- 5. CIENCIA, TRANSFORMACIÓN Y SABOR -->
          <section class="grid-2x2">
            <div class="card stack-sm">
              <h2 style="font-size:1.3rem;font-weight:500;">Por qué funciona</h2>
              <p style="margin:0;font-size:0.9rem;color:#2D3530;">${esc(r.conocer)}</p>
              <table class="trans-table">
                <thead><tr><th>Fase</th><th>Cambio</th></tr></thead>
                <tbody>
                  ${(r.transformacion || []).map((tr) => `<tr><td><strong>${esc(tr.fase)}</strong></td><td>${esc(tr.cambio)}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>

            <div class="card stack-sm">
              <h2 style="font-size:1.3rem;font-weight:500;">Perfil de sabor esperado</h2>
              <div style="margin-top:8px;">
                ${Object.entries(r.perfilSabor || {}).map(([label, val]) => `
                  <div class="flavor-row">
                    <span>${esc(label)}</span>
                    <div class="flavor-track"><div class="flavor-fill" style="width:${val}%"></div></div>
                    <span style="text-align:right;color:var(--muted);font-size:0.78rem;">${val}%</span>
                  </div>`).join("")}
              </div>
              ${relatedGuides.length ? `
                <div style="padding-top:12px;border-top:1px solid var(--border);margin-top:10px;">
                  <p class="detail-label" style="margin-bottom:8px;">Guías de inocuidad relacionadas</p>
                  <div class="step-chips">${relatedGuides.map((g) => `<button type="button" class="tech-chip" data-open-guide="${esc(g.id)}">${esc(g.titulo)} →</button>`).join("")}</div>
                </div>` : ""}
              ${(r.sources && r.sources.length) ? `
                <div style="padding-top:12px;border-top:1px solid var(--border);margin-top:10px;">
                  <p class="detail-label dark" style="margin-bottom:6px;">Fuentes de esta receta</p>
                  <ul style="margin:0;padding-left:18px;font-size:0.82rem;color:var(--muted);">
                    ${r.sources.map((sid) => {
                      const f = FUENTES[sid];
                      return f ? `<li>${esc(f.nombre)} — <a href="${esc(f.url)}" target="_blank" rel="noopener" style="color:var(--sage);font-weight:700;">Ver</a></li>` : `<li>${esc(sid)}</li>`;
                    }).join("")}
                  </ul>
                </div>` : ""}
            </div>
          </section>

          <!-- 6. BITÁCORA LOCAL DE LOTES (COMPATIBLE v3) -->
          <section class="card stack-sm">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <h2 style="font-size:1.35rem;font-weight:500;">Bitácora local de esta receta</h2>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" id="export-json">Exportar JSON</button>
                <label class="btn btn-sm" style="cursor:pointer;">Importar JSON <input id="import-json" type="file" accept=".json,application/json" class="hidden" /></label>
              </div>
            </div>
            <form id="log-form" class="stack-sm">
              <div class="form-grid-2">
                <div class="field"><label for="log-code">Lote / fecha</label><input id="log-code" type="text" value="${toISODate(new Date())}" required /></div>
                <div class="field"><label for="log-temp">Temperatura (°C)</label><input id="log-temp" type="text" placeholder="Ej. 24 °C" /></div>
              </div>
              <div class="tag-picker" id="log-tags">
                ${ARCHIVE_TAGS.map((t) => `<button type="button" class="tag-chip" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}
              </div>
              <div class="field"><label for="log-note">Observación sensorial</label><textarea id="log-note" rows="2" placeholder="Aroma, acidez, textura, burbujas..." required></textarea></div>
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <button type="submit" class="btn btn-primary">Guardar entrada</button>
                <span id="import-status" style="font-size:0.78rem;color:var(--muted);"></span>
              </div>
            </form>
            <div id="log-list"></div>
          </section>
        </div>
      `;

      bindTodayBannerEvents();
      document.getElementById("btn-back").addEventListener("click", () => go("catalogo"));
      document.getElementById("hero-plan-btn")?.addEventListener("click", openPlannerModal);
      document.getElementById("hero-cook-btn")?.addEventListener("click", () => { state.cookMode = true; state.cookStepIdx = 0; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });

      // Scale & salt quick buttons
      app.querySelectorAll("[data-scale]").forEach((btn) => btn.addEventListener("click", () => {
        state.scaleFactor = Number(btn.dataset.scale);
        renderReceta(r.id);
      }));
      app.querySelectorAll("[data-pct]").forEach((btn) => btn.addEventListener("click", () => {
        state.saltPctOverride = Number(btn.dataset.pct);
        renderReceta(r.id);
      }));

      // Tips tabs
      app.querySelectorAll("[data-tips-tab]").forEach((btn) => btn.addEventListener("click", () => {
        state.tipsTab = btn.dataset.tipsTab;
        renderReceta(r.id);
      }));

      // Ingredient checkboxes
      app.querySelectorAll("[data-ing-check]").forEach((chk) => chk.addEventListener("change", () => {
        const ref = chk.dataset.ingCheck;
        if (chk.checked) checkedIngs.add(ref); else checkedIngs.delete(ref);
        renderReceta(r.id);
      }));

      // Detail drawer triggers
      app.querySelectorAll("[data-detail]").forEach((btn) => btn.addEventListener("click", () => openDetail(btn.dataset.detail, r)));

      // Related guides
      app.querySelectorAll("[data-open-guide]").forEach((btn) => btn.addEventListener("click", () => go("guias", { guideHighlight: btn.dataset.openGuide })));

      // Steps toggle
      app.querySelectorAll("[data-step-toggle]").forEach((btn) => btn.addEventListener("click", () => {
        const num = Number(btn.dataset.stepToggle);
        if (doneSteps.has(num)) doneSteps.delete(num); else doneSteps.add(num);
        const card = app.querySelector(`[data-step-card="${num}"]`);
        const isDone = doneSteps.has(num);
        card?.classList.toggle("done", isDone);
        btn.classList.toggle("done", isDone);
        document.getElementById("steps-progress-text").textContent = `${doneSteps.size} / ${(r.pasos||[]).length} listos`;
      }));

      // Inline timer buttons
      app.querySelectorAll("[data-start-timer]").forEach((btn) => btn.addEventListener("click", () => {
        setTimerPreset(Number(btn.dataset.startTimer), btn.dataset.timerLabel);
        showTimerWidget();
      }));

      // Bitácora JSON
      const selectedTags = new Set();
      app.querySelectorAll("#log-tags [data-tag]").forEach((btn) => btn.addEventListener("click", () => {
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
        app.querySelectorAll("#log-tags [data-tag]").forEach((b) => b.classList.remove("selected"));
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
    }

    /* ===== VISTA GUIAS Y FUENTES ===== */
    function renderGuias() {
      const gList = Object.values(GUIAS);
      const fList = Object.entries(FUENTES);
      const niveles = Array.from(new Set(gList.map((g) => g.nivel).filter(Boolean)));
      app.innerHTML = `
        <div class="stack-lg">
          <section class="card paper-subtle catalog-hero">
            <div class="eyebrow"><span class="eyebrow-dot"></span>Base científica y seguridad</div>
            <h1>Guías de inocuidad y fuentes</h1>
            <p class="catalog-lead">Referencia completa incluida en el archivo: ${gList.length} guías de inocuidad y ${fList.length} fuentes verificables.</p>
            <input id="guide-search" class="search-input" type="search" placeholder="Filtrar guías por tema o palabra clave..." value="${esc(state.guideQuery)}" />
            <div class="doors-row">
              <button type="button" class="door-btn ${state.guideNivel === "todas" ? "active" : ""}" data-gnivel="todas">Todas</button>
              ${niveles.map((n) => `<button type="button" class="door-btn ${state.guideNivel === n ? "active" : ""}" data-gnivel="${esc(n)}">${esc(n)}</button>`).join("")}
            </div>
          </section>

          <section id="guides-list"></section>

          <section class="card">
            <h2 style="font-size:1.35rem;font-weight:500;margin-bottom:10px;">Fuentes bibliográficas y técnicas (${fList.length})</h2>
            ${fList.map(([id, f]) => `
              <div class="source-row">
                <span><strong>${esc(f.nombre)}</strong> <small style="color:var(--muted);">(${esc(id)})</small></span>
                <a href="${esc(f.url)}" target="_blank" rel="noopener">Abrir enlace ↗</a>
              </div>`).join("")}
          </section>
        </div>
      `;

      const paintGuides = () => {
        const q = state.guideQuery.trim().toLowerCase();
        const filtered = gList.filter((g) => {
          if (state.guideNivel !== "todas" && g.nivel !== state.guideNivel) return false;
          if (!q) return true;
          return `${g.titulo} ${(g.puntos||[]).join(" ")} ${g.hacer||""} ${g.limite||""}`.toLowerCase().includes(q);
        });
        document.getElementById("guides-list").innerHTML = filtered.map((g) => `
          <article class="guide-card ${state.guideHighlight === g.id ? "highlight" : ""}" id="guide-${esc(g.id)}">
            <span class="pill pill-amber" style="margin-bottom:8px;">${esc(g.nivel || "Guía")}</span>
            <h3 style="font-size:1.2rem;font-weight:500;">${esc(g.titulo)}</h3>
            <ul>${(g.puntos || []).map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
            ${g.hacer ? `<p style="margin:6px 0;font-size:0.86rem;"><strong>Qué hacer:</strong> ${esc(g.hacer)}</p>` : ""}
            ${g.limite ? `<p style="margin:4px 0 0;font-size:0.84rem;color:var(--danger);"><strong>Límite:</strong> ${esc(g.limite)}</p>` : ""}
          </article>`).join("") || `<p style="color:var(--muted);">No hay guías que coincidan con ese filtro.</p>`;
        if (state.guideHighlight) {
          document.getElementById("guide-" + state.guideHighlight)?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      };
      paintGuides();
      document.getElementById("guide-search").addEventListener("input", (e) => { state.guideQuery = e.target.value; paintGuides(); });
      app.querySelectorAll("[data-gnivel]").forEach((btn) => btn.addEventListener("click", () => {
        state.guideNivel = btn.dataset.gnivel;
        app.querySelectorAll("[data-gnivel]").forEach((b) => b.classList.toggle("active", b === btn));
        paintGuides();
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
          <div class="detail-box amber"><p class="detail-label amber">Punto clave / error común</p><p style="margin:0;">${esc(it.clave)}</p></div>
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
      if (state.view === "receta" && state.slug) state.plannerRecipeId = state.slug;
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
    function savePlannedBatch() {
      const r = getRecipe(state.plannerRecipeId);
      const profiles = buildTempProfiles(r);
      const prof = profiles.find((p) => p.tempC === state.plannerTemp) || profiles[1];
      const milestones = expandMilestones(state.selectedStartISO, prof);
      const nameInput = document.getElementById("planner-batch-name");
      const batch = {
        id: Date.now().toString(),
        recipeId: r.id,
        recipeTitle: r.titulo,
        name: nameInput.value.trim() || `${r.titulo} · ${formatShortDate(state.selectedStartISO)}`,
        startISO: state.selectedStartISO,
        endISO: milestones.length ? milestones[milestones.length - 1].dateISO : state.selectedStartISO,
        temp: prof.tempC,
        status: "en_preparacion",
        closedAt: null,
        milestones,
        rating: 0,
        notes: ""
      };
      state.batches.unshift(batch);
      saveBatches(state.batches);
      nameInput.value = "";
      closePlannerModal();
      render();
      showToast(`Lote de ${r.titulo} programado`);
    }
    function toggleMilestoneDone(batchId, idx) {
      const b = state.batches.find((x) => x.id === batchId);
      if (b && b.milestones && b.milestones[idx]) {
        b.milestones[idx].done = !b.milestones[idx].done;
        saveBatches(state.batches);
      }
    }
    function exportBatchICS(id) {
      const b = state.batches.find((x) => x.id === id);
      if (!b) return;
      const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Alimento como medicina//Programador//ES"];
      (b.milestones || []).forEach((m, i) => {
        lines.push("BEGIN:VEVENT");
        lines.push(`UID:${b.id}-${i}@alimentocomomedicina.local`);
        lines.push(`DTSTART;VALUE=DATE:${m.dateISO.replace(/-/g, "")}`);
        lines.push(`SUMMARY:${b.name} — ${m.label}`);
        lines.push(`DESCRIPTION:Receta: ${b.recipeTitle} (${b.temp} °C)`);
        lines.push("END:VEVENT");
      });
      lines.push("END:VCALENDAR");
      const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${b.recipeId}-${b.startISO}.ics`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("Archivo .ics descargado");
    }

    document.getElementById("btn-planner").addEventListener("click", openPlannerModal);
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
      render();
      showToast(`Estado: ${STATUS_META[newStatus].label}`);
    }
    function duplicateBatch(id) {
      const b = state.batches.find((x) => x.id === id);
      if (!b) return;
      const startISO = toISODate(new Date());
      const r = RECETAS.find((x) => x.id === b.recipeId) || RECETAS[0];
      const profiles = buildTempProfiles(r);
      const prof = profiles.find((p) => p.tempC === b.temp) || profiles[1];
      const milestones = expandMilestones(startISO, prof);
      state.batches.unshift({
        id: Date.now().toString(),
        recipeId: b.recipeId,
        recipeTitle: b.recipeTitle,
        name: `${b.recipeTitle} · ${formatShortDate(startISO)}`,
        startISO,
        endISO: milestones.length ? milestones[milestones.length - 1].dateISO : startISO,
        temp: b.temp,
        status: "en_preparacion",
        closedAt: null,
        milestones,
        rating: 0,
        notes: ""
      });
      saveBatches(state.batches);
      state.batchFilter = "en_preparacion";
      renderBatchesList();
      render();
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
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span style="width:9px;height:9px;border-radius:50%;background:${DOOR_COLOR[rec?.puerta] || "#3F5E4D"};display:inline-block;"></span>
                    <h4 style="font-size:1.15rem;font-weight:500;">${esc(b.name)}</h4>
                    <span class="pill ${stMeta.cls}">${stMeta.label}</span>
                  </div>
                  <p style="margin:3px 0 0;font-size:0.76rem;color:var(--muted);">${esc(b.recipeTitle)} · ${formatShortDate(b.startISO)} → ${formatShortDate(b.endISO)} · ${b.temp} °C${b.closedAt ? ` · Cierre: ${formatShortDate(b.closedAt)}` : ""}</p>
                </div>
                <button type="button" class="btn btn-sm" data-ics="${esc(b.id)}">.ics</button>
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
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
                <div>${[1,2,3,4,5].map((s) => `<button type="button" class="star-btn ${s <= b.rating ? "on" : ""}" data-rate="${esc(b.id)}:${s}">★</button>`).join("")}</div>
                <span style="font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted);">Notas / Resultado</span>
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
      wrap.querySelectorAll("[data-ics]").forEach((b) => b.addEventListener("click", () => exportBatchICS(b.dataset.ics)));
      wrap.querySelectorAll("[data-del-batch]").forEach((b) => b.addEventListener("click", () => {
        if (!confirm("¿Eliminar este lote? Esta acción no se puede deshacer.")) return;
        state.batches = state.batches.filter((x) => x.id !== b.dataset.delBatch);
        saveBatches(state.batches);
        renderBatchesList();
        render();
      }));
      wrap.querySelectorAll("[data-bms]").forEach((b) => b.addEventListener("click", () => {
        const [bid, idx] = b.dataset.bms.split(":");
        toggleMilestoneDone(bid, Number(idx));
        renderBatchesList();
      }));
      wrap.querySelectorAll("[data-rate]").forEach((b) => b.addEventListener("click", () => {
        const [bid, s] = b.dataset.rate.split(":");
        const batch = state.batches.find((x) => x.id === bid);
        if (batch) { batch.rating = Number(s); saveBatches(state.batches); renderBatchesList(); }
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
            state.batches = parsed;
            saveBatches(state.batches);
            renderBatchesList();
            render();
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
    function openCalcModal() {
      const r = getRecipe();
      const body = document.getElementById("calc-modal-body");
      if (state.view === "receta" && r.usaSalmuera) {
        document.getElementById("calc-modal-eyebrow").textContent = "Lactofermentación";
        document.getElementById("calc-modal-title").textContent = "Calculadora Sal / Salmuera";
        const baseW = Math.round(r.basePesoG * state.scaleFactor);
        body.innerHTML = `
          <div class="field" style="margin-bottom:14px;">
            <label for="calc-weight">Peso neto del vegetal (g)</label>
            <input id="calc-weight" type="number" min="100" step="50" value="${baseW}" />
          </div>
          <div class="field">
            <div style="display:flex;justify-content:space-between;font-size:0.76rem;font-weight:700;margin-bottom:6px;">
              <span>Temperatura ambiente</span>
              <span id="calc-temp-label" style="color:var(--sage);">24 °C (2,2%)</span>
            </div>
            <input id="calc-temp" type="range" min="15" max="32" value="24" style="width:100%;accent-color:var(--sage);" />
          </div>
          <div class="calc-tiles">
            <div class="calc-tile sage"><div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;color:var(--sage);">Salado en seco</div><div class="val" id="calc-dry">—</div><div style="font-size:0.72rem;color:var(--muted);">sal sin yodo</div></div>
            <div class="calc-tile amber"><div style="font-size:0.68rem;font-weight:700;text-transform:uppercase;color:var(--amber);">Salmuera extra</div><div class="val" id="calc-brine">—</div><div style="font-size:0.72rem;color:var(--muted);">en 250 ml agua</div></div>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" id="calc-apply">Aplicar porcentaje a la receta</button>
        `;
        let lastPct = r.salPct || 2.2;
        const update = () => {
          const w = Math.max(50, Number(document.getElementById("calc-weight").value) || 1000);
          const t = Number(document.getElementById("calc-temp").value) || 24;
          lastPct = t > 25 ? 2.5 : (t >= 22 ? 2.2 : 2.0);
          document.getElementById("calc-temp-label").textContent = `${t} °C (${fmt(lastPct)}% recomendado)`;
          document.getElementById("calc-dry").textContent = `${fmt(w * lastPct / 100)} g`;
          document.getElementById("calc-brine").textContent = `${fmt(250 * lastPct / 100)} g`;
        };
        update();
        document.getElementById("calc-weight").addEventListener("input", update);
        document.getElementById("calc-temp").addEventListener("input", update);
        document.getElementById("calc-apply").addEventListener("click", () => {
          state.saltPctOverride = lastPct;
          closeCalcModal();
          renderReceta(r.id);
          showToast(`Ajustado a ${fmt(lastPct)}% de sal`);
        });
      } else {
        document.getElementById("calc-modal-eyebrow").textContent = "Escala general";
        document.getElementById("calc-modal-title").textContent = "Calculadora de sal / proporción";
        body.innerHTML = `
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
        `;
        const upd = () => {
          const w = Number(document.getElementById("calc-gen-w").value) || 0;
          const p = Number(document.getElementById("calc-gen-p").value) || 0;
          document.getElementById("calc-gen-out").textContent = `${fmt(w * p / 100)} g`;
        };
        document.getElementById("calc-gen-w").addEventListener("input", upd);
        document.getElementById("calc-gen-p").addEventListener("input", upd);
      }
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
      }
    });


    /* ===== MODO "PREPARAR AHORA" PASO A PASO (v3.6 · SIN BORRAR DATOS) ===== */
    function renderCookMode(slug) {
      const r = RECETAS.find((x) => x.id === slug);
      if (!r) { state.cookMode = false; return go("catalogo"); }

      const steps = r.pasos || [];
      const idx = Math.max(0, Math.min(state.cookStepIdx, Math.max(0, steps.length - 1)));
      const step = steps[idx] || { titulo: "Listo", texto: "Preparación completada." };
      const pct = steps.length ? Math.round(((idx + 1) / steps.length) * 100) : 100;
      const scale = state.scaleFactor || 1;
      const currentSaltPct = state.saltPctOverride !== null ? state.saltPctOverride : (r.salPct || 2.0);
      const checkedMap = state.checkedIngs[r.id] || {};
      const iconKey = pickStepIcon(step);
      const iconSvg = STEP_SVGS[iconKey] || STEP_SVGS.jar;

      const timeMatch = `${step.titulo || ""} ${step.texto || ""}`.match(/(\d+)\s*(min|minuto|minutos)/i);
      const suggestedMins = timeMatch ? Number(timeMatch[1]) : 5;

      app.innerHTML = `
        <div class="cook-shell anim-fade">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="exit-cook">← Volver a la ficha completa</button>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" id="cook-timer-btn">⏱ Cronómetro (${suggestedMins} min)</button>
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
              ${iconSvg}
              <h2>${esc(step.titulo || `Paso ${idx + 1}`)}</h2>
            </div>
            <p>${esc(step.texto || "")}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:22px;flex-wrap:wrap;">
              <button type="button" class="btn" id="cook-prev" ${idx === 0 ? "disabled" : ""}>← Anterior</button>
              <button type="button" class="btn btn-sm" id="cook-mark-step">
                ${(state.completedSteps[r.id] && state.completedSteps[r.id][idx]) ? "✓ Paso completado" : "Marcar paso"}
              </button>
              ${idx < steps.length - 1
                ? `<button type="button" class="btn btn-primary" id="cook-next">Siguiente paso →</button>`
                : `<span class="pill pill-sage">Último paso ✓</span>`
              }
            </div>
          </section>

          <section class="card" style="padding:20px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <h3 style="font-size:1.2rem;font-weight:500;">Ingredientes (escala ×${fmt(scale)})</h3>
              <button type="button" class="btn btn-sm" id="cook-reset-checks">Desmarcar</button>
            </div>
            ${(r.ingredientes || []).map((ing, i) => {
              const info = ING[ing.ref];
              const displayName = info ? info.titulo : ing.ref;
              const isSalt = /sal/i.test(ing.ref || "") && r.basePesoG && state.saltPctOverride !== null;
              const qtyVal = isSalt
                ? (r.basePesoG * scale * (currentSaltPct / 100))
                : (ing.cantidad != null ? Number(ing.cantidad) * scale : null);
              const qtyText = qtyVal != null ? `${fmt(qtyVal)} ${esc(ing.unidad || "")}` : esc(ing.nota || "Al gusto");
              const checked = Boolean(checkedMap[i]);
              return `
                <label class="cook-check-row ${checked ? "done" : ""}">
                  <input type="checkbox" data-cook-ing="${i}" ${checked ? "checked" : ""} />
                  <span style="flex:1;">${esc(displayName)}</span>
                  <strong style="color:var(--sage-dark, #2E4639);">${qtyText}</strong>
                </label>
              `;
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
            </section>
          ` : ""}
        </div>
      `;

      document.getElementById("exit-cook").addEventListener("click", () => {
        state.cookMode = false;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      document.getElementById("cook-timer-btn").addEventListener("click", () => {
        showTimerWidget();
        setTimerPreset(suggestedMins, `${r.titulo} · Paso ${idx + 1}`);
      });
      document.getElementById("cook-plan-btn").addEventListener("click", () => openPlannerModal(r.id));

      const prevBtn = document.getElementById("cook-prev");
      if (prevBtn) prevBtn.addEventListener("click", () => { state.cookStepIdx = Math.max(0, idx - 1); renderCookMode(r.id); });
      const nextBtn = document.getElementById("cook-next");
      if (nextBtn) nextBtn.addEventListener("click", () => { state.cookStepIdx = Math.min(steps.length - 1, idx + 1); renderCookMode(r.id); });

      const markBtn = document.getElementById("cook-mark-step");
      if (markBtn) markBtn.addEventListener("click", () => {
        state.completedSteps[r.id] = state.completedSteps[r.id] || {};
        state.completedSteps[r.id][idx] = !state.completedSteps[r.id][idx];
        renderCookMode(r.id);
      });

      document.getElementById("cook-reset-checks").addEventListener("click", () => {
        state.checkedIngs[r.id] = {};
        renderCookMode(r.id);
      });

      app.querySelectorAll("[data-cook-ing]").forEach((cb) => {
        cb.addEventListener("change", () => {
          state.checkedIngs[r.id] = state.checkedIngs[r.id] || {};
          state.checkedIngs[r.id][cb.dataset.cookIng] = cb.checked;
          cb.closest(".cook-check-row").classList.toggle("done", cb.checked);
        });
      });

      const saveBtn = document.getElementById("cook-save-batch");
      if (saveBtn) {
        saveBtn.addEventListener("click", () => {
          const note = (document.getElementById("cook-quick-note").value || "").trim();
          const startISO = toISODate(new Date());
          const profiles = buildTempProfiles(r);
          const prof = profiles.find((p) => p.temp === state.plannerTemp) || profiles[1] || profiles[0];
          const newBatch = {
            id: "b_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            recipeId: r.id,
            recipeSlug: r.id,
            recipeTitle: r.titulo,
            batchName: `Lote ${formatShortDate(startISO)}`,
            startDate: startISO,
            temp: prof ? (prof.temp || 24) : 24,
            tempLabel: prof ? prof.label : "Templado",
            status: "activo",
            milestones: prof ? expandMilestones(startISO, prof) : [],
            rating: 0,
            notes: note,
            tags: [],
            scaleFactor: state.scaleFactor || 1,
            saltPct: currentSaltPct,
            createdAt: new Date().toISOString()
          };
          state.batches.unshift(newBatch);
          saveBatches();
          updateBatchBadge();
          showToast("Lote guardado en la bitácora");
          state.cookMode = false;
          render();
          openBatchesModal();
        });
      }
    }

    function render() {
      updateNavActive();
      if (state.view === "catalogo") renderCatalogo();
      else if (state.view === "receta") {
        if (state.cookMode) renderCookMode(state.slug);
        else renderReceta(state.slug);
      }
      else if (state.view === "guias") renderGuias();
    }

    document.getElementById("batches-count-badge").textContent = countActiveBatches(state.batches);
    applyHash(window.location.hash);
  })();
