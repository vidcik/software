/* Pruebas aleatorias del motor electoral contra implementaciones de referencia independientes.
   Uso: node tests/motor.test.js */
const E = require('../src/engine.js');
let s = 987654321; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; if (fail < 15) console.log('FALLA ' + m); } };
const sum = a => a.reduce((x, y) => x + y, 0);
const hasTie = (q) => { const t = q.slice().sort((a, b) => b - a); return false; };

// Referencias simples (fuerza bruta)
function refDiv(v, M, d) { const seats = v.map(() => 0); for (let k = 0; k < M; k++) { let b = -1, bq = -1; v.forEach((x, i) => { const q = x / d(seats[i]); if (q > bq + 1e-12) { bq = q; b = i; } }); if (b >= 0) seats[b]++; } return seats; }
function refQuota(v, M, quotaFn) { const T = sum(v), q = quotaFn(T, M), seats = v.map(x => Math.floor(x / q)); let left = M - sum(seats); const rem = v.map((x, i) => ({ i, r: x - seats[i] * q })).sort((a, b) => b.r - a.r); for (let k = 0; left > 0 && k < rem.length; k++, left--) seats[rem[k].i]++; return seats; }
function randVotes() { const p = ri(2, 9); return Array.from({ length: p }, () => rnd() < .15 ? 0 : ri(1, 500000)); }
// ¿hay empate real en el reparto? (si lo hay, solo se comprueba la suma)
function tieDiv(v, M, d) { const seats = v.map(() => 0); for (let k = 0; k < M; k++) { const qs = v.map((x, i) => x / d(seats[i])); const mx = Math.max(...qs); if (qs.filter(q => Math.abs(q - mx) < 1e-9).length > 1) return true; seats[qs.indexOf(mx)]++; } return false; }

for (let it = 0; it < 4000; it++) {
  const v = randVotes(), M = ri(1, 40);
  if (sum(v) === 0) continue;
  for (const [f, d] of [['dhondt', k => k + 1], ['sainte', k => 2 * k + 1], ['sainte_mod', k => k === 0 ? 1.4 : 2 * k + 1]]) {
    const r = E.allocate({ votes: v, M, formula: f });
    ok(sum(r.seats) === M, `${f}: suma ${sum(r.seats)} ≠ M ${M} votos ${v}`);
    if (!tieDiv(v, M, d)) ok(JSON.stringify(r.seats) === JSON.stringify(refDiv(v, M, d)), `${f} distinto de la referencia M=${M} v=${v} got=${r.seats} ref=${refDiv(v, M, d)}`);
    ok(r.seats.every((x, i) => x >= 0 && (v[i] > 0 || x === 0)), `${f}: curules negativas o a lista sin votos`);
  }
  for (const [f, q] of [['hare', (T, M) => T / M], ['droop', (T, M) => Math.floor(T / (M + 1)) + 1]]) {
    const r = E.allocate({ votes: v, M, formula: f });
    ok(sum(r.seats) === M, `${f}: suma ${sum(r.seats)} ≠ M ${M} v=${v}`);
    const rem = v.map((x, i) => x - Math.floor(x / q(sum(v), M)) * q(sum(v), M)).sort((a, b) => b - a);
    const sinEmpate = !rem.some((x, i) => i && Math.abs(x - rem[i - 1]) < 1e-9);
    if (sinEmpate) ok(JSON.stringify(r.seats) === JSON.stringify(refQuota(v, M, q)), `${f} distinto de la referencia M=${M} v=${v} got=${r.seats} ref=${refQuota(v, M, q)}`);
  }
  // Umbral: ninguna lista bajo el umbral recibe curules (salvo respaldo)
  const thr = ri(1, 10), r = E.allocate({ votes: v, M, formula: 'dhondt', thrType: 'pct_valid', thrValue: thr });
  ok(sum(r.seats) === M, `umbral: suma ${sum(r.seats)} ≠ M ${M}`);
  if (!r.fallback) ok(r.seats.every((x, i) => x === 0 || v[i] >= sum(v) * thr / 100 * (1 - 1e-9)), `umbral: lista bajo el umbral con curules v=${v} thr=${thr}% got=${r.seats}`);
  // Art. 263: M=1 mayoría; M=2 cuociente (30 %); M>=3 D'Hondt con umbral 50 % del cuociente
  const c = E.allocate({ votes: v, blank: ri(0, 20000), M, formula: 'colombia', thrType: 'pct_quota', thrValue: 50 });
  ok(sum(c.seats) === M, `colombia M=${M}: suma ${sum(c.seats)}`);
  ok(M !== 1 || c.effFormula === 'plural', 'colombia M=1 debe ser mayoría');
  ok(M !== 2 || c.effFormula === 'hare_col', 'colombia M=2 debe usar cuociente');
  ok(M < 3 || c.effFormula === 'dhondt', 'colombia M>=3 debe usar D\'Hondt');
}
// Índices: rangos y propiedades
for (let it = 0; it < 2000; it++) {
  const v = randVotes(); if (sum(v) === 0) continue; const T = sum(v), sh = v.map(x => x / T);
  const nep = E.nepOf(sh); ok(nep >= 1 - 1e-9 && nep <= v.filter(x => x > 0).length + 1e-9, `NEP fuera de rango ${nep} v=${v}`);
  ok(Math.abs(E.nepOf(sh) - 1 / sum(sh.map(x => x * x))) < 1e-9, 'NEP ≠ 1/Σp²');
  const g = E.gini(v); ok(g == null || (g >= -1e-9 && g <= 1), `Gini fuera de [0,1]: ${g}`);
  const w = randVotes(); const a = v.map(x => x / T), bT = sum(w) || 1, b = (v.length === w.length ? w : v).map(x => x / (v.length === w.length ? bT : T));
  const pd = E.pedersen(a, b); ok(pd >= -1e-9 && pd <= 100 + 1e-9, `Pedersen fuera de [0,100]: ${pd}`);
  ok(Math.abs(E.pedersen(a, a)) < 1e-9, 'Pedersen(a,a) debe ser 0');
}
// SHA-256 contra la implementación de Node
const crypto = require('crypto');
for (let i = 0; i < 200; i++) { const str = Array.from({ length: ri(0, 300) }, () => String.fromCharCode(ri(32, 0x24F))).join('') + (i % 7 === 0 ? '😀é' : ''); ok(E.sha256(str) === crypto.createHash('sha256').update(str, 'utf8').digest('hex'), 'SHA-256 distinto de Node para: ' + str.slice(0, 20)); }
console.log(fail ? `\n${fail} FALLAS de ${n} comprobaciones` : `\nTODO OK (${n} comprobaciones)`); process.exit(fail ? 1 : 0);
