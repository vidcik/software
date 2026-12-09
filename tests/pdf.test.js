/* PDF problemáticos: sin texto (escaneado), dañado, falso (.pdf que no lo es), vacío, muchas páginas, texto hostil.
   Uso: NODE_PATH=$(npm root -g) node tests/pdf.test.js */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os');
const URL = 'file://' + path.resolve(__dirname, '../index.html'), EJ = path.resolve(__dirname, '../ejemplos');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-'));
  const g = await b.newPage(); const mkpdf = async (nombre, html, opts = {}) => { await g.setContent(html); await g.pdf({ path: path.join(tmp, nombre), ...opts }); return path.join(tmp, nombre); };
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const archivos = {
    'escaneado (solo imagen)': await mkpdf('scan.pdf', `<img src="${PNG}" width="500" height="700">`),
    'vacío (página en blanco)': await mkpdf('blank.pdf', '<p></p>'),
    'texto hostil': await mkpdf('hostil.pdf', '<table><tr><td>codigo</td><td>nombre</td><td>ALF</td></tr><tr><td>1</td><td>&lt;img src=x onerror=window.__pwn=1&gt;</td><td>5</td></tr><tr><td>2</td><td>=HYPERLINK("http://x")</td><td>7</td></tr></table>'),
    '300 páginas': await mkpdf('largo.pdf', Array.from({ length: 300 }, (_, i) => `<div style="page-break-after:always">codigo&nbsp;&nbsp;&nbsp;nombre&nbsp;&nbsp;&nbsp;ALF<br>${i}&nbsp;&nbsp;&nbsp;T${i}&nbsp;&nbsp;&nbsp;${i}</div>`).join('')),
  };
  const buf = fs.readFileSync(path.join(EJ, 'mesas_simuladas.pdf'));
  fs.writeFileSync(path.join(tmp, 'danado.pdf'), buf.subarray(0, Math.floor(buf.length / 2))); archivos['dañado (truncado)'] = path.join(tmp, 'danado.pdf');
  fs.writeFileSync(path.join(tmp, 'falso.pdf'), 'Esto no es un PDF, es texto plano. '.repeat(50)); archivos['falso (texto con extensión .pdf)'] = path.join(tmp, 'falso.pdf');
  fs.writeFileSync(path.join(tmp, 'cero.pdf'), ''); archivos['archivo de 0 bytes'] = path.join(tmp, 'cero.pdf');
  fs.writeFileSync(path.join(tmp, 'aleatorio.pdf'), Buffer.from(Array.from({ length: 5000 }, () => Math.floor(Math.random() * 256)))); archivos['bytes aleatorios'] = path.join(tmp, 'aleatorio.pdf');
  for (const [nombre, f] of Object.entries(archivos)) {
    const p = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(URL); await p.waitForTimeout(150); await p.click('[data-tab="pue"]');
    await p.setInputFiles('#pdfFile', f); await p.waitForFunction(() => { const m = document.querySelector('#pdfMsg'); return m && !/^Leyendo/.test(m.textContent); }, { timeout: 45000 }).catch(() => { });
    const msg = (await p.innerText('#pdfMsg').catch(() => '')).trim(), vivo = (await p.innerText('#content')).length > 100;
    ok(!errs.length && vivo && !!msg && !/^Leyendo/.test(msg), `${nombre}: «${msg.slice(0, 90)}»${errs.length ? ' ERR ' + errs[0] : ''}`);
    if (nombre === 'texto hostil') { await p.click('[data-act="pdfToImport"]').catch(() => { }); await p.waitForTimeout(200); await p.click('[data-act="importCsv"]').catch(() => { }); await p.waitForTimeout(300); for (const t of ['panel', 'data', 'audit']) { await p.click(`[data-tab="${t}"]`); } ok(await p.evaluate(() => window.__pwn === undefined), 'PDF hostil: ninguna carga útil se ejecutó'); }
    await p.close();
  }
  await b.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
})();
