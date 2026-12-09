/* =====================================================================
   PESTAÑAS 1: PANEL  y  DATOS (ingreso, importación, actas)
   ===================================================================== */

/* ---------------------------- PANEL ---------------------------- */
function renderPanel() {
  const e = activeE();
  if (!e.territories.length) return welcomeCard(e);
  return `<div class="card mb"><div class="hd"><div><h3 style="font-size:18px">${esc(e.name)}</h3>
      <div class="row" style="margin-top:6px"><span class="chip acc">${esc(e.tipo)}</span><span class="chip">${esc(e.date)}</span>
      <span class="chip">${e.territories.length} territorios</span><span class="chip">${e.parties.length} partidos/candidaturas</span>
      ${e.cfg.mode === 'distritos' ? '<span class="chip">Circunscripciones múltiples</span>' : '<span class="chip">Circunscripción única</span>'}
      <span class="chip">${esc(X.FORMULAS[e.cfg.formula] ? X.FORMULAS[e.cfg.formula].short : e.cfg.formula)}</span></div>
      ${e.desc ? `<p class="muted small" style="margin:8px 0 0;max-width:900px">${esc(e.desc)}</p>` : ''}</div>
      <div class="row noprint"><button class="btn sm" data-act="openActa">＋ Registrar acta</button>
      <button class="btn sm" data-act="simToggle" id="simBtn">${ui.sim.on ? '■ Detener simulación' : '▶ Simular noche electoral'}</button></div></div>
    <div class="row noprint" style="gap:18px">
      <label class="row small" style="gap:8px"><input type="checkbox" data-act="projToggle" ${ui.projection ? 'checked' : ''}> <b>Proyectar</b> resultado a 100 % de mesas <span class="muted">(extrapola cada territorio según mesas informadas)</span></label>
      <label class="row small ${ui.sim.on ? '' : 'hide'}" id="simCtl" style="gap:8px">Avance simulado <input type="range" min="0" max="100" value="${Math.round(ui.sim.p * 100)}" data-sim style="width:200px;accent-color:var(--accent)"> <b id="simPct">${Math.round(ui.sim.p * 100)}%</b></label>
    </div></div><div id="panelLive">${panelLive()}</div>`;
}

function panelLive() {
  const e = activeE(), A = analyze(e), { idx, agg, alloc } = A, prop = e.tipo === TIPOS[0];
  const infPct = agg.mesasTot > 0 ? agg.mesasInf / agg.mesasTot * 100 : null;
  const au = auditRun(e);
  let h = `<div class="card mb"><div class="row" style="justify-content:space-between"><div><b>Avance del escrutinio</b> <span class="muted small">· ${fN(agg.mesasInf)} de ${fN(agg.mesasTot)} mesas informadas</span></div>
      <div class="row" style="gap:8px"><span class="${au.counts.error ? 'chip err' : au.counts.warn ? 'chip warn' : 'chip ok'}">${au.counts.error} ${au.counts.error === 1 ? 'error' : 'errores'} · ${au.counts.warn} ${au.counts.warn === 1 ? 'advertencia' : 'advertencias'}</span>
      ${ui.projection ? '<span class="chip acc">Proyección activa</span>' : ''}${ui.sim.on ? '<span class="chip acc">Simulación en curso</span>' : ''}</div></div>
      <div class="progress" style="margin-top:8px;height:10px"><i style="width:${infPct == null ? 100 : infPct}%"></i></div></div>`;
  h += `<div class="kpis mb">${kpi('Censo electoral', fN(agg.censo), ui.projection ? 'Censo total' : 'Mesas informadas')}
    ${kpi('Votantes', fN(agg.votantes), 'Participación ' + fP(A.turnout, 1))}
    ${kpi('Abstención', fP(A.abst, 1), fN(Math.max(0, agg.censo - agg.votantes)) + ' ciudadanos')}
    ${kpi('Votos válidos', fN(A.validos), 'Blanco ' + fP(A.validos > 0 ? agg.blank / A.validos * 100 : null, 2) + ' · Nulos ' + fN(agg.nulos))}
    ${prop ? kpi('NEP votos', fD(idx.nv, 2), 'Laakso–Taagepera', 'hl') + kpi('NEP escaños', fD(idx.ns, 2), 'Fragmentación parlamentaria', 'hl') + kpi('Gallagher', fD(idx.gallagher, 2), idx.gallagher == null ? '' : gallagherTxt(idx.gallagher), 'hl') + kpi('Escaños', fN(sum(alloc.seats)) + '/' + fN(alloc.totalM), esc(X.FORMULAS[A.cfg.formula] ? X.FORMULAS[A.cfg.formula].short : '')) : ''}</div>`;

  if (prop) {
    const ord = partyOrder(e, alloc.seats);
    const items = ord.map(o => ({ label: o.p.sigla + ' · ' + alloc.seats[o.i] + ' escaños', color: o.p.color, seats: alloc.seats[o.i] }));
    const rows = e.parties.map((p, i) => ({ p, i, v: agg.votes[i], pv: (idx.pv[i] || 0) * 100, s: alloc.seats[i], ps: (idx.ps[i] || 0) * 100 })).sort((a, b) => b.v - a.v);
    h += `<div class="grid g12 mb"><div class="card"><h3>Composición de la corporación</h3><div class="sub">Ordenada de izquierda a derecha por bloque ideológico declarado</div>${hemicycle(items)}
      <div class="legend" style="justify-content:center">${ord.filter(o => alloc.seats[o.i] > 0).map(o => `<span>${partyDot(o.p)}${esc(o.p.sigla)} ${alloc.seats[o.i]}</span>`).join('')}</div>
      ${alloc.tie ? '<div class="note warn" style="margin-top:10px"><b>Empate técnico</b> en la adjudicación de al menos un escaño: la norma aplicable define el desempate (p. ej. sorteo).</div>' : ''}</div>
      <div class="card"><h3>Votos y escaños por partido</h3><div class="sub">% de votos a partidos${A.cfg.idxBlank ? ' (incluye blanco)' : ' (excluye blanco y nulos)'} frente a % de escaños</div>
      <div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>Votos</th><th>% votos</th><th>Escaños</th><th>% esc.</th><th>E − V (pp)</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td class="l">${partyDot(r.p)} <b>${esc(r.p.sigla)}</b> <span class="muted small">${esc(r.p.nombre)}</span></td><td>${fN(r.v)}</td><td>${fD(r.pv)}</td><td><b>${r.s}</b></td><td>${fD(r.ps)}</td><td class="${r.ps - r.pv >= 0 ? 'pos' : 'neg'}">${fS(r.ps - r.pv)}</td></tr>`).join('')}
      <tr><td class="l muted">Voto en blanco</td><td>${fN(agg.blank)}</td><td>${fD(A.validos > 0 ? agg.blank / A.validos * 100 : null)}</td><td colspan="3" class="muted small" style="text-align:left">% sobre votos válidos</td></tr>
      <tr><td class="l muted">Votos nulos / no marcados</td><td>${fN(agg.nulos)} / ${fN(agg.nm)}</td><td colspan="4"></td></tr></tbody></table></div></div></div>`;
  } else {
    const validos = A.validos, rows = e.parties.map((p, i) => ({ p, v: agg.votes[i], pct: validos > 0 ? agg.votes[i] / validos * 100 : 0 })).sort((a, b) => b.v - a.v);
    const lead = rows[0], second = rows[1], blankPct = validos > 0 ? agg.blank / validos * 100 : 0;
    let verdict = '<span class="chip">Sin datos</span>';
    if (lead && lead.v > 0) {
      if (e.tipo === 'Presidencial') verdict = lead.pct > 50 ? `<span class="chip ok">${esc(lead.p.sigla)} supera el 50 % de los votos válidos: elegido en primera vuelta</span>` : `<span class="chip warn">Ninguno supera el 50 %: segunda vuelta ${esc(lead.p.sigla)} vs ${second ? esc(second.p.sigla) : '—'}</span>`;
      else verdict = `<span class="chip acc">Gana por mayoría simple: ${esc(lead.p.nombre)}</span>`;
    }
    h += `<div class="grid g21 mb"><div class="card"><h3>Resultado por candidatura</h3><div class="sub">% sobre votos válidos (incluye voto en blanco, como en la regla colombiana de mayoría absoluta)</div>
      ${barsPair(rows.map(r => ({ label: r.p.sigla + ' · ' + r.p.nombre, color: r.p.color, a: r.pct, aTxt: fD(r.pct) + '%' })).concat([{ label: 'Voto en blanco', color: '#a0a7b8', a: blankPct, aTxt: fD(blankPct) + '%' }]))}</div>
      <div class="card"><h3>Definición</h3><div class="sub">Regla de decisión</div><div style="margin-bottom:10px">${verdict}</div>
      ${lead && second && lead.v > 0 ? `<div class="kpi"><div class="l">Margen 1.º–2.º</div><div class="v">${fD(lead.pct - second.pct)} pp</div><div class="d">${fN(lead.v - second.v)} votos de diferencia</div></div>` : ''}
      <div class="kpi mt"><div class="l">NEP votos</div><div class="v">${fD(idx.nv, 2)}</div><div class="d">Competitividad del campo</div></div></div></div>`;
  }

  const wins = {}; let counted = 0;
  A.view.forEach(t => { let best = -1, bi = -1; A.pids.forEach((p, i) => { const v = t.votes[p] || 0; if (v > best) { best = v; bi = i; } }); if (best > 0) { wins[bi] = (wins[bi] || 0) + 1; counted++; } });
  const wr = Object.keys(wins).map(i => ({ p: e.parties[i], n: wins[i] })).sort((a, b) => b.n - a.n);
  h += `<div class="grid g2"><div class="card"><h3>Territorios ganados</h3><div class="sub">Primera fuerza en cada territorio (${counted} con votos)</div>
      <div class="pill-row">${wr.map(r => `<span class="chip" style="font-size:12.5px;padding:4px 11px">${partyDot(r.p)} ${esc(r.p.sigla)} <b>${r.n}</b></span>`).join('') || '<span class="muted small">Sin datos</span>'}</div></div>
      <div class="card"><h3>Señales de calidad de datos</h3><div class="sub">Resumen del módulo de Auditoría</div>${au.issues.slice(0, 4).map(i => `<div class="alert ${i.sev}"><span class="tag">${i.sev === 'error' ? 'Error' : 'Aviso'}</span><span>${esc(i.msg)}</span></div>`).join('') || '<div class="chip ok">Sin hallazgos</div>'}
      ${au.issues.length > 4 ? `<button class="btn sm" data-tab="audit">Ver los ${au.issues.length} hallazgos →</button>` : ''}</div></div>`;
  return h;
}
function gallagherTxt(g) { return g < 2 ? 'Muy proporcional' : g < 5 ? 'Proporcional' : g < 8 ? 'Desproporción moderada' : 'Alta desproporción'; }
function updatePanelLive() {
  const c = $('#panelLive'); if (c) c.innerHTML = panelLive();
  const pe = $('#simPct'); if (pe) pe.textContent = Math.round(ui.sim.p * 100) + '%';
  const sc = $('#simCtl'); if (sc) sc.classList.toggle('hide', !ui.sim.on);
  const sb = $('#simBtn'); if (sb) sb.textContent = ui.sim.on ? '■ Detener simulación' : '▶ Simular noche electoral';
}

/* ---------------------------- DATOS ---------------------------- */
const DSUBS = [['elec', 'Elección y reglas'], ['parties', 'Partidos'], ['terr', 'Territorios y resultados'], ['io', 'Importar / exportar'], ['actas', 'Actas (tiempo real)']];
function renderData() {
  return `<div class="tabs">${DSUBS.map(s => `<button class="${ui.dsub === s[0] ? 'on' : ''}" data-dsub="${s[0]}">${s[1]}</button>`).join('')}</div><div id="dataBody">${dataBody()}</div>`;
}
function dataBody() { return { elec: dElec, parties: dParties, terr: dTerr, io: dIO, actas: dActas }[ui.dsub](); }

function opt(v, label, cur) { return `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`; }
function dElec() {
  const e = activeE(), c = e.cfg;
  return `<div class="grid g2"><div class="card"><div class="hd"><div><h3>Identificación</h3><div class="sub">Datos básicos del evento electoral</div></div></div>
    <div class="fgrid"><div class="field"><label>Nombre</label><input type="text" data-ef="name" value="${esc(e.name)}"></div>
    <div class="field"><label>Fecha</label><input type="date" data-ef="date" value="${esc(e.date)}"></div>
    <div class="field"><label>Tipo de elección</label><select data-ef="tipo">${TIPOS.map(t => opt(t, t, e.tipo)).join('')}</select></div></div>
    <div class="field" style="margin-top:12px"><label>Descripción / fuente de los datos</label><textarea data-ef="desc" rows="3">${esc(e.desc)}</textarea></div>
    <div class="row mt"><button class="btn sm" data-act="newElection">＋ Nueva elección</button><button class="btn sm" data-act="dupElection">Duplicar</button><button class="btn sm danger" data-act="delElection">Eliminar</button></div></div>
    <div class="card"><div class="hd"><div><h3>Reglas del sistema electoral <span class="muted small">(Nohlen)</span></h3><div class="sub">Se aplican en todo el software. Para Colombia use los <a href="#" data-tab="col">preajustes legales</a>.</div></div></div>
    <div class="fgrid"><div class="field"><label>Estructura de circunscripciones</label><select data-cfg="mode">${opt('unica', 'Circunscripción única (nacional)', c.mode)}${opt('distritos', 'Por distritos (cada uno con su M)', c.mode)}</select></div>
    <div class="field"><label>Fórmula de reparto</label><select data-cfg="formula">${FORMULA_KEYS.map(k => opt(k, X.FORMULAS[k].label, c.formula)).join('')}</select></div>
    <div class="field ${c.mode === 'unica' ? '' : 'hide'}"><label>Magnitud M (escaños a repartir)</label><input type="number" min="0" data-cfg="seats" value="${c.seats}"></div>
    <div class="field ${c.mode === 'distritos' ? '' : 'hide'}"><label>Nivel de la circunscripción</label><input type="text" data-cfg="circNivel" value="${esc(c.circNivel || '')}" placeholder="departamento, municipio…"></div>
    <div class="field"><label>Tipo de umbral</label><select data-cfg="thrType">${opt('none', 'Sin umbral', c.thrType)}${opt('pct_valid', '% de los votos válidos', c.thrType)}${opt('pct_quota', '% del cuociente (votos válidos / M)', c.thrType)}</select></div>
    <div class="field"><label>Valor del umbral (%)</label><input type="number" min="0" step="0.1" data-cfg="thrValue" value="${c.thrValue}"></div></div>
    <div class="row mt" style="flex-direction:column;align-items:flex-start;gap:6px"><label class="row small"><input type="checkbox" data-cfg="blankValid" ${c.blankValid ? 'checked' : ''}> El voto en blanco cuenta como válido para calcular umbral y cuociente</label>
    <label class="row small"><input type="checkbox" data-cfg="idxBlank" ${c.idxBlank ? 'checked' : ''}> Incluir el voto en blanco como categoría en NEP y Gallagher</label></div>
    <div class="note mt"><b>Jerarquía:</b> en modo “por distritos” con un <i>nivel de circunscripción</i> (p. ej. “departamento”), las filas de nivel inferior (municipios, puestos, mesas) enlazadas por <i>código padre</i> se suman automáticamente en su distrito.</div></div></div>`;
}

function dParties() {
  const e = activeE();
  return `<div class="card"><div class="hd"><div><h3>Partidos, movimientos y candidaturas</h3><div class="sub">La <b>sigla</b> es la clave para comparar elecciones en el módulo Historiográfico. El <b>bloque</b> permite medir la volatilidad entre bloques y ordenar el hemiciclo.</div></div>
    <button class="btn sm pri" data-act="addParty">＋ Agregar partido</button></div>
    <div class="tscroll"><table><thead><tr><th class="l">Color</th><th class="l">Sigla</th><th class="l">Nombre</th><th class="l">Bloque</th><th></th></tr></thead><tbody>
    ${e.parties.map(p => `<tr><td class="l"><input type="color" data-pf="color" data-pid="${p.id}" value="${p.color}" style="width:38px;height:28px;border:0;background:none;padding:0"></td>
      <td class="l"><input type="text" data-pf="sigla" data-pid="${p.id}" value="${esc(p.sigla)}" style="width:90px"></td>
      <td class="l"><input type="text" data-pf="nombre" data-pid="${p.id}" value="${esc(p.nombre)}" style="width:260px"></td>
      <td class="l"><select data-pf="bloque" data-pid="${p.id}">${BLOQUES.map(b => opt(b, b, p.bloque)).join('')}</select></td>
      <td><button class="btn sm danger" data-act="delParty" data-id="${p.id}">Quitar</button></td></tr>`).join('')}</tbody></table></div></div>`;
}

const PAGE = 25;
function rowStatus(e, t) {
  const s = sum(e.parties.map(p => +t.votes[p.id] || 0)) + (+t.blancos || 0) + (+t.nulos || 0) + (+t.nm || 0);
  let st = 'ok', msg = 'OK';
  if (t.votantes > 0 && s !== t.votantes) { st = 'bad'; msg = 'Σ ≠ votantes (' + fS(s - t.votantes, 0) + ')'; }
  else if (t.censo > 0 && t.votantes > t.censo) { st = 'bad'; msg = 'Votantes > censo'; }
  else if (t.mesasInf > t.mesasTot && t.mesasTot > 0) { st = 'warn'; msg = 'Mesas inf. > tot.'; }
  else if (t.censo > 0 && t.votantes / t.censo > 0.95) { st = 'warn'; msg = 'Participación > 95 %'; }
  return { sum: s, st, msg };
}
function dTerr() {
  const e = activeE(), f = ui.filter.trim().toLowerCase();
  const all = e.territories.map((t, i) => ({ t, i })).filter(x => !f || (x.t.nombre + ' ' + x.t.codigo + ' ' + x.t.nivel).toLowerCase().includes(f));
  const pages = Math.max(1, Math.ceil(all.length / PAGE)); ui.page = clamp(ui.page, 0, pages - 1);
  const slice = all.slice(ui.page * PAGE, ui.page * PAGE + PAGE), dist = e.cfg.mode === 'distritos';
  return `<div class="card"><div class="hd"><div><h3>Resultados por territorio / puesto / mesa</h3><div class="sub">Cada fila puede ser un departamento, municipio, zona, puesto o mesa; use <b>Nivel</b> y <b>Cód. padre</b> para armar la jerarquía. Edite las celdas directamente o <a href="#" data-dsub="io">pegue datos desde Excel</a>.</div></div>
    <div class="row noprint"><input type="text" placeholder="Buscar territorio o nivel…" id="gridFilter" value="${esc(ui.filter)}" style="width:210px"><button class="btn sm" data-act="addTerr">＋ Territorio</button><button class="btn sm" data-act="fixVot" title="Votantes = suma de papeletas en todas las filas">Recalcular votantes</button></div></div>
    <div class="tscroll tall"><table class="grid-data"><thead><tr><th class="l stick">Territorio</th><th class="l">Código</th><th class="l">Nivel</th><th class="l">Cód. padre</th><th>Población</th><th>Censo</th><th>Votantes</th><th>Blancos</th><th>Nulos</th><th>No marc.</th><th>Mesas tot.</th><th>Mesas inf.</th>${dist ? '<th>Escaños (M)</th>' : ''}<th class="l">Centro/Perif.</th><th class="l">Urbano/Rural</th><th class="l">Región</th>
    ${e.parties.map(p => `<th class="pcol" style="--c:${p.color}" title="${esc(p.nombre)}">${esc(p.sigla)}</th>`).join('')}<th>Σ papeletas</th><th class="l">Estado</th><th></th></tr></thead>
    <tbody>${slice.map(x => gridRow(e, x.t, x.i, dist)).join('') || `<tr><td class="l muted" colspan="24" style="padding:20px">Sin territorios. Agregue uno o importe datos.</td></tr>`}</tbody></table></div>
    <div class="row mt" style="justify-content:space-between"><span class="muted small">${all.length} filas · página ${ui.page + 1} de ${pages}</span>
    <div class="row noprint"><button class="btn sm" data-act="pg" data-d="-1" ${ui.page === 0 ? 'disabled' : ''}>← Anterior</button><button class="btn sm" data-act="pg" data-d="1" ${ui.page >= pages - 1 ? 'disabled' : ''}>Siguiente →</button></div></div></div>`;
}
function gridRow(e, t, i, dist) {
  const rs = rowStatus(e, t), n = (f, cls = '') => `<td><input class="${cls}" inputmode="numeric" data-tid="${t.id}" data-tf="${f}" value="${t[f] ? nf0.format(t[f]) : (t[f] === 0 ? '0' : '')}"></td>`;
  const tx = (f, cls = 'txt') => `<td><input class="${cls}" type="text" data-tid="${t.id}" data-tf="${f}" value="${esc(t[f])}"></td>`;
  return `<tr data-row="${t.id}" class="${rs.st === 'bad' ? 'bad' : rs.st === 'warn' ? 'warnrow' : ''}"><td class="stick"><input class="txt" type="text" data-tid="${t.id}" data-tf="nombre" value="${esc(t.nombre)}"></td>${tx('codigo', 'txt sm')}${tx('nivel', 'txt sm')}${tx('padre', 'txt sm')}${n('pob')}
    ${n('censo')}${n('votantes')}${n('blancos')}${n('nulos')}${n('nm')}${n('mesasTot', 'sm')}${n('mesasInf', 'sm')}${dist ? n('escanos', 'sm') : ''}${tx('cp', 'txt sm')}${tx('ur', 'txt sm')}${tx('reg', 'txt sm')}
    ${e.parties.map(p => `<td><input inputmode="numeric" data-tid="${t.id}" data-tp="${p.id}" value="${t.votes[p.id] ? nf0.format(t.votes[p.id]) : (t.votes[p.id] === 0 ? '0' : '')}"></td>`).join('')}
    <td class="sumcell">${fN(rs.sum)}</td><td class="l stcell"><span class="chip ${rs.st === 'ok' ? 'ok' : rs.st === 'warn' ? 'warn' : 'err'}">${esc(rs.msg)}</span></td>
    <td><button class="btn sm danger" data-act="delTerr" data-id="${t.id}" title="Eliminar fila">✕</button></td></tr>`;
}

function dIO() {
  const e = activeE();
  return `<div class="grid g2"><div class="card"><h3>Importar resultados (CSV / Excel pegado)</h3><div class="sub">Pegue las celdas desde Excel o cargue un archivo .csv/.tsv. Primera fila = encabezados.</div>
    <div class="note" style="margin-bottom:10px"><b>Columnas reconocidas:</b> codigo, nombre, nivel, codigo_padre, poblacion, icld, censo, votantes, blancos, nulos, no_marcados, mesas_tot, mesas_inf, escanos, centro_periferia, urbano_rural, region. <b>Cualquier otra columna se toma como un partido</b> (su encabezado = sigla); si no existe, se crea automáticamente. Admite separadores <span class="mono">; , tab</span> y miles con punto o coma.</div>
    <textarea id="csvText" rows="9" style="width:100%;font-family:var(--mono);font-size:12px" placeholder="codigo;nombre;nivel;codigo_padre;censo;votantes;blancos;nulos;no_marcados;escanos;${esc(e.parties.map(p => p.sigla).join(';'))}"></textarea>
    <div class="row mt"><select id="impMode"><option value="replace">Reemplazar todos los territorios</option><option value="merge">Combinar por código (actualiza o agrega)</option></select>
    <input type="file" id="csvFile" accept=".csv,.tsv,.txt" class="small"><button class="btn pri" data-act="importCsv">Importar</button></div></div>
    <div class="card"><h3>Exportar y respaldar</h3><div class="sub">Sus datos se guardan en este navegador; descargue respaldos con frecuencia.</div>
    <div class="row" style="margin-bottom:10px"><label class="small">Separador CSV</label><select id="csvSep"><option value=";">Punto y coma (Excel es-CO)</option><option value=",">Coma</option><option value="\t">Tabulador</option></select></div>
    <div class="row" style="flex-direction:column;align-items:stretch;gap:8px"><button class="btn" data-act="expTerr">⬇ Resultados por territorio (CSV) — elección activa</button>
    <button class="btn" data-act="expParty">⬇ Resumen por partido con escaños (CSV)</button><button class="btn" data-act="expTemplate">⬇ Plantilla de importación (CSV)</button>
    <button class="btn" data-act="expJson">⬇ Respaldo completo (JSON)</button>
    <label class="btn" style="justify-content:center">⬆ Restaurar respaldo JSON<input type="file" id="jsonFile" accept=".json" style="display:none"></label></div>
    <hr><div class="field"><label>Licenciado a (aparece en pantalla e informes impresos)</label><input type="text" id="licTitular" maxlength="120" placeholder="Nombre de la organización o persona" value="${esc(S.licencia || '')}"></div>
    <hr><div class="row"><button class="btn sm danger" data-act="wipe">Borrar todo y empezar en blanco</button></div></div></div>`;
}

function dActas() {
  const e = activeE(), led = e.actas || [];
  return `<div class="card"><div class="hd"><div><h3>Ingesta de actas en tiempo real</h3><div class="sub">Cada acta registrada se suma al territorio, aumenta en 1 las mesas informadas y queda en un libro encadenado con hash SHA-256 (cada acta incluye el sello de la anterior) para dar trazabilidad.</div></div>
    <button class="btn pri" data-act="openActa">＋ Registrar acta de mesa</button></div>
    <div class="tscroll tall"><table><thead><tr><th class="l">#</th><th class="l">Fecha-hora</th><th class="l">Territorio</th><th>Mesa</th><th>Votos partidos</th><th>Blancos</th><th>Nulos</th><th class="l">Sello (hash)</th></tr></thead><tbody>
    ${led.slice().reverse().slice(0, 200).map((a, i) => `<tr><td class="l">${led.length - i}</td><td class="l">${new Date(a.ts).toLocaleString('es-CO')}</td><td class="l">${esc(a.terrNombre)}</td><td>${esc(a.mesa)}</td><td>${fN(sum(Object.values(a.votes)))}</td><td>${fN(a.blancos)}</td><td>${fN(a.nulos)}</td><td class="l mono small">${a.hash.slice(0, 16)}…</td></tr>`).join('') || '<tr><td class="l muted" colspan="8" style="padding:18px">Aún no se han registrado actas en esta elección.</td></tr>'}</tbody></table></div>
    <div class="row mt"><span class="muted small">${led.length} actas en el libro</span><button class="btn sm" data-tab="audit" data-asub="chain">Verificar cadena →</button></div></div>`;
}
function openActaModal() {
  const e = activeE(); if (!e.territories.length) { toast('Primero agregue al menos un territorio.'); return; }
  openModal('Registrar acta de mesa', `<div class="fgrid"><div class="field"><label>Territorio</label><select id="aT">${e.territories.map(t => `<option value="${t.id}">${esc(t.nombre)}</option>`).join('')}</select></div>
    <div class="field"><label>N.º de mesa</label><input type="text" id="aM" value=""></div></div><hr>
    <div class="fgrid">${e.parties.map(p => `<div class="field"><label>${partyDot(p)} ${esc(p.sigla)}</label><input inputmode="numeric" data-av="${p.id}" value="0"></div>`).join('')}
    <div class="field"><label>Votos en blanco</label><input inputmode="numeric" id="aB" value="0"></div><div class="field"><label>Votos nulos</label><input inputmode="numeric" id="aN" value="0"></div><div class="field"><label>No marcados</label><input inputmode="numeric" id="aNM" value="0"></div></div>`,
    [{ label: 'Cancelar' }, { label: 'Registrar acta', cls: 'pri', fn: () => {
      const t = e.territories.find(x => x.id === $('#aT').value); if (!t) return false;
      const votes = {}; let tot = 0; $$('[data-av]').forEach(i => { const v = Math.max(0, parseNum(i.value)); votes[i.dataset.av] = v; tot += v; });
      const bl = Math.max(0, parseNum($('#aB').value)), nu = Math.max(0, parseNum($('#aN').value)), nm = Math.max(0, parseNum($('#aNM').value));
      const acta = { ts: Date.now(), terrId: t.id, terrNombre: t.nombre, mesa: $('#aM').value || String((e.actas || []).length + 1), votes, blancos: bl, nulos: nu, nm };
      const prev = e.actas.length ? e.actas[e.actas.length - 1].hash : 'GENESIS';
      acta.prev = prev; acta.hash = X.sha256(prev + '|' + JSON.stringify([acta.ts, acta.terrId, acta.mesa, acta.votes, bl, nu, nm]));
      e.actas.push(acta);
      e.parties.forEach(p => { t.votes[p.id] = (+t.votes[p.id] || 0) + (votes[p.id] || 0); });
      t.blancos = (+t.blancos || 0) + bl; t.nulos = (+t.nulos || 0) + nu; t.nm = (+t.nm || 0) + nm; t.votantes = (+t.votantes || 0) + tot + bl + nu + nm;
      t.mesasInf = (+t.mesasInf || 0) + 1; if (t.mesasInf > t.mesasTot) t.mesasTot = t.mesasInf;
      logEv('Acta', `${e.name} · ${t.nombre} · mesa ${acta.mesa} · sello ${acta.hash.slice(0, 12)}`); save(); toast('Acta registrada y sellada.'); render();
    } }]);
}

/* ---------- Importación / exportación ---------- */
function parseCSV(text) {
  text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim(); if (!text) return [];
  const first = text.split('\n')[0], cnt = c => (first.match(new RegExp(c === '\t' ? '\\t' : '\\' + c, 'g')) || []).length;
  const sep = ['\t', ';', ','].sort((a, b) => cnt(b) - cnt(a))[0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  row.push(cur); rows.push(row); return rows.filter(r => r.some(c => c.trim() !== ''));
}
const TEXT_FIELDS = ['codigo', 'nombre', 'nivel', 'padre', 'cp', 'ur', 'reg'];
const FIELD_ALIAS = {
  codigo: ['codigo', 'cod', 'code', 'dane', 'id', 'divipola'], nombre: ['nombre', 'territorio', 'departamento', 'municipio', 'distrito', 'circunscripcion', 'name', 'puesto'],
  nivel: ['nivel', 'tipo division', 'tipo de division', 'tipo territorio'], padre: ['codigo padre', 'cod padre', 'padre', 'id padre', 'codigo del padre'],
  pob: ['poblacion', 'habitantes', 'pob'], icld: ['icld', 'icld smmlv', 'ingresos corrientes'],
  censo: ['censo', 'potencial', 'habilitados', 'censo electoral', 'votantes habilitados', 'potencial electoral'], votantes: ['votantes', 'sufragantes', 'total votantes', 'votos totales', 'total'],
  blancos: ['blancos', 'voto en blanco', 'votos en blanco', 'blanco'], nulos: ['nulos', 'votos nulos', 'nulo'], nm: ['no marcados', 'nm', 'no marcado', 'tarjetones no marcados', 'no marc'],
  mesasTot: ['mesas', 'mesas tot', 'mesas totales', 'mesastot', 'total mesas'], mesasInf: ['mesas inf', 'mesas informadas', 'mesasinf', 'informadas'],
  escanos: ['escanos', 'curules', 'm', 'magnitud', 'escanos m'], lat: ['lat', 'latitud', 'latitude'], lon: ['lon', 'lng', 'long', 'longitud', 'longitude'], cp: ['centro periferia', 'cp'], ur: ['urbano rural', 'ur'], reg: ['region', 'regiones']
};
function parseCoord(v) { const n = parseFloat(String(v).trim().replace(',', '.')); return isFinite(n) ? n : 0; }
function importCsv(text, mode) {
  const rows = parseCSV(text); if (rows.length < 2) { toast('No se encontraron filas de datos.'); return; }
  const e = activeE(), head = rows[0].map(h => X.normName(h)), map = [];
  head.forEach((h, c) => {
    let f = null; for (const k in FIELD_ALIAS) if (FIELD_ALIAS[k].includes(h)) { f = k; break; }
    if (f) map.push({ c, f }); else if (rows[0][c].trim()) {
      const sg = rows[0][c].trim().toUpperCase(); let p = e.parties.find(x => sigKey(x) === sg);
      if (!p) { p = newParty(e.parties.length, { sigla: rows[0][c].trim(), nombre: rows[0][c].trim() }); e.parties.push(p); }
      map.push({ c, p: p.id });
    }
  });
  const incoming = rows.slice(1).map(r => { const t = newTerritory({ nombre: '', votes: {}, _has: {} }); map.forEach(m => { const v = r[m.c] == null ? '' : r[m.c].trim(); if (m.p) { t.votes[m.p] = parseNum(v); } else if (m.f === 'lat' || m.f === 'lon') { t[m.f] = parseCoord(v); t._has[m.f] = 1; } else if (TEXT_FIELDS.includes(m.f)) { t[m.f] = v; t._has[m.f] = 1; } else { t[m.f] = parseNum(v); t._has[m.f] = 1; } }); return t; }).filter(t => t.nombre || t.codigo);
  if (mode === 'replace') e.territories = [];
  let added = 0, upd = 0;
  incoming.forEach(t => {
    if (!t.nombre) t.nombre = 'Territorio ' + t.codigo;
    const has = t._has; delete t._has;
    if (!t.votantes) t.votantes = sum(e.parties.map(p => t.votes[p.id] || 0)) + t.blancos + t.nulos + t.nm;
    if (!t.mesasTot && !has.mesasTot) { t.mesasTot = 0; t.mesasInf = 0; }
    else if (!has.mesasInf) t.mesasInf = t.mesasTot;
    const ex = mode === 'merge' ? e.territories.find(x => terrKey(x) === terrKey(t)) : null;
    if (ex) { Object.keys(has).forEach(k => { ex[k] = t[k]; }); Object.assign(ex.votes, t.votes); if (!has.votantes) ex.votantes = rowStatus(e, ex).sum; upd++; } else { e.territories.push(t); added++; }
  });
  { const sobran = e.parties.filter(p => /^P\d$/.test(p.sigla) && e.territories.every(tt => !(+tt.votes[p.id] > 0))); while (e.parties.length - sobran.length < 2 && sobran.length) sobran.pop(); e.parties = e.parties.filter(p => !sobran.includes(p)); }
  logEv('Importación', `${e.name} · ${added} filas nuevas, ${upd} actualizadas (${mode})`); save(); toast(`Importado: ${added} nuevas, ${upd} actualizadas.`); render();
}
function download(name, content, type = 'text/csv;charset=utf-8') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function csvSafe(c) { return /^[=+\-@\t\r]/.test(c) && !/^-?[\d.,]+$/.test(c) ? "'" + c : c; }
function toCSV(rows, sep) { return '﻿' + rows.map(r => r.map(c => { c = c == null ? '' : csvSafe(String(c)); return /["\n\r]/.test(c) || c.includes(sep) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(sep)).join('\r\n'); }
const slug = s => X.normName(s).replace(/ /g, '_') || 'datos';
function fixedHead() { return ['codigo', 'nombre', 'nivel', 'codigo_padre', 'poblacion', 'censo', 'votantes', 'blancos', 'nulos', 'no_marcados', 'mesas_tot', 'mesas_inf', 'escanos', 'centro_periferia', 'urbano_rural', 'region', 'lat', 'lon']; }
function exportTerr() {
  const e = activeE(), sep = $('#csvSep') ? $('#csvSep').value : ';';
  const rows = [fixedHead().concat(e.parties.map(p => p.sigla))];
  e.territories.forEach(t => rows.push([t.codigo, t.nombre, t.nivel, t.padre, t.pob, t.censo, t.votantes, t.blancos, t.nulos, t.nm, t.mesasTot, t.mesasInf, t.escanos, t.cp, t.ur, t.reg, t.lat || '', t.lon || ''].concat(e.parties.map(p => t.votes[p.id] || 0))));
  download(`resultados_${slug(e.name)}.csv`, toCSV(rows, sep));
}
function exportParty() {
  const e = activeE(), A = analyze(e, false), sep = $('#csvSep') ? $('#csvSep').value : ';';
  const rows = [['sigla', 'nombre', 'bloque', 'votos', 'pct_votos', 'escanos', 'pct_escanos']];
  e.parties.forEach((p, i) => rows.push([p.sigla, p.nombre, p.bloque, A.agg.votes[i], (A.idx.pv[i] * 100).toFixed(4), A.alloc.seats[i], ((A.idx.ps[i] || 0) * 100).toFixed(4)]));
  rows.push([]); rows.push(['NEP votos', A.idx.nv.toFixed(4)]); rows.push(['NEP escaños', A.idx.ns.toFixed(4)]); rows.push(['Gallagher', A.idx.gallagher == null ? '' : A.idx.gallagher.toFixed(4)]); rows.push(['HHI votos', A.idx.hhi.toFixed(1)]);
  download(`resumen_${slug(e.name)}.csv`, toCSV(rows, sep));
}

function welcomeCard(e) {
  const steps = [
    ['1', 'Defina las reglas', 'Elija el tipo de elección y su fórmula. En <b>Colombia · marco legal</b> hay preajustes (Senado, Cámara, Concejo…) que configuran todo con un clic.', 'col', 'Ir a marco legal'],
    ['2', 'Cargue los resultados', 'Pegue una tabla de Excel/CSV, suba un PDF de mesas o escriba los datos a mano en <b>Datos y actas</b>.', 'data', 'Ir a Datos'],
    ['3', 'Analice', 'El Panel muestra curules, NEP, Gallagher, volatilidad y alertas de auditoría en cuanto haya datos.', 'conv', 'Ver conversión de votos'],
  ];
  return `<div class="card welcome mb"><h2 style="margin:0 0 8px">Bienvenido a ELECTRA</h2>
    <p class="muted" style="max-width:760px;margin:0 0 18px">Todavía no hay resultados en <b>${esc(e.name)}</b>. Siga estos tres pasos; en cualquier momento abra el <b>Manual</b> para ver el paso a paso detallado. Sus datos se quedan en este equipo.</p>
    <div class="grid g3">${steps.map(s => `<div class="note"><div style="font-family:var(--serif);font-size:34px;font-weight:600;color:var(--gold);line-height:1">${s[0]}</div><b>${s[1]}</b><p class="small" style="margin:6px 0 10px">${s[2]}</p><button class="btn sm pri" data-tab="${s[3]}">${s[4]}</button></div>`).join('')}</div>
    <div class="row mt"><button class="btn" data-tab="help">Abrir el manual</button><button class="btn" data-dsub="io">⬆ Importar un CSV</button><button class="btn" data-tab="pue">Leer un PDF de mesas</button></div></div>`;
}
