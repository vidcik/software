/* Mutaciones aleatorias de un respaldo JSON válido: la app no debe romperse al restaurarlo.
   Uso: NODE_PATH=$(npm root -g) node tests/json.test.js */
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
let s = 424242; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const RARO = [null, undefined, '', 'abc', '12', -5, 1e308, -1e308, 0, NaN, Infinity, [], {}, [1, 2], true, false, 'x'.repeat(3000), '<b>x</b>', 0.5, 2 ** 53];
function mutar(o, prof = 0) { if (!o || typeof o !== 'object') return; const ks = Object.keys(o); if (!ks.length) return; const k = ks[Math.floor(rnd() * ks.length)]; if (rnd() < .45 || prof > 5 || typeof o[k] !== 'object' || o[k] === null) { if (k === 'id') return; const v = RARO[Math.floor(rnd() * RARO.length)]; if (v === undefined) delete o[k]; else o[k] = v; } else mutar(o[k], prof + 1); }
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(URL); await p.waitForTimeout(200);
  const base = await p.evaluate(() => { const mk = (name, date) => { const e = newElection(name, date); e.parties = ['A', 'B', 'C'].map((s, i) => newParty(i, { sigla: s, nombre: 'P' + s })); for (let k = 0; k < 6; k++) { const t = newTerritory({ codigo: '' + (k + 1), nombre: 'T' + k, nivel: 'departamento', mesasTot: 10, mesasInf: 6, censo: 5000, escanos: 3 }); e.parties.forEach((q, i) => { t.votes[q.id] = ((k + 2) * (i + 3) * 7) % 400 + 20; }); t.votantes = 900; e.territories.push(t); } e.actas = [{ id: 'a', ts: 1, terr: 'T0', nota: 'n', hash: 'h', prev: '', votes: {} }]; return e; }; return { v: 1, elections: [mk('E1', '2022-03-13'), mk('E2', '2026-03-08')], activeId: null, log: [{ ts: 1, a: 'x', d: 'y' }] }; });
  const tabs = ['panel', 'data', 'col', 'pue', 'conv', 'lij', 'hist', 'geo', 'audit', 'help'], bad = /NaN|undefined|Infinity|\[object|null%/; let rotos = 0, texto = 0;
  for (let it = 0; it < 120; it++) {
    const st = JSON.parse(JSON.stringify(base)); for (let m = 0, n = 1 + Math.floor(rnd() * 4); m < n; m++) mutar(st); st.activeId = st.elections && st.elections[0] && st.elections[0].id;
    const json = JSON.stringify(st, (k, v) => v === Infinity || v === -Infinity || (typeof v === 'number' && isNaN(v)) ? null : v);
    const e0 = errs.length;
    await p.evaluate(j => { localStorage.setItem(LS_KEY, j); }, json); await p.reload(); await p.waitForTimeout(80);
    let malo = false;
    for (const t of tabs) { try { await p.evaluate(t => { ui.tab = t; render(); }, t); const tx = await p.innerText('#content'); if (bad.test(tx)) malo = true; } catch (e) { errs.push(t + ': ' + String(e.message).split('\n')[0]); } }
    if (errs.length > e0) { rotos++; if (rotos <= 6) console.log('  roto con:', json.slice(0, 0), errs[errs.length - 1].slice(0, 160)); } else if (malo) texto++;
  }
  ok(rotos === 0, `Restaurar 120 respaldos mutados sin errores de JavaScript (${rotos} rotos)`);
  ok(texto === 0, `Sin textos NaN/undefined en pantalla (${texto} casos)`);
  await b.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
})();
