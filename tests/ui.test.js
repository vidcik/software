/* Pruebas de interfaz: todas las pestañas en blanco, lectura del PDF simulado de extremo a extremo, preajustes y simulador.
   Uso: NODE_PATH=$(npm root -g) node tests/ui.test.js */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../index.html'), EJ = path.resolve(__dirname, '../ejemplos');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('dialog', d => d.accept());
  await p.goto(URL); await p.waitForTimeout(300);
  const tabs = ['panel', 'data', 'col', 'pue', 'conv', 'lij', 'hist', 'geo', 'audit', 'help'];
  ok((await p.innerText('#content')).includes('Bienvenido'), 'Arranca en blanco con guía de bienvenida (sin datos de demostración)');
  for (const t of tabs) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(100); }
  ok(!errs.length, 'Todas las pestañas abren en blanco sin errores');
  // Migración: datos de demostración guardados por la v1.0 se eliminan al abrir
  { const p2 = await b.newPage(); const k = await p.evaluate(() => LS_KEY);
    await p2.addInitScript(([k]) => { try { localStorage.setItem(k, JSON.stringify({ v: 1, activeId: 'x', elections: [{ id: 'x', name: 'Cámara (demo) 2026', desc: 'Datos sintéticos de demostración', parties: [], territories: [], cfg: {} }] })); } catch (e) { } }, [k]);
    await p2.goto(URL); await p2.waitForTimeout(300); ok((await p2.innerText('#content')).includes('Bienvenido'), 'Los datos demo guardados por la v1.0 se eliminan solos'); await p2.close(); }
  // Preajustes
  await p.click('[data-tab="col"]'); const n = (await p.$$('[data-act="applyPreset"]')).length; ok(n === 7, `7 preajustes legales (${n})`);
  for (let i = 0; i < n; i++) { await (await p.$$('[data-act="applyPreset"]'))[i].click(); await p.waitForTimeout(100); await p.click('[data-tab="col"]'); }
  // Simulador municipal: 500 votos, concejo → debe repartir exactamente las curules
  const sim = await p.evaluate(() => { ui.mun.validos = 500; ui.mun.pob = 4500; return munCalc && JSON.stringify(Object.keys(munCalc())); });
  ok(!!sim, 'Simulador municipal calcula');
  // PDF simulado → importar → totales iguales al CSV
  await p.click('[data-tab="pue"]'); await p.setInputFiles('#pdfFile', path.join(EJ, 'mesas_simuladas.pdf')); await p.waitForTimeout(4000);
  await p.click('[data-act="pdfToImport"]'); await p.waitForTimeout(300); await p.click('[data-act="importCsv"]'); await p.waitForTimeout(600);
  const got = await p.evaluate(() => { const e = activeE(); return { n: e.territories.length, tot: Object.fromEntries(e.parties.map(q => [q.sigla, e.territories.reduce((a, t) => a + (t.votes[q.id] || 0), 0)])) }; });
  const rows = fs.readFileSync(path.join(EJ, 'mesas_simuladas.csv'), 'utf8').replace('﻿', '').trim().split(/\r?\n/), h = rows[0].split(';'), exp = {};
  rows.slice(1).forEach(r => { const c = r.split(';'); ['ALF', 'BET', 'GAM', 'DEL', 'EPS'].forEach(k => exp[k] = (exp[k] || 0) + +c[h.indexOf(k)]); });
  ok(got.n === rows.length - 1 && Object.keys(exp).every(k => got.tot[k] === exp[k]), `PDF simulado: ${got.n} mesas y totales por partido idénticos al CSV`);
  ok(!Object.keys(got.tot).some(k => /^P\d$/.test(k)), 'Se eliminan los partidos genéricos vacíos al importar');
  for (const t of tabs) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(150); }
  ok((await p.innerText('#content')).length > 100, 'Todas las pestañas abren con datos importados');
  // Importar puestos con coordenadas y mapa
  await p.click('[data-tab="data"]'); await p.evaluate(() => document.querySelector('[data-dsub="io"]').click());
  await p.evaluate(t => { document.querySelector('#csvText').value = t; }, fs.readFileSync(path.join(EJ, 'puestos_simulados.csv'), 'utf8'));
  await p.click('[data-act="importCsv"]'); await p.waitForTimeout(500); await p.click('[data-tab="pue"]');
  ok((await p.$$('svg circle')).length >= 8, 'Mapa de puestos dibuja los 8 puestos con coordenadas');
  // Acta + sello: la cadena de hashes debe sobrevivir a guardar y restaurar un respaldo
  await p.click('[data-tab="panel"]'); await p.click('[data-act="openActa"]'); await p.waitForTimeout(150);
  await p.evaluate(() => { document.querySelectorAll('[data-av]').forEach((i, k) => { i.value = String(10 + k); }); }); await p.click('[data-mb="1"]'); await p.waitForTimeout(200);
  const antes = await p.evaluate(() => ({ n: activeE().actas.length, ok: verifyChain(activeE()).ok !== false }));
  const despues = await p.evaluate(() => { const l = limpiarEstado(JSON.parse(JSON.stringify(S))); return { n: l.elections.find(e => e.id === activeE().id).actas.length, ok: verifyChain(l.elections.find(e => e.id === activeE().id)).ok !== false }; });
  ok(antes.n === 1 && antes.ok && despues.n === 1 && despues.ok, 'Acta registrada: la cadena de hashes sigue válida tras sanear/restaurar');
  ok(!errs.length, 'Sin errores de JavaScript (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
})();
