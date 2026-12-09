/* =====================================================================
   MÓDULO COLOMBIA: preajustes legales, simulador municipal, categorías
   (Ley 617/2000), concejales (Ley 136/1994) y concentración por nivel
   ===================================================================== */
const SRC = {
  c263: 'https://www.constitucioncolombia.com/titulo-9/capitulo-1/articulo-263',
  l617: 'https://cancilleria.gov.co/normograma/compilacion/docs/ley_0617_2000.htm',
  l136: 'https://cancilleria.gov.co/normograma/compilacion/docs/ley_0136_1994.htm'
};
const CO_PRESETS = [
  { id: 'senado', label: 'Senado de la República', tipo: TIPOS[0], cfg: { mode: 'unica', formula: 'colombia', seats: 100, thrType: 'pct_valid', thrValue: 3, blankValid: true, circNivel: '' },
    est: 'Circunscripción nacional única', regla: 'Cifra repartidora (D\'Hondt) entre las listas con al menos 3 % de los votos válidos', ref: 'Art. 263 C.P. (AL 01/2009)', nota: '100 curules ordinarias. Las circunscripciones especiales y la curul de oposición se tratan aparte.' },
  { id: 'camara', label: 'Cámara de Representantes', tipo: TIPOS[0], cfg: { mode: 'distritos', formula: 'colombia', seats: 0, thrType: 'pct_quota', thrValue: 50, blankValid: true, circNivel: 'departamento' },
    est: 'Una circunscripción por departamento (y Bogotá)', regla: '1 curul → lista mayoritaria · 2 curules → cuociente entre listas con ≥ 30 % del cuociente · 3 o más → cifra repartidora con umbral de 50 % del cuociente', ref: 'Art. 263 C.P.', nota: 'Cargue una fila por departamento (nivel “departamento”) con su número de curules en la columna Escaños (M); si carga municipios, enlácelos con Cód. padre y se suman solos.' },
  { id: 'asamblea', label: 'Asambleas departamentales', tipo: TIPOS[0], cfg: { mode: 'distritos', formula: 'colombia', seats: 0, thrType: 'pct_quota', thrValue: 50, blankValid: true, circNivel: 'departamento' },
    est: 'Una circunscripción por departamento', regla: 'Cifra repartidora con umbral de 50 % del cuociente (misma regla por tamaño de M)', ref: 'Art. 263 C.P.', nota: 'M = número de diputados de cada asamblea (verifique el número vigente en la ley).' },
  { id: 'concejo', label: 'Concejos municipales', tipo: TIPOS[0], cfg: { mode: 'distritos', formula: 'colombia', seats: 0, thrType: 'pct_quota', thrValue: 50, blankValid: true, circNivel: 'municipio' },
    est: 'Una circunscripción por municipio', regla: 'Cifra repartidora con umbral de 50 % del cuociente; M entre 7 y 21 según población', ref: 'Art. 263 C.P.; Ley 136/1994', nota: 'Use el botón “Asignar M de concejales por población” (requiere la columna Población).' },
  { id: 'jal', label: 'Juntas administradoras locales', tipo: TIPOS[0], cfg: { mode: 'distritos', formula: 'colombia', seats: 0, thrType: 'pct_quota', thrValue: 50, blankValid: true, circNivel: 'localidad' },
    est: 'Una circunscripción por comuna o localidad', regla: 'Cifra repartidora con umbral de 50 % del cuociente', ref: 'Art. 263 C.P.', nota: 'M según el número de ediles de cada comuna/localidad.' },
  { id: 'presidente', label: 'Presidente', tipo: TIPOS[1], cfg: { mode: 'unica', formula: 'plural', seats: 1, thrType: 'none', thrValue: 0, blankValid: true, circNivel: '' },
    est: 'Circunscripción nacional uninominal', regla: 'Mayoría absoluta de votos válidos (incluye el blanco) o segunda vuelta entre las dos más votadas', ref: 'Art. 190 C.P. (verificar)', nota: 'El Panel indica si hay primera vuelta o segunda vuelta.' },
  { id: 'alcaldia', label: 'Alcaldías y gobernaciones', tipo: TIPOS[2], cfg: { mode: 'unica', formula: 'plural', seats: 1, thrType: 'none', thrValue: 0, blankValid: true, circNivel: '' },
    est: 'Circunscripción uninominal', regla: 'Gana la candidatura con más votos (mayoría simple)', ref: 'Constitución y ley (verificar)', nota: '' }
];

function renderCol() {
  const e = activeE();
  return `<div class="note mb"><b>Módulo Colombia.</b> Aquí se configuran las reglas del art. 263 C.P. por corporación, se ensaya el reparto en un municipio pequeño, se caracterizan los municipios por categoría (Ley 617/2000) y se mide la concentración y dispersión del voto en cada nivel de la jerarquía territorial. Fuentes consultadas: <a href="${SRC.c263}" target="_blank" rel="noopener">art. 263 C.P.</a> · <a href="${SRC.l617}" target="_blank" rel="noopener">Ley 617 de 2000</a> · <a href="${SRC.l136}" target="_blank" rel="noopener">Ley 136 de 1994</a>.</div>
  <div class="card mb"><div class="hd"><div><h3>Preajustes legales por corporación</h3><div class="sub">“Aplicar” configura la elección activa (<b>${esc(e.name)}</b>): tipo, estructura, fórmula, umbral y nivel de circunscripción.</div></div></div>
    <div class="tscroll"><table><thead><tr><th class="l">Corporación / cargo</th><th class="l">Circunscripción</th><th class="l">Regla de conversión</th><th class="l">Fuente</th><th></th></tr></thead><tbody>
    ${CO_PRESETS.map(p => `<tr><td class="l wrap"><b>${esc(p.label)}</b></td><td class="l wrap">${esc(p.est)}</td><td class="l wrap" style="min-width:320px">${esc(p.regla)}${p.nota ? `<div class="small muted">${esc(p.nota)}</div>` : ''}</td><td class="l wrap small">${esc(p.ref)}</td><td><button class="btn sm pri" data-act="applyPreset" data-id="${p.id}">Aplicar</button></td></tr>`).join('')}</tbody></table></div>
    <div class="row mt noprint"><button class="btn sm" data-act="setConcejales">Asignar M de concejales por población</button><span class="small muted">Rellena la columna Escaños (M) de los municipios con población, según Ley 136 de 1994.</span></div>
    <div class="grid g2 mt"><div class="note"><b>Verificado en el texto de la norma:</b><ul style="margin:6px 0 0;padding-left:18px"><li>Art. 263 (AL 01/2009, art. 11): umbral de 3 % de los sufragados para Senado y 50 % del cuociente electoral para las demás corporaciones.</li><li>Circunscripciones de 2 curules: se aplica el <b>cuociente electoral</b> entre las listas que superen el 30 % del cuociente (no la cifra repartidora). De 1 curul: la adjudica la lista mayoritaria.</li><li>Si ninguna lista supera el umbral, las curules se reparten por cifra repartidora entre todas.</li><li>Ley 617/2000 art. 2: categorías especial a sexta por población e ICLD. Ley 136/1994: concejos de 7 a 21 miembros según población.</li></ul></div>
    <div class="note warn"><b>Por confirmar con la norma vigente:</b><ul style="margin:6px 0 0;padding-left:18px"><li>Que los votos en blanco cuenten como válidos para el umbral y el cuociente (así quedó configurado por defecto; es una casilla en Reglas).</li><li>Modificaciones posteriores (Ley 1031/2006, Ley 1551/2012) a la tabla de concejales y a la categorización.</li><li>La categoría oficial exige población <i>e</i> ICLD y la fija cada año la autoridad competente; aquí se muestra solo la categoría por población como referencia.</li><li>No implementado: personería jurídica, curules especiales (CITREP, indígena, afro, raizal, oposición).</li></ul></div></div></div>
  <div class="card mb"><div class="hd"><div><h3>Curules de la Cámara por departamento (Decreto 0719 de 2025)</h3><div class="sub">Circunscripciones territoriales: 161 curules. Aparte: afrodescendientes 2, indígena 1, internacional 1 y paz transitoria 16 (no modeladas). Fuente: <a href="https://www.ambitojuridico.com/sites/default/files/2025-07/D-719-2025.pdf" target="_blank" rel="noopener noreferrer">Decreto 0719/2025</a>. Verifique contra la norma antes de uso oficial.</div></div><button class="btn sm noprint" data-act="applyCurules">Aplicar a territorios por código DANE</button></div>
    <div class="tscroll"><table><thead><tr><th class="l">Cód.</th><th class="l">Departamento</th><th>Curules</th></tr></thead><tbody>${Object.keys(X.CURULES_CAMARA).sort().map(k => { const d = (activeE().territories.find(t => t.codigo === k) || {}); return `<tr><td class="l">${k}</td><td class="l">${esc(d.nombre || '—')}</td><td>${X.CURULES_CAMARA[k]}</td></tr>`; }).join('')}</tbody></table></div></div>
  <div class="card mb"><div class="hd"><div><h3>Simulador municipal: ¿cómo se reparten los votos de un municipio pequeño?</h3><div class="sub">Defina población, votos válidos y el reparto porcentual entre listas. Se calcula el cuociente, el umbral de 50 %, la cifra repartidora y los concejales de cada lista.</div></div></div><div id="munSim">${munSim()}</div></div>
  <div class="card mb"><h3>Concentración y dispersión electoral por nivel</h3><div class="sub">Una fila por nivel de la jerarquía (nacional → departamento → municipio → puesto…). HHI: 10.000 = un solo partido; NEP: partidos efectivos; CR₁: peso de la primera fuerza.</div><div id="colHier">${colHier()}</div></div>
  <div class="card"><h3>Caracterización de municipios por categoría (Ley 617/2000) y tamaño del concejo (Ley 136/1994)</h3><div class="sub">Categoría referencial según población. Con datos cargados (columna Población) se resume el voto por categoría.</div>${colCategorias()}</div>`;
}

function munCalc() {
  const m = ui.mun, pob = Math.max(0, +m.pob || 0), M = +m.mOverride > 0 ? Math.floor(+m.mOverride) : X.concejales(pob);
  const validos = Math.max(0, Math.floor(+m.validos || 0)), blank = Math.round(validos * clamp(+m.blancoPct || 0, 0, 100) / 100), pv = validos - blank;
  const rows = m.parties.map((p, i) => ({ n: (p[0] || '').trim() || 'Lista ' + (i + 1), s: Math.max(0, +p[1] || 0) })).filter(r => r.s > 0), S = sum(rows.map(r => r.s));
  const votes = rows.map(r => (S > 0 ? Math.floor(pv * r.s / S) : 0)); let rest = pv - sum(votes);
  const ord = votes.map((v, i) => i).sort((a, b) => rows[b].s - rows[a].s); for (let k = 0; rest > 0 && ord.length; k++, rest--) votes[ord[k % ord.length]]++;
  const res = X.allocate({ votes, blank, M, formula: 'colombia', thrType: 'pct_quota', thrValue: 50, blankValid: true });
  return { pob, M, validos, blank, pv, rows, votes, res, conc: X.concentration(votes) };
}
function munSim() {
  const m = ui.mun, c = munCalc(), r = c.res, eff = X.FORMULAS[r.effFormula];
  const cuo = c.M > 0 ? (c.pv + c.blank) / c.M : 0;
  const K = Math.min(Math.max(c.M, 1), 8), win = new Set((r.winners || []).map(w => w.i + '_' + w.k));
  const showDiv = eff && eff.type === 'div';
  return `<div class="grid g2"><div><div class="fgrid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
    <div class="field"><label>Población del municipio</label><input type="text" inputmode="numeric" data-mun="pob" value="${nf0.format(m.pob)}"></div>
    <div class="field"><label>Votos válidos (incluye blanco)</label><input type="text" inputmode="numeric" data-mun="validos" value="${nf0.format(m.validos)}"></div>
    <div class="field"><label>Voto en blanco (% de los válidos)</label><input type="number" min="0" max="100" step="0.5" data-mun="blancoPct" value="${m.blancoPct}"></div>
    <div class="field"><label>Curules (vacío = Ley 136 por población)</label><input type="text" inputmode="numeric" data-mun="mOverride" value="${esc(m.mOverride)}" placeholder="auto: ${X.concejales(c.pob)}"></div></div>
    <h4 style="margin:14px 0 6px;font-size:13px">Reparto porcentual entre listas</h4>
    ${m.parties.map((p, i) => `<div class="row" style="margin-bottom:4px"><input type="text" data-munp="${i}" data-munf="0" value="${esc(p[0])}" style="width:130px"><input type="number" min="0" step="0.5" data-munp="${i}" data-munf="1" value="${p[1]}" style="width:90px"><span class="muted small">${c.rows.length && p[1] > 0 ? fD(p[1] / Math.max(1e-9, sum(m.parties.map(x => +x[1] || 0))) * 100, 1) + ' % de los votos a listas' : ''}</span></div>`).join('')}
    <div class="small muted">Los porcentajes se normalizan: pueden sumar cualquier valor.</div></div>
  <div><div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:12px">${kpi('Categoría (por población)', 'Cat. ' + X.categoriaPob(c.pob), 'Referencial · Ley 617/2000')}${kpi('Concejales (M)', c.M, +m.mOverride > 0 ? 'Valor fijado a mano' : 'Ley 136/1994 por población')}
    ${kpi('Cuociente electoral', fD(cuo, 1), fN(c.pv + c.blank) + ' válidos ÷ ' + c.M)}${kpi('Umbral (50 % del cuociente)', fD(r.thrVotes, 1) + ' votos', fD(c.validos > 0 ? r.thrVotes / c.validos * 100 : 0, 1) + ' % de los válidos')}</div>
    <div class="tscroll"><table><thead><tr><th class="l">Lista</th><th>Votos</th><th>% válidos</th><th>¿Supera el umbral?</th>${showDiv ? Array.from({ length: K }, (_, k) => `<th>÷${k + 1}</th>`).join('') : ''}<th>Curules</th></tr></thead><tbody>
    ${c.rows.map((row, i) => `<tr><td class="l"><b>${esc(row.n)}</b></td><td>${fN(c.votes[i])}</td><td>${fD(c.validos > 0 ? c.votes[i] / c.validos * 100 : 0, 1)}</td><td>${r.eligible[i] ? '<span class="chip ok">Sí</span>' : '<span class="chip err">No</span>'}</td>
    ${showDiv ? Array.from({ length: K }, (_, k) => r.eligible[i] ? `<td class="${win.has(i + '_' + k) ? 'win' : ''}">${fD(c.votes[i] / (k + 1), 1)}</td>` : '<td class="muted">—</td>').join('') : ''}<td><b>${r.seats[i]}</b></td></tr>`).join('')}
    <tr><td class="l muted">Voto en blanco</td><td>${fN(c.blank)}</td><td>${fD(c.validos > 0 ? c.blank / c.validos * 100 : 0, 1)}</td><td colspan="${2 + (showDiv ? K : 0)}" class="muted small" style="text-align:left">No recibe curules</td></tr></tbody></table></div>
    <div class="note mt">${showDiv ? `<b>Cifra repartidora:</b> ${fD(r.divisor, 1)} votos. ` : ''}Regla aplicada: <b>${esc(eff ? eff.short : '')}</b>${c.M === 2 ? ' (2 curules: cuociente con umbral de 30 %)' : c.M === 1 ? ' (1 curul: lista mayoritaria)' : ''}. ${r.fallback ? '<b>Ninguna lista superó el umbral: se reparte entre todas.</b> ' : ''}${r.tie ? '<b>Hay empate en la última curul.</b> ' : ''}
    Concentración: HHI ${fN(c.conc.hhi)} · NEP ${fD(c.conc.nep, 2)} · CR₁ ${fD(c.conc.cr1, 1)} % · margen 1.º–2.º ${fD(c.conc.margin, 1)} pp.</div></div></div>`;
}

function colHier() {
  const e = activeE(), all = viewOf(e, false), pids = e.parties.map(p => p.id), lv = levelsOf(e);
  if (!lv.length) lv.push('');
  if (!lv.includes(ui.colLevel)) ui.colLevel = lv[0];
  const rowsFor = l => (l ? X.rollupTo(all, l) : X.leafRows(all));
  const stat = rows => {
    const cs = rows.map(t => X.concentration(pids.map(p => t.votes[p] || 0))).filter(c => c.T > 0);
    const cr = X.meanSd(cs.map(c => c.cr1));
    return { n: cs.length, nep: X.meanSd(cs.map(c => c.nep)).mean, hhi: X.meanSd(cs.map(c => c.hhi)).mean, cr1: cr.mean, sd: cr.sd, maj: cs.length ? cs.filter(c => c.cr1 > 50).length / cs.length * 100 : 0 };
  };
  const nat = X.concentration(X.aggregate(all, pids).votes);
  const sel = rowsFor(ui.colLevel).filter(t => sum(pids.map(p => t.votes[p] || 0)) > 0);
  const pd = e.parties.map(p => { const sh = sel.map(t => { const T = sum(pids.map(q => t.votes[q] || 0)); return (t.votes[p.id] || 0) / T * 100; }); const ms = X.meanSd(sh); return { p, ms, mn: sh.length ? Math.min(...sh) : 0, mx: sh.length ? Math.max(...sh) : 0 }; }).sort((a, b) => b.ms.mean - a.ms.mean);
  return `<div class="tscroll"><table><thead><tr><th class="l">Nivel</th><th>Unidades</th><th>NEP medio</th><th>HHI medio</th><th>CR₁ medio (%)</th><th>Desv. est. de CR₁ (pp)</th><th>% de unidades con mayoría absoluta</th></tr></thead><tbody>
    <tr><td class="l"><b>Nacional</b></td><td>1</td><td>${fD(nat.nep)}</td><td>${fN(nat.hhi)}</td><td>${fD(nat.cr1, 1)}</td><td>—</td><td>${nat.cr1 > 50 ? '100' : '0'}</td></tr>
    ${lv.map(l => { const s = stat(rowsFor(l)); return `<tr><td class="l">${esc(l || '(filas sin nivel)')}</td><td>${s.n}</td><td>${fD(s.nep)}</td><td>${fN(s.hhi)}</td><td>${fD(s.cr1, 1)}</td><td>${fD(s.sd, 1)}</td><td>${fD(s.maj, 0)} %</td></tr>`; }).join('')}</tbody></table></div>
    <div class="row mt noprint"><label class="small">Dispersión territorial de cada partido en el nivel:</label><select data-collevel>${lv.map(l => opt(l, l || '(filas sin nivel)', ui.colLevel)).join('')}</select></div>
    <div class="tscroll mt"><table><thead><tr><th class="l">Partido</th><th>Voto medio (%)</th><th>Desv. est. (pp)</th><th>Coef. de variación</th><th>Mínimo (%)</th><th>Máximo (%)</th><th class="l">Lectura</th></tr></thead><tbody>
    ${pd.map(r => `<tr><td class="l">${partyDot(r.p)} <b>${esc(r.p.sigla)}</b></td><td>${fD(r.ms.mean, 1)}</td><td>${fD(r.ms.sd, 1)}</td><td><b>${fD(r.ms.cv, 2)}</b></td><td>${fD(r.mn, 1)}</td><td>${fD(r.mx, 1)}</td><td class="l small muted">${r.ms.cv < 0.35 ? 'Voto disperso de forma homogénea' : r.ms.cv < 0.7 ? 'Dispersión moderada' : 'Voto concentrado en pocas unidades'}</td></tr>`).join('')}</tbody></table></div>`;
}

function colCategorias() {
  const e = activeE(), all = viewOf(e, false), pids = e.parties.map(p => p.id);
  const munRows = (levelsOf(e).includes('municipio') ? X.rollupTo(all, 'municipio') : X.leafRows(all)).filter(t => t.pob > 0);
  const by = {}; munRows.forEach(t => { const k = X.categoriaPob(t.pob); (by[k] = by[k] || []).push(t); });
  return `<div class="tscroll"><table><thead><tr><th class="l">Categoría</th><th>Población</th><th>ICLD (SMMLV / año)</th><th>Concejales</th><th>Municipios cargados</th><th>Población cargada</th><th>NEP medio</th><th>HHI medio</th></tr></thead><tbody>
    ${X.CATEGORIAS.map(c => { const rows = by[c.id] || [], cs = rows.map(t => X.concentration(pids.map(p => t.votes[p] || 0))).filter(x => x.T > 0), lo = X.concejales(c.min), hi = X.concejales(isFinite(c.max) ? c.max : 1e9);
      return `<tr><td class="l"><b>${c.id === 'Especial' ? 'Especial' : 'Categoría ' + c.id}</b></td><td>${fN(c.min)}${isFinite(c.max) ? ' – ' + fN(c.max) : ' o más'}</td><td>${c.icld}</td><td>${lo === hi ? lo : lo + ' – ' + hi}</td><td>${rows.length || '—'}</td><td>${rows.length ? fN(sum(rows.map(t => t.pob))) : '—'}</td><td>${cs.length ? fD(X.meanSd(cs.map(x => x.nep)).mean) : '—'}</td><td>${cs.length ? fN(X.meanSd(cs.map(x => x.hhi)).mean) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
    <div class="small muted" style="margin-top:8px">Población por rangos de la Ley 617/2000, art. 2, y tabla de concejales de la Ley 136/1994 (sujeta a modificaciones posteriores). La categoría oficial exige además cumplir el rango de ICLD.${munRows.length ? '' : ' Cargue la columna <b>Población</b> en Datos → Territorios para ver el resumen por categoría.'}</div>`;
}
