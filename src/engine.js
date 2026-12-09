/* =====================================================================
   MOTOR ANALÍTICO  (funciones puras, sin DOM)
   Nohlen: fórmulas de reparto, umbrales, magnitud
   Lijphart / Laakso-Taagepera / Gallagher: NEP, desproporcionalidad
   Rokkan / Pedersen: volatilidad, clivajes, nacionalización
   Colombia: regla del art. 263 C.P. según magnitud, jerarquía territorial
   ===================================================================== */
const Engine = (() => {
  const sum = a => a.reduce((s, x) => s + x, 0);
  const EPS = 1e-9;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* ---------- Fórmulas de reparto ---------- */
  const FORMULAS = {
    colombia:   { label: 'Colombia · art. 263 C.P. (según M: 1 → mayoría; 2 → cuociente; ≥3 → cifra repartidora)', short: 'Colombia', type: 'col' },
    dhondt:     { label: "D'Hondt (cifra repartidora)",          short: "D'Hondt",       type: 'div',   d: k => k + 1 },
    sainte:     { label: 'Sainte-Laguë (puro)',                   short: 'Sainte-Laguë',  type: 'div',   d: k => 2 * k + 1 },
    sainte_mod: { label: 'Sainte-Laguë modificado (1,4)',         short: 'S-L modif.',    type: 'div',   d: k => (k === 0 ? 1.4 : 2 * k + 1) },
    hare:       { label: 'Cuota Hare / Resto mayor',              short: 'Hare',          type: 'quota', q: (V, M) => V / M },
    droop:      { label: 'Cuota Droop / Resto mayor',             short: 'Droop',         type: 'quota', q: (V, M) => Math.floor(V / (M + 1)) + 1 },
    hare_col:   { label: 'Cuociente electoral colombiano (votos válidos / M) y residuos', short: 'Cuociente CO', type: 'quotacol' },
    plural:     { label: 'Mayoría simple (el ganador se lleva todo)', short: 'Mayoría simple', type: 'plural' }
  };

  function divisorAlloc(votes, M, dfn) {
    const seats = votes.map(() => 0), cand = [];
    votes.forEach((v, i) => { if (v > 0) for (let k = 0; k < M; k++) cand.push({ i, k, q: v / dfn(k) }); });
    cand.sort((a, b) => b.q - a.q || votes[b.i] - votes[a.i] || a.i - b.i);
    const win = cand.slice(0, M);
    win.forEach(c => seats[c.i]++);
    const last = win.length ? win[win.length - 1].q : 0;
    const next = cand[M];
    const tie = !!(next && win.length === M && Math.abs(next.q - last) <= EPS * Math.max(1, last));
    return { seats, divisor: last, tie, winners: win, cand };
  }

  function quotaAlloc(votes, M, qfn) {
    const V = sum(votes), quota = qfn(V, M), seats = votes.map(() => 0);
    if (!(quota > 0)) return { seats, quota: 0, rem: votes.map(() => 0), tie: false, left: M };
    const rem = votes.map((v, i) => { const s = Math.floor(v / quota + 1e-12); seats[i] = s; return { i, r: v - s * quota }; });
    const left = M - sum(seats);
    const order = rem.filter(x => votes[x.i] > 0).sort((a, b) => b.r - a.r || votes[b.i] - votes[a.i] || a.i - b.i);
    for (let j = 0; j < left && j < order.length; j++) seats[order[j].i]++;
    const tie = left > 0 && left < order.length && Math.abs(order[left - 1].r - order[left].r) <= EPS * Math.max(1, quota);
    const remArr = votes.map(() => 0); rem.forEach(x => { remArr[x.i] = x.r; });
    return { seats, quota, rem: remArr, tie, left };
  }

  /* Cuociente electoral colombiano: cuociente = votos válidos totales / M; solo reciben escaños las listas elegibles */
  function quotaColAlloc(ev, M, base) {
    const quota = base / M, seats = ev.map(() => 0);
    if (!(quota > 0)) return { seats, quota: 0, rem: ev.map(() => 0), tie: false, left: M };
    const rem = ev.map((v, i) => { const s = Math.floor(v / quota + 1e-12); seats[i] = s; return { i, r: v - s * quota }; });
    const left = M - sum(seats);
    const order = rem.filter(x => ev[x.i] > 0).sort((a, b) => b.r - a.r || ev[b.i] - ev[a.i] || a.i - b.i);
    if (order.length) for (let j = 0; j < left; j++) seats[order[j % order.length].i]++;
    const tie = left > 0 && left < order.length && Math.abs(order[left - 1].r - order[left].r) <= EPS * Math.max(1, quota);
    const remArr = ev.map(() => 0); rem.forEach(x => { remArr[x.i] = x.r; });
    return { seats, quota, rem: remArr, tie, left };
  }

  /* Una circunscripción: aplica umbral → reparte */
  function allocate(o) {
    const { votes, blank = 0, M, blankValid = true } = o;
    let { formula = 'dhondt', thrType = 'none', thrValue = 0 } = o;
    let eff = formula;
    if (formula === 'colombia') {            // art. 263 C.P. (AL 01 de 2009)
      if (M === 1) { eff = 'plural'; thrType = 'none'; }
      else if (M === 2) { eff = 'hare_col'; thrType = 'pct_quota'; thrValue = 30; }
      else eff = 'dhondt';
    }
    const tp = sum(votes), base = tp + (blankValid ? blank : 0);
    let thrVotes = 0;
    if (thrType === 'pct_valid') thrVotes = base * thrValue / 100;
    else if (thrType === 'pct_quota' && M > 0) thrVotes = (base / M) * thrValue / 100;
    let eligible = votes.map(v => v > 0 && (thrType === 'none' || v >= thrVotes * (1 - 1e-12)));
    let fallback = false;                     // si ninguna lista supera el umbral, reparten todas
    if (thrType !== 'none' && tp > 0 && !eligible.some(Boolean)) { eligible = votes.map(v => v > 0); fallback = true; }
    const ev = votes.map((v, i) => (eligible[i] ? v : 0));
    const F = FORMULAS[eff] || FORMULAS.dhondt;
    let res = { seats: votes.map(() => 0), tie: false };
    if (M > 0 && sum(ev) > 0) {
      if (F.type === 'div') res = divisorAlloc(ev, M, F.d);
      else if (F.type === 'quota') res = quotaAlloc(ev, M, F.q);
      else if (F.type === 'quotacol') res = quotaColAlloc(ev, M, base);
      else {
        const mx = Math.max(...ev), top = ev.indexOf(mx);
        res = { seats: ev.map((_, i) => (i === top ? M : 0)), tie: ev.filter(v => v === mx).length > 1 };
      }
    }
    return Object.assign({}, res, { eligible, thrVotes, base, M, formula, effFormula: eff, fallback, ev, thrType, thrValue });
  }

  /* ---------- Jerarquía territorial (nacional → departamento → municipio → …) ---------- */
  const ck = t => String(t.codigo == null ? '' : t.codigo).trim().replace(/^0+/, '').toUpperCase();
  const pk = t => String(t.padre == null ? '' : t.padre).trim().replace(/^0+/, '').toUpperCase();
  function hierarchy(view) {
    const byCode = {}, kids = {};
    view.forEach(t => { const c = ck(t); if (c) byCode[c] = t; });
    view.forEach(t => { const p = pk(t); if (p && byCode[p] && byCode[p] !== t) (kids[p] = kids[p] || []).push(t); });
    return { byCode, kids };
  }
  const isLeaf = (t, h) => { const c = ck(t); return !(c && h.kids[c] && h.kids[c].length); };
  function leafRows(view) { if (!view.some(t => t.padre)) return view; const h = hierarchy(view); return view.filter(t => isLeaf(t, h)); }
  function ancestorAt(t, level, h) {
    let cur = t, n = 0;
    while (cur && n++ < 8) { if (cur.nivel === level) return cur; const p = pk(cur); cur = p ? h.byCode[p] : null; }
    return null;
  }
  /* Agrega las filas hoja bajo cada fila del nivel indicado (suma votos, censo, mesas…) */
  function rollupTo(view, level) {
    if (!level || !view.some(t => t.nivel)) return view;
    const h = hierarchy(view), groups = new Map();
    view.filter(t => t.nivel === level).forEach(t => groups.set(t, []));
    view.forEach(t => { if (!isLeaf(t, h)) return; const a = ancestorAt(t, level, h); if (a && groups.has(a)) groups.get(a).push(t); });
    const out = [];
    groups.forEach((mem, d) => {
      if (!mem.length) { out.push(d); return; }
      const m = Object.assign({}, d, { votes: {}, blancos: 0, nulos: 0, nm: 0, censo: 0, votantes: 0, mesasTot: 0, mesasInf: 0, pob: 0 });
      mem.forEach(t => {
        for (const k in t.votes) m.votes[k] = (m.votes[k] || 0) + t.votes[k];
        ['blancos', 'nulos', 'nm', 'censo', 'votantes', 'mesasTot', 'mesasInf', 'pob'].forEach(f => { m[f] += t[f] || 0; });
      });
      if (!m.pob) m.pob = d.pob || 0;
      out.push(m);
    });
    return out;
  }

  /* Suma las filas hoja (evita doble conteo en datos jerárquicos) */
  function aggregate(view, pids) {
    const votes = pids.map(() => 0);
    let blank = 0, nulos = 0, nm = 0, censo = 0, votantes = 0, mesasTot = 0, mesasInf = 0;
    leafRows(view).forEach(t => {
      pids.forEach((p, i) => { votes[i] += t.votes[p] || 0; });
      blank += t.blancos || 0; nulos += t.nulos || 0; nm += t.nm || 0;
      censo += t.censo || 0; votantes += t.votantes || 0;
      mesasTot += t.mesasTot || 0; mesasInf += t.mesasInf || 0;
    });
    return { votes, blank, nulos, nm, censo, votantes, mesasTot, mesasInf };
  }

  /* Reparto de toda la elección: circunscripción única o por distritos */
  function allocateElection(cfg, view, pids) {
    const p = { formula: cfg.formula, thrType: cfg.thrType, thrValue: cfg.thrValue, blankValid: cfg.blankValid };
    const n = pids.length;
    if (cfg.mode === 'distritos') {
      const seats = new Array(n).fill(0), districts = [];
      let totalM = 0, tie = false;
      const dv = cfg.circNivel ? rollupTo(view, cfg.circNivel) : leafRows(view);
      dv.forEach(t => {
        const M = Math.max(0, Math.floor(+t.escanos || 0));
        if (M <= 0) return;
        const votes = pids.map(pid => t.votes[pid] || 0);
        const r = allocate(Object.assign({ votes, blank: t.blancos || 0, M }, p));
        r.seats.forEach((s, i) => { seats[i] += s; });
        totalM += M; tie = tie || r.tie;
        districts.push({ t, res: r });
      });
      return { seats, districts, totalM, tie, mode: 'distritos' };
    }
    const agg = aggregate(view, pids);
    const M = Math.max(0, Math.floor(+cfg.seats || 0));
    const r = allocate(Object.assign({ votes: agg.votes, blank: agg.blank, M }, p));
    return { seats: r.seats, national: r, districts: [], totalM: M, tie: r.tie, mode: 'unica' };
  }

  /* ---------- Lijphart / Laakso-Taagepera / Gallagher ---------- */
  const nepOf = shares => { const q = sum(shares.map(p => p * p)); return q > 0 ? 1 / q : 0; };

  function systemIndices(votes, seats, blank = 0, includeBlank = false) {
    let v = votes.slice(), s = seats.slice();
    if (includeBlank) { v.push(blank); s.push(0); }
    const V = sum(v), S = sum(s);
    const pv = v.map(x => (V > 0 ? x / V : 0)), ps = s.map(x => (S > 0 ? x / S : 0));
    const nv = nepOf(pv), ns = S > 0 ? nepOf(ps) : 0;
    const gallagher = S > 0 ? Math.sqrt(0.5 * sum(pv.map((p, i) => Math.pow((p - ps[i]) * 100, 2)))) : null;
    const loosemore = S > 0 ? 0.5 * sum(pv.map((p, i) => Math.abs(p - ps[i]) * 100)) : null;
    const sorted = pv.slice().sort((a, b) => b - a);
    const rae = 1 - sum(pv.map(p => p * p));
    const hhi = sum(pv.map(p => p * p)) * 10000;
    const molinar = 1 + nv * nv * (sum(sorted.slice(1).map(p => p * p)));
    const c2 = (sorted[0] || 0) + (sorted[1] || 0);
    const sSorted = ps.slice().sort((a, b) => b - a);
    let k = 0, acc = 0;
    if (S > 0) { for (let i = 0; i < sSorted.length; i++) { acc += sSorted[i]; k++; if (acc > 0.5 + 1e-12) break; } }
    return { pv, ps, nv, ns, gallagher, loosemore, rae, hhi, molinar, c2, majorityK: S > 0 ? k : null, topSeatShare: sSorted[0] || 0, topVoteShare: sorted[0] || 0, V, S };
  }

  /* Concentración / dispersión de una distribución de votos */
  function concentration(votes) {
    const T = sum(votes), p = votes.map(v => (T > 0 ? v / T : 0)).sort((a, b) => b - a);
    const h = sum(p.map(x => x * x));
    return { T, hhi: h * 10000, nep: h > 0 ? 1 / h : 0, cr1: (p[0] || 0) * 100, cr2: ((p[0] || 0) + (p[1] || 0)) * 100, margin: ((p[0] || 0) - (p[1] || 0)) * 100 };
  }
  const meanSd = a => { const n = a.length; if (!n) return { mean: 0, sd: 0, cv: 0 }; const m = sum(a) / n, sd = Math.sqrt(sum(a.map(x => (x - m) * (x - m))) / n); return { mean: m, sd, cv: m > 0 ? sd / m : 0 }; };

  /* Modelo del producto de escaños (Taagepera & Shugart 1989): N_s ≈ (M·S)^(1/6) */
  const seatProductNs = (Mavg, S) => (Mavg > 0 && S > 0 ? Math.pow(Mavg * S, 1 / 6) : null);

  /* ---------- Rokkan / Pedersen ---------- */
  function pedersen(a, b) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    let s = 0; keys.forEach(k => { s += Math.abs((a[k] || 0) - (b[k] || 0)); });
    return 0.5 * s * 100;
  }
  function pearson(x, y) {
    const n = x.length; if (n < 3) return null;
    const mx = sum(x) / n, my = sum(y) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
    return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null;
  }
  function gini(xs) {
    const n = xs.length; if (!n) return null;
    const m = sum(xs) / n; if (m <= 0) return null;
    const a = xs.slice().sort((x, y) => x - y); let w = 0; for (let i = 0; i < n; i++) w += (i + 1) * a[i];
    return Math.max(0, 2 * w / (n * n * m) - (n + 1) / n);
  }
  const median = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  function robustZ(xs) {
    const m = median(xs), mad = median(xs.map(x => Math.abs(x - m))) * 1.4826;
    return xs.map(x => (mad > 0 ? (x - m) / mad : 0));
  }

  /* ---------- Forense electoral ---------- */
  function benford(values) {
    const cnt = new Array(9).fill(0); let n = 0;
    values.forEach(v => { v = Math.abs(Math.floor(v)); if (v >= 1) { const d = +String(v)[0]; cnt[d - 1]++; n++; } });
    const exp = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => Math.log10(1 + 1 / d));
    const obs = cnt.map(c => (n ? c / n : 0));
    const mad = n ? sum(obs.map((o, i) => Math.abs(o - exp[i]))) / 9 : null;
    const chi2 = n ? sum(cnt.map((c, i) => Math.pow(c - n * exp[i], 2) / (n * exp[i]))) : null;
    let verdict = null;
    if (mad !== null) verdict = mad <= 0.006 ? 'Conformidad cercana' : mad <= 0.012 ? 'Conformidad aceptable' : mad <= 0.015 ? 'Conformidad marginal' : 'No conformidad';
    return { n, cnt, obs, exp, mad, chi2, chi2Crit: 15.507, verdict };
  }
  function lastDigit(values) {
    const cnt = new Array(10).fill(0); let n = 0;
    values.forEach(v => { v = Math.abs(Math.floor(v)); if (v >= 10) { cnt[v % 10]++; n++; } });
    const chi2 = n ? sum(cnt.map(c => Math.pow(c - n / 10, 2) / (n / 10))) : null;
    return { n, cnt, chi2, chi2Crit: 16.919 };
  }

  /* ---------- SHA-256 síncrono (para sellos de integridad) ---------- */
  function sha256(str) {
    const bytes = new TextEncoder().encode(str);
    const primes = []; for (let c = 2; primes.length < 64; c++) { let ok = true; for (const p of primes) { if (p * p > c) break; if (c % p === 0) { ok = false; break; } } if (ok) primes.push(c); }
    const frac = x => x - Math.floor(x);
    const K = primes.map(p => Math.floor(frac(Math.cbrt(p)) * 4294967296) >>> 0);
    let H = primes.slice(0, 8).map(p => Math.floor(frac(Math.sqrt(p)) * 4294967296) >>> 0);
    const l = bytes.length, withPad = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    withPad.set(bytes); withPad[l] = 0x80;
    const dv = new DataView(withPad.buffer);
    dv.setUint32(withPad.length - 8, Math.floor((l * 8) / 4294967296)); dv.setUint32(withPad.length - 4, (l * 8) >>> 0);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    const w = new Uint32Array(64);
    for (let o = 0; o < withPad.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + mj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H = [a, b, c, d, e, f, g, h].map((x, i) => (H[i] + x) >>> 0);
    }
    return H.map(x => x.toString(16).padStart(8, '0')).join('');
  }

  const normName = s => (s || '').toString().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  /* ---------- Marco territorial colombiano (Ley 136/1994 y Ley 617/2000) ---------- */
  // Número de concejales por población (Ley 136 de 1994, arts. 21-22; verificar texto vigente)
  const CONCEJALES = [[5000, 7], [10000, 9], [20000, 11], [50000, 13], [100000, 15], [250000, 17], [1000000, 19], [Infinity, 21]];
  const concejales = pob => { for (const [lim, n] of CONCEJALES) if (pob <= lim) return n; return 21; };
  // Categoría municipal REFERENCIAL solo por población (la oficial exige además ICLD; Ley 617/2000 art. 2)
  const CATEGORIAS = [
    { id: 'Especial', min: 500001, max: Infinity, icld: '> 400.000' }, { id: '1', min: 100001, max: 500000, icld: '100.000 – 400.000' },
    { id: '2', min: 50001, max: 100000, icld: '50.000 – 100.000' }, { id: '3', min: 30001, max: 50000, icld: '30.000 – 50.000' },
    { id: '4', min: 20001, max: 30000, icld: '25.000 – 30.000' }, { id: '5', min: 10001, max: 20000, icld: '15.000 – 25.000' },
    { id: '6', min: 0, max: 10000, icld: '≤ 15.000' }
  ];
  const categoriaPob = pob => { const c = CATEGORIAS.find(x => pob >= x.min && pob <= x.max); return c ? c.id : '6'; };

  /* Curules de la Cámara por circunscripción territorial (código DANE) — Decreto 0719 de 2025, art. 2.3.1.3.1 (total 161).
     No incluye circunscripciones especiales (afro 2, indígena 1), internacional (1) ni transitorias de paz (16). */
  const CURULES_CAMARA = { '91': 2, '05': 17, '81': 2, '08': 7, '88': 2, '11': 18, '13': 6, '15': 6, '17': 5, '18': 2, '85': 2, '19': 4, '20': 4, '23': 5, '25': 7, '27': 2, '94': 2, '95': 2, '41': 4, '44': 2, '47': 5, '50': 3, '52': 5, '54': 5, '86': 2, '63': 3, '66': 4, '68': 7, '70': 3, '73': 6, '76': 13, '97': 2, '99': 2 };
  return { CURULES_CAMARA, sum, clamp, FORMULAS, divisorAlloc, quotaAlloc, quotaColAlloc, allocate, aggregate, allocateElection, leafRows, rollupTo, hierarchy,
           nepOf, systemIndices, concentration, meanSd, seatProductNs, pedersen, pearson, gini, median, robustZ, benford, lastDigit, sha256, normName,
           CONCEJALES, concejales, CATEGORIAS, categoriaPob };
})();
if (typeof module !== 'undefined') module.exports = Engine;
