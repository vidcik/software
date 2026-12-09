/* =====================================================================
   PUESTOS DE VOTACIÓN (mapa por coordenadas) Y LECTOR DE PDF DE MESAS
   ===================================================================== */
ui.pue = ui.pue || { padre: '', rows: null, file: '', hdr: true, msg: '' };

function puestoRows() {
  const e = activeE(), pid = e.parties.map(p => p.id);
  return e.territories.filter(t => +t.lat && +t.lon && Math.abs(t.lat) <= 90 && Math.abs(t.lon) <= 180).map(t => {
    let k = -1, mx = 0; pid.forEach((id, i) => { const v = +t.votes[id] || 0; if (v > mx) { mx = v; k = i; } });
    return { t, lead: k, tot: pid.reduce((a, id) => a + (+t.votes[id] || 0), 0) };
  });
}
function puestoMap(rows) {
  const e = activeE(); if (!rows.length) return '<div class="muted small">Ningún territorio tiene coordenadas (columnas <b>lat</b> y <b>lon</b>). Importe un CSV de puestos con esas columnas.</div>';
  const W = 760, H = 460, m = 28;
  let x0 = Math.min(...rows.map(r => r.t.lon)), x1 = Math.max(...rows.map(r => r.t.lon)), y0 = Math.min(...rows.map(r => r.t.lat)), y1 = Math.max(...rows.map(r => r.t.lat));
  const pad = Math.max(0.005, (x1 - x0) * 0.05, (y1 - y0) * 0.05); x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
  const kx = Math.cos(((y0 + y1) / 2) * Math.PI / 180), spanX = (x1 - x0) * kx, spanY = y1 - y0, sc = Math.min((W - 2 * m) / spanX, (H - 2 * m) / spanY);
  const ox = (W - spanX * sc) / 2, oy = (H - spanY * sc) / 2, X = lon => ox + (lon - x0) * kx * sc, Y = lat => H - oy - (lat - y0) * sc;
  const mxv = Math.max(1, ...rows.map(r => r.tot));
  const dots = rows.map(r => { const col = r.lead >= 0 ? e.parties[r.lead].color : '#64748b', rad = 3 + 11 * Math.sqrt(r.tot / mxv);
    return `<circle cx="${X(r.t.lon).toFixed(1)}" cy="${Y(r.t.lat).toFixed(1)}" r="${rad.toFixed(1)}" fill="${col}" fill-opacity=".72" stroke="var(--bg)" stroke-width="1"><title>${esc(r.t.nombre)} · ${fN(r.tot)} votos${r.lead >= 0 ? ' · lidera ' + esc(e.parties[r.lead].sigla) : ''}</title></circle>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-height:460px;background:var(--card2,transparent);border-radius:8px"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="var(--line)"/>${dots}<text x="${m}" y="${H - 8}" class="small" fill="var(--mut)">lon ${x0.toFixed(3)} → ${x1.toFixed(3)} · lat ${y0.toFixed(3)} → ${y1.toFixed(3)} · tamaño = votos, color = partido líder</text></svg>`;
}
function renderPue() {
  const e = activeE(), all = puestoRows(), pads = [...new Set(all.map(r => r.t.padre).filter(Boolean))].sort();
  const rows = ui.pue.padre ? all.filter(r => r.t.padre === ui.pue.padre) : all, P = ui.pue;
  const pv = P.rows ? `<div class="tscroll" style="max-height:260px"><table><tbody>${P.rows.slice(0, 40).map(r => `<tr>${r.map(c => `<td class="l">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="small muted mt">Vista previa de ${Math.min(40, P.rows.length)} de ${P.rows.length} filas detectadas.</div>
    <div class="row mt noprint"><label class="small"><input type="checkbox" data-pue="hdr" ${P.hdr ? 'checked' : ''}> La primera fila es el encabezado (use nombres como codigo, nombre, nivel, codigo_padre, blancos, nulos y siglas de partido)</label><button class="btn pri sm" data-act="pdfToImport">Enviar a Importar CSV →</button></div>` : '';
  return `<div class="note mb"><b>Puestos de votación y mesas.</b> Cargue el PDF de resultados por mesa (debe contener texto, no una imagen escaneada). El software extrae las tablas en el propio equipo, sin enviar nada a internet; revise la vista previa y envíela al importador. Para ubicar los puestos en el mapa, agregue las columnas <b>lat</b> y <b>lon</b> en el CSV (un mismo puesto se identifica por su código).</div>
  <div class="card mb"><h3>Lector de PDF</h3><div class="row noprint" style="gap:10px;margin-top:8px"><input type="file" id="pdfFile" accept="application/pdf,.pdf"><span class="small muted" id="pdfMsg">${esc(P.msg)}</span></div>${pv}</div>
  <div class="card mb"><div class="hd"><div><h3>Mapa de puestos (${fN(rows.length)} con coordenadas)</h3><div class="sub">Un punto por puesto/mesa con lat y lon. Tamaño proporcional a los votos; color del partido más votado.</div></div>
    ${pads.length ? `<select data-pue="padre">${opt('', 'Todos los territorios', P.padre)}${pads.map(p => opt(p, 'Padre ' + p, P.padre)).join('')}</select>` : ''}</div>${puestoMap(rows)}</div>
  <div class="card"><h3>Catálogo de puestos con coordenadas</h3><div class="tscroll" style="max-height:340px"><table><thead><tr><th class="l">Código</th><th class="l">Nombre</th><th class="l">Padre</th><th>Lat</th><th>Lon</th><th>Votos</th><th class="l">Líder</th></tr></thead><tbody>${rows.slice(0, 300).map(r => `<tr><td class="l">${esc(r.t.codigo)}</td><td class="l">${esc(r.t.nombre)}</td><td class="l">${esc(r.t.padre)}</td><td>${r.t.lat.toFixed(5)}</td><td>${r.t.lon.toFixed(5)}</td><td>${fN(r.tot)}</td><td class="l">${r.lead >= 0 ? esc(e.parties[r.lead].sigla) : '—'}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Sin datos</td></tr>'}</tbody></table></div>${rows.length > 300 ? '<div class="small muted mt">Se muestran los primeros 300.</div>' : ''}</div>`;
}

/* ---- PDF → filas (todo local; pdf.js embebido, sin red) ---- */
function pdfInit() { return typeof pdfjsLib !== 'undefined' && typeof pdfjsWorker !== 'undefined'; } // el worker se ejecuta en el hilo principal (compatible con file:// y CSP estricta)
function pdfError(err) {
  const n = err && err.name || '', m = String(err && err.message || '');
  if (n === 'PasswordException') return 'El PDF está protegido con contraseña. Quítela e inténtelo de nuevo.';
  if (/zero bytes|empty/i.test(m)) return 'El archivo está vacío.';
  if (/Invalid PDF|Missing PDF|InvalidPDF/i.test(m + n)) return 'El archivo no es un PDF válido o está dañado.';
  if (/400 páginas/.test(m)) return m;
  return 'No se pudo leer el PDF. Verifique que no esté dañado.';
}
async function pdfToRows(buf) {
  if (!pdfInit()) throw new Error('Lector de PDF no disponible en esta compilación.');
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true }).promise, out = [];
  if (doc.numPages > 400) throw new Error('El PDF tiene más de 400 páginas; divídalo.');
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent(), lines = new Map();
    tc.items.forEach(it => { if (!it.str || !it.str.trim()) return; const y = Math.round(it.transform[5] / 3); (lines.get(y) || lines.set(y, []).get(y)).push({ x: it.transform[4], w: it.width, s: it.str.trim() }); });
    [...lines.keys()].sort((a, b) => b - a).forEach(y => {
      const its = lines.get(y).sort((a, b) => a.x - b.x), cells = []; let end = null;
      its.forEach(it => { if (end !== null && it.x - end < 4) cells[cells.length - 1] += ' ' + it.s; else cells.push(it.s); end = it.x + it.w; });
      out.push(cells);
    });
  }
  return cleanPdfRows(out);
}
/* Quita títulos, pies de página y encabezados repetidos: conserva las filas con el número de columnas más frecuente. */
function cleanPdfRows(rows) {
  const cnt = {}; rows.forEach(r => { cnt[r.length] = (cnt[r.length] || 0) + 1; });
  const modal = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  const keep = rows.filter(r => r.length === modal), h = keep[0] ? keep[0].join('\u0001') : '';
  return keep.filter((r, i) => i === 0 || r.join('\u0001') !== h);
}
document.addEventListener('change', async ev => {
  const el = ev.target;
  if (el.id === 'pdfFile' && el.files[0]) {
    const f = el.files[0], P = ui.pue, msg = $('#pdfMsg');
    if (f.size > 60e6) { toast('El PDF supera 60 MB.'); return; }
    if (msg) msg.textContent = 'Leyendo ' + f.name + '…';
    try { const rows = await pdfToRows(await f.arrayBuffer()); P.rows = rows; P.file = f.name; P.msg = rows.length ? `${f.name}: ${rows.length} filas` : 'No se encontró texto (¿PDF escaneado?).'; logEv('PDF', `Leído ${f.name} (${rows.length} filas)`); save(); }
    catch (err) { P.rows = null; P.msg = pdfError(err); }
    $('#content').innerHTML = renderPue(); return;
  }
  if (el.dataset && el.dataset.pue === 'hdr') { ui.pue.hdr = el.checked; return; }
  if (el.dataset && el.dataset.pue === 'padre') { ui.pue.padre = el.value; $('#content').innerHTML = renderPue(); }
});
function pdfToImportRun() {
  const P = ui.pue; if (!P.rows || !P.rows.length) return;
  const rows = P.hdr ? P.rows : [P.rows[0].map((_, i) => 'col' + (i + 1))].concat(P.rows);
  ui.dsub = 'io'; ui.tab = 'data'; render(); const ta = $('#csvText'); if (ta) ta.value = rows.map(r => r.map(c => /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(';')).join('\n');
  toast('Filas del PDF enviadas a Importar. Revise y pulse Importar.');
}
