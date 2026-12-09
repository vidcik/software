/* Genera las capturas del README con los datos simulados de ejemplo. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const EJ = path.resolve(__dirname, '../ejemplos'), OUT = path.resolve(__dirname, '../docs/img');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: 2 }); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(300);
  await p.click('[data-tab="col"]'); await (await p.$$('[data-act="applyPreset"]'))[3].click(); await p.waitForTimeout(150);
  await p.click('[data-tab="data"]'); await p.evaluate(() => document.querySelector('[data-dsub="io"]').click());
  await p.evaluate(t => { document.querySelector('#csvText').value = t; }, fs.readFileSync(path.join(EJ, 'mesas_simuladas.csv'), 'utf8'));
  await p.click('[data-act="importCsv"]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const e = activeE(); e.name = 'Concejo · Ciudad Ejemplo (simulado)'; e.cfg.seats = 11; e.cfg.mode = 'unica'; save(); render(); });
  const shot = async (tab, name) => { await p.click(`[data-tab="${tab}"]`); await p.waitForTimeout(3800); await p.screenshot({ path: path.join(OUT, name + '.png') }); };
  await shot('panel', 'panel'); await shot('conv', 'conversion'); await shot('lij', 'lijphart'); await shot('col', 'colombia');
  await p.click('[data-tab="data"]'); await p.evaluate(() => document.querySelector('[data-dsub="io"]').click());
  await p.evaluate(t => { document.querySelector('#csvText').value = t; document.querySelector('#impMode').value = 'replace'; }, fs.readFileSync(path.join(EJ, 'puestos_simulados.csv'), 'utf8'));
  await p.click('[data-act="importCsv"]'); await p.waitForTimeout(400); await shot('pue', 'puestos');
  await p.click('[data-tab="data"]'); await p.evaluate(() => document.querySelector('[data-dsub="io"]').click());
  await p.evaluate(t => { document.querySelector('#csvText').value = t; document.querySelector('#impMode').value = 'replace'; }, fs.readFileSync(path.join(EJ, 'municipios_simulados.csv'), 'utf8'));
  await p.click('[data-act="importCsv"]'); await p.waitForTimeout(900); const vp = p.viewportSize(); await p.setViewportSize({ width: vp.width, height: 1500 }); await shot('geo', 'mapa'); await p.setViewportSize(vp);
  await b.close();
})();
