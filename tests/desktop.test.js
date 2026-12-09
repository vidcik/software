/* Prueba de la app de escritorio (Electron): arranca, carga la interfaz y verifica el aislamiento.
   Uso: (cd desktop && npm i) && NODE_PATH=$(npm root -g) xvfb-run -a node tests/desktop.test.js */
const { _electron } = require('playwright'), path = require('path');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
(async () => {
  const app = await _electron.launch({ executablePath: require('path').resolve(__dirname, '../desktop/node_modules/electron/dist/electron'), args: [path.resolve(__dirname, '../desktop'), '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'], timeout: 60000 });
  const w = await app.firstWindow(), errs = []; w.on('pageerror', e => errs.push(e.message));
  await w.waitForSelector('#content'); await w.waitForTimeout(500);
  ok((await w.title()).includes('ELECTRA'), 'Abre la ventana de ELECTRA');
  ok((await w.innerText('#content')).includes('Bienvenido'), 'La interfaz carga (bienvenida)');
  ok(await w.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined'), 'La página no tiene acceso a Node (require/process)');
  ok(await w.evaluate(async () => { try { await fetch('https://example.com'); return false; } catch (e) { return true; } }), 'Sin acceso a internet desde la página');
  const n0 = app.windows().length; await w.evaluate(() => window.open('https://example.com')); await w.waitForTimeout(500);
  ok(app.windows().length === n0, 'Bloquea ventanas nuevas');
  for (const t of ['data', 'col', 'pue', 'conv', 'lij', 'hist', 'geo', 'audit', 'help', 'panel']) { await w.click(`[data-tab="${t}"]`); await w.waitForTimeout(80); }
  ok(!errs.length, 'Todas las pestañas abren sin errores');
  await app.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
})();
