const E = require('./src/engine.js'); const assert=require('assert'); const crypto=require('crypto');
const v=[100000,80000,30000,20000];
assert.deepStrictEqual(E.allocate({votes:v,M:8,formula:'dhondt'}).seats,[4,3,1,0]);
assert.deepStrictEqual(E.allocate({votes:v,M:8,formula:'hare'}).seats,[3,3,1,1]);
assert.deepStrictEqual(E.allocate({votes:v,M:8,formula:'droop'}).seats,[4,3,1,0]);
assert(E.allocate({votes:[100,50,50],M:2,formula:'dhondt'}).tie);
assert.deepStrictEqual(E.allocate({votes:v,M:8,formula:'plural'}).seats,[8,0,0,0]);
let r=E.allocate({votes:v,M:8,formula:'dhondt',thrType:'pct_valid',thrValue:10}); assert.deepStrictEqual(r.eligible,[true,true,true,false]);
// ---- Colombia ----
// Concejo de 500 votos válidos, M=7, umbral 50% cuociente: cuociente=500/7=71.43, umbral=35.71
r=E.allocate({votes:[190,135,90,45,20],blank:20,M:7,formula:'colombia',thrType:'pct_quota',thrValue:50,blankValid:true});
assert.strictEqual(r.effFormula,'dhondt'); assert(Math.abs(r.thrVotes-500/7/2)<1e-9); assert.deepStrictEqual(r.eligible,[true,true,true,true,false]);
assert.strictEqual(E.sum(r.seats),7); assert.strictEqual(r.seats[4],0); console.log('concejo 500 votos',r.seats,'cifra',r.divisor.toFixed(2));
// M=1 -> mayoritaria
r=E.allocate({votes:[10,30,20],M:1,formula:'colombia',thrType:'pct_quota',thrValue:50}); assert.deepStrictEqual(r.seats,[0,1,0]); assert.strictEqual(r.effFormula,'plural');
// M=2 -> cuociente con umbral 30% del cuociente (válidos 1000, cuociente 500, umbral 150)
r=E.allocate({votes:[600,300,80,10],blank:10,M:2,formula:'colombia',thrType:'pct_quota',thrValue:50,blankValid:true});
assert.strictEqual(r.effFormula,'hare_col'); assert.strictEqual(r.thrVotes,150); assert.deepStrictEqual(r.eligible,[true,true,false,false]);
assert.deepStrictEqual(r.seats,[1,1,0,0]); // 600/500=1 (r100), 300/500=0 (r300) -> segundo por residuo mayor
// M=2: una lista con 2 cuocientes
r=E.allocate({votes:[1000,100],M:2,formula:'colombia'}); assert.deepStrictEqual(r.seats,[2,0]);
// Senado: 3% de válidos, M=100
r=E.allocate({votes:[500000,300000,100000,60000,30000,10000],blank:0,M:100,formula:'colombia',thrType:'pct_valid',thrValue:3}); assert.deepStrictEqual(r.eligible,[true,true,true,true,true,false]); assert.strictEqual(E.sum(r.seats),100);
// Sin lista sobre el umbral -> reparten todas
r=E.allocate({votes:[10,10,10,10],blank:200,M:3,formula:'colombia',thrType:'pct_quota',thrValue:50,blankValid:true}); assert(r.fallback); assert.strictEqual(E.sum(r.seats),3);
// ---- Jerarquía ----
const mk=(codigo,nivel,padre,votes,esc)=>({codigo,nivel,padre,votes,blancos:0,nulos:0,nm:0,censo:100,votantes:votes.a+votes.b,mesasTot:1,mesasInf:1,escanos:esc||0});
const view=[mk('05','departamento','',{a:0,b:0},3),mk('05001','municipio','05',{a:60,b:40}),mk('05002','municipio','05',{a:10,b:90}),mk('08','departamento','',{a:5,b:5},2),mk('11','departamento','',{a:1,b:2},0)];
assert.strictEqual(E.leafRows(view).length,4); // 05 es padre -> excluido
const ag=E.aggregate(view,['a','b']); assert.deepStrictEqual(ag.votes,[76,137]);
const ru=E.rollupTo(view,'departamento'); assert.strictEqual(ru.length,3); assert.deepStrictEqual([ru[0].votes.a,ru[0].votes.b],[70,130]); assert.strictEqual(ru[0].escanos,3);
const ae=E.allocateElection({mode:'distritos',circNivel:'departamento',formula:'colombia',thrType:'pct_quota',thrValue:50,blankValid:true},view,['a','b']); assert.strictEqual(ae.totalM,5);
// concejales y categorías
assert.strictEqual(E.concejales(4500),7); assert.strictEqual(E.concejales(5001),9); assert.strictEqual(E.concejales(2000000),21); assert.strictEqual(E.categoriaPob(10000),'6'); assert.strictEqual(E.categoriaPob(500001),'Especial');
// índices y hash
let ix=E.systemIndices([40,30,20,10],[45,30,15,10]); assert(Math.abs(ix.gallagher-5)<1e-9);
assert(Math.abs(E.concentration([50,50]).hhi-5000)<1e-9);
for (const s of ['', 'abc', 'ñandú ✓'.repeat(40)]) assert.strictEqual(E.sha256(s), crypto.createHash('sha256').update(s).digest('hex'));
console.log('OK');
{ const t = require("./src/engine.js").CURULES_CAMARA, n = Object.values(t).reduce((a, b) => a + b, 0); if (n !== 161 || Object.keys(t).length !== 33) throw new Error('Curules Cámara: ' + n); console.log('curules Cámara 161 OK'); }
