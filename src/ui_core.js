/* =====================================================================
   NÚCLEO DE LA INTERFAZ: estado, persistencia, vistas derivadas, gráficos
   ===================================================================== */
const X = Engine;
const APP_VERSION = '1.4.0';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = X.clamp, sum = X.sum;

/* ---------- Formatos (es-CO) ---------- */
const nf0 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const fN = n => (n == null || !isFinite(n) ? '—' : nf0.format(Math.round(n)));
const _nfD = {};
const fD = (n, d = 2) => (n == null || !isFinite(n) ? '—' : (_nfD[d] || (_nfD[d] = new Intl.NumberFormat('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d }))).format(n));
const fP = (n, d = 2) => (n == null || !isFinite(n) ? '—' : fD(n, d) + '%');
const fS = (n, d = 2) => (n == null || !isFinite(n) ? '—' : (n > 0 ? '+' : '') + fD(n, d));
const parseNum = s => { s = String(s == null ? '' : s).trim(); if (!s) return 0; const n = parseInt(s.replace(/[^\d-]/g, ''), 10); return isFinite(n) ? n : 0; };

/* ---------- Constantes ---------- */
const LS_KEY = 'sae_v1_state';
const BLOQUES = ['Izquierda', 'Centro', 'Derecha', 'Otros'];
const TIPOS = ['Corporación (proporcional)', 'Presidencial', 'Uninominal local'];
const PALETTE = ['#e05a6d', '#f0a04b', '#2fa89a', '#9cc77f', '#4f86c6', '#8b6bc4', '#8d99ae', '#e9c46a', '#22b8cf', '#c06c84', '#6c9a8b', '#d4a373', '#5b8e7d', '#bc6c25'];
const CLIVAJES = { cp: 'Centro–Periferia', ur: 'Urbano–Rural', reg: 'Región' };
const FORMULA_KEYS = Object.keys(X.FORMULAS);

let uidc = 0;
const uid = () => 'i' + Date.now().toString(36) + (uidc++).toString(36) + Math.floor(Math.random() * 46656).toString(36);
const hash32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ---------- Estado ---------- */
let S = null;
const ui = {
  tab: 'panel', dsub: 'elec', page: 0, filter: '', projection: false, nivel: '',
  sim: { on: false, p: 0, timer: null }, conv: null,
  swing: {}, convDistrict: '', histTipo: '', histA: '', histB: '', clivaje: 'cp', clivElec: '',
  geoElec: '', geoMode: 'party', geoView: 'mapa', geoParty: '', auditTab: 'quality', colLevel: '',
  mun: { pob: 4500, validos: 500, blancoPct: 4, mOverride: '', parties: [['Lista A', 38], ['Lista B', 27], ['Lista C', 18], ['Lista D', 9], ['Lista E', 5], ['Lista F', 3]] }
};

function defaultCfg() { return { mode: 'unica', formula: 'dhondt', seats: 10, thrType: 'pct_valid', thrValue: 3, blankValid: true, idxBlank: false, circNivel: '' }; }
function newTerritory(o = {}) { return Object.assign({ id: uid(), codigo: '', nombre: 'Nuevo territorio', nivel: '', padre: '', pob: 0, icld: 0, censo: 0, votantes: 0, blancos: 0, nulos: 0, nm: 0, mesasTot: 0, mesasInf: 0, escanos: 0, cp: '', ur: '', reg: '', lat: 0, lon: 0, votes: {} }, o); }
function newParty(i, o = {}) { return Object.assign({ id: uid(), sigla: 'P' + (i + 1), nombre: 'Partido ' + (i + 1), color: PALETTE[i % PALETTE.length], bloque: 'Otros' }, o); }
function newElection(name, date, tipo) {
  const ps = [newParty(0), newParty(1), newParty(2)];
  const e = { id: uid(), name: name || 'Nueva elección', date: date || new Date().toISOString().slice(0, 10), tipo: tipo || TIPOS[0], desc: '', cfg: defaultCfg(), parties: ps, territories: [], actas: [], seals: [] };
  if (e.tipo !== TIPOS[0]) { e.cfg.formula = 'plural'; e.cfg.seats = 1; e.cfg.thrType = 'none'; }
  return e;
}
function activeE() { return S.elections.find(e => e.id === S.activeId) || S.elections[0]; }
function loadState() {
  try { const raw = localStorage.getItem(LS_KEY); if (raw) { const s = JSON.parse(raw); if (s && s.elections && s.elections.length) return s; } } catch (e) { }
  return null;
}
function blankState() {
  const e = newElection('Mi primera elección');
  return { v: 1, elections: [e], activeId: e.id, log: [{ ts: Date.now(), a: 'Sistema', d: 'Espacio de trabajo creado.' }] };
}
let saveT;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); const el = $('#savedAt'); if (el) el.textContent = 'Guardado ' + new Date().toLocaleTimeString('es-CO'); } catch (e) { toast('No se pudo guardar en el navegador (almacenamiento lleno o bloqueado). Exporte un respaldo JSON.'); } }, 350);
}
function logEv(a, d) { S.log.push({ ts: Date.now(), a, d }); if (S.log.length > 1500) S.log.splice(0, S.log.length - 1500); }
function levelsOf(e) { return [...new Set(e.territories.map(t => (t.nivel || '').trim()).filter(Boolean))]; }

/* ---------- Vistas derivadas (simulación de avance, proyección, jerarquía) ---------- */
function simFrac(t, P) { const o = (hash32(t.id) % 1000) / 1000 * 0.4; return clamp((P - o) / (1 - o), 0, 1); }
function viewOf(e, live = true) {      // todas las filas (todos los niveles)
  const pids = e.parties.map(p => p.id);
  const simOn = live && ui.sim.on && e.id === S.activeId;
  const proj = live && ui.projection && e.id === S.activeId;
  return e.territories.map(t => {
    const tot = +t.mesasTot || 0; let inf = +t.mesasInf || 0, f = 1;
    if (simOn) { const fr = simFrac(t, ui.sim.p); if (tot > 0) { inf = Math.round(tot * fr); f = inf / tot; } else f = fr; }
    const frac = tot > 0 ? clamp(inf / tot, 0, 1) : 1;
    const g = proj && frac > 0 ? 1 / frac : 1, m = f * g;
    const sc = x => Math.round((+x || 0) * m);
    const votes = {}; pids.forEach(p => { votes[p] = sc(t.votes[p]); });
    return {
      id: t.id, codigo: t.codigo, nombre: t.nombre, nivel: (t.nivel || '').trim(), padre: t.padre || '', pob: +t.pob || 0, icld: +t.icld || 0,
      censo: proj ? (+t.censo || 0) : (+t.censo || 0) * frac, censoFull: +t.censo || 0,
      votantes: sc(t.votantes), blancos: sc(t.blancos), nulos: sc(t.nulos), nm: sc(t.nm), mesasTot: tot, mesasInf: inf,
      escanos: +t.escanos || 0, lat: +t.lat || 0, lon: +t.lon || 0, cp: t.cp, ur: t.ur, reg: t.reg, votes, frac, raw: t
    };
  });
}
/* Filas para mostrar: nivel elegido (con agregación) o solo hojas (sin doble conteo) */
function displayRows(all) { return ui.nivel ? X.rollupTo(all, ui.nivel) : X.leafRows(all); }
function analyze(e, live = true, over = {}) {
  const all = viewOf(e, live), view = displayRows(all), pids = e.parties.map(p => p.id), cfg = Object.assign({}, e.cfg, over);
  const agg = X.aggregate(all, pids), alloc = X.allocateElection(cfg, all, pids);
  const idx = X.systemIndices(agg.votes, alloc.seats, agg.blank, !!cfg.idxBlank);
  const partyTotal = sum(agg.votes), validos = partyTotal + agg.blank;
  return { e, all, view, pids, cfg, agg, alloc, idx, partyTotal, validos,
    turnout: agg.censo > 0 ? agg.votantes / agg.censo * 100 : null, abst: agg.censo > 0 ? 100 - agg.votantes / agg.censo * 100 : null };
}
const sigKey = p => (p.sigla || '').toString().trim().toUpperCase();
function partyOrder(e, seats) {
  return e.parties.map((p, i) => ({ p, i })).sort((a, b) => BLOQUES.indexOf(a.p.bloque) - BLOQUES.indexOf(b.p.bloque) || (seats ? seats[b.i] - seats[a.i] : 0) || a.i - b.i);
}
function terrKey(t) { return t.codigo && String(t.codigo).trim() ? 'c:' + String(t.codigo).trim().replace(/^0+/, '').toUpperCase() : 'n:' + X.normName(t.nombre); }
function sharesBySigla(e, rows) {   // {SIGLA: proporción sobre votos a partidos}; rows = filas hoja
  const leaves = X.leafRows(rows), tot = {}; let T = 0;
  e.parties.forEach(p => { let v = 0; leaves.forEach(t => { v += t.votes[p.id] || 0; }); tot[sigKey(p)] = (tot[sigKey(p)] || 0) + v; T += v; });
  const out = {}; Object.keys(tot).forEach(k => { out[k] = T > 0 ? tot[k] / T : 0; }); return out;
}
function sharesByBloque(e, rows) {
  const leaves = X.leafRows(rows), out = {}; let T = 0;
  e.parties.forEach(p => { let v = 0; leaves.forEach(t => { v += t.votes[p.id] || 0; }); out[p.bloque || 'Otros'] = (out[p.bloque || 'Otros'] || 0) + v; T += v; });
  Object.keys(out).forEach(k => { out[k] = T > 0 ? out[k] / T : 0; }); return out;
}
function terrShares(e, t) { const T = sum(e.parties.map(p => t.votes[p.id] || 0)); const o = {}; e.parties.forEach(p => { o[sigKey(p)] = T > 0 ? (t.votes[p.id] || 0) / T : 0; }); return o; }
function electionsSorted(tipo) { return S.elections.filter(e => !tipo || e.tipo === tipo).slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')); }

/* ---------- Toast y modal ---------- */
function toast(msg, ms = 3200) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
let modalBtns = [];
function openModal(title, body, buttons) {
  closeModal(); modalBtns = buttons || [];
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h3>${esc(title)}</h3><div>${body}</div><div class="acts">${modalBtns.map((b, i) => `<button class="btn ${b.cls || ''}" data-mb="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
  bg.addEventListener('click', ev => { if (ev.target === bg) closeModal(); });
  document.body.appendChild(bg);
  const f = $('input,select,textarea', bg); if (f) f.focus();
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }

/* ---------- Gráficos SVG ---------- */
function niceMax(m) { if (!(m > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(m))), n = m / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }

function hemicycle(items) {
  const total = sum(items.map(i => i.seats));
  if (!total) return '<div class="muted small" style="text-align:center;padding:24px">Sin escaños asignados con la configuración actual.<br>Si la elección usa circunscripciones múltiples, cada territorio necesita su número de escaños (columna <b>escanos</b>); si es de circunscripción única, indíquelo en <i>Datos → Elección y reglas</i>.</div>';
  const R = clamp(Math.round(Math.sqrt(total / 3.4)), 1, 12), Ro = 190, Ri = R === 1 ? Ro : Ro * 0.42, dr = R > 1 ? (Ro - Ri) / (R - 1) : 0;
  const rows = []; let ws = 0; for (let i = 0; i < R; i++) { const r = Ri + dr * i; rows.push({ r }); ws += r; }
  let as = 0; rows.forEach((row, i) => { row.n = i === R - 1 ? total - as : Math.round(total * row.r / ws); as += row.n; });
  const pts = [];
  rows.forEach(row => { for (let j = 0; j < row.n; j++) { const a = row.n === 1 ? Math.PI / 2 : Math.PI - Math.PI * j / (row.n - 1); pts.push({ x: Ro + row.r * Math.cos(a) + 10, y: Ro - row.r * Math.sin(a) + 10, a, r: row.r }); } });
  pts.sort((p, q) => q.a - p.a || p.r - q.r);
  const gap = Math.min(R > 1 ? dr : Infinity, ...rows.map(r => (r.n > 1 ? Math.PI * r.r / (r.n - 1) : Infinity)));
  const rad = clamp((isFinite(gap) ? gap : 30) * 0.42, 2, 15);
  let k = 0, circles = '';
  items.forEach(it => { for (let j = 0; j < it.seats && k < pts.length; j++, k++) { const p = pts[k]; circles += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${rad.toFixed(1)}" fill="${it.color}"><title>${esc(it.label)}</title></circle>`; } });
  return `<svg class="svgc hemi" viewBox="0 0 400 215" role="img" aria-label="Hemiciclo de ${total} escaños">${circles}<text x="200" y="190" text-anchor="middle" style="font-size:34px;font-weight:800;fill:var(--text)">${total}</text><text x="200" y="207" text-anchor="middle">escaños</text></svg>`;
}

function lineChart(o) {   // {labels, series:[{name,color,values,dash}], yFmt, yMin, yMax, h, legend}
  const W = 680, H = o.h || 300, ml = 52, mr = 16, mt = 14, mb = 36, n = o.labels.length;
  const all = o.series.flatMap(s => s.values.filter(v => v != null && isFinite(v)));
  if (!all.length || n === 0) return '<div class="muted small" style="padding:20px;text-align:center">Sin datos suficientes.</div>';
  const yMin = o.yMin != null ? o.yMin : Math.min(0, ...all), yMax = o.yMax != null ? o.yMax : niceMax(Math.max(...all) * 1.05);
  const X0 = i => ml + (n === 1 ? (W - ml - mr) / 2 : (W - ml - mr) * i / (n - 1)), Y0 = v => mt + (H - mt - mb) * (1 - (v - yMin) / ((yMax - yMin) || 1));
  const fmt = o.yFmt || (v => fD(v, 1));
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = yMin + (yMax - yMin) * i / 4, y = Y0(v); g += `<line class="gl" x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}"/><text x="${ml - 6}" y="${y + 4}" text-anchor="end">${esc(fmt(v))}</text>`; }
  const step = Math.ceil(n / 12);
  o.labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${X0(i)}" y="${H - 14}" text-anchor="middle">${esc(l)}</text>`; });
  g += `<line class="ax" x1="${ml}" x2="${W - mr}" y1="${Y0(yMin)}" y2="${Y0(yMin)}"/>`;
  o.series.forEach(s => {
    let d = '', pen = false, dots = '';
    s.values.forEach((v, i) => { if (v == null || !isFinite(v)) { pen = false; return; } d += (pen ? 'L' : 'M') + X0(i).toFixed(1) + ' ' + Y0(v).toFixed(1); pen = true; dots += `<circle cx="${X0(i).toFixed(1)}" cy="${Y0(v).toFixed(1)}" r="3.4" fill="${s.color}"><title>${esc(s.name)} · ${esc(o.labels[i])}: ${esc(fmt(v))}</title></circle>`; });
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>${dots}`;
  });
  const leg = o.series.length > 1 || o.legend ? `<div class="legend">${o.series.map(s => `<span><i class="dot" style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
  return `<svg class="svgc" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>${leg}`;
}

function barsPair(rows, opt = {}) {   // rows:[{label,color,a,b,aTxt,bTxt}]
  const mx = Math.max(1, ...rows.map(r => Math.max(r.a || 0, r.b || 0)));
  return `<div class="bars">${rows.map(r => `<div class="r"><div class="lab"><i class="dot" style="background:${r.color}"></i><span title="${esc(r.label)}">${esc(r.label)}</span></div>
    <div><div class="tr" title="Votos"><i style="width:${(r.a || 0) / mx * 100}%;background:${r.color}"></i></div>${r.b != null ? `<div class="tr s" title="Escaños"><i style="width:${(r.b || 0) / mx * 100}%;background:${r.color}"></i></div>` : ''}</div>
    <div class="num">${r.aTxt}${r.b != null ? `<small>${r.bTxt}</small>` : ''}</div></div>`).join('')}</div>
    ${opt.legend ? '<div class="legend"><span>Barra superior: % de votos</span><span>Barra tenue: % de escaños</span></div>' : ''}`;
}

function divBars(rows, unit = 'pp') {  // rows:[{label,color,v}]
  const mx = Math.max(0.01, ...rows.map(r => Math.abs(r.v)));
  return `<div class="bars">${rows.map(r => `<div class="r" style="grid-template-columns:130px 1fr 78px"><div class="lab"><i class="dot" style="background:${r.color}"></i><span>${esc(r.label)}</span></div>
    <div style="position:relative;height:16px"><div style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:var(--line)"></div>
    <div style="position:absolute;top:3px;height:10px;border-radius:5px;background:${r.color};${r.v >= 0 ? `left:50%;width:${Math.abs(r.v) / mx * 50}%` : `right:50%;width:${Math.abs(r.v) / mx * 50}%`}"></div></div>
    <div class="num" style="color:${r.v >= 0 ? 'var(--ok)' : 'var(--danger)'}">${fS(r.v)} ${unit}</div></div>`).join('')}</div>`;
}

const hexRgb = h => { h = String(h || '').trim().replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); return /^[0-9a-f]{6}/i.test(h) ? [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)) : null; };
const relLum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const ratioLum = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
function shadeStyle(color, t) {
  const pct = Math.round(clamp(t, 0, 1) * 92 + 8);
  let ink = pct > 52 ? '#fff' : 'var(--text)', shadow = pct > 52 ? '0 1px 2px rgba(0,0,0,.35)' : 'none';
  try { // elige tinta clara u oscura según el color realmente mezclado (contraste WCAG)
    const c1 = hexRgb(color), c0 = hexRgb(getComputedStyle(document.documentElement).getPropertyValue('--heat0'));
    if (c1 && c0) { const mix = c1.map((v, i) => v * pct / 100 + c0[i] * (1 - pct / 100)), L = relLum(mix); if (ratioLum(1, L) >= ratioLum(L, 0)) { ink = '#fff'; shadow = 'none'; } else { ink = '#000'; shadow = 'none'; } }
  } catch (e) { }
  return `background:color-mix(in srgb, ${color} ${pct}%, var(--heat0));color:${ink};text-shadow:${shadow}`;
}

function kpi(l, v, d, cls = '') { return `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div>${d ? `<div class="d">${d}</div>` : ''}</div>`; }
function partyDot(p) { return `<i class="dot" style="background:${p.color}"></i>`; }

/* ---------- Cartograma de teselas de Colombia (departamentos) ---------- */
const TILES = [
  ['88', 'San Andrés', 'SAP', 0, 0, ['san andres', 'san andres y providencia', 'san andres providencia y santa catalina']], ['08', 'Atlántico', 'ATL', 3, 0, ['atlantico']], ['47', 'Magdalena', 'MAG', 4, 0, ['magdalena']], ['44', 'La Guajira', 'GUA', 5, 0, ['la guajira', 'guajira']],
  ['23', 'Córdoba', 'COR', 2, 1, ['cordoba']], ['70', 'Sucre', 'SUC', 3, 1, ['sucre']], ['13', 'Bolívar', 'BOL', 4, 1, ['bolivar']], ['20', 'Cesar', 'CES', 5, 1, ['cesar']], ['54', 'N. Santander', 'NSA', 6, 1, ['norte de santander']],
  ['27', 'Chocó', 'CHO', 2, 2, ['choco']], ['05', 'Antioquia', 'ANT', 3, 2, ['antioquia']], ['68', 'Santander', 'SAN', 4, 2, ['santander']], ['15', 'Boyacá', 'BOY', 5, 2, ['boyaca']], ['81', 'Arauca', 'ARA', 6, 2, ['arauca']],
  ['66', 'Risaralda', 'RIS', 2, 3, ['risaralda']], ['17', 'Caldas', 'CAL', 3, 3, ['caldas']], ['25', 'Cundinamarca', 'CUN', 4, 3, ['cundinamarca']], ['11', 'Bogotá', 'BOG', 5, 3, ['bogota', 'bogota d c', 'bogota dc', 'bogota distrito capital']], ['85', 'Casanare', 'CAS', 6, 3, ['casanare']], ['99', 'Vichada', 'VIC', 7, 3, ['vichada']],
  ['76', 'Valle', 'VAL', 1, 4, ['valle', 'valle del cauca']], ['63', 'Quindío', 'QUI', 2, 4, ['quindio']], ['73', 'Tolima', 'TOL', 3, 4, ['tolima']], ['50', 'Meta', 'MET', 5, 4, ['meta']], ['95', 'Guaviare', 'GVR', 6, 4, ['guaviare']], ['94', 'Guainía', 'GAI', 7, 4, ['guainia']],
  ['19', 'Cauca', 'CAU', 1, 5, ['cauca']], ['41', 'Huila', 'HUI', 3, 5, ['huila']], ['18', 'Caquetá', 'CAQ', 4, 5, ['caqueta']], ['97', 'Vaupés', 'VAU', 6, 5, ['vaupes']],
  ['52', 'Nariño', 'NAR', 1, 6, ['narino']], ['86', 'Putumayo', 'PUT', 4, 6, ['putumayo']], ['91', 'Amazonas', 'AMA', 6, 6, ['amazonas']]
];
function placeTiles(terrs) {
  const byCode = {}, byName = {}; TILES.forEach(tl => { byCode[tl[0]] = tl; tl[5].forEach(a => { byName[a] = tl; }); });
  const used = new Set(), cells = [], rest = [];
  terrs.forEach(t => {
    const code = String(t.codigo || '').trim().replace(/^0+/, '').padStart(2, '0'), tl = byCode[code] || byName[X.normName(t.nombre)];
    if (tl && !used.has(tl[0])) { used.add(tl[0]); cells.push({ t, x: tl[3], y: tl[4], abbr: tl[2] }); } else rest.push(t);
  });
  if (cells.length >= Math.max(3, terrs.length * 0.6)) return { cells, rest, cols: 8, mapped: true };
  const cols = Math.max(4, Math.ceil(Math.sqrt(terrs.length * 1.6)));
  return { cells: terrs.slice().sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '')).map((t, i) => ({ t, x: i % cols, y: Math.floor(i / cols), abbr: (t.nombre || '?').slice(0, 3).toUpperCase() })), rest: [], cols, mapped: false };
}
