/* ---------- Mapa real de Colombia: límites oficiales DANE (MGN 2025), simplificados y embebidos (funciona sin internet) ---------- */
const GEO_B = { lon0: -82.3, lat1: 12.7, K: 40, W: 620, H: 680 };
const GEOMAP = {};
function geoData(kind) {
  if (GEOMAP[kind]) return GEOMAP[kind];
  let raw = [];
  try { raw = JSON.parse(document.getElementById(kind === 'm' ? 'geo-mpio' : 'geo-dpto').textContent).f; } catch (e) { raw = []; }
  const K = GEO_B.K, pr = (p, isl) => ((p[0] - GEO_B.lon0) * K).toFixed(1) + ',' + ((GEO_B.lat1 - (isl ? p[1] - 5.5 : p[1])) * K).toFixed(1);
  return (GEOMAP[kind] = raw.map(f => {   // San Andrés y Providencia se dibujan en un recuadro, cerca del continente
    const isl = String(f.c).slice(0, 2) === '88', polys = f.t === 'Polygon' ? [f.g] : f.g; let d = '';
    for (const poly of polys) for (const ring of poly) d += 'M' + ring.map(p => pr(p, isl)).join('L') + 'Z';
    return { c: String(f.c), n: f.n, dep: f.d || '', d };
  }));
}
function daneCode(c, len) { const s = String(c == null ? '' : c).replace(/\D/g, ''); if (!s) return ''; return len === 2 ? (s.length === 1 ? '0' + s : s) : (s.length === 4 ? '0' + s : s); }
const shadeFill = (c, t) => `color-mix(in srgb, ${c} ${Math.round(clamp(t, 0, 1) * 92 + 8)}%, var(--heat0))`;
/* info: [{t, val, color, win}] · fillOf(i) → color CSS o null · titleOf(i) → texto */
function mapaBuild(info, fillOf, titleOf) {
  const dd = geoData('d'), md = geoData('m'), byM = new Map(), byD = new Map(), byN = new Map();
  info.forEach(i => {
    const raw = String(i.t.codigo == null ? '' : i.t.codigo).replace(/\D/g, '');
    if (raw.length >= 4) byM.set(daneCode(raw, 5), i); else if (raw.length) byD.set(daneCode(raw, 2), i);
    byN.set(X.normName(i.t.nombre), i);
  });
  const hM = md.filter(f => byM.has(f.c)).length; let hD = dd.filter(f => byD.has(f.c)).length, byName = false;
  if (!hD && !hM) { hD = dd.filter(f => byN.has(X.normName(f.n))).length; byName = hD > 0; }
  const kind = hM > 0 && hM >= hD ? 'm' : hD > 0 ? 'd' : null;
  if (!kind) return { kind: null, html: '', matched: 0 };
  const feats = kind === 'm' ? md : dd, look = f => kind === 'm' ? byM.get(f.c) : (byName ? byN.get(X.normName(f.n)) : byD.get(f.c));
  let paths = '', matched = 0;
  feats.forEach(f => {
    const i = look(f), fill = i ? fillOf(i) : null; if (i) matched++;
    paths += `<path d="${f.d}" style="fill:${fill || 'var(--panel2)'}"${i ? '' : ' class="nodata"'}><title>${esc(f.n)}${kind === 'm' && f.dep ? ' (' + esc(f.dep) + ')' : ''}${i ? ' · ' + esc(titleOf(i)) : ' · sin datos'}</title></path>`;
  });
  const outline = kind === 'm' ? `<g class="gdep">${dd.map(f => `<path d="${f.d}"/>`).join('')}</g>` : '';
  const html = `<svg class="geomap" viewBox="0 0 ${GEO_B.W} ${GEO_B.H}" role="img" aria-label="Mapa de Colombia por ${kind === 'm' ? 'municipio' : 'departamento'}"><g class="gfill">${paths}</g>${outline}<rect x="6" y="178" width="50" height="72" rx="4" class="gbox"/><text x="8" y="262" class="gtxt">San Andrés</text></svg>`;
  return { kind, html, matched, total: feats.length };
}
