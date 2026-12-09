/* =====================================================================
   NAVEGACIÓN, EVENTOS Y ARRANQUE
   ===================================================================== */
const ICONS = {
  panel: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  data: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
  pue: '<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><path d="M9 9h6M9 12h4"/>',
  col: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  conv: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
  lij: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  hist: '<path d="M3 17l5-6 4 3 6-8M3 21h18"/>',
  geo: '<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  audit: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  help: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z"/><path d="M8 7h7"/>'
};
const NAV = [
  ['Operación', [['panel', 'Panel de control'], ['data', 'Datos y actas'], ['col', 'Colombia · marco legal'], ['pue', 'Puestos y PDF']]],
  ['Análisis', [['conv', 'Conversión de votos', 'Nohlen'], ['lij', 'Sistema de partidos', 'Lijphart'], ['hist', 'Historiografía', 'Rokkan'], ['geo', 'Geografía electoral']]],
  ['Control', [['audit', 'Auditoría e integridad'], ['help', 'Manual y metodología']]]
];
const RENDER = { panel: renderPanel, data: renderData, col: renderCol, pue: renderPue, conv: renderConv, lij: renderLij, hist: renderHist, geo: renderGeo, audit: renderAudit, help: renderHelp };
const TITLES = Object.fromEntries(NAV.flatMap(s => s[1]).map(t => [t[0], t[1]]));

const TAB_HELP = {
  panel: 'Resumen en vivo de la elección activa: curules, votos, índices y alertas. Si está vacío, siga los tres pasos de bienvenida. Active <b>Proyectar</b> para extrapolar con las mesas informadas.',
  data: '<b>Aquí se cargan los datos.</b> Orden recomendado: 1) <i>Elección y reglas</i>, 2) <i>Partidos</i>, 3) <i>Territorios</i> (escribir o pegar desde Excel en <i>Importar/exportar</i>). Haga un respaldo JSON al terminar.',
  col: 'Reglas legales de Colombia listas para usar: pulse <b>Aplicar</b> en la corporación que necesite. Abajo está el simulador municipal: escriba población, votos y porcentajes y vea cómo se reparten los concejales.',
  pue: 'Suba un <b>PDF de resultados por mesa</b> (con texto, no escaneado), revise la vista previa y envíela al importador. Si sus datos traen <b>lat</b> y <b>lon</b>, los puestos aparecen en el mapa.',
  conv: 'Laboratorio de reglas: cambie fórmula, umbral y número de curules y compare cuántas obtendría cada partido, <b>sin modificar sus datos</b> hasta que pulse Guardar.',
  lij: 'Mide qué tan fragmentado y qué tan proporcional es el sistema: NEP (cuántos partidos pesan) y Gallagher (qué tanto se desvían los curules de los votos).',
  hist: 'Compara dos elecciones del mismo tipo: cuánto voto cambió de partido (volatilidad) y cómo se distribuyen los clivajes centro-periferia y urbano-rural.',
  geo: 'Mapa de cuadros: cada cuadro es un territorio. Elija qué colorear (partido, ganador, participación…). Abajo, qué tan nacional o regional es cada partido.',
  audit: 'Revise antes de analizar: <b>errores</b> (rojo) son sumas que no cuadran; <b>advertencias</b> son valores atípicos para verificar. Aquí también se sellan los datos.',
  help: 'Manual de uso. Abra la sección <b>1 · Empiece aquí</b> si es su primera vez.'
};
function hintHtml(tab) {
  if (!TAB_HELP[tab] || tab === 'help') return '';
  const closed = ui.hintsClosed && ui.hintsClosed[tab];
  return `<details class="note mb noprint" data-hint="${tab}" ${closed ? '' : 'open'}><summary style="cursor:pointer"><b>¿Qué hago en esta pantalla?</b></summary><div style="margin-top:6px">${TAB_HELP[tab]} <button class="btn sm" data-tab="help">Abrir el manual</button></div></details>`;
}
function renderNav() {
  $('#side').innerHTML = `<div class="brand"><div class="logo">EL</div><div><b>ELECTRA</b><small>Inteligencia electoral · v${APP_VERSION}</small></div></div><div class="nav">
    ${NAV.map(([sec, items]) => `<div class="sec">${sec}</div>${items.map(([id, lab, au]) => `<button class="${ui.tab === id ? 'on' : ''}" data-tab="${id}"><svg viewBox="0 0 24 24">${ICONS[id]}</svg><span>${lab}${au ? ` <small class="muted">· ${au}</small>` : ''}</span></button>`).join('')}`).join('')}</div>
    <div class="foot">${S.licencia ? `Licenciado a: <b>${esc(S.licencia)}</b><br>` : ''}Los datos se procesan y guardan solo en este navegador.<br><span id="savedAt"></span></div>`;
}
function renderTop() {
  const lv = levelsOf(activeE());
  $('#top').innerHTML = `<div class="ttl">${esc(TITLES[ui.tab])}</div>
    ${lv.length > 1 ? `<select id="nivelSel" title="Nivel de la jerarquía para el análisis"><option value="">Nivel: hojas (sin doble conteo)</option>${lv.map(l => opt(l, 'Nivel: ' + l, ui.nivel)).join('')}</select>` : ''}
    <select id="elecSel" title="Elección activa">${S.elections.map(e => opt(e.id, e.name + ' · ' + e.date, S.activeId)).join('')}</select>
    <button class="btn" data-tab="help" title="Manual de uso">❓ Ayuda</button><button class="btn" data-act="printPage" title="Imprimir o guardar como PDF">🖨 Imprimir / PDF</button><button class="btn" data-act="theme" title="Cambiar tema claro/oscuro">◐ Tema</button>`;
}
function render() {
  renderNav(); renderTop();
  $('#content').innerHTML = (S.licencia ? `<div class="printonly small" style="margin-bottom:8px">ELECTRA · Licenciado a: ${esc(S.licencia)}</div>` : '') + hintHtml(ui.tab) + RENDER[ui.tab]();
  window.scrollTo({ top: 0 });
}
function setTab(t) { ui.tab = t; if (t !== 'panel') stopSim(false); render(); }
function stopSim(keep) { if (ui.sim.timer) { clearInterval(ui.sim.timer); ui.sim.timer = null; } if (!keep) ui.sim.on = false; }
function resetEphemeral() { stopSim(false); ui.sim.p = 0; ui.conv = null; ui.swing = {}; ui.convDistrict = ''; ui.page = 0; ui.filter = ''; ui.projection = false; ui.nivel = ''; ui.colLevel = ''; }

function deepCopyElection(e, suffix) {
  const c = JSON.parse(JSON.stringify(e)), pm = {};
  c.id = uid(); c.name = e.name + suffix; c.parties.forEach(p => { const n = uid(); pm[p.id] = n; p.id = n; });
  c.territories.forEach(t => { t.id = uid(); const v = {}; Object.keys(t.votes).forEach(k => { if (pm[k]) v[pm[k]] = t.votes[k]; }); t.votes = v; }); c.actas = []; c.seals = []; return c;
}

/* ---------- Acciones por clic ---------- */
const ACT = {
  theme() { const d = document.documentElement, n = d.dataset.theme === 'dark' ? 'light' : 'dark'; d.dataset.theme = n; try { localStorage.setItem('sae_theme', n); } catch (e) { } },
  printPage() { window.print(); },
  simToggle() {
    if (ui.sim.on) { stopSim(false); updatePanelLive(); return; }
    ui.sim.on = true; if (ui.sim.p >= 1 || ui.sim.p === 0) ui.sim.p = 0.02;
    ui.sim.timer = setInterval(() => { ui.sim.p = Math.min(1, ui.sim.p + 0.015); if (ui.sim.p >= 1) { clearInterval(ui.sim.timer); ui.sim.timer = null; } if (ui.tab === 'panel') { updatePanelLive(); const r = $('[data-sim]'); if (r) r.value = Math.round(ui.sim.p * 100); } }, 420);
    updatePanelLive();
  },
  openActa() { openActaModal(); },
  newElection() {
    openModal('Nueva elección', `<div class="fgrid"><div class="field"><label>Nombre</label><input type="text" id="neN" placeholder="Ej. Senado 2022"></div><div class="field"><label>Fecha</label><input type="date" id="neD" value="${new Date().toISOString().slice(0, 10)}"></div><div class="field"><label>Tipo</label><select id="neT">${TIPOS.map(t => opt(t, t, TIPOS[0])).join('')}</select></div></div>`,
      [{ label: 'Cancelar' }, { label: 'Crear', cls: 'pri', fn: () => { const e = newElection($('#neN').value.trim() || 'Nueva elección', $('#neD').value, $('#neT').value); S.elections.push(e); S.activeId = e.id; resetEphemeral(); logEv('Elección', 'Creada: ' + e.name); save(); ui.tab = 'data'; ui.dsub = 'elec'; render(); } }]);
  },
  dupElection() { const e = activeE(), c = deepCopyElection(e, ' (copia)'); S.elections.push(c); S.activeId = c.id; resetEphemeral(); logEv('Elección', 'Duplicada: ' + e.name); save(); render(); toast('Elección duplicada. Cambie nombre y fecha.'); },
  delElection() {
    const e = activeE(); if (!confirm(`¿Eliminar definitivamente "${e.name}" y todos sus datos?`)) return;
    S.elections = S.elections.filter(x => x.id !== e.id); if (!S.elections.length) S.elections.push(newElection('Elección 1'));
    S.activeId = S.elections[S.elections.length - 1].id; resetEphemeral(); logEv('Elección', 'Eliminada: ' + e.name); save(); render();
  },
  addParty() { const e = activeE(); e.parties.push(newParty(e.parties.length)); logEv('Partido', 'Agregado en ' + e.name); save(); $('#dataBody').innerHTML = dataBody(); },
  delParty(el) { const e = activeE(), p = e.parties.find(x => x.id === el.dataset.id); if (!p || !confirm(`¿Quitar a ${p.sigla} y sus votos de esta elección?`)) return; e.parties = e.parties.filter(x => x.id !== p.id); e.territories.forEach(t => { delete t.votes[p.id]; }); logEv('Partido', 'Eliminado ' + p.sigla + ' en ' + e.name); save(); $('#dataBody').innerHTML = dataBody(); },
  addTerr() { const e = activeE(); const t = newTerritory({ mesasTot: 0 }); e.territories.push(t); ui.filter = ''; ui.page = Math.floor((e.territories.length - 1) / PAGE); logEv('Territorio', 'Agregado en ' + e.name); save(); $('#dataBody').innerHTML = dataBody(); },
  delTerr(el) { const e = activeE(), t = e.territories.find(x => x.id === el.dataset.id); if (!t || !confirm(`¿Eliminar "${t.nombre}"?`)) return; e.territories = e.territories.filter(x => x.id !== t.id); logEv('Territorio', 'Eliminado ' + t.nombre); save(); $('#dataBody').innerHTML = dataBody(); },
  fixVot() { const e = activeE(); e.territories.forEach(t => { t.votantes = rowStatus(e, t).sum; }); logEv('Edición', 'Votantes recalculados como suma de papeletas en ' + e.name); save(); $('#dataBody').innerHTML = dataBody(); toast('Votantes recalculados.'); },
  pg(el) { ui.page += +el.dataset.d; $('#dataBody').innerHTML = dataBody(); },
  importCsv() { const txt = $('#csvText').value; if (!txt.trim()) { toast('Pegue datos o cargue un archivo primero.'); return; } importCsv(txt, $('#impMode').value); },
  expTerr() { exportTerr(); }, expParty() { exportParty(); },
  expTemplate() { const e = activeE(), sep = $('#csvSep').value; download('plantilla_resultados.csv', toCSV([fixedHead().concat(e.parties.map(p => p.sigla)), ['05001', 'Medellín', 'municipio', '05', 2500000, 1800000, 900000, 20000, 15000, 2000, 5000, 5000, 0, 'Centro', 'Urbano', 'Andina'].concat(e.parties.map(() => 0))], sep)); },
  expJson() { download(`respaldo_analisis_electoral_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(S, null, 1), 'application/json'); },
  wipe() { if (!confirm('Se borrarán TODAS las elecciones y datos de este navegador. ¿Continuar?')) return; const e = newElection('Elección 1'); S = { v: 1, elections: [e], activeId: e.id, log: [{ ts: Date.now(), a: 'Sistema', d: 'Datos borrados' }] }; resetEphemeral(); save(); ui.tab = 'data'; ui.dsub = 'elec'; render(); },
  convReset() { ui.conv = null; render(); },
  convSave() { const e = activeE(); Object.assign(e.cfg, ui.conv); ui.conv = null; logEv('Reglas', 'Reglas actualizadas en ' + e.name); save(); render(); toast('Reglas guardadas en la elección.'); },
  swingReset() { ui.swing = {}; render(); },
  seal() { const e = activeE(); (e.seals = e.seals || []).push({ ts: Date.now(), hash: X.sha256(datasetCanon(e)) }); logEv('Sello', 'Sellado ' + e.name); save(); render(); toast('Datos sellados.'); },
  copyHash() { const h = X.sha256(datasetCanon(activeE())); (navigator.clipboard ? navigator.clipboard.writeText(h) : Promise.reject()).then(() => toast('Huella copiada.'), () => toast(h)); },
  expLog() { download('bitacora.csv', toCSV([['fecha', 'accion', 'detalle']].concat(S.log.map(l => [new Date(l.ts).toISOString(), l.a, l.d])), ';')); },
  applyPreset(el) {
    const p = CO_PRESETS.find(x => x.id === el.dataset.id), e = activeE(); if (!p) return;
    if (!confirm(`Se configurará "${e.name}" con las reglas de: ${p.label}.\n${p.regla}\n¿Continuar?`)) return;
    e.tipo = p.tipo; Object.assign(e.cfg, p.cfg); if (p.cfg.mode === 'unica') e.cfg.mode = 'unica';
    logEv('Reglas', `Preajuste legal "${p.label}" aplicado a ${e.name}`); save(); resetEphemeral(); render(); toast('Preajuste aplicado: ' + p.label);
  },
  pdfToImport() { pdfToImportRun(); },
  applyCurules() {
    const e = activeE(); let n = 0;
    e.territories.forEach(t => { const v = X.CURULES_CAMARA[t.codigo]; if (v && (!t.nivel || t.nivel === 'departamento')) { t.escanos = v; n++; } });
    logEv('Reglas', `Curules Decreto 0719/2025 asignadas a ${n} departamentos en ${e.name}`); save(); toast(n ? `Curules asignadas a ${n} departamentos.` : 'Ningún territorio coincide con códigos DANE de departamento.'); render();
  },
  setConcejales() {
    const e = activeE(); let n = 0;
    e.territories.forEach(t => { if ((!t.nivel || t.nivel === 'municipio') && +t.pob > 0) { t.escanos = X.concejales(+t.pob); n++; } });
    logEv('Reglas', `Concejales asignados por población a ${n} municipios en ${e.name}`); save(); toast(n ? `M asignado a ${n} municipios.` : 'No hay municipios con población cargada.'); render();
  }
};

document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-tab],[data-dsub],[data-act],[data-mb],[data-clv],[data-geom],[data-asub]'); if (!t) return;
  if (t.matches('select,input')) return;
  const d = t.dataset;
  if (d.mb != null) { const b = modalBtns[+d.mb]; if (!b) return; const r = b.fn ? b.fn() : undefined; if (r !== false) closeModal(); return; }
  if (d.tab) { ev.preventDefault(); if (d.asub) ui.auditTab = d.asub; setTab(d.tab); return; }
  if (d.asub) { ui.auditTab = d.asub; $('#content').innerHTML = renderAudit(); return; }
  if (d.dsub) { ev.preventDefault(); ui.dsub = d.dsub; if (ui.tab !== 'data') { ui.tab = 'data'; render(); } else $('#content').innerHTML = renderData(); return; }
  if (d.clv) { ui.clivaje = d.clv; render(); return; }
  if (d.geom) { ui.geoMode = d.geom; render(); return; }
  if (d.act && ACT[d.act]) ACT[d.act](t, ev);
});

/* ---------- Cambios en formularios ---------- */
function onGridChange(el) {
  const e = activeE(), t = e.territories.find(x => x.id === el.dataset.tid); if (!t) return;
  let old, nw, label;
  if (el.dataset.tp) { old = +t.votes[el.dataset.tp] || 0; nw = Math.max(0, parseNum(el.value)); t.votes[el.dataset.tp] = nw; label = (e.parties.find(p => p.id === el.dataset.tp) || {}).sigla; el.value = nf0.format(nw); }
  else { const f = el.dataset.tf, textual = TEXT_FIELDS.includes(f); old = t[f]; nw = textual ? el.value.trim() : Math.max(0, parseNum(el.value)); t[f] = nw; label = f; if (!textual) el.value = nf0.format(nw); }
  if (old !== nw) logEv('Edición', `${e.name} · ${t.nombre || t.codigo} · ${label}: ${old} → ${nw}`);
  const tr = el.closest('tr'), rs = rowStatus(e, t);
  tr.className = rs.st === 'bad' ? 'bad' : rs.st === 'warn' ? 'warnrow' : '';
  $('.sumcell', tr).textContent = fN(rs.sum); $('.stcell', tr).innerHTML = `<span class="chip ${rs.st === 'ok' ? 'ok' : rs.st === 'warn' ? 'warn' : 'err'}">${esc(rs.msg)}</span>`;
  if (el.dataset.tf === 'nivel') renderTop();
  save();
}
document.addEventListener('change', ev => {
  const el = ev.target, d = el.dataset;
  if (el.id === 'elecSel') { S.activeId = el.value; resetEphemeral(); save(); render(); return; }
  if (el.id === 'nivelSel') { ui.nivel = el.value; render(); return; }
  if (el.id === 'licTitular') { S.licencia = el.value.trim().slice(0, 120); logEv('Licencia', 'Titular actualizado'); save(); renderNav(); return; }
  if (d.tid) return onGridChange(el);
  if (d.ef) { const e = activeE(); e[d.ef] = el.value; if (d.ef === 'tipo' && el.value !== TIPOS[0]) { e.cfg.formula = 'plural'; e.cfg.seats = 1; e.cfg.thrType = 'none'; e.cfg.mode = 'unica'; toast('Se ajustaron las reglas a mayoría simple (puede cambiarlas).'); } logEv('Elección', `${d.ef} → ${el.value}`); save(); renderTop(); if (d.ef === 'tipo') $('#dataBody').innerHTML = dataBody(); return; }
  if (d.cfg) { const e = activeE(), k = d.cfg; e.cfg[k] = el.type === 'checkbox' ? el.checked : ['seats', 'thrValue'].includes(k) ? Math.max(0, +el.value || 0) : el.value; logEv('Reglas', `${e.name} · ${k} → ${e.cfg[k]}`); save(); $('#dataBody').innerHTML = dataBody(); return; }
  if (d.pf) { const e = activeE(), p = e.parties.find(x => x.id === d.pid); if (p) { p[d.pf] = el.value; logEv('Partido', `${p.sigla} · ${d.pf} → ${el.value}`); save(); } return; }
  if (d.conv) { const k = d.conv; ui.conv = ui.conv || {}; let v = el.value; if (['seats', 'thrValue'].includes(k)) v = Math.max(0, +v || 0); if (k === 'blankValid') v = v === '1'; const e = activeE(); if (e.cfg[k] === v) delete ui.conv[k]; else ui.conv[k] = v; render(); return; }
  if (d.hist) { const k = d.hist; if (k === 'tipo') ui.histTipo = el.value; else if (k === 'A') ui.histA = el.value; else if (k === 'B') ui.histB = el.value; else if (k === 'clivElec') ui.clivElec = el.value; render(); return; }
  if (d.geo) { if (d.geo === 'elec') ui.geoElec = el.value; else ui.geoParty = el.value; render(); return; }
  if (d.mun) { const k = d.mun; ui.mun[k] = ['pob', 'validos'].includes(k) ? parseNum(el.value) : (k === 'mOverride' ? el.value.replace(/\D/g, '') : +el.value || 0); setTimeout(() => { const m = $('#munSim'); if (m) m.innerHTML = munSim(); }, 0); return; }
  if (d.munp != null) { const row = ui.mun.parties[+d.munp]; if (d.munf === '0') row[0] = el.value; else row[1] = Math.max(0, +el.value || 0); setTimeout(() => { const m = $('#munSim'); if (m) m.innerHTML = munSim(); }, 0); return; }
  if (d.collevel != null) { ui.colLevel = el.value; setTimeout(() => { const m = $('#colHier'); if (m) m.innerHTML = colHier(); }, 0); return; }
  if (d.act === 'convDist') { ui.convDistrict = el.value; render(); return; }
  if (d.act === 'projToggle') { ui.projection = el.checked; updatePanelLive(); return; }
  if (el.id === 'csvFile' && el.files[0]) { const r = new FileReader(); r.onload = () => { $('#csvText').value = r.result; toast('Archivo cargado. Revise y pulse Importar.'); }; r.readAsText(el.files[0], 'utf-8'); return; }
  if (el.id === 'jsonFile' && el.files[0]) { const r = new FileReader(); r.onload = () => { try { if (r.result.length > 50e6) throw 0; const s = JSON.parse(r.result, (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined : v); if (!s || !Array.isArray(s.elections) || !s.elections.length || !s.elections.every(e => e && Array.isArray(e.parties) && Array.isArray(e.territories))) throw 0; if (!confirm('Se reemplazarán los datos actuales por el respaldo. ¿Continuar?')) return; S = s; S.log = S.log || []; normalizeState(); resetEphemeral(); save(); render(); toast('Respaldo restaurado.'); } catch (e) { toast('El archivo no es un respaldo válido.'); } }; r.readAsText(el.files[0]); return; }
});
document.addEventListener('input', ev => {
  const el = ev.target, d = el.dataset;
  if (el.id === 'gridFilter') { ui.filter = el.value; ui.page = 0; const pos = el.selectionStart; $('#dataBody').innerHTML = dataBody(); const f = $('#gridFilter'); f.focus(); f.setSelectionRange(pos, pos); return; }
  if (d.sim != null) { ui.sim.p = +el.value / 100; ui.sim.on = true; if (ui.sim.timer) { clearInterval(ui.sim.timer); ui.sim.timer = null; } updatePanelLive(); return; }
  if (d.swing) { ui.swing[d.swing] = +el.value; const lab = $(`[data-swv="${d.swing}"]`); if (lab) lab.textContent = fS(+el.value, 0) + '%'; const e = activeE(); $('#scTable').innerHTML = scenarioTable(e, convCfg(e), analyze(e, true, ui.conv || {})); return; }
});
document.addEventListener('toggle', ev => { const h = ev.target && ev.target.dataset && ev.target.dataset.hint; if (!h) return; ui.hintsClosed = ui.hintsClosed || {}; ui.hintsClosed[h] = !ev.target.open; }, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeModal(); });

const SAFE_COLOR = /^#[0-9a-fA-F]{3,8}$/;
function normalizeState() {
  S.licencia = typeof S.licencia === 'string' ? S.licencia.slice(0, 120) : '';
  S.elections.forEach(e => e.parties.forEach((p, i) => { if (!SAFE_COLOR.test(p.color || '')) p.color = '#64748b'; }));
  S.elections.forEach(e => { e.cfg = Object.assign(defaultCfg(), e.cfg || {}); e.actas = e.actas || []; e.seals = e.seals || []; e.territories.forEach(t => { t.votes = t.votes || {}; t.nivel = t.nivel || ''; t.padre = t.padre || ''; t.pob = t.pob || 0; t.icld = t.icld || 0; }); });
  if (!S.elections.find(e => e.id === S.activeId)) S.activeId = S.elections[0].id;
}
/* Migración: la v1.0 guardaba elecciones de demostración en el navegador; desde la 1.1 se eliminan solas (no toca datos propios). */
function purgeDemo(s) {
  if (!s || !Array.isArray(s.elections)) return s;
  const isDemo = e => e && (/\(demo\)/i.test(e.name || '') || /Datos sintéticos de demostración/.test(e.desc || ''));
  const keep = s.elections.filter(e => !isDemo(e));
  if (keep.length === s.elections.length) return s;
  if (!keep.length) return null;
  s.elections = keep; if (!keep.find(e => e.id === s.activeId)) s.activeId = keep[0].id; return s;
}
(function boot() {
  try { const th = localStorage.getItem('sae_theme'); document.documentElement.dataset.theme = th || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) { document.documentElement.dataset.theme = 'light'; }
  S = purgeDemo(loadState()) || blankState(); normalizeState(); save();
  render();
  // App instalable (PWA): solo cuando se sirve por http(s); desde un archivo local no aplica.
  try { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
})();
