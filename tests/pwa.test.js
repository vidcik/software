/* Prueba de la versión instalable: manifiesto válido, service worker activo y funcionamiento sin conexión. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const url = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), ctx = await b.newContext(), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(500);
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }); ok(sw, 'El service worker se activa');
  const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')); ok(man.name && man.icons.length === 2 && man.display === 'standalone', 'El manifiesto es válido');
  await p.reload(); await p.waitForTimeout(400); await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(600);
  ok((await p.innerText('#content')).includes('Bienvenido'), 'Abre sin conexión');
  ok(!errs.length, 'Sin errores (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); srv.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
});
