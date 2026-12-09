/* Pruebas de seguridad (defensivas): intentan inyectar código y romper la app con datos hostiles.
   Uso: NODE_PATH=$(npm root -g) node tests/seguridad.test.js */
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
const PAY = ['<img src=x onerror="window.__pwn=1">', '"><svg onload="window.__pwn=2">', "'-window.__pwn=3-'", 'javascript:window.__pwn=4', '</script><script>window.__pwn=5</script>', '=HYPERLINK("http://evil","x")'];
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage(); const errs = [], dlg = [], reqs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { if (d.type() === 'confirm') d.accept(); else { dlg.push(d.message()); d.dismiss(); } }); p.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) reqs.push(r.url()); });
  await p.goto(URL); await p.waitForTimeout(300);
  const tabs = ['panel', 'data', 'col', 'pue', 'conv', 'lij', 'hist', 'geo', 'audit', 'help'];
  const visit = async () => { for (const t of tabs) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(80); } for (const s of ['elec', 'parties', 'terr', 'io', 'actas']) { await p.evaluate(s => { const b = document.querySelector(`[data-dsub="${s}"]`); if (b) b.click(); }, s); await p.waitForTimeout(60); } };

  // 1. Respaldo JSON hostil: payload en TODOS los textos + colores + __proto__
  const state = await p.evaluate(() => JSON.parse(JSON.stringify(S)));
  let i = 0; const poison = o => { for (const k in o) { if (typeof o[k] === 'string' && k !== 'id') o[k] = PAY0[i++ % PAY0.length] + o[k]; else if (o[k] && typeof o[k] === 'object') poison(o[k]); } };
  await p.evaluate(() => { window.PAY0 = null; });
  await p.evaluate(pay => { window.PAY0 = pay; }, PAY);
  // construir estado con territorios, actas, bitácora
  const hostile = await p.evaluate(pay => {
    const e = newElection(pay[0], '2026-01-01'); e.desc = pay[1]; e.parties.forEach((q, k) => { q.sigla = pay[k % 6]; q.nombre = pay[(k + 1) % 6]; q.bloque = pay[2]; q.color = 'red" onmouseover="window.__pwn=6'; });
    for (let k = 0; k < 6; k++) e.territories.push(newTerritory({ codigo: pay[k], nombre: pay[k], nivel: pay[k], padre: pay[k], cp: pay[k], ur: pay[k], reg: pay[k], votes: {}, mesasTot: 5, mesasInf: 5, votantes: 100, escanos: 3 }));
    e.actas = [{ id: 'a1', ts: 1, terr: pay[0], nota: pay[1], hash: pay[2], prev: pay[3], votes: {} }]; e.seals = [{ ts: 1, hash: pay[4] }];
    return { v: 1, elections: [e], activeId: e.id, log: [{ ts: 1, a: pay[0], d: pay[1] }] };
  }, PAY);
  const json = JSON.stringify(hostile).replace('"v":1', '"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted2":true}},"v":1');
  await p.evaluate(j => { const f = new File([j], 'x.json'); const dt = new DataTransfer(); dt.items.add(f); const el = document.getElementById('jsonFile') || (() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'jsonFile'; document.body.appendChild(i); return i; })(); el.files = dt.files; el.dispatchEvent(new Event('change', { bubbles: true })); }, json);
  await p.waitForTimeout(500); await visit();
  ok(await p.evaluate(() => window.__pwn === undefined), 'JSON hostil: ningún payload se ejecutó');
  ok(await p.evaluate(() => ({}).polluted === undefined && ({}).polluted2 === undefined), 'JSON hostil: sin contaminación de prototipos');
  ok(await p.evaluate(() => S.elections[0].parties.every(q => /^#[0-9a-f]{3,8}$/i.test(q.color))), 'Colores de partido saneados');
  ok(dlg.length === 0, 'Sin alertas/diálogos disparados');

  // 2. CSV hostil por el importador
  await p.click('[data-tab="data"]'); await p.evaluate(() => { document.querySelector('[data-dsub="io"]').click(); });
  const csv = 'codigo;nombre;nivel;codigo_padre;' + PAY[0].replace(/;/g, ',') + '\n' + PAY.map((x, k) => `${k};${x.replace(/;/g, ',')};puesto;;${k + 1}`).join('\n');
  await p.fill('#csvText', csv); await p.click('[data-act="importCsv"]'); await p.waitForTimeout(400); await visit();
  ok(await p.evaluate(() => window.__pwn === undefined), 'CSV hostil: ningún payload se ejecutó');

  // 3. Exportación: fórmulas en CSV neutralizadas
  const csvOut = await p.evaluate(() => toCSV([['=cmd|x', '+1+1', '@SUM(1)', '-5', 'ok']], ';'));
  ok(csvOut.includes("'=cmd") && csvOut.includes("'+1+1") && csvOut.includes("'@SUM") && csvOut.includes(';-5;'), 'Exportación CSV neutraliza fórmulas y conserva negativos');

  // 4. Estado corrupto en localStorage
  for (const bad of ['{"elections":[{"parties":5}]}', 'not json', '{"elections":[null]}', '{"elections":[{"parties":[],"territories":[{"votes":null}]}]}']) {
    const p2 = await ctx.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
    await p2.addInitScript(v => { try { localStorage.setItem('sae_v1', v); localStorage.setItem('sae_state', v); } catch (e) { } }, bad);
    await p2.goto(URL); await p2.waitForTimeout(300);
    const alive = await p2.evaluate(() => !!document.querySelector('#content') && document.querySelector('#content').innerHTML.length > 50).catch(() => false);
    ok(alive && !e2.length, 'Arranca con almacenamiento corrupto: ' + bad.slice(0, 30)); await p2.close();
  }

  const reqsAntes = reqs.slice(); // solicitudes causadas por la app (antes de los intentos deliberados de la prueba)
  // 5. CSP: la app no puede hablar con el exterior ni ejecutar eval
  const net = await p.evaluate(async () => { try { await fetch('https://example.com'); return 'fetch permitido'; } catch (e) { return 'bloqueado'; } });
  ok(net === 'bloqueado', 'CSP bloquea fetch externo');
  { // eval se prueba con una copia que lleva un script propio (las pruebas por CDP se saltan la CSP)
    const fs = require('fs'), os = require('os'), tmp = path.join(os.tmpdir(), 'electra_eval_test.html');
    fs.writeFileSync(tmp, fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8').replace('</body>', '<script>try{eval("1");document.title="permitido"}catch(e){document.title="bloqueado"}</script></body>'));
    const p3 = await ctx.newPage(); await p3.goto('file://' + tmp); await p3.waitForTimeout(300); ok(await p3.title() === 'bloqueado', 'CSP bloquea eval()'); await p3.close(); fs.unlinkSync(tmp);
  }
  ok(await p.evaluate(() => new Promise(r => { const s = document.createElement('script'); s.src = 'https://example.com/x.js'; s.onerror = () => r(true); s.onload = () => r(false); document.head.appendChild(s); setTimeout(() => r(true), 1500); })), 'CSP bloquea scripts externos');
  ok(reqsAntes.length === 0, 'Cero solicitudes de red salientes de la app (' + reqsAntes.join(',') + ')');

  // 6. Archivos grandes
  const big = 'codigo;nombre;nivel;codigo_padre;blancos;nulos;ALF;BET\n' + Array.from({ length: 30000 }, (_, k) => `${k};T${k};mesa;;1;1;${k % 97};${k % 89}`).join('\n');
  await p.click('[data-tab="data"]'); await p.evaluate(() => { document.querySelector('[data-dsub="io"]').click(); }); await p.evaluate(t => { document.querySelector('#csvText').value = t; }, big);
  const t0 = Date.now(); await p.click('[data-act="importCsv"]'); await p.waitForSelector('#content', { timeout: 60000 }); await p.waitForTimeout(300); const t1 = Date.now() - t0;
  const t2 = Date.now(); await p.click('[data-tab="panel"]'); await p.waitForTimeout(50); await p.click('[data-tab="lij"]'); const t3 = Date.now() - t2;
  ok(t1 < 15000, `Importar 30 000 filas en ${t1} ms`); ok(t3 < 8000, `Cambiar de pestaña con 30 000 filas en ${t3} ms`);
  ok(!errs.length, 'Sin errores de JavaScript (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
})();
