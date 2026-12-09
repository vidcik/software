/* Configuraciones extremas: sin partidos, 1 partido, curules 0 o enormes, umbrales absurdos, todas las fórmulas y tipos de elección.
   Uso: NODE_PATH=$(npm root -g) node tests/estres.test.js */
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const bad = /NaN|undefined|Infinity|\[object|null%/;
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(URL); await p.waitForTimeout(200);
  // base: 12 territorios con 4 partidos y 2 elecciones (para historiografía)
  await p.evaluate(() => {
    const mk = (name, date) => { const e = newElection(name, date); e.parties = ['A', 'B', 'C', 'D'].map((s, i) => newParty(i, { sigla: s, nombre: 'Partido ' + s })); for (let k = 0; k < 12; k++) { const t = newTerritory({ codigo: '' + (k + 1), nombre: 'T' + k, nivel: 'departamento', mesasTot: 10, mesasInf: 6, censo: 5000, escanos: 3, cp: k % 2 ? 'Centro' : 'Periferia', ur: k % 3 ? 'Urbano' : 'Rural' }); e.parties.forEach((q, i) => { t.votes[q.id] = ((k + 2) * (i + 3) * 7) % 400 + 20; }); t.blancos = 9; t.nulos = 4; t.nm = 2; t.votantes = Object.values(t.votes).reduce((a, x) => a + x, 0) + 15; e.territories.push(t); } return e; };
    S.elections = [mk('E1', '2022-03-13'), mk('E2', '2026-03-08')]; S.activeId = S.elections[1].id; save(); render();
  });
  const tabs = ['panel', 'data', 'col', 'pue', 'conv', 'lij', 'hist', 'geo', 'audit', 'help'];
  const revisar = async nombre => { const err0 = errs.length, malos = []; for (const t of tabs) { try { await p.evaluate(t => { ui.tab = t; render(); }, t); } catch (e) { errs.push(t + ': ' + String(e.message).split('\n')[0]); continue; } const tx = await p.innerText('#content'); const m = tx.match(bad); if (m) malos.push(t + ':«' + tx.slice(Math.max(0, tx.indexOf(m[0]) - 25), tx.indexOf(m[0]) + 15).replace(/\s+/g, ' ') + '»'); } ok(errs.length === err0 && !malos.length, nombre + (errs.length > err0 ? ' ERR: ' + errs[errs.length - 1] : '') + (malos.length ? ' TEXTO: ' + malos.slice(0, 2).join(' | ') : '')); };
  const cfg = async (o, nombre) => { await p.evaluate(o => { Object.assign(activeE().cfg, o); save(); }, o); await revisar(nombre); };
  await revisar('base');
  for (const f of ['colombia', 'dhondt', 'sainte', 'sainte_mod', 'hare', 'droop', 'hare_col', 'plural']) for (const mode of ['unica', 'distritos']) await cfg({ formula: f, mode, seats: 9 }, `fórmula ${f} / ${mode}`);
  for (const [t, v] of [['none', 0], ['pct_valid', 3], ['pct_valid', 100], ['pct_valid', 999], ['pct_quota', 50], ['pct_quota', 0], ['pct_quota', 500]]) await cfg({ thrType: t, thrValue: v, mode: 'unica', seats: 7 }, `umbral ${t} ${v}`);
  for (const s of [0, 1, 2, 3, 500, 100000]) await cfg({ seats: s, mode: 'unica', thrType: 'none' }, `curules ${s} (única)`);
  for (const tipo of ['Presidente', 'Alcalde', 'Gobernador']) { await p.evaluate(t => { const e = activeE(); e.tipo = TIPOS.find(x => new RegExp(t, 'i').test(x)) || TIPOS[1]; e.cfg.formula = 'plural'; e.cfg.seats = 1; e.cfg.mode = 'unica'; save(); }, tipo); await revisar('tipo ' + tipo); }
  // Partidos extremos
  await p.evaluate(() => { const e = activeE(); e.tipo = TIPOS[0]; e.cfg.formula = 'dhondt'; e.cfg.seats = 5; e.parties = e.parties.slice(0, 1); save(); }); await revisar('un solo partido');
  await p.evaluate(() => { const e = activeE(); e.parties = []; save(); }); await revisar('cero partidos');
  await p.evaluate(() => { const e = activeE(); e.parties = [newParty(0, { sigla: 'X' }), newParty(1, { sigla: 'Y' })]; e.territories = []; save(); }); await revisar('sin territorios');
  await p.evaluate(() => { const e = activeE(); const t = newTerritory({ nombre: 'Único', mesasTot: 0 }); e.territories = [t]; save(); }); await revisar('un territorio vacío');
  await p.evaluate(() => { S.elections = [S.elections[0]]; S.activeId = S.elections[0].id; save(); }); await revisar('una sola elección');
  await b.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
})();
