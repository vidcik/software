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
  const hasData = activeE().territories.length > 0; const closed = ui.hintsClosed && tab in ui.hintsClosed ? ui.hintsClosed[tab] : hasData;
  return `<details class="note mb noprint" data-hint="${tab}" ${closed ? '' : 'open'}><summary><span class="qm" aria-hidden="true">?</span><b>¿Qué hago en esta pantalla?</b><span class="chev" aria-hidden="true"></span></summary><div style="margin-top:6px">${TAB_HELP[tab]} <button class="btn sm" data-tab="help">Abrir el manual</button></div></details>`;
}
function renderNav() {
  $('#side').innerHTML = `<div class="brand"><div class="logo" aria-hidden="true"><svg viewBox="80 150 352 250" aria-hidden="true"><circle cx="106.0" cy="330.0" r="15" fill="#FCD116"/><circle cx="109.8" cy="296.6" r="15" fill="#FCD116"/><circle cx="120.9" cy="264.9" r="15" fill="#FCD116"/><circle cx="138.7" cy="236.5" r="15" fill="#FCD116"/><circle cx="162.5" cy="212.7" r="15" fill="#FCD116"/><circle cx="190.9" cy="194.9" r="15" fill="#FCD116"/><circle cx="222.6" cy="183.8" r="15" fill="#FCD116"/><circle cx="256.0" cy="180.0" r="15" fill="#2F5FD0"/><circle cx="289.4" cy="183.8" r="15" fill="#2F5FD0"/><circle cx="321.1" cy="194.9" r="15" fill="#2F5FD0"/><circle cx="349.5" cy="212.7" r="15" fill="#2F5FD0"/><circle cx="373.3" cy="236.5" r="15" fill="#CE1126"/><circle cx="391.1" cy="264.9" r="15" fill="#CE1126"/><circle cx="402.2" cy="296.6" r="15" fill="#CE1126"/><circle cx="406.0" cy="330.0" r="15" fill="#CE1126"/><circle cx="144.0" cy="330.0" r="13.5" fill="#FCD116"/><circle cx="149.5" cy="295.4" r="13.5" fill="#FCD116"/><circle cx="165.4" cy="264.2" r="13.5" fill="#FCD116"/><circle cx="190.2" cy="239.4" r="13.5" fill="#FCD116"/><circle cx="221.4" cy="223.5" r="13.5" fill="#FCD116"/><circle cx="256.0" cy="218.0" r="13.5" fill="#2F5FD0"/><circle cx="290.6" cy="223.5" r="13.5" fill="#2F5FD0"/><circle cx="321.8" cy="239.4" r="13.5" fill="#2F5FD0"/><circle cx="346.6" cy="264.2" r="13.5" fill="#CE1126"/><circle cx="362.5" cy="295.4" r="13.5" fill="#CE1126"/><circle cx="368.0" cy="330.0" r="13.5" fill="#CE1126"/><circle cx="180.0" cy="330.0" r="12" fill="#FCD116"/><circle cx="190.2" cy="292.0" r="12" fill="#FCD116"/><circle cx="218.0" cy="264.2" r="12" fill="#FCD116"/><circle cx="256.0" cy="254.0" r="12" fill="#2F5FD0"/><circle cx="294.0" cy="264.2" r="12" fill="#2F5FD0"/><circle cx="321.8" cy="292.0" r="12" fill="#CE1126"/><circle cx="332.0" cy="330.0" r="12" fill="#CE1126"/><rect x="96" y="372" width="320" height="10" rx="5" fill="#fff" fill-opacity=".9"/></svg></div><div><b>ELECTRA</b><small>Inteligencia electoral</small></div></div><div class="nav">
    ${NAV.map(([sec, items]) => `<div class="sec">${sec}</div>${items.map(([id, lab, au]) => `<button class="${ui.tab === id ? 'on' : ''}" data-tab="${id}"${au ? ` title="Marco: ${au}"` : ''}${ui.tab === id ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24">${ICONS[id]}</svg><span>${lab}</span></button>`).join('')}`).join('')}</div>
    <div class="foot"><span class="ver">v${APP_VERSION}</span><br>${S.licencia ? `Licenciado a: <b>${esc(S.licencia)}</b><br>` : ''}Los datos se procesan y guardan solo en este navegador.<br><span id="savedAt"></span></div>`;
}
function renderTop() {
  const lv = levelsOf(activeE());
  $('#top').innerHTML = `<div class="ttl">${esc(TITLES[ui.tab])}</div>
    ${lv.length > 1 ? `<select id="nivelSel" title="Nivel de la jerarquía para el análisis"><option value="">Nivel: hojas (sin doble conteo)</option>${lv.map(l => opt(l, 'Nivel: ' + l, ui.nivel)).join('')}</select>` : ''}
    <select id="elecSel" title="Elección activa">${S.elections.map(e => opt(e.id, e.name + ' · ' + e.date, S.activeId)).join('')}</select>
    <button class="btn ghost" data-tab="help" title="Manual de uso"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></svg><span>Ayuda</span></button><button class="btn ghost" data-act="printPage" title="Imprimir o guardar como PDF"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2M7 14h10v6H7z"/></svg><span>Imprimir</span></button><button class="btn ghost" data-act="theme" title="Cambiar tema claro/oscuro"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg><span>Tema</span></button>`;
}
/* Accesibilidad: etiqueta los controles que no la tienen y vuelve enfocables las tablas con desplazamiento (lectores de pantalla y teclado). */
function autoLabel(root) {
  try {
    root.querySelectorAll('input,select,textarea').forEach(el => {
      if (el.type === 'hidden' || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.id && root.querySelector(`label[for="${el.id}"]`)) || el.closest('label')) return;
      let txt = el.title || el.placeholder || '';
      const f = el.closest('.field'); if (!txt && f) { const l = f.querySelector('label'); if (l) txt = l.textContent; }
      const td = el.closest('td'); if (!txt && td) { const tr = td.parentElement, i = [...tr.children].indexOf(td), th = td.closest('table').querySelectorAll('thead th')[i], nm = tr.querySelector('td'); txt = (th ? th.textContent : 'Valor') + (nm && nm !== td ? ' · ' + nm.textContent.slice(0, 40) : ''); }
      if (!txt && el.dataset.munp != null) txt = (el.dataset.munf === '0' ? 'Nombre de la lista ' : 'Porcentaje de votos de la lista ') + (+el.dataset.munp + 1);
      if (!txt) { const pv = el.previousElementSibling; if (pv && /^(LABEL|SPAN|B|SMALL)$/.test(pv.tagName)) txt = pv.textContent; }
      if (!txt && el.tagName === 'SELECT' && el.options.length) txt = 'Seleccionar: ' + el.options[0].text;
      if (!txt && el.type === 'file') txt = 'Seleccionar archivo'; if (!txt && el.type === 'range') txt = 'Control deslizante'; if (!txt && el.type === 'checkbox') txt = el.closest('label') ? '' : 'Opción';
      if (txt) el.setAttribute('aria-label', txt.replace(/\s+/g, ' ').trim().slice(0, 100));
    });
    root.querySelectorAll('.tscroll:not([tabindex])').forEach(el => { el.tabIndex = 0; el.setAttribute('role', 'region'); el.setAttribute('aria-label', (el.closest('.card') && el.closest('.card').querySelector('h3,h4') ? el.closest('.card').querySelector('h3,h4').textContent : 'Tabla').trim().slice(0, 80)); });
    root.querySelectorAll('svg[role="img"]:not([aria-label])').forEach(el => { const c = el.closest('.card'), h = c && c.querySelector('h3,h4'); el.setAttribute('aria-label', h ? 'Gráfico: ' + h.textContent.trim().slice(0, 80) : 'Gráfico'); });
  } catch (e) { }
}
let _al = 0; new MutationObserver(() => { if (_al) return; _al = setTimeout(() => { _al = 0; autoLabel(document.body); }, 30); }).observe(document.body, { childList: true, subtree: true });
const NEEDS_PARTIES = ['panel', 'conv', 'lij', 'hist', 'geo'];
function sinPartidos() { return NEEDS_PARTIES.includes(ui.tab) && !activeE().parties.length && !(ui.tab === 'panel' && !activeE().territories.length); }
function noPartidosCard() { return `<div class="card"><h3>Esta elección no tiene partidos</h3><p class="muted">Agregue al menos un partido o candidatura para ver este análisis.</p><button class="btn pri" data-dsub="parties">Ir a Partidos</button></div>`; }
function render() {
  renderNav(); renderTop();
  $('#content').innerHTML = (S.licencia ? `<div class="printonly small" style="margin-bottom:8px">ELECTRA · Licenciado a: ${esc(S.licencia)}</div>` : '') + hintHtml(ui.tab) + (sinPartidos() ? noPartidosCard() : RENDER[ui.tab]());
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
  theme() { const d = document.documentElement, n = d.dataset.theme === 'dark' ? 'light' : 'dark'; d.dataset.theme = n; try { localStorage.setItem('sae_theme', n); } catch (e) { } render(); },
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
  const t = ev.target.closest('[data-tab],[data-dsub],[data-act],[data-mb],[data-clv],[data-geom],[data-geov],[data-asub]'); if (!t) return;
  if (t.matches('select,input')) return;
  const d = t.dataset;
  if (d.mb != null) { const b = modalBtns[+d.mb]; if (!b) return; const r = b.fn ? b.fn() : undefined; if (r !== false) closeModal(); return; }
  if (d.tab) { ev.preventDefault(); if (d.asub) ui.auditTab = d.asub; setTab(d.tab); return; }
  if (d.asub) { ui.auditTab = d.asub; $('#content').innerHTML = renderAudit(); return; }
  if (d.dsub) { ev.preventDefault(); ui.dsub = d.dsub; if (ui.tab !== 'data') { ui.tab = 'data'; render(); } else $('#content').innerHTML = renderData(); return; }
  if (d.clv) { ui.clivaje = d.clv; render(); return; }
  if (d.geov) { ui.geoView = d.geov; render(); return; }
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
  if (el.id === 'jsonFile' && el.files[0]) { const r = new FileReader(); r.onload = () => { try { if (r.result.length > 50e6) throw 0; const s = JSON.parse(r.result, (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined : v); const limpio = limpiarEstado(s); if (!limpio) throw 0; if (!confirm(`Se reemplazarán los datos actuales por el respaldo (${limpio.elections.length} elección(es)). ¿Continuar?`)) return; S = limpio; resetEphemeral(); save(); render(); toast('Respaldo restaurado.'); } catch (e) { toast('El archivo no es un respaldo válido.'); } }; r.readAsText(el.files[0]); return; }
});
document.addEventListener('input', ev => {
  const el = ev.target, d = el.dataset;
  if (el.id === 'gridFilter') { ui.filter = el.value; ui.page = 0; const pos = el.selectionStart; $('#dataBody').innerHTML = dataBody(); const f = $('#gridFilter'); f.focus(); f.setSelectionRange(pos, pos); return; }
  if (d.sim != null) { ui.sim.p = +el.value / 100; ui.sim.on = true; if (ui.sim.timer) { clearInterval(ui.sim.timer); ui.sim.timer = null; } updatePanelLive(); return; }
  if (d.swing) { ui.swing[d.swing] = +el.value; const lab = $(`[data-swv="${d.swing}"]`); if (lab) lab.textContent = fS(+el.value, 0) + '%'; const e = activeE(); $('#scTable').innerHTML = scenarioTable(e, convCfg(e), analyze(e, true, ui.conv || {})); return; }
});
document.addEventListener('click', ev => { const sm = ev.target && ev.target.closest && ev.target.closest('details[data-hint] > summary'); if (!sm) return; const d = sm.parentElement; setTimeout(() => { ui.hintsClosed = ui.hintsClosed || {}; ui.hintsClosed[d.dataset.hint] = !d.open; }, 0); }, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeModal(); });

const SAFE_COLOR = /^#[0-9a-fA-F]{3,8}$/;
/* Sanea el estado completo (respaldos editados a mano, archivos dañados, versiones antiguas): fuerza tipos y rangos
   sin alterar los datos válidos. Lo inválido se descarta o se reemplaza por valores seguros. */
const OBJ = v => v && typeof v === 'object' && !Array.isArray(v);
const STR = (v, n = 200) => (typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' && isFinite(v) ? String(v) : '');
const NUM = (v, max = 1e12) => { v = typeof v === 'string' ? parseFloat(v) : v; return typeof v === 'number' && isFinite(v) ? Math.min(Math.max(v, 0), max) : 0; };
const COORD = (v, lim) => { v = typeof v === 'string' ? parseFloat(v) : v; return typeof v === 'number' && isFinite(v) && Math.abs(v) <= lim ? v : 0; };
const uniq = (id, seen) => { id = STR(id, 64).replace(/[^\w\-.:]/g, ''); if (!id || seen.has(id)) id = uid(); seen.add(id); return id; };
const nvotes = (v, ids) => { const o = {}; if (OBJ(v)) Object.keys(v).forEach(k => { if (!ids || ids.has(k)) o[k] = NUM(v[k]); }); return o; };
function limpiarEstado(s) {
  if (!OBJ(s) || !Array.isArray(s.elections)) return null;
  const els = [], seenE = new Set();
  s.elections.slice(0, 200).forEach(e => {
    if (!OBJ(e)) return;
    const seenP = new Set(), parties = (Array.isArray(e.parties) ? e.parties : []).slice(0, 500).filter(OBJ).map((p, i) => ({ id: uniq(p.id, seenP), sigla: STR(p.sigla, 30) || 'P' + (i + 1), nombre: STR(p.nombre, 120) || STR(p.sigla, 30) || 'Partido ' + (i + 1), color: SAFE_COLOR.test(STR(p.color, 9)) ? p.color : PALETTE[i % PALETTE.length], bloque: STR(p.bloque, 60) || 'Otros' }));
    const pid = new Set(parties.map(p => p.id)), seenT = new Set();
    const terr = (Array.isArray(e.territories) ? e.territories : []).slice(0, 1000000).filter(OBJ).map(t => ({ id: uniq(t.id, seenT), codigo: STR(t.codigo, 40), nombre: STR(t.nombre, 200), nivel: STR(t.nivel, 40).trim(), padre: STR(t.padre, 40), pob: NUM(t.pob), icld: NUM(t.icld), censo: NUM(t.censo), votantes: NUM(t.votantes), blancos: NUM(t.blancos), nulos: NUM(t.nulos), nm: NUM(t.nm), mesasTot: NUM(t.mesasTot, 1e9), mesasInf: NUM(t.mesasInf, 1e9), escanos: Math.floor(NUM(t.escanos, 1e6)), cp: STR(t.cp, 40), ur: STR(t.ur, 40), reg: STR(t.reg, 40), lat: COORD(t.lat, 90), lon: COORD(t.lon, 180), votes: nvotes(t.votes, pid) }));
    const dc = defaultCfg(), c = OBJ(e.cfg) ? e.cfg : {};
    const cfg = { mode: ['unica', 'distritos'].includes(c.mode) ? c.mode : dc.mode, formula: Object.keys(X.FORMULAS).includes(c.formula) ? c.formula : dc.formula, seats: Math.floor(NUM(c.seats, 100000)), thrType: ['none', 'pct_valid', 'pct_quota'].includes(c.thrType) ? c.thrType : dc.thrType, thrValue: NUM(c.thrValue, 1000), blankValid: typeof c.blankValid === 'boolean' ? c.blankValid : dc.blankValid, idxBlank: typeof c.idxBlank === 'boolean' ? c.idxBlank : dc.idxBlank, circNivel: STR(c.circNivel, 40) };
    const actas = (Array.isArray(e.actas) ? e.actas : []).slice(0, 1000000).filter(OBJ).map(a => ({ ts: NUM(a.ts, 1e14), terrId: STR(a.terrId, 64), terrNombre: STR(a.terrNombre, 200), mesa: STR(a.mesa, 60), votes: nvotes(a.votes), blancos: NUM(a.blancos), nulos: NUM(a.nulos), nm: NUM(a.nm), prev: STR(a.prev, 80), hash: STR(a.hash, 80) }));
    const seals = (Array.isArray(e.seals) ? e.seals : []).slice(0, 10000).filter(OBJ).map(x => ({ ts: NUM(x.ts, 1e14), hash: STR(x.hash, 80) }));
    els.push({ id: uniq(e.id, seenE), name: STR(e.name, 200) || 'Elección', date: STR(e.date, 10), tipo: TIPOS.includes(e.tipo) ? e.tipo : TIPOS[0], desc: STR(e.desc, 2000), cfg, parties, territories: terr, actas, seals });
  });
  if (!els.length) return null;
  const log = (Array.isArray(s.log) ? s.log : []).slice(-1500).filter(OBJ).map(l => ({ ts: NUM(l.ts, 1e14), a: STR(l.a, 60), d: STR(l.d, 400) }));
  return { v: 1, elections: els, activeId: els.some(e => e.id === s.activeId) ? s.activeId : els[0].id, log, licencia: STR(s.licencia, 120) };
}
function normalizeState() {
  const limpio = limpiarEstado(S);
  S = limpio || blankState();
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
