/* Genera los archivos de ejemplo (100 % SIMULADOS: partidos, votos y coordenadas ficticios).
   Uso: NODE_PATH=$(npm root -g) node ejemplos/generar_ejemplos.js   (requiere playwright para los PDF) */
const fs = require('fs'), path = require('path');
const out = __dirname;
let s = 20261209; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PARTIES = ['ALF', 'BET', 'GAM', 'DEL', 'EPS'], W = [0.34, 0.26, 0.2, 0.12, 0.08];

/* --- Ciudad simulada: 8 puestos x 12-18 mesas (coordenadas ficticias) --- */
const puestos = []; for (let i = 1; i <= 8; i++) puestos.push({ cod: '9901' + String(i).padStart(3, '0'), nom: 'Puesto simulado ' + i, lat: 4.60 + (rnd() - .5) * .08, lon: -74.10 + (rnd() - .5) * .08, mesas: 12 + Math.floor(rnd() * 7), tilt: PARTIES.map((_, k) => W[k] * (0.6 + rnd() * 0.8)) });
const mesas = []; puestos.forEach(p => { for (let m = 1; m <= p.mesas; m++) { const val = 220 + Math.floor(rnd() * 80), tw = p.tilt.reduce((a, b) => a + b, 0), blancos = Math.floor(val * (.02 + rnd() * .03)), pv = val - blancos;
  const v = p.tilt.map(w => Math.round(pv * w / tw * (0.85 + rnd() * .3))); mesas.push({ censo: Math.round(val * (1.5 + rnd() * .4)), cod: p.cod + '-' + String(m).padStart(3, '0'), nom: p.nom + ' · Mesa ' + m, padre: p.cod, blancos, nulos: Math.floor(rnd() * 7), nm: Math.floor(rnd() * 5), v }); } });
const head = ['codigo', 'nombre', 'nivel', 'codigo_padre', 'censo', 'mesas_tot', 'blancos', 'nulos', 'no_marcados'].concat(PARTIES);
const csv = rows => '﻿' + rows.map(r => r.join(';')).join('\r\n') + '\r\n';
fs.writeFileSync(path.join(out, 'mesas_simuladas.csv'), csv([head].concat(mesas.map(m => [m.cod, m.nom, 'mesa', m.padre, m.censo, 1, m.blancos, m.nulos, m.nm].concat(m.v)))));
fs.writeFileSync(path.join(out, 'puestos_simulados.csv'), csv([['codigo', 'nombre', 'nivel', 'codigo_padre', 'lat', 'lon', 'blancos', 'nulos', 'no_marcados'].concat(PARTIES)].concat(puestos.map(p => { const ms = mesas.filter(m => m.padre === p.cod), S = k => ms.reduce((a, m) => a + m[k], 0); return [p.cod, p.nom, 'puesto', '99001', p.lat.toFixed(5), p.lon.toFixed(5), S('blancos'), S('nulos'), S('nm')].concat(PARTIES.map((_, i) => ms.reduce((a, m) => a + m.v[i], 0))); }))));

/* --- Departamentos simulados (códigos DANE reales, votos ficticios) --- */
const E = require('../src/engine.js'), cod = Object.keys(E.CURULES_CAMARA).sort();
fs.writeFileSync(path.join(out, 'camara_departamentos_simulada.csv'), csv([['codigo', 'nombre', 'nivel', 'escanos', 'blancos', 'nulos', 'no_marcados'].concat(PARTIES)].concat(cod.map(c => { const M = E.CURULES_CAMARA[c], base = 40000 * M * (0.7 + rnd() * .8), v = W.map(w => Math.round(base * w * (0.5 + rnd()))); return [c, 'Departamento ' + c, 'departamento', M, Math.round(base * .03), Math.round(base * .02), Math.round(base * .01)].concat(v); }))));

/* --- Municipios simulados (códigos y nombres DANE reales, votos ficticios con patrón regional) --- */
const MP = JSON.parse(fs.readFileSync(path.join(__dirname, '../vendor/geo_mpio.json'), 'utf8')).f;
fs.writeFileSync(path.join(out, 'municipios_simulados.csv'), csv([['codigo', 'nombre', 'nivel', 'blancos', 'nulos', 'no_marcados', 'censo'].concat(PARTIES)].concat(MP.map(m => {
  const dp = +m.c.slice(0, 2), tilt = W.map((w, i) => w * (0.45 + 1.1 * Math.abs(Math.sin(dp * (i + 2.3) + (m.c.slice(2) / 997) * (i % 2 ? 1 : .35)))));
  const tw = tilt.reduce((a, b) => a + b, 0), val = Math.round(800 + rnd() * rnd() * 90000), v = tilt.map(x => Math.round(val * 0.93 * x / tw * (0.9 + rnd() * .2)));
  const bl = Math.round(val * .03), nu = Math.round(val * .03), nm = Math.round(val * .01), cen = Math.round((val + bl + nu + nm) * (1.55 + rnd() * .3));
  return [m.c, m.n, 'municipio', bl, nu, nm, cen].concat(v);
}))));

/* --- PDFs (texto real, no imagen), con encabezado repetido y pie de página --- */
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Sin playwright: solo CSV generados.'); return; }
  const cell = 'padding:3px 8px;border-bottom:1px solid #ccc', th = h => '<tr>' + h.map(x => `<th style="${cell};text-align:left">${x}</th>`).join('') + '</tr>';
  const html = `<style>body{font:9px sans-serif}td,th{white-space:nowrap}table{border-collapse:collapse;width:100%}thead{display:table-header-group}</style>
  <h3>Resultados simulados por mesa · Concejo de Ciudad Ejemplo (SIMULADO — no son datos oficiales)</h3>
  <table><thead>${th(head)}</thead><tbody>${mesas.map(m => '<tr>' + [m.cod, m.nom, 'mesa', m.padre, m.censo, 1, m.blancos, m.nulos, m.nm].concat(m.v).map(x => `<td style="${cell}">${x}</td>`).join('') + '</tr>').join('')}</tbody></table>`;
  const b = await chromium.launch(), p = await b.newPage(); await p.setContent(html);
  await p.pdf({ path: path.join(out, 'mesas_simuladas.pdf'), format: 'A4', landscape: true, displayHeaderFooter: true, margin: { top: '15mm', bottom: '15mm' }, headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:8px;width:100%;text-align:center">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>' });
  await b.close(); console.log('PDF generado.');
})();
