/* =====================================================================
   PESTAÑAS 3: HISTORIOGRAFÍA (Rokkan), GEOGRAFÍA, AUDITORÍA, METODOLOGÍA
   ===================================================================== */
const elLabel = (e, all) => { const y = (e.date || '').slice(0, 4); const dup = all.filter(x => (x.date || '').slice(0, 4) === y).length > 1; return dup ? (e.date || e.name) : (y || e.name); };

function catProfiles(e, dim) {
  const view = X.leafRows(viewOf(e, false)), out = {};
  view.forEach(t => {
    const cat = (t[dim] || '').toString().trim(); if (!cat) return;
    const o = out[cat] || (out[cat] = { votes: {}, tot: 0, n: 0 }); o.n++;
    e.parties.forEach(p => { const v = t.votes[p.id] || 0; o.votes[sigKey(p)] = (o.votes[sigKey(p)] || 0) + v; o.tot += v; });
  });
  Object.values(out).forEach(o => { o.shares = {}; Object.keys(o.votes).forEach(k => { o.shares[k] = o.tot > 0 ? o.votes[k] / o.tot : 0; }); });
  return out;
}
function clivajeGap(e, dim) {
  const cp = catProfiles(e, dim), cats = Object.keys(cp).filter(c => cp[c].tot > 0); if (cats.length < 2) return null;
  let mx = 0, pair = ''; for (let i = 0; i < cats.length; i++) for (let j = i + 1; j < cats.length; j++) { const d = X.pedersen(cp[cats[i]].shares, cp[cats[j]].shares); if (d > mx) { mx = d; pair = cats[i] + ' vs ' + cats[j]; } }
  return { gap: mx, pair };
}

function renderHist() {
  const tipos = [...new Set(S.elections.map(e => e.tipo))];
  if (!ui.histTipo || !tipos.includes(ui.histTipo)) ui.histTipo = activeE().tipo;
  const els = electionsSorted(ui.histTipo), labels = els.map(e => elLabel(e, els));
  const head = `<div class="card mb"><div class="hd"><div><h3>Serie histórica comparada</h3><div class="sub">Rokkan: seguimiento longitudinal de alineamientos y fracturas. Los partidos se enlazan entre elecciones por su <b>sigla</b>; solo se comparan elecciones del mismo tipo.</div></div>
    <div class="row noprint"><label class="small">Tipo de elección</label><select data-hist="tipo">${tipos.map(t => opt(t, t + ' (' + S.elections.filter(e => e.tipo === t).length + ')', ui.histTipo)).join('')}</select></div></div>
    <div class="pill-row">${els.map(e => `<span class="chip ${e.id === S.activeId ? 'acc' : ''}">${esc(e.name)} · ${esc(e.date)}</span>`).join('')}</div></div>`;
  if (els.length < 2) return head + `<div class="note warn"><b>Se necesitan al menos dos elecciones del mismo tipo</b> para medir volatilidad y evolución. Cree otra elección en <b>Datos → Elección y reglas → Nueva elección</b> e importe sus resultados (o duplique una existente). Mientras tanto, puede ver los clivajes de la elección activa abajo.</div>` + clivajeSection(els, labels);
  const An = els.map(e => analyze(e, false)), leaves = els.map(e => X.leafRows(viewOf(e, false))), views = els.map(e => displayRows(viewOf(e, false)));
  const sh = els.map((e, i) => sharesBySigla(e, leaves[i])), bl = els.map((e, i) => sharesByBloque(e, leaves[i]));

  const vol = []; for (let i = 1; i < els.length; i++) {
    const tot = X.pedersen(sh[i - 1], sh[i]), inter = X.pedersen(bl[i - 1], bl[i]);
    const onlyOne = Object.keys(Object.assign({}, sh[i - 1], sh[i])).filter(k => !((sh[i - 1][k] || 0) > 0 && (sh[i][k] || 0) > 0));
    const ee = onlyOne.reduce((s, k) => s + Math.abs((sh[i - 1][k] || 0) - (sh[i][k] || 0)), 0) * 50;
    vol.push({ from: labels[i - 1], to: labels[i], tot, inter, intra: Math.max(0, tot - inter), ee, nNew: onlyOne.filter(k => !(sh[i - 1][k] > 0)).length, nGone: onlyOne.filter(k => !(sh[i][k] > 0)).length });
  }
  const sigs = [...new Set(els.flatMap((e, i) => Object.keys(sh[i]).filter(k => sh[i][k] > 0)))];
  const colorOf = k => { for (let i = els.length - 1; i >= 0; i--) { const p = els[i].parties.find(x => sigKey(x) === k); if (p) return p.color; } return '#888'; };
  const lastSh = sh[sh.length - 1], sigsSorted = sigs.sort((a, b) => (lastSh[b] || 0) - (lastSh[a] || 0));
  const blSeries = BLOQUES.map((b, bi) => ({ name: b, color: ['#e05a6d', '#2fa89a', '#4f86c6', '#8d99ae'][bi], values: bl.map(x => (x[b] || 0) * 100) }));

  if (!els.find(e => e.id === ui.histA)) ui.histA = els[els.length - 2].id; if (!els.find(e => e.id === ui.histB)) ui.histB = els[els.length - 1].id;
  const ia = els.findIndex(e => e.id === ui.histA), ib = els.findIndex(e => e.id === ui.histB);
  const cmp = compareTwo(els[ia], els[ib], views[ia], views[ib], sh[ia], sh[ib]);

  return head + `<div class="grid g2 mb"><div class="card"><h3>Fragmentación y desproporcionalidad en el tiempo</h3><div class="sub">NEP en votos, NEP en escaños y Gallagher por elección</div>${lineChart({ labels, series: [{ name: 'NEP votos', color: '#4f86c6', values: An.map(a => a.idx.nv) }, { name: 'NEP escaños', color: '#2fa89a', values: An.map(a => a.alloc.totalM ? a.idx.ns : null) }, { name: 'Gallagher', color: '#e05a6d', values: An.map(a => a.alloc.totalM ? a.idx.gallagher : null), dash: true }], yFmt: v => fD(v, 1), yMin: 0 })}</div>
    <div class="card"><h3>Participación y abstención</h3><div class="sub">% del censo electoral</div>${lineChart({ labels, series: [{ name: 'Participación', color: '#2fa89a', values: An.map(a => a.turnout) }, { name: 'Abstención', color: '#f0a04b', values: An.map(a => a.abst) }], yFmt: v => fD(v, 0) + '%', yMin: 0, yMax: 100 })}</div></div>
  <div class="grid g2 mb"><div class="card"><h3>Volatilidad electoral de Pedersen</h3><div class="sub">V = ½ Σ |pᵢ,t − pᵢ,t+1| · puntos porcentuales transferidos entre elecciones consecutivas</div>
    ${lineChart({ labels: vol.map(v => v.to), series: [{ name: 'Volatilidad total', color: '#e05a6d', values: vol.map(v => v.tot) }, { name: 'Entre bloques', color: '#4f86c6', values: vol.map(v => v.inter) }, { name: 'Entrada/salida de partidos', color: '#8b6bc4', values: vol.map(v => v.ee), dash: true }], yFmt: v => fD(v, 0), yMin: 0 })}</div>
    <div class="card"><h3>Detalle de volatilidad</h3><div class="sub">Descomposición tipo Bartolini–Mair simplificada</div><div class="tscroll"><table><thead><tr><th class="l">Periodo</th><th>Total</th><th>Entre bloques</th><th>Intra-bloque</th><th>Entrada/salida</th><th>Nuevos</th><th>Salen</th></tr></thead><tbody>
    ${vol.map(v => `<tr><td class="l">${esc(v.from)} → ${esc(v.to)}</td><td><b>${fD(v.tot)}</b></td><td>${fD(v.inter)}</td><td>${fD(v.intra)}</td><td>${fD(v.ee)}</td><td>${v.nNew}</td><td>${v.nGone}</td></tr>`).join('')}</tbody></table></div>
    <div class="small muted" style="margin-top:8px">Referencia habitual: &lt;10 pp = sistema estable (“congelado” en la lectura de Lipset–Rokkan); 10–20 pp = moderada; &gt;20 pp = alta inestabilidad.</div></div></div>
  <div class="grid g2 mb"><div class="card"><h3>Evolución del voto por partido</h3><div class="sub">% de los votos a partidos · el color sigue al partido en su última elección</div>${lineChart({ labels, series: sigsSorted.slice(0, 10).map(k => ({ name: k, color: colorOf(k), values: sh.map(x => (x[k] > 0 ? x[k] * 100 : null)) })), yFmt: v => fD(v, 0) + '%', yMin: 0 })}</div>
    <div class="card"><h3>Evolución por bloque ideológico</h3><div class="sub">Suma del voto de los partidos según su bloque declarado</div>${lineChart({ labels, series: blSeries, yFmt: v => fD(v, 0) + '%', yMin: 0 })}</div></div>
  <div class="card mb"><div class="hd"><div><h3>Comparación entre dos elecciones</h3><div class="sub">Transferencia neta de sufragios, volatilidad territorial y estabilidad geográfica de cada partido</div></div>
    <div class="row noprint"><select data-hist="A">${els.map(e => opt(e.id, e.name, ui.histA)).join('')}</select><span>→</span><select data-hist="B">${els.map(e => opt(e.id, e.name, ui.histB)).join('')}</select></div></div>${cmp}</div>` + clivajeSection(els, labels);
}

function compareTwo(eA, eB, vA, vB, shA, shB) {
  if (eA.id === eB.id) return '<div class="note warn">Elija dos elecciones distintas.</div>';
  const keys = [...new Set([...Object.keys(shA), ...Object.keys(shB)])].filter(k => (shA[k] || 0) > 0 || (shB[k] || 0) > 0);
  const colorOf = k => { const p = eB.parties.find(x => sigKey(x) === k) || eA.parties.find(x => sigKey(x) === k); return p ? p.color : '#888'; };
  const net = keys.map(k => ({ label: k, color: colorOf(k), v: ((shB[k] || 0) - (shA[k] || 0)) * 100 })).sort((a, b) => b.v - a.v);
  const V = X.pedersen(shA, shB);
  const mapB = {}; vB.forEach(t => { mapB[terrKey(t)] = t; });
  const terr = []; vA.forEach(ta => { const tb = mapB[terrKey(ta)]; if (!tb) return; const sa = terrShares(eA, ta), sb = terrShares(eB, tb); const tA = sum(Object.values(sa)), tB = sum(Object.values(sb)); if (!tA || !tB) return; const wa = Object.keys(sa).sort((x, y) => sa[y] - sa[x])[0], wb = Object.keys(sb).sort((x, y) => sb[y] - sb[x])[0]; terr.push({ name: ta.nombre, vol: X.pedersen(sa, sb), wa, wb, sa, sb }); });
  terr.sort((a, b) => b.vol - a.vol);
  const corr = keys.map(k => { const xs = terr.map(t => t.sa[k] || 0), ys = terr.map(t => t.sb[k] || 0); return { k, r: (shA[k] > 0 && shB[k] > 0) ? X.pearson(xs, ys) : null }; });
  const rs = corr.filter(c => c.r != null), mean = rs.length ? sum(rs.map(c => c.r)) / rs.length : null, changed = terr.filter(t => t.wa !== t.wb).length;
  const mxVol = Math.max(...terr.map(x => x.vol), 1);
  return `<div class="kpis mb">${kpi('Volatilidad de Pedersen', fD(V) + ' pp', 'Entre ' + esc(eA.name) + ' y ' + esc(eB.name), 'hl')}${kpi('Territorios comparables', terr.length, 'Emparejados por código o nombre')}${kpi('Cambiaron de primera fuerza', changed, terr.length ? fP(changed / terr.length * 100, 0) + ' de los territorios' : '')}${kpi('Estabilidad geográfica media', mean == null ? '—' : fD(mean, 2), 'Correlación r territorial por partido')}</div>
  <div class="grid g2"><div><h4 style="margin-bottom:6px">Ganancias y pérdidas netas (pp de voto)</h4>${divBars(net)}</div>
  <div><h4 style="margin-bottom:6px">“Congelamiento” territorial por partido</h4><div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>% A</th><th>% B</th><th>r territorial</th><th class="l">Lectura</th></tr></thead><tbody>${corr.map(c => `<tr><td class="l"><i class="dot" style="background:${colorOf(c.k)}"></i> <b>${esc(c.k)}</b></td><td>${fD((shA[c.k] || 0) * 100, 1)}</td><td>${fD((shB[c.k] || 0) * 100, 1)}</td><td>${c.r == null ? '—' : fD(c.r, 2)}</td><td class="l small muted">${c.r == null ? 'Sin base comparable' : c.r >= 0.8 ? 'Base territorial muy estable' : c.r >= 0.5 ? 'Estable con reacomodos' : 'Geografía en reconfiguración'}</td></tr>`).join('')}</tbody></table></div></div></div>
  <h4 style="margin:14px 0 6px">Volatilidad territorial</h4><div class="tscroll tall" style="max-height:340px"><table><thead><tr><th class="l">Territorio</th><th>Volatilidad (pp)</th><th class="l"></th><th class="l">Ganador A</th><th class="l">Ganador B</th></tr></thead><tbody>
  ${terr.map(t => `<tr><td class="l">${esc(t.name)}</td><td><b>${fD(t.vol, 1)}</b></td><td class="l" style="width:120px"><div style="height:7px;background:var(--panel2);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:${clamp(t.vol / mxVol * 100, 2, 100)}%;background:#e05a6d"></i></div></td><td class="l">${esc(t.wa)}</td><td class="l">${t.wa !== t.wb ? '<b style="color:var(--danger)">' + esc(t.wb) + ' ↺</b>' : esc(t.wb)}</td></tr>`).join('')}</tbody></table></div>`;
}

function clivajeSection(els, labels) {
  if (!CLIVAJES[ui.clivaje]) ui.clivaje = 'cp';
  const all = S.elections.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')); if (!all.find(e => e.id === ui.clivElec)) ui.clivElec = S.activeId;
  const e = all.find(x => x.id === ui.clivElec), dim = ui.clivaje, cp = catProfiles(e, dim), cats = Object.keys(cp).sort();
  const series = els.map(x => clivajeGap(x, dim)), hasSeries = series.filter(s => s).length >= 2;
  const sigs = [...new Set(e.parties.map(sigKey))].sort((a, b) => Math.max(...cats.map(c => cp[c].shares[b] || 0)) - Math.max(...cats.map(c => cp[c].shares[a] || 0)));
  const colorOf = k => (e.parties.find(p => sigKey(p) === k) || {}).color || '#888';
  const cur = clivajeGap(e, dim);
  return `<div class="card"><div class="hd"><div><h3>Clivajes sociopolíticos (Lipset–Rokkan)</h3><div class="sub">Voto por categoría territorial. Las categorías provienen de las columnas Centro/Periferia, Urbano/Rural y Región de la tabla de datos.</div></div>
    <div class="row noprint"><div class="pill-row">${Object.keys(CLIVAJES).map(k => `<button class="pill ${k === dim ? 'on' : ''}" data-clv="${k}">${CLIVAJES[k]}</button>`).join('')}</div><select data-hist="clivElec">${all.map(x => opt(x.id, x.name, ui.clivElec)).join('')}</select></div></div>
    ${cats.length < 2 ? `<div class="note warn">Esta elección no tiene al menos dos categorías en <b>${CLIVAJES[dim]}</b>. Complete esa columna en <b>Datos → Territorios y resultados</b> (p. ej. “Centro” / “Periferia”).</div>` : `
    <div class="grid g2"><div><div class="tscroll"><table><thead><tr><th class="l">Partido</th>${cats.map(c => `<th>${esc(c)}<br><span class="muted" style="text-transform:none;font-weight:400">${cp[c].n} terr.</span></th>`).join('')}<th>Brecha máx. (pp)</th></tr></thead><tbody>
    ${sigs.map(k => { const vals = cats.map(c => (cp[c].shares[k] || 0) * 100), mx = Math.max(...vals), mn = Math.min(...vals); return `<tr><td class="l"><i class="dot" style="background:${colorOf(k)}"></i> <b>${esc(k)}</b></td>${vals.map(v => `<td style="${shadeStyle(colorOf(k), v / 60)}">${fD(v, 1)}%</td>`).join('')}<td><b>${fD(mx - mn, 1)}</b></td></tr>`; }).join('')}</tbody></table></div>
    <div class="small muted" style="margin-top:8px">${cur ? `Distancia electoral máxima entre categorías (índice tipo Pedersen): <b>${fD(cur.gap, 1)} pp</b> (${esc(cur.pair)}).` : ''}</div></div>
    <div><h4 style="margin-bottom:6px">Intensidad del clivaje en el tiempo</h4>${hasSeries ? lineChart({ labels, series: [{ name: 'Distancia máx. entre categorías (pp)', color: '#8b6bc4', values: series.map(s => (s ? s.gap : null)) }], yFmt: v => fD(v, 0), yMin: 0, legend: true }) : '<div class="muted small">Se necesitan 2 o más elecciones con la columna de clivaje completa para ver la evolución.</div>'}
    <div class="small muted" style="margin-top:6px">Si la distancia sube, el clivaje se profundiza (polarización territorial); si baja, se desdibuja o “descongela”.</div></div></div>`}</div>`;
}

/* ---------------------------- GEOGRAFÍA ---------------------------- */
const GEO_MODES = [['party', 'Voto por partido'], ['winner', 'Primera fuerza'], ['turnout', 'Participación'], ['abst', 'Abstención'], ['nep', 'NEP territorial'], ['margin', 'Margen de victoria'], ['vol', 'Volatilidad vs. elección previa']];
function renderGeo() {
  const all = S.elections.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')); if (!all.find(e => e.id === ui.geoElec)) ui.geoElec = S.activeId;
  const e = all.find(x => x.id === ui.geoElec), view0 = displayRows(viewOf(e, false)), mode = ui.geoMode, capped = view0.length > 600, view = capped ? view0.slice().sort((a, b) => b.votantes - a.votantes).slice(0, 600) : view0;
  const sigs = e.parties.map(sigKey); if (!sigs.includes(ui.geoParty)) ui.geoParty = sigs[0] || '';
  const place = placeTiles(view), prevE = electionsSorted(e.tipo).filter(x => (x.date || '') < (e.date || '')).pop();
  const prevMap = {}; if (prevE) displayRows(viewOf(prevE, false)).forEach(t => { prevMap[terrKey(t)] = t; });
  const pColor = (e.parties.find(p => sigKey(p) === ui.geoParty) || { color: '#2fa89a' }).color;
  const mapOn = ui.geoView !== 'tiles', base = mapOn && view0.length <= 5000 ? view0 : view;
  const info = base.map(t => {
    const tot = sum(e.parties.map(p => t.votes[p.id] || 0)), sh = e.parties.map(p => (tot > 0 ? (t.votes[p.id] || 0) / tot : 0)), ord = sh.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s);
    let val = null, color = '#2fa89a';
    if (tot > 0) {
      if (mode === 'party') { const i = sigs.indexOf(ui.geoParty); val = sh[i] * 100; color = pColor; }
      else if (mode === 'winner') { val = ord[0].s * 100; color = e.parties[ord[0].i].color; }
      else if (mode === 'turnout') val = t.censo > 0 ? t.votantes / t.censo * 100 : null;
      else if (mode === 'abst') val = t.censo > 0 ? 100 - t.votantes / t.censo * 100 : null;
      else if (mode === 'nep') val = X.nepOf(sh);
      else if (mode === 'margin') val = (ord[0].s - (ord[1] ? ord[1].s : 0)) * 100;
      else if (mode === 'vol') { const tp = prevMap[terrKey(t)]; if (tp) val = X.pedersen(terrShares(prevE, tp), terrShares(e, t)); color = '#e05a6d'; }
    }
    return { t, val, color, win: tot > 0 ? e.parties[ord[0].i] : null, key: t.id };
  });
  const vals = info.map(i => i.val).filter(v => v != null), mn = Math.min(...vals), mx = Math.max(...vals);
  const fmtV = v => (mode === 'nep' ? fD(v, 2) : fD(v, 1) + (mode === 'vol' || mode === 'margin' ? ' pp' : '%'));
  const scale = i => (i.val == null ? null : mx > mn ? (i.val - mn) / (mx - mn) : 0.5);
  const fillOf = i => { const s = scale(i); return s == null ? null : shadeFill(i.color, mode === 'winner' ? 0.35 + 0.65 * clamp((i.val - 20) / 60, 0, 1) : 0.08 + 0.92 * s); };
  const mapa = mapOn ? mapaBuild(info, fillOf, i => (i.val != null ? fmtV(i.val) : '—') + (mode === 'winner' && i.win ? ' · ' + i.win.sigla : '')) : null, hasMap = !!(mapa && mapa.kind);
  const tileStyle = i => { const s = scale(i); return s == null ? 'background:var(--panel2);color:var(--muted)' : mode === 'winner' ? shadeStyle(i.color, 0.35 + 0.65 * clamp((i.val - 20) / 60, 0, 1)) : shadeStyle(i.color, 0.08 + 0.92 * s); };
  const infoBy = new Map(info.map(i => [i.key, i])); const grid = place.cells.map(c => { const i = infoBy.get(c.t.id); return `<div class="tile" style="grid-column:${c.x + 1};grid-row:${c.y + 1};${tileStyle(i)}" title="${esc(i.t.nombre)}${i.val != null ? ' · ' + esc(fmtV(i.val)) : ''}${mode === 'winner' && i.win ? ' · ' + esc(i.win.sigla) : ''}">${esc(c.abbr)}<small>${i.val == null ? '—' : mode === 'winner' ? esc(i.win ? i.win.sigla : '—') : fD(i.val, mode === 'nep' ? 1 : 0)}</small></div>`; }).join('');
  const ranked = info.filter(i => i.val != null).sort((a, b) => b.val - a.val).slice(0, 500);
  const leaves = X.leafRows(viewOf(e, false));
  const pns = e.parties.map(p => { const xs = leaves.map(t => { const tot = sum(e.parties.map(q => t.votes[q.id] || 0)); return tot > 0 ? (t.votes[p.id] || 0) / tot : null; }).filter(v => v != null); const g = X.gini(xs); return { p, pns: g == null ? null : 1 - g, mean: xs.length ? sum(xs) / xs.length * 100 : 0 }; }).sort((a, b) => (b.pns || 0) - (a.pns || 0));
  const firstColor = info.find(i => i.val != null);
  const legend = mode === 'winner' ? `<div class="legend">${e.parties.map(p => `<span>${partyDot(p)}${esc(p.sigla)}</span>`).join('')}</div>` : `<div style="margin-top:12px"><div class="heat" style="background:linear-gradient(90deg,var(--heat0),${firstColor ? firstColor.color : '#2fa89a'})"></div><div class="row" style="justify-content:space-between;font-size:12px;color:var(--muted)"><span>${vals.length ? fmtV(mn) : ''}</span><span>${vals.length ? fmtV(mx) : ''}</span></div></div>`;
  return `<div class="card mb"><div class="hd"><div><h3>Geografía electoral</h3><div class="sub">${hasMap ? 'Mapa oficial de Colombia: pase el cursor sobre un territorio para ver su valor. Mayor intensidad de color = valor más alto.' : 'Cartograma de teselas (cada cuadro = un territorio, tamaño uniforme para no sobrerrepresentar territorios extensos). ' + (place.mapped ? '' : 'Los territorios no coinciden con departamentos de Colombia: se muestra una cuadrícula ordenada alfabéticamente.')}${ui.nivel ? ' Nivel: ' + esc(ui.nivel) + '.' : ''}</div></div>
    <div class="row noprint"><select data-geo="elec">${all.map(x => opt(x.id, x.name, ui.geoElec)).join('')}</select>${mode === 'party' ? `<select data-geo="party">${e.parties.map(p => opt(sigKey(p), p.sigla + ' · ' + p.nombre, ui.geoParty)).join('')}</select>` : ''}</div></div>
    <div class="tabs noprint" style="margin-bottom:14px"><button class="${mapOn ? 'on' : ''}" data-geov="mapa">Mapa de Colombia</button><button class="${mapOn ? '' : 'on'}" data-geov="tiles">Cartograma</button></div>
    <div class="pill-row mb noprint">${GEO_MODES.map(m => `<button class="pill ${m[0] === mode ? 'on' : ''}" data-geom="${m[0]}">${m[1]}</button>`).join('')}</div>
    ${capped && !hasMap ? `<div class="note warn mb">Hay ${fN(view0.length)} territorios: se muestran los 600 con más votantes. Use el selector <b>Nivel</b> (arriba) para ver el mapa agregado por departamento.</div>` : ''}
    ${mapOn && !hasMap ? '<div class="note warn mb">Los códigos de sus territorios no coinciden con códigos DANE (departamento de 2 dígitos o municipio de 5), así que se muestra el cartograma. Para ver el mapa, use la columna <b>codigo</b> con el código DANE.</div>' : ''}${mode === 'vol' && !prevE ? '<div class="note warn mb">No hay una elección anterior del mismo tipo para comparar.</div>' : ''}
    <div class="grid g21"><div>${hasMap ? mapa.html : ''}<div class="tilemap${hasMap ? ' hide' : ''}" style="grid-template-columns:repeat(${place.cols},minmax(0,1fr));max-width:760px">${grid}</div>${hasMap ? `<div class="small muted mt">Límites oficiales DANE (MGN 2025), simplificados. ${fN(mapa.matched)} de ${fN(mapa.total)} ${mapa.kind === 'm' ? 'municipios' : 'departamentos'} con datos.${info.length > mapa.matched ? ' Las filas restantes no coinciden con un código DANE.' : ''}</div>` : ''}${place.rest.length && !hasMap ? `<div class="small muted mt">Sin ubicación en el cartograma: ${place.rest.slice(0, 40).map(t => esc(t.nombre)).join(', ')}${place.rest.length > 40 ? '…' : ''}</div>` : ''}${legend}</div>
    <div><h4 style="margin-bottom:6px">Ranking</h4><div class="tscroll" style="max-height:420px"><table><thead><tr><th class="l">Territorio</th><th>${esc((GEO_MODES.find(m => m[0] === mode) || [])[1] || '')}</th></tr></thead><tbody>${ranked.map(i => `<tr><td class="l wrap">${mode === 'winner' && i.win ? partyDot(i.win) + ' ' : ''}${esc(i.t.nombre)}</td><td><b>${mode === 'winner' ? esc(i.win.sigla) + ' ' : ''}${fmtV(i.val)}</b></td></tr>`).join('')}</tbody></table></div></div></div></div>
  <div class="card"><h3>Nacionalización partidaria</h3><div class="sub">PNS (Jones & Mainwaring 2003) = 1 − Gini de la distribución territorial del voto. 1 = apoyo homogéneo en todo el país; cercano a 0 = voto concentrado en pocas regiones.</div>
    <div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>Voto medio por territorio</th><th>PNS</th><th class="l"></th><th class="l">Lectura</th></tr></thead><tbody>${pns.map(r => `<tr><td class="l">${partyDot(r.p)} <b>${esc(r.p.sigla)}</b></td><td>${fD(r.mean, 1)}%</td><td><b>${r.pns == null ? '—' : fD(r.pns, 3)}</b></td><td class="l" style="width:130px"><div style="height:7px;background:var(--panel2);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:${(r.pns || 0) * 100}%;background:${r.p.color}"></i></div></td><td class="l small muted">${r.pns == null ? '—' : r.pns >= 0.8 ? 'Nacionalizado' : r.pns >= 0.6 ? 'Parcialmente regionalizado' : 'Regional / concentrado'}</td></tr>`).join('')}</tbody></table></div></div>`;
}

/* ---------------------------- AUDITORÍA ---------------------------- */
function auditRun(e) {
  const issues = [], add = (sev, msg) => issues.push({ sev, msg });
  const T = e.territories;
  if (!e.parties.length) add('error', 'La elección no tiene partidos ni candidaturas.');
  if (!T.length) { add('warn', 'La elección no tiene territorios cargados.'); return finish(); }
  const h = X.hierarchy(T.map(t => ({ codigo: t.codigo, padre: t.padre, nivel: t.nivel, t })));
  const isParent = t => { const c = String(t.codigo == null ? '' : t.codigo).trim().replace(/^0+/, '').toUpperCase(); return !!(c && h.kids[c] && h.kids[c].length); };
  const codes = {}; T.forEach(t => { const c = String(t.codigo || '').trim(); if (c) codes[c] = (codes[c] || 0) + 1; });
  Object.keys(codes).filter(c => codes[c] > 1).forEach(c => add('error', `Código de territorio duplicado: ${c} (${codes[c]} filas).`));
  const part = [];
  T.forEach(t => {
    const nm = t.nombre || t.codigo, s = sum(e.parties.map(p => +t.votes[p.id] || 0)) + (+t.blancos || 0) + (+t.nulos || 0) + (+t.nm || 0);
    if (isParent(t) && s === 0) return;      // fila de agregación sin votos propios
    const neg = [t.censo, t.votantes, t.blancos, t.nulos, t.nm].concat(e.parties.map(p => t.votes[p.id])).some(v => v < 0);
    if (neg) add('error', `${nm}: contiene valores negativos.`);
    if (t.votantes > 0 && s !== t.votantes) add('error', `${nm}: la suma de papeletas (${fN(s)}) no coincide con el total de votantes (${fN(t.votantes)}), diferencia ${fS(s - t.votantes, 0)}.`);
    if (t.censo > 0 && t.votantes > t.censo) add('error', `${nm}: votantes (${fN(t.votantes)}) superan el censo electoral (${fN(t.censo)}).`);
    if (t.mesasTot > 0 && t.mesasInf > t.mesasTot) add('warn', `${nm}: mesas informadas (${t.mesasInf}) superan las mesas totales (${t.mesasTot}).`);
    if (t.censo > 0 && t.votantes > 0) { const pr = t.votantes / t.censo * 100; part.push({ nm, pr }); if (pr >= 95) add('warn', `${nm}: participación de ${fD(pr, 1)} %, inusualmente alta.`); else if (pr < 15) add('warn', `${nm}: participación de ${fD(pr, 1)} %, inusualmente baja.`); }
    if (t.mesasInf > 0 && s === 0) add('warn', `${nm}: tiene mesas informadas pero ningún voto registrado.`);
  });
  if (e.cfg.mode === 'distritos' && e.tipo === TIPOS[0]) {
    const lvl = e.cfg.circNivel; T.filter(t => (!lvl || t.nivel === lvl) && !(+t.escanos > 0)).slice(0, 5).forEach(t => add('warn', `${t.nombre}: sin escaños (M) asignados en modo por distritos.`));
  }
  const leafT = T.filter(t => !isParent(t));
  if (part.length >= 8) { const z = X.robustZ(part.map(p => p.pr)); part.forEach((p, i) => { if (Math.abs(z[i]) > 3.5 && p.pr < 95 && p.pr >= 15) add('warn', `${p.nm}: participación (${fD(p.pr, 1)} %) atípica frente al resto (z robusto ${fD(z[i], 1)}).`); }); }
  if (leafT.length >= 8) e.parties.forEach(p => {
    const rows = leafT.map(t => { const tot = sum(e.parties.map(q => +t.votes[q.id] || 0)); return tot > 0 ? { t, sh: (+t.votes[p.id] || 0) / tot * 100 } : null; }).filter(Boolean), z = X.robustZ(rows.map(r => r.sh));
    rows.forEach((r, i) => { if (z[i] > 4 && r.sh >= 60) add('warn', `${r.t.nombre}: ${p.sigla} obtiene ${fD(r.sh, 1)} % de los votos, muy por encima de su patrón territorial (z robusto ${fD(z[i], 1)}).`); });
  });
  return finish();
  function finish() { issues.sort((a, b) => (a.sev === 'error' ? 0 : 1) - (b.sev === 'error' ? 0 : 1)); return { issues, counts: { error: issues.filter(i => i.sev === 'error').length, warn: issues.filter(i => i.sev === 'warn').length } }; }
}
function datasetCanon(e) {
  const ts = e.territories.map(t => [terrKey(t), t.nombre, t.nivel, t.padre, t.censo, t.votantes, t.blancos, t.nulos, t.nm, t.mesasTot, t.mesasInf, t.escanos, e.parties.map(p => [sigKey(p), +t.votes[p.id] || 0])]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return JSON.stringify({ n: e.name, d: e.date, t: e.tipo, cfg: e.cfg, p: e.parties.map(p => [sigKey(p), p.nombre, p.bloque]), ts });
}
function verifyChain(e) {
  let prev = 'GENESIS';
  for (let i = 0; i < e.actas.length; i++) { const a = e.actas[i], h = X.sha256(prev + '|' + JSON.stringify([a.ts, a.terrId, a.mesa, a.votes, a.blancos, a.nulos, a.nm])); if (a.prev !== prev || a.hash !== h) return { ok: false, at: i + 1 }; prev = a.hash; }
  return { ok: true, n: e.actas.length };
}
function renderAudit() {
  const e = activeE(), subs = [['quality', 'Calidad de datos'], ['forensic', 'Forense estadística'], ['chain', 'Integridad y trazabilidad']];
  return `<div class="tabs">${subs.map(s => `<button class="${ui.auditTab === s[0] ? 'on' : ''}" data-asub="${s[0]}">${s[1]}</button>`).join('')}</div>` + ({ quality: auditQuality, forensic: auditForensic, chain: auditChain }[ui.auditTab] || auditQuality)(e);
}
function auditQuality(e) {
  const au = auditRun(e);
  return `<div class="kpis mb">${kpi('Errores', au.counts.error, 'Inconsistencias aritméticas o lógicas', au.counts.error ? 'hl' : '')}${kpi('Advertencias', au.counts.warn, 'Valores atípicos o sospechosos')}${kpi('Territorios revisados', e.territories.length, '')}</div>
  <div class="card"><h3>Hallazgos</h3><div class="sub">Reglas: suma de papeletas = votantes · votantes ≤ censo · mesas informadas ≤ mesas totales · códigos únicos · valores no negativos · participación extrema · atípicos por z robusto (mediana/MAD).</div>
  ${au.issues.map(i => `<div class="alert ${i.sev}"><span class="tag">${i.sev === 'error' ? 'Error' : 'Aviso'}</span><span>${esc(i.msg)}</span></div>`).join('') || '<div class="chip ok" style="font-size:13px">Sin hallazgos: los datos son aritméticamente consistentes.</div>'}</div>`;
}
function auditForensic(e) {
  const cells = []; X.leafRows(viewOf(e, false)).forEach(t => e.parties.forEach(p => { const v = +t.votes[p.id] || 0; if (v > 0) cells.push(v); }));
  const b = X.benford(cells), ld = X.lastDigit(cells), big = cells.filter(v => v >= 100), r10 = big.length ? big.filter(v => v % 10 === 0).length / big.length * 100 : null, r100 = big.length ? big.filter(v => v % 100 === 0).length / big.length * 100 : null;
  const W = 640, H = 240, ml = 40, bw = (W - ml - 10) / 9, mxv = Math.max(...b.obs, ...b.exp, 0.01) * 1.1;
  const svg = b.n ? `<svg class="svgc" viewBox="0 0 ${W} ${H}">${[0, 1, 2, 3, 4].map(i => { const v = mxv * i / 4, y = 200 - 180 * (v / mxv); return `<line class="gl" x1="${ml}" x2="${W}" y1="${y}" y2="${y}"/><text x="${ml - 5}" y="${y + 4}" text-anchor="end">${(v * 100).toFixed(0)}%</text>`; }).join('')}
    ${b.obs.map((o, i) => `<rect x="${ml + i * bw + 6}" y="${200 - 180 * o / mxv}" width="${bw - 12}" height="${180 * o / mxv}" rx="3" fill="var(--accent)" opacity=".75"><title>Dígito ${i + 1}: observado ${fD(o * 100, 1)}% · esperado ${fD(b.exp[i] * 100, 1)}%</title></rect><text x="${ml + i * bw + bw / 2}" y="218" text-anchor="middle">${i + 1}</text>`).join('')}
    <polyline fill="none" stroke="#e05a6d" stroke-width="2.4" points="${b.exp.map((x, i) => `${ml + i * bw + bw / 2},${200 - 180 * x / mxv}`).join(' ')}"/>${b.exp.map((x, i) => `<circle cx="${ml + i * bw + bw / 2}" cy="${200 - 180 * x / mxv}" r="3.5" fill="#e05a6d"/>`).join('')}</svg>
    <div class="legend"><span><i class="dot" style="background:var(--accent)"></i>Observado</span><span><i class="dot" style="background:#e05a6d"></i>Esperado (Benford)</span></div>` : '<div class="muted">Sin datos.</div>';
  const perParty = e.parties.map(p => { const v = X.leafRows(viewOf(e, false)).map(t => +t.votes[p.id] || 0).filter(x => x > 0), bb = X.benford(v); return { p, n: bb.n, mad: bb.mad, verdict: bb.verdict }; });
  return `<div class="note warn mb"><b>Cómo leer esta pantalla.</b> Los análisis forenses son <b>indicadores de revisión, no pruebas de fraude</b>. La ley de Benford funciona mejor con muchos datos y magnitudes que abarcan varios órdenes (idealmente a nivel de mesa). Con pocos territorios o cifras acotadas, las desviaciones son frecuentes y legítimas. Úselos para decidir qué actas revisar, no para concluir.</div>
  <div class="grid g2 mb"><div class="card"><h3>Primer dígito (Benford)</h3><div class="sub">${fN(b.n)} cifras de votos por partido y territorio</div>${svg}</div>
  <div class="card"><h3>Resultados de las pruebas</h3><div class="sub">&nbsp;</div><div class="kpis" style="grid-template-columns:1fr 1fr">${kpi('MAD (Nigrini)', b.mad == null ? '—' : fD(b.mad, 4), b.verdict || '')}${kpi('χ² primer dígito', b.chi2 == null ? '—' : fD(b.chi2, 1), 'Crítico 5 %: ' + b.chi2Crit + ' · ' + (b.chi2 != null && b.chi2 > b.chi2Crit ? 'rechaza H₀' : 'no rechaza H₀'))}${kpi('χ² último dígito', ld.chi2 == null ? '—' : fD(ld.chi2, 1), 'Crítico 5 %: ' + ld.chi2Crit + ' · ' + (ld.chi2 != null && ld.chi2 > ld.chi2Crit ? 'rechaza uniformidad' : 'uniforme'))}${kpi('Cifras redondas', r10 == null ? '—' : fP(r10, 1), 'Múltiplos de 10 (esperado 10 %) · de 100: ' + fP(r100, 1) + ' (esp. 1 %)')}</div>
  <div class="small muted" style="margin-top:10px">Umbrales MAD de Nigrini: ≤0,006 conformidad cercana · ≤0,012 aceptable · ≤0,015 marginal · &gt;0,015 no conformidad. ${b.n < 100 ? '<b>Muestra pequeña (&lt;100): resultados poco concluyentes.</b>' : ''}</div></div></div>
  <div class="card"><h3>Benford por partido</h3><div class="tscroll"><table><thead><tr><th class="l">Partido</th><th>n</th><th>MAD</th><th class="l">Lectura</th></tr></thead><tbody>${perParty.map(r => `<tr><td class="l">${partyDot(r.p)} <b>${esc(r.p.sigla)}</b></td><td>${r.n}</td><td>${r.mad == null ? '—' : fD(r.mad, 4)}</td><td class="l small muted">${r.n < 30 ? 'Pocos datos' : esc(r.verdict)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function auditChain(e) {
  const hash = X.sha256(datasetCanon(e)), seals = e.seals || [], last = seals[seals.length - 1], ch = verifyChain(e), match = last && last.hash === hash;
  return `<div class="grid g2 mb"><div class="card"><h3>Huella digital del conjunto de datos</h3><div class="sub">SHA-256 de los resultados, partidos y reglas de esta elección. Cualquier cambio de una sola cifra produce una huella distinta.</div>
    <div class="formula" style="word-break:break-all;font-size:12px">${hash}</div>
    <div class="row mt"><button class="btn pri" data-act="seal">Sellar ahora</button><button class="btn" data-act="copyHash">Copiar huella</button></div>
    ${last ? `<div class="note mt ${match ? '' : 'warn'}">${match ? '<b>Coincide</b> con el último sello (' + new Date(last.ts).toLocaleString('es-CO') + '): los datos no han cambiado desde entonces.' : '<b>Los datos cambiaron</b> desde el último sello (' + new Date(last.ts).toLocaleString('es-CO') + ').'}</div>` : '<div class="note mt">Aún no hay sellos. Selle los datos al cerrar cada corte y publique la huella para que terceros puedan verificarla.</div>'}
    <div class="tscroll mt" style="max-height:200px"><table><thead><tr><th class="l">Fecha</th><th class="l">Huella</th></tr></thead><tbody>${seals.slice().reverse().map(s => `<tr><td class="l">${new Date(s.ts).toLocaleString('es-CO')}</td><td class="l mono small">${s.hash.slice(0, 24)}…</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h3>Cadena de actas</h3><div class="sub">Cada acta incluye el hash de la anterior (cadena tipo blockchain simple). Si alguien altera o elimina un acta, la cadena se rompe.</div>
    <div class="alert ${ch.ok ? '' : 'error'}" style="${ch.ok ? 'border-color:var(--ok)' : ''}"><span class="tag" style="color:${ch.ok ? 'var(--ok)' : 'var(--danger)'}">${ch.ok ? 'Íntegra' : 'Rota'}</span><span>${ch.ok ? `Cadena válida con ${ch.n} actas.` : `Se detectó una alteración en el acta n.º ${ch.at}.`}</span></div></div></div>
  <div class="card"><div class="hd"><div><h3>Bitácora de cambios</h3><div class="sub">Registro de ediciones, importaciones y actas (se conservan los últimos 1.500 eventos)</div></div><button class="btn sm" data-act="expLog">⬇ Exportar bitácora (CSV)</button></div>
    <div class="tscroll tall" style="max-height:320px"><table><thead><tr><th class="l">Fecha-hora</th><th class="l">Acción</th><th class="l">Detalle</th></tr></thead><tbody>${S.log.slice().reverse().slice(0, 300).map(l => `<tr><td class="l">${new Date(l.ts).toLocaleString('es-CO')}</td><td class="l">${esc(l.a)}</td><td class="l" style="white-space:normal">${esc(l.d)}</td></tr>`).join('')}</tbody></table></div></div>`;
}

/* ---------------------------- METODOLOGÍA ---------------------------- */
function renderMetodo() {
  return `<div class="grid g2 doc"><div class="card"><h3>Cómo usar esta versión</h3><ol><li><b>Colombia → Preajustes legales:</b> aplique la regla de la corporación (Senado, Cámara, Asamblea, Concejo, JAL, uninominales).</li><li><b>Datos → Partidos:</b> cargue siglas, colores y bloque ideológico.</li><li><b>Datos → Territorios:</b> escriba los resultados o pegue desde Excel en <i>Importar / exportar</i>. Use <i>Nivel</i> y <i>Cód. padre</i> para la jerarquía departamento → municipio → puesto → mesa.</li><li>Para “tiempo real”: <i>Registrar acta</i>, o <i>mesas informadas</i> con la opción <b>Proyectar</b> del Panel.</li><li>Cree una elección por cada evento histórico (mismo tipo) para activar la Historiografía.</li><li>Revise la <b>Auditoría</b> antes de publicar cualquier cifra y <b>selle</b> los datos.</li></ol>
    <p>Todo se calcula en su navegador y se guarda localmente; no se envía información a ningún servidor.</p></div>
    <div class="card"><h3>Marco conceptual</h3><ul><li><b>Nohlen — ingeniería institucional:</b> fórmulas D'Hondt, Sainte-Laguë (puro y modificado), Hare y Droop con resto mayor, cuociente colombiano, mayoría simple; umbrales sobre votos válidos o sobre el cuociente; magnitud de circunscripción.</li><li><b>Lijphart — gobernabilidad y representatividad:</b> NEP, Gallagher, Loosemore–Hanby, Rae, HHI, Molinar, concentración, tamaño de la coalición mínima por escaños.</li><li><b>Rokkan — fracturas y tiempo:</b> volatilidad de Pedersen (total, entre bloques, entrada/salida), correlación territorial (congelamiento), clivajes Centro–Periferia / Urbano–Rural / Región, nacionalización partidaria.</li></ul></div>
    <div class="card"><h3>Fórmulas</h3>
    <span class="formula">NEP: N = 1 / Σ pᵢ²   (Laakso–Taagepera; en votos y en escaños)</span>
    <span class="formula">HHI = 10.000 · Σ pᵢ²   ·   CR₁ = mayor pᵢ   ·   CR₂ = dos mayores</span>
    <span class="formula">Gallagher: G = √[ ½ Σ (Vᵢ − Eᵢ)² ]   (V, E en %)</span>
    <span class="formula">Loosemore–Hanby: D = ½ Σ |Vᵢ − Eᵢ|</span>
    <span class="formula">Pedersen: V = ½ Σ |pᵢ,t − pᵢ,t+1|</span>
    <span class="formula">D'Hondt: cocientes v/1, v/2, v/3…  ·  Sainte-Laguë: v/1, v/3, v/5…</span>
    <span class="formula">Cuociente electoral = votos válidos / M  ·  umbral = % × cuociente</span>
    <span class="formula">Molinar: NP = 1 + N² · Σ pᵢ² (i ≥ 2)  ·  Rae: F = 1 − Σ pᵢ²</span>
    <span class="formula">Producto de escaños: Nₛ ≈ (M·S)^(1/6)   ·   PNS = 1 − Gini del voto territorial</span></div>
    <div class="card"><h3>Supuestos y límites</h3><ul><li>Los índices usan por defecto los <b>votos a partidos</b> (excluyen blanco y nulos); puede incluir el blanco en <i>Reglas</i>.</li><li>No se modelan listas con voto preferente/lista abierta, coaliciones, curules especiales (CITREP, indígenas, afro, raizal, oposición), ni las reglas de personería jurídica.</li><li>Los desempates se <b>señalan</b>, no se resuelven (el sorteo lo define la norma).</li><li>La proyección extrapola linealmente por territorio según mesas informadas: es una estimación, no un resultado oficial.</li><li>El cartograma de teselas es esquemático; un mapa GIS real es parte de fases posteriores.</li><li>Las pruebas forenses son indicativas, no concluyentes.</li><li>Los <b>datos de demostración son ficticios</b>.</li></ul></div>
    <div class="card"><h3>Referencias</h3><ul><li>Nohlen, D. <i>Sistemas electorales y partidos políticos</i>. FCE.</li><li>Lijphart, A. <i>Patterns of Democracy</i> (Yale UP, 1999/2012).</li><li>Lipset, S. M. y Rokkan, S. <i>Party Systems and Voter Alignments</i> (1967).</li><li>Laakso & Taagepera (1979); Gallagher (1991); Pedersen (1979); Taagepera & Shugart (1989); Jones & Mainwaring (2003); Nigrini (2012).</li></ul></div></div>`;
}
