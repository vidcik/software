/* Mapa real de Colombia: límites DANE embebidos, coincidencia por código y respaldo al cartograma */
const { chromium } = require('playwright'); const fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 1000 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/../index.html');
  const imp = async f => { await p.click('[data-tab="data"]'); await p.click('[data-dsub="io"]'); await p.setInputFiles('#csvFile', __dirname + '/../ejemplos/' + f); await p.click('[data-act="importCsv"]'); await p.waitForTimeout(900); };
  const n = await p.evaluate(() => [geoData('d').length, geoData('m').length]);
  ok(n[0] === 33 && n[1] === 1122, `datos embebidos: ${n[0]} departamentos y ${n[1]} municipios`);
  await imp('municipios_simulados.csv'); await p.click('.nav [data-tab="geo"]');
  let r = await p.evaluate(() => ({ paths: document.querySelectorAll('.geomap .gfill path').length, nodata: document.querySelectorAll('.geomap .nodata').length, tiles: document.querySelectorAll('.tilemap:not(.hide)').length }));
  ok(r.paths === 1122 && r.nodata === 0 && r.tiles === 0, `mapa municipal: ${r.paths} municipios, ${r.nodata} sin datos`);
  for (const m of ['winner', 'turnout', 'abst', 'nep', 'margin', 'vol', 'party']) { await p.click(`[data-geom="${m}"]`); await p.waitForTimeout(80); }
  ok((await p.locator('.geomap').count()) === 1, 'todos los modos de color funcionan sobre el mapa');
  await p.click('[data-geov="tiles"]'); ok((await p.locator('.tilemap:not(.hide)').count()) === 1 && (await p.locator('.geomap').count()) === 0, 'se puede cambiar al cartograma');
  await p.click('[data-geov="mapa"]');
  // Excel pierde ceros a la izquierda: 5001 en lugar de 05001
  const pad = await p.evaluate(() => [daneCode('5001', 5), daneCode('5', 2), daneCode('05', 2), daneCode('11001', 5)]);
  ok(pad.join() === '05001,05,05,11001', 'códigos sin cero inicial se completan: ' + pad.join(' '));
  await imp('camara_departamentos_simulada.csv'); await p.click('.nav [data-tab="geo"]');
  r = await p.evaluate(() => ({ paths: document.querySelectorAll('.geomap .gfill path').length, nodata: document.querySelectorAll('.geomap .nodata').length }));
  ok(r.paths === 33 && r.nodata <= 1, `mapa departamental: ${r.paths} departamentos, ${r.nodata} sin datos`);
  await imp('mesas_simuladas.csv'); await p.click('.nav [data-tab="geo"]');
  r = await p.evaluate(() => ({ map: document.querySelectorAll('.geomap').length, tiles: document.querySelectorAll('.tilemap:not(.hide)').length, note: /no coinciden con códigos DANE/.test(document.body.textContent) }));
  ok(r.map === 0 && r.tiles === 1 && r.note, 'códigos que no son DANE: cartograma con aviso');
  ok(errs.length === 0, 'sin errores de página' + (errs[0] ? ': ' + errs[0] : ''));
  await b.close(); console.log(fails ? `\n${fails} FALLAS` : '\nTODO OK'); process.exit(fails ? 1 : 0);
})();
