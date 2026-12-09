/* =====================================================================
   PESTAÑAS 2: CONVERSIÓN DE VOTOS (Nohlen)  y  SISTEMA DE PARTIDOS (Lijphart)
   ===================================================================== */
function convCfg(e) { return Object.assign({}, e.cfg, ui.conv || {}); }

function renderConv() {
  const e = activeE(), over = ui.conv || {}, c = convCfg(e), A = analyze(e, true, over);
  const dirty = !!ui.conv && Object.keys(ui.conv).length > 0, dist = c.mode === 'distritos';
  const cmp = FORMULA_KEYS.map(k => ({ k, r: analyze(e, true, Object.assign({}, over, { formula: k })) }));
  let det = null, detLabel = '';
  if (dist) {
    const ds = A.alloc.districts;
    if (ds.length) { const sel = ds.find(d => d.t.id === ui.convDistrict) || ds.slice().sort((a, b) => b.res.M - a.res.M)[0]; det = sel.res; detLabel = sel.t.nombre + ' (M = ' + sel.res.M + ')'; ui.convDistrict = sel.t.id; }
  } else if (A.alloc.national) { det = A.alloc.national; detLabel = 'Circunscripción única (M = ' + det.M + ')'; }

  return `<div class="card mb"><div class="hd"><div><h3>Laboratorio de reglas electorales</h3><div class="sub">Cambie la fórmula, la magnitud o el umbral y vea de inmediato cómo se convierten los votos en escaños. Los cambios aquí son de <b>exploración</b> y no alteran los datos.</div></div>
    <div class="row noprint">${dirty ? '<button class="btn sm" data-act="convReset">Volver a las reglas de la elección</button><button class="btn sm pri" data-act="convSave">Guardar como reglas oficiales</button>' : '<span class="chip">Usando las reglas de la elección</span>'}</div></div>
    <div class="fgrid"><div class="field"><label>Estructura</label><select data-conv="mode">${opt('unica', 'Circunscripción única', c.mode)}${opt('distritos', 'Por distritos (M de cada territorio)', c.mode)}</select></div>
    <div class="field"><label>Fórmula</label><select data-conv="formula">${FORMULA_KEYS.map(k => opt(k, X.FORMULAS[k].label, c.formula)).join('')}</select></div>
    ${dist ? '' : `<div class="field"><label>Magnitud M</label><input type="number" min="0" data-conv="seats" value="${c.seats}"></div>`}
    <div class="field"><label>Umbral</label><select data-conv="thrType">${opt('none', 'Sin umbral', c.thrType)}${opt('pct_valid', '% votos válidos', c.thrType)}${opt('pct_quota', '% del cuociente', c.thrType)}</select></div>
    <div class="field"><label>Valor umbral (%)</label><input type="number" min="0" step="0.1" data-conv="thrValue" value="${c.thrValue}"></div>
    <div class="field"><label>Blanco válido p/ umbral</label><select data-conv="blankValid">${opt('1', 'Sí', c.blankValid ? '1' : '0')}${opt('0', 'No', c.blankValid ? '1' : '0')}</select></div></div></div>

  <div class="card mb"><h3>Comparación simultánea de fórmulas</h3><div class="sub">Mismos votos, distintas reglas de conversión. En negrita, la fórmula en uso. Gallagher menor = mayor proporcionalidad.</div>
    <div class="tscroll"><table><thead><tr><th class="l">Fórmula</th>${e.parties.map(p => `<th style="border-bottom:3px solid ${p.color}">${esc(p.sigla)}</th>`).join('')}<th>Σ</th><th>NEP esc.</th><th>Gallagher</th><th>Con escaño</th><th class="l"></th></tr></thead><tbody>
    <tr><td class="l muted">Votos</td>${e.parties.map((p, i) => `<td class="muted">${fN(A.agg.votes[i])}</td>`).join('')}<td class="muted">${fN(A.partyTotal)}</td><td class="muted">${fD(A.idx.nv)}</td><td></td><td></td><td></td></tr>
    ${cmp.map(({ k, r }) => `<tr style="${k === c.formula ? 'font-weight:700' : ''}"><td class="l">${esc(X.FORMULAS[k].label)}</td>${r.alloc.seats.map(s => `<td class="${s === Math.max(...r.alloc.seats) && s > 0 ? 'win' : ''}">${s}</td>`).join('')}<td>${sum(r.alloc.seats)}</td><td>${fD(r.idx.ns)}</td><td>${fD(r.idx.gallagher)}</td><td>${r.alloc.seats.filter(s => s > 0).length}</td><td class="l">${r.alloc.tie ? '<span class="chip warn" title="Empate en el último escaño">empate</span>' : ''}</td></tr>`).join('')}</tbody></table></div></div>

  <div class="grid g2 mb"><div class="card"><div class="hd"><div><h3>Anatomía del reparto</h3><div class="sub">${esc(detLabel)} · ${esc(X.FORMULAS[c.formula].label)}</div></div>
    ${dist && A.alloc.districts.length ? `<select data-act="convDist" style="max-width:220px">${A.alloc.districts.map(d => opt(d.t.id, d.t.nombre + ' (M=' + d.res.M + ')', ui.convDistrict)).join('')}</select>` : ''}</div>${det ? anatomy(det, e, c) : '<div class="muted">Sin circunscripciones con M &gt; 0.</div>'}</div>
    <div class="card"><h3>Escaños en disputa</h3><div class="sub">Cuántos votos separan a cada partido de ganar (o perder) un escaño, según la fórmula de divisores · aproximado, manteniendo fijos a los demás</div>${det ? marginTable(det, e) : ''}</div></div>

  <div class="grid g2 mb"><div class="card"><h3>Efecto del umbral legal</h3><div class="sub">Desproporcionalidad (Gallagher) y fragmentación parlamentaria al subir la barrera · fórmula y estructura actuales</div>${thresholdSweep(e, c)}</div>
    <div class="card"><h3>Efecto de la magnitud de circunscripción (M)</h3><div class="sub">Votos nacionales agregados repartidos en una circunscripción única hipotética de M escaños (Nohlen; Taagepera & Shugart)</div>${magnitudeSweep(e, c)}</div></div>

  <div class="card"><div class="hd"><div><h3>Simulador de escenarios (variación de votos)</h3><div class="sub">Mueva el voto relativo de cada partido en todos los territorios y compare los escaños con la situación base.</div></div><button class="btn sm" data-act="swingReset">Restablecer</button></div>${scenario(e, c, A)}</div>`;
}

function anatomy(res, e, c) {
  const eff = res.effFormula || c.formula, F = X.FORMULAS[eff], P = e.parties;
  const thrTxt = res.thrVotes > 0 ? `Umbral: <b>${fN(res.thrVotes)}</b> votos (${fD(res.thrValue, 0)} % ${res.thrType === 'pct_quota' ? 'del cuociente' : 'de los votos válidos'}; base ${fN(res.base)}). ` : '';
  const regla = c.formula === 'colombia' ? `<span class="chip acc">Regla art. 263 aplicada: ${esc(F.short)}${res.M === 2 ? ' · umbral 30 % del cuociente' : ''}</span> ` : '';
  let html = `<div class="small muted" style="margin-bottom:8px">${regla}${thrTxt}${res.fallback ? '<b>Ninguna lista superó el umbral: se reparte entre todas.</b>' : ''}</div>`;
  if (F.type === 'div') {
    const K = Math.min(Math.max(res.M, 1), 10), win = new Set((res.winners || []).map(w => w.i + '_' + w.k));
    html += `<div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>Votos</th>${Array.from({ length: K }, (_, k) => `<th>÷${fD(F.d(k), F.d(k) % 1 ? 1 : 0)}</th>`).join('')}<th>Esc.</th></tr></thead><tbody>
    ${P.map((p, i) => `<tr style="${res.eligible[i] ? '' : 'opacity:.45'}"><td class="l">${partyDot(p)} <b>${esc(p.sigla)}</b>${res.eligible[i] ? '' : ' <span class="chip err">bajo umbral</span>'}</td><td>${fN(res.eligible[i] ? res.ev[i] : 0)}</td>
    ${Array.from({ length: K }, (_, k) => res.eligible[i] && res.ev[i] > 0 ? `<td class="${win.has(i + '_' + k) ? 'win' : ''}">${fN(res.ev[i] / F.d(k))}</td>` : '<td class="muted">—</td>').join('')}<td><b>${res.seats[i]}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="note mt"><b>Cifra repartidora</b> (último cociente adjudicado): <b>${fN(res.divisor)}</b>. Las celdas resaltadas son los ${res.M} cocientes más altos.${res.M > K ? ` Se muestran los primeros ${K} divisores.` : ''}${res.tie ? ' <b>¡Hay empate en el último escaño!</b>' : ''}</div>`;
  } else if (F.type === 'quota' || F.type === 'quotacol') {
    const label = F.type === 'quotacol' ? 'Cuociente electoral = votos válidos / M' : (eff === 'hare' ? 'Hare = V/M' : 'Droop = ⌊V/(M+1)⌋+1');
    html += `<div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>Votos</th><th>Cuociente entero</th><th>Residuo</th><th>Escaño por residuo</th><th>Esc.</th></tr></thead><tbody>
    ${P.map((p, i) => { const q = res.quota || 0, v = res.eligible[i] ? res.ev[i] : 0, en = q > 0 ? Math.floor(v / q + 1e-12) : 0; return `<tr style="${res.eligible[i] ? '' : 'opacity:.45'}"><td class="l">${partyDot(p)} <b>${esc(p.sigla)}</b>${res.eligible[i] ? '' : ' <span class="chip err">bajo umbral</span>'}</td><td>${fN(v)}</td><td>${en}</td><td>${fN(res.rem ? res.rem[i] : 0)}</td><td>${res.seats[i] - en}</td><td><b>${res.seats[i]}</b></td></tr>`; }).join('')}</tbody></table></div>
    <div class="note mt"><b>${label}:</b> ${fN(res.quota)} votos por escaño. Los escaños restantes (${res.left}) van a los mayores residuos.${res.tie ? ' <b>Empate en residuos.</b>' : ''}</div>`;
  } else {
    html += `<div class="note">En la mayoría simple, la lista más votada obtiene todos los escaños (M = ${res.M}).${res.tie ? ' <b>Empate en el primer lugar.</b>' : ''}</div>`;
  }
  return html;
}
function marginTable(res, e) {
  const FF = X.FORMULAS[res.effFormula || convCfg(e).formula];
  if (FF.type !== 'div') return '<div class="muted small">Disponible para fórmulas de divisores (D\'Hondt y Sainte-Laguë).</div>';
  const cand = res.cand || [], nextBest = cand[res.M] ? cand[res.M].q : 0, last = res.divisor;
  return `<div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>Esc.</th><th>Votos para +1 escaño</th><th>Margen del último escaño</th></tr></thead><tbody>
  ${e.parties.map((p, i) => { if (!res.eligible[i] || res.ev[i] <= 0) return `<tr style="opacity:.45"><td class="l">${partyDot(p)} ${esc(p.sigla)}</td><td>0</td><td colspan="2" class="muted">fuera / sin votos</td></tr>`;
    const s = res.seats[i], need = Math.max(0, Math.ceil(last * FF.d(s) - res.ev[i])), marg = s > 0 ? Math.floor(res.ev[i] - nextBest * FF.d(s - 1)) : null;
    return `<tr><td class="l">${partyDot(p)} <b>${esc(p.sigla)}</b></td><td>${s}</td><td>${fN(need)}</td><td>${marg == null ? '—' : fN(marg)}</td></tr>`; }).join('')}</tbody></table></div>
  <div class="small muted" style="margin-top:6px">“Votos para +1 escaño”: votos adicionales que necesita para igualar la cifra repartidora (${fN(last)}). “Margen”: votos que podría perder antes de que su último escaño pase al mejor cociente no adjudicado.</div>`;
}
function thresholdSweep(e, c) {
  const type = c.thrType === 'none' ? 'pct_valid' : c.thrType, xs = [], g = [], ns = [], np = [];
  const stepT = type === 'pct_quota' ? 5 : 0.5, maxT = type === 'pct_quota' ? 100 : 15;
  for (let t = 0; t <= maxT + 1e-9; t += stepT) { xs.push(fD(t, type === 'pct_quota' ? 0 : 1) + '%'); const r = analyze(e, true, Object.assign({}, ui.conv || {}, { thrType: t === 0 ? 'none' : type, thrValue: t })); g.push(r.idx.gallagher); ns.push(r.idx.ns); np.push(r.alloc.seats.filter(s => s > 0).length); }
  return lineChart({ labels: xs, series: [{ name: 'Gallagher', color: '#e05a6d', values: g }, { name: 'NEP escaños', color: '#2fa89a', values: ns }, { name: 'Partidos con escaño', color: '#4f86c6', values: np, dash: true }], yFmt: v => fD(v, 0), yMin: 0 })
    + `<div class="small muted">Tipo de umbral usado: ${type === 'pct_valid' ? '% de votos válidos' : '% del cuociente'}.</div>`;
}
function magnitudeSweep(e, c) {
  const pids = e.parties.map(p => p.id), agg = X.aggregate(viewOf(e), pids), Ms = []; for (let m = 1; m <= 40; m += (m < 10 ? 1 : 2)) Ms.push(m);
  const fs = [['dhondt', "D'Hondt", '#e05a6d'], ['sainte', 'Sainte-Laguë', '#2fa89a'], ['hare', 'Hare', '#4f86c6']];
  const thrT = c.formula === 'colombia' ? c.thrType : c.thrType;
  const series = fs.map(([k, nm, col]) => ({ name: nm, color: col, values: Ms.map(M => { const r = X.allocate({ votes: agg.votes, blank: agg.blank, M, formula: k, thrType: thrT, thrValue: c.thrValue, blankValid: c.blankValid }); return X.systemIndices(agg.votes, r.seats).gallagher; }) }));
  const nsr = X.systemIndices(agg.votes, X.allocate({ votes: agg.votes, blank: agg.blank, M: 40, formula: 'dhondt' }).seats);
  return lineChart({ labels: Ms.map(String), series, yFmt: v => fD(v, 0), yMin: 0 }) + `<div class="small muted">Eje X: magnitud M · Eje Y: índice de Gallagher. A mayor M, menor desproporcionalidad; con M=1 el sistema es mayoritario. NEP en votos de referencia: ${fD(nsr.nv, 2)}.</div>`;
}
function swingView(e, view) {
  return view.map(t => { const votes = {}; e.parties.forEach(p => { votes[p.id] = Math.max(0, Math.round((t.votes[p.id] || 0) * (1 + (ui.swing[p.id] || 0) / 100))); }); return Object.assign({}, t, { votes }); });
}
function scenarioTable(e, c, A) {
  const view = swingView(e, A.all), pids = A.pids, cfg = Object.assign({}, e.cfg, ui.conv || {});
  const agg = X.aggregate(view, pids), al = X.allocateElection(cfg, view, pids), ix = X.systemIndices(agg.votes, al.seats, agg.blank, !!cfg.idxBlank);
  const moved = Object.values(ui.swing).some(v => v);
  return `<div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>Votos escenario</th><th>% votos</th><th>Escaños base</th><th>Escaños escenario</th><th>Δ</th></tr></thead><tbody>
    ${e.parties.map((p, i) => { const d = al.seats[i] - A.alloc.seats[i]; return `<tr><td class="l">${partyDot(p)} <b>${esc(p.sigla)}</b></td><td>${fN(agg.votes[i])}</td><td>${fD((ix.pv[i] || 0) * 100)}</td><td>${A.alloc.seats[i]}</td><td><b>${al.seats[i]}</b></td><td class="${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${d ? fS(d, 0) : '·'}</td></tr>`; }).join('')}
    <tr><td class="l muted">Índices</td><td colspan="2" class="muted">NEP v ${fD(ix.nv)} · NEP e ${fD(ix.ns)}</td><td colspan="3" class="muted">Gallagher ${fD(A.idx.gallagher)} → ${fD(ix.gallagher)}</td></tr></tbody></table></div>
    ${moved ? '' : '<div class="small muted" style="margin-top:8px">Mueva los controles para simular, p. ej., “+10 % de votos para un partido en todo el país”.</div>'}`;
}
function scenario(e, c, A) {
  return `<div class="grid g2"><div>${e.parties.map(p => `<div class="slider"><span><i class="dot" style="background:${p.color}"></i> ${esc(p.sigla)}</span><input type="range" min="-50" max="50" step="1" value="${ui.swing[p.id] || 0}" data-swing="${p.id}"><b data-swv="${p.id}">${fS(ui.swing[p.id] || 0, 0)}%</b></div>`).join('')}</div>
    <div id="scTable">${scenarioTable(e, c, A)}</div></div>`;
}

/* ---------------------------- LIJPHART ---------------------------- */
function renderLij() {
  const e = activeE(), A = analyze(e), { idx, alloc, agg } = A;
  const prop = alloc.totalM > 0;
  const rows = e.parties.map((p, i) => ({ p, i, v: agg.votes[i], pv: (idx.pv[i] || 0) * 100, s: alloc.seats[i], ps: (idx.ps[i] || 0) * 100 })).sort((a, b) => b.v - a.v);
  const sSorted = rows.slice().sort((a, b) => b.s - a.s || b.v - a.v);
  let k = 0, acc = 0, names = []; for (const r of sSorted) { acc += r.s; k++; names.push(r.p.sigla); if (acc > alloc.totalM / 2) break; }
  const nsR = idx.ns, partySys = nsR <= 1.5 ? 'partido dominante' : nsR <= 2.5 ? 'bipartidista' : nsR <= 3.5 ? 'multipartidista moderado' : nsR <= 5 ? 'multipartidista amplio' : 'multipartidista fragmentado';
  const nvSys = idx.nv <= 2.5 ? 'baja' : idx.nv <= 3.5 ? 'moderada' : idx.nv <= 5 ? 'alta' : 'muy alta';
  const Mavg = e.cfg.mode === 'distritos' ? (alloc.districts.length ? alloc.totalM / alloc.districts.length : 0) : alloc.totalM;
  const ref = X.seatProductNs(Mavg, alloc.totalM);
  const g = idx.gallagher, tipo = !prop ? '—' : g >= 8 && nsR < 3 ? 'Perfil <b>mayoritario</b>: alta desproporción y pocos partidos parlamentarios.' : g < 5 && nsR >= 3 ? 'Perfil <b>consensual / proporcional</b>: baja desproporción y pluralidad de partidos.' : 'Perfil <b>mixto</b>: combina rasgos mayoritarios y proporcionales.';
  const terr = A.view.map(t => { const tot = sum(A.pids.map(p => t.votes[p] || 0)); const sh = A.pids.map(p => tot > 0 ? (t.votes[p] || 0) / tot : 0); const o = sh.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s); if (!o.length) return { t, tot: 0 }; return { t, nep: X.nepOf(sh), win: e.parties[o[0].i], ws: o[0].s * 100, mg: (o[0].s - (o[1] ? o[1].s : 0)) * 100, part: t.censo > 0 ? t.votantes / t.censo * 100 : null, tot }; }).filter(r => r.tot > 0).sort((a, b) => b.nep - a.nep);
  const mxNep = Math.max(1, ...terr.map(x => x.nep));

  return `<div class="kpis mb">${kpi('NEP en votos (Nv)', fD(idx.nv), 'Fragmentación electoral: ' + nvSys, 'hl')}${kpi('NEP en escaños (Ns)', prop ? fD(idx.ns) : '—', 'Parlamentaria: ' + partySys, 'hl')}
    ${kpi('Gallagher (LSq)', prop ? fD(g) : '—', prop ? gallagherTxt(g) : '', 'hl')}${kpi('Loosemore–Hanby', prop ? fD(idx.loosemore) : '—', 'Desviación total ½Σ|V−E|')}
    ${kpi('Rae (fraccionalización)', fD(idx.rae, 3), '1 − Σp²')}${kpi('HHI (concentración)', fN(idx.hhi), 'Σp² × 10.000 · &gt;2.500 = concentrado')}${kpi('NP de Molinar', fD(idx.molinar, 2), 'Corrige por el partido dominante')}${kpi('Concentración C₂', fP((idx.c2) * 100, 1), 'Dos primeras fuerzas (votos)')}${kpi('Mayoría de escaños', prop ? k + (k === 1 ? ' partido' : ' partidos') : '—', prop ? esc(names.join(' + ')) : '')}</div>
  <div class="grid g2 mb"><div class="card"><h3>Lectura analítica automática</h3><div class="sub">Basada en Lijphart (modelos de democracia), Laakso–Taagepera y Gallagher</div>
    <ul style="margin:0;padding-left:18px;line-height:1.6">
    <li>El sistema de partidos electoral tiene fragmentación <b>${nvSys}</b> (NEP en votos = ${fD(idx.nv)}).</li>
    ${prop ? `<li>En el parlamento hay un sistema <b>${partySys}</b> (NEP en escaños = ${fD(idx.ns)}); el reparto reduce la fragmentación en ${fD(idx.nv - idx.ns)} puntos de NEP respecto a los votos.</li>
    <li>La desproporcionalidad de Gallagher es <b>${fD(g)}</b> (${gallagherTxt(g).toLowerCase()}).</li>
    <li>Gobernabilidad: ${sSorted[0].s > alloc.totalM / 2 ? `<b>${esc(sSorted[0].p.nombre)}</b> tiene mayoría absoluta por sí solo (${sSorted[0].s} de ${alloc.totalM}).` : `ningún partido tiene mayoría propia; se necesitan al menos <b>${k}</b> (${esc(names.join(', '))}) para superar la mitad de los escaños.`}</li>
    <li>${tipo}</li>` : '<li>Esta elección no reparte escaños proporcionalmente (use el tipo “Corporación” para ver estos indicadores).</li>'}
    </ul>${ref && prop ? `<hr><div class="small muted"><b>Referencia teórica (producto de escaños):</b> con M medio = ${fD(Mavg, 1)} y asamblea de ${alloc.totalM} escaños, el NEP parlamentario esperado es ≈ <b>${fD(ref)}</b> (Taagepera & Shugart); observado: ${fD(idx.ns)}.</div>` : ''}</div>
    <div class="card"><h3>Votos frente a escaños</h3><div class="sub">Ventaja o desventaja de cada partido por el sistema</div>
    ${barsPair(rows.map(r => ({ label: r.p.sigla, color: r.p.color, a: r.pv, b: r.ps, aTxt: fD(r.pv) + '%', bTxt: fD(r.ps) + '%' })), { legend: true })}</div></div>
  <div class="card mb"><h3>Rendimiento del sistema por partido</h3><div class="sub">Ratio escaños/votos &gt; 1 indica sobrerrepresentación</div><div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>Votos</th><th>% votos</th><th>Escaños</th><th>% escaños</th><th>E − V (pp)</th><th>Ratio E/V</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td class="l">${partyDot(r.p)} <b>${esc(r.p.sigla)}</b> <span class="muted small">${esc(r.p.nombre)}</span></td><td>${fN(r.v)}</td><td>${fD(r.pv)}</td><td>${r.s}</td><td>${fD(r.ps)}</td><td class="${r.ps - r.pv >= 0 ? 'pos' : 'neg'}">${fS(r.ps - r.pv)}</td><td>${r.pv > 0 ? fD(r.ps / r.pv, 2) : '—'}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3>Fragmentación por territorio</h3><div class="sub">NEP en votos de cada territorio (de mayor a menor), primera fuerza y margen de victoria${ui.nivel ? ' · nivel: ' + esc(ui.nivel) : ''}</div><div class="tscroll tall"><table><thead><tr><th class="l">Territorio</th><th>NEP</th><th class="l"></th><th class="l">Primera fuerza</th><th>% 1.ª</th><th>Margen 1.º–2.º (pp)</th><th>Participación</th></tr></thead><tbody>
    ${terr.slice(0, 300).map(r => `<tr><td class="l">${esc(r.t.nombre)}</td><td><b>${fD(r.nep)}</b></td><td class="l" style="width:110px"><div style="height:7px;background:var(--panel2);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:${clamp(r.nep / mxNep * 100, 2, 100)}%;background:var(--accent)"></i></div></td><td class="l">${partyDot(r.win)} ${esc(r.win.sigla)}</td><td>${fD(r.ws, 1)}</td><td>${fD(r.mg, 1)}</td><td>${fP(r.part, 1)}</td></tr>`).join('')}</tbody></table></div>${terr.length > 300 ? `<div class="small muted mt">Se muestran los 300 primeros de ${fN(terr.length)}. Use el selector <b>Nivel</b> para agrupar.</div>` : ''}</div>`;
}
