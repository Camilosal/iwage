// tools/preparaciones/cdp-pagina.mjs
// Conductor CDP mínimo (sin dependencias) para los arneses de verificación visual de la sección
// Preparaciones. Node 22 trae `WebSocket` global y basta un Chrome levantado con
// `--remote-debugging-port` en un perfil propio:
//
//   google-chrome --headless=new --remote-debugging-port=9333 --user-data-dir=/tmp/cdp-prep about:blank
//
// Se usa CDP directo y no Playwright ni el MCP de Chrome porque ambos perfiles estaban ocupados por
// otras sesiones; lo que hace falta (viewport, puntero grueso, ejecutar JS, leer consola) no exige
// una biblioteca. `CDP_PORT` y `PREP_BASE` permiten apuntar a otro navegador o servidor.
const PUERTO = Number(process.env.CDP_PORT || 9333);
export const BASE = process.env.PREP_BASE ?? 'http://127.0.0.1:4322';
export const dormir = (ms) => new Promise((res) => setTimeout(res, ms));

const raiz = () => `http://127.0.0.1:${PUERTO}`;

function valor(r, codigo) {
  if (r.exceptionDetails) {
    const detalle = r.exceptionDetails.exception?.description || r.exceptionDetails.text;
    throw new Error(`${detalle.split('\n')[0]}  ::  ${codigo.replace(/\s+/g, ' ').slice(0, 70)}`);
  }
  return r.result?.value;
}

export async function abrirPagina({ esperarMs = 20000 } = {}) {
  const fin = Date.now() + esperarMs;
  for (;;) {
    try { if ((await fetch(`${raiz()}/json/version`)).ok) break; } catch {}
    if (Date.now() > fin) throw new Error(`Chrome no escucha en ${raiz()} (CDP_PORT)`);
    await dormir(400);
  }
  const lista = await (await fetch(`${raiz()}/json/list`)).json();
  const destino = lista.find((t) => t.type === 'page');
  if (!destino) throw new Error('el Chrome no tiene ninguna pestaña abierta');

  const ws = new WebSocket(destino.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  let seq = 0;
  const pendientes = new Map();
  const errores = [];
  let alCargar = null;
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pendientes.has(m.id)) {
      const { res, rej } = pendientes.get(m.id);
      pendientes.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
      return;
    }
    if (m.method === 'Page.loadEventFired' && alCargar) { alCargar(); alCargar = null; }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errores.push('EXCEPCIÓN: ' + (d.exception?.description || d.text));
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errores.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    }
    // `entry.url` es lo que permite separar el ruido del entorno (los assets /uploads que sólo
    // existen detrás del proxy de nginx) de un error real de la página.
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      errores.push('log: ' + m.params.entry.text + ' [' + (m.params.entry.url || '') + ']');
    }
  });

  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    pendientes.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');

  const evaluar = (expresion) => send('Runtime.evaluate', { expression: expresion, returnByValue: true })
    .then((r) => valor(r, expresion));
  const evaluarFn = (cuerpo) => send('Runtime.evaluate', {
    expression: `(function(){${cuerpo}})()`, returnByValue: true, awaitPromise: false,
  }).then((r) => valor(r, cuerpo));

  return {
    send,
    // Navega, espera el evento de carga (con techo, para que una página colgada no congele el arnés)
    // y devuelve los errores de consola aparecidos desde esta navegación.
    async ir(url, { asentar = 500 } = {}) {
      errores.length = 0;
      const cargada = new Promise((res) => { alCargar = res; setTimeout(res, 15000); });
      await send('Page.navigate', { url });
      await cargada;
      // El objetivo puede anunciar carga antes de que el documento nuevo esté conmutable (se
      // observa al cambiar el viewport justo antes de navegar): sin este espera, el arnés evalúa
      // sobre un documento vacío y `document.documentElement` es null.
      for (let i = 0; i < 50; i++) {
        if (await evaluar('document.readyState') !== 'loading' && await evaluar('!!document.documentElement')) break;
        await dormir(100);
      }
      await dormir(asentar);
      return [...errores];
    },
    viewport: (width, height = 900, mobile = false) =>
      send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }),
    punteroGrueso: () => Promise.all([
      send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }),
      send('Emulation.setEmulatedMedia', {
        features: [{ name: 'pointer', value: 'coarse' }, { name: 'hover', value: 'none' }],
      }),
    ]),
    evaluar,
    evaluarFn,
    cerrar: () => ws.close(),
  };
}
