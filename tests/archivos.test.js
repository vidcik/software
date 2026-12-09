/* Importa archivos CSV "difíciles" y revisa que no haya errores ni textos NaN/undefined/Infinity en ninguna pestaña.
   Uso: NODE_PATH=$(npm root -g) node tests/archivos.test.js */
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
const H = 'codigo;nombre;nivel;codigo_padre;censo;blancos;nulos;no_marcados;mesas_tot;escanos;ALF;BET;GAM';
const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
const CASOS = {
  'normal (;)': H + '\n' + rows(20, i => `${i};T${i};municipio;;1000;${i};2;1;3;5;${100 + i};${50 + i};${30}`),
  'separado por comas y campos entrecomillados': 'codigo,nombre,blancos,ALF,BET\n' + rows(10, i => `${i},"Mun, ${i} ""grande""",${i},${100 * i},${50}`),
  'separado por tabuladores': 'codigo\tnombre\tALF\tBET\n' + rows(10, i => `${i}\tT${i}\t${10 * i}\t5`),
  'coma decimal y miles con punto': 'codigo;nombre;ALF;BET\n' + rows(10, i => `${i};T${i};1.${String(i).padStart(3, '0')};2.500,5`),
  'miles con espacio': 'codigo;nombre;ALF;BET\n' + rows(5, i => `${i};T${i};1 234;5 678`),
  'BOM y CRLF con líneas vacías': '﻿' + H.replace(/;/g, ';') + '\r\n\r\n' + rows(8, i => `${i};T${i};municipio;;100;1;1;1;1;3;10;20;30`).replace(/\n/g, '\r\n') + '\r\n\r\n\r\n',
  'encabezados con tildes y mayúsculas': 'Código;Nombre;Votos Blancos;NO MARCADOS;Población;ALF\n' + rows(6, i => `${i};T${i};${i};1;5000;${10 * i}`),
  'solo nombre y partidos': 'nombre;ALF;BET\n' + rows(6, i => `T${i};${i * 7};${i * 3}`),
  'valores negativos, texto y vacíos': 'codigo;nombre;ALF;BET;blancos\n1;A;-50;abc;\n2;B;;n/d;-3\n3;C;1e3;0x10;NaN\n4;D;Infinity;-Infinity;5',
  'códigos duplicados': 'codigo;nombre;ALF\n1;A;10\n1;A;20\n1;A;30',
  'solo encabezado': 'codigo;nombre;ALF',
  'archivo vacío': '',
  'una sola columna': 'nombre\nA\nB',
  '200 partidos': 'codigo;nombre;' + Array.from({ length: 200 }, (_, i) => 'P' + (i + 10)).join(';') + '\n' + rows(5, i => `${i};T${i};` + Array.from({ length: 200 }, (_, k) => (i + k) % 9).join(';')),
  'textos larguísimos y emojis': 'codigo;nombre;ALF\n1;' + 'X'.repeat(5000) + ';5\n2;😀🗳️ Ñandú;7',
  'jerarquía con padres inexistentes y ciclos': 'codigo;nombre;nivel;codigo_padre;ALF;BET\nA;A;municipio;B;10;5\nB;B;municipio;A;20;5\nC;C;puesto;ZZZ;5;5\nD;D;puesto;D;5;5',
  'todos los votos en cero': 'codigo;nombre;ALF;BET\n1;A;0;0\n2;B;0;0',
  'números enormes': 'codigo;nombre;ALF;BET\n1;A;99999999999999999999;5\n2;B;1e308;5',
  'partidos con sigla repetida en distinto caso': 'codigo;nombre;alf;ALF;Alf\n1;A;1;2;3',
  'lat/lon con coma y fuera de rango': 'codigo;nombre;lat;lon;ALF\n1;A;4,60;-74,10;5\n2;B;999;-999;5\n3;C;abc;;5',
  'solo espacios y saltos': '   \n\n  \n'
};
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(); const bad = /NaN|undefined|Infinity|\[object|null%/;
  for (const [nombre, csv] of Object.entries(CASOS)) for (const modo of ['replace', 'merge']) {
    const p = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(URL); await p.waitForTimeout(150);
    await p.click('[data-tab="data"]'); await p.evaluate(() => document.querySelector('[data-dsub="io"]').click());
    await p.evaluate(([t, m]) => { document.querySelector('#csvText').value = t; document.querySelector('#impMode').value = m; }, [csv, modo]);
    await p.evaluate(() => { try { document.querySelector('[data-act="importCsv"]').click(); } catch (e) { } }); await p.waitForTimeout(300);
    const textos = [];
    for (const t of ['panel', 'data', 'col', 'pue', 'conv', 'lij', 'hist', 'geo', 'audit']) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(60); const tx = await p.innerText('#content'); const m = tx.match(bad); if (m) textos.push(t + ':' + m[0] + ' «' + tx.slice(Math.max(0, tx.indexOf(m[0]) - 30), tx.indexOf(m[0]) + 20).replace(/\s+/g, ' ') + '»'); }
    ok(!errs.length && !textos.length, `${nombre} [${modo}]` + (errs.length ? ' ERR: ' + errs[0] : '') + (textos.length ? ' TEXTO: ' + textos.slice(0, 2).join(' | ') : ''));
    await p.close();
  }
  await b.close(); console.log(fail ? `\n${fail} FALLAS` : '\nTODO OK'); process.exit(fail ? 1 : 0);
})();
