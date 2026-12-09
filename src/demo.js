/* =====================================================================
   DATOS DE DEMOSTRACIÓN  — 100 % SINTÉTICOS (partidos y votos ficticios)
   Sirven para explorar el software. NO son resultados oficiales.
   ===================================================================== */
const Demo = (() => {
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // código DANE, nombre, región, centro/periferia, urbano/rural, censo aprox. (miles, ilustrativo)
  const DEPTS = [
    ['05', 'Antioquia', 'Andina', 'Centro', 'Urbano', 5000], ['08', 'Atlántico', 'Caribe', 'Centro', 'Urbano', 1900],
    ['11', 'Bogotá D.C.', 'Andina', 'Centro', 'Urbano', 5800], ['13', 'Bolívar', 'Caribe', 'Periferia', 'Urbano', 1600],
    ['15', 'Boyacá', 'Andina', 'Centro', 'Rural', 950], ['17', 'Caldas', 'Andina', 'Centro', 'Urbano', 780],
    ['18', 'Caquetá', 'Amazonía', 'Periferia', 'Rural', 330], ['19', 'Cauca', 'Pacífica', 'Periferia', 'Rural', 1000],
    ['20', 'Cesar', 'Caribe', 'Periferia', 'Rural', 850], ['23', 'Córdoba', 'Caribe', 'Periferia', 'Rural', 1300],
    ['25', 'Cundinamarca', 'Andina', 'Centro', 'Urbano', 2100], ['27', 'Chocó', 'Pacífica', 'Periferia', 'Rural', 340],
    ['41', 'Huila', 'Andina', 'Centro', 'Rural', 880], ['44', 'La Guajira', 'Caribe', 'Periferia', 'Rural', 600],
    ['47', 'Magdalena', 'Caribe', 'Periferia', 'Rural', 960], ['50', 'Meta', 'Orinoquía', 'Periferia', 'Urbano', 800],
    ['52', 'Nariño', 'Pacífica', 'Periferia', 'Rural', 1300], ['54', 'Norte de Santander', 'Andina', 'Periferia', 'Urbano', 1100],
    ['63', 'Quindío', 'Andina', 'Centro', 'Urbano', 460], ['66', 'Risaralda', 'Andina', 'Centro', 'Urbano', 700],
    ['68', 'Santander', 'Andina', 'Centro', 'Urbano', 1700], ['70', 'Sucre', 'Caribe', 'Periferia', 'Rural', 650],
    ['73', 'Tolima', 'Andina', 'Centro', 'Rural', 1100], ['76', 'Valle del Cauca', 'Pacífica', 'Centro', 'Urbano', 3600],
    ['81', 'Arauca', 'Orinoquía', 'Periferia', 'Rural', 200], ['85', 'Casanare', 'Orinoquía', 'Periferia', 'Rural', 290],
    ['86', 'Putumayo', 'Amazonía', 'Periferia', 'Rural', 260], ['88', 'San Andrés y Providencia', 'Insular', 'Periferia', 'Urbano', 55],
    ['91', 'Amazonas', 'Amazonía', 'Periferia', 'Rural', 55], ['94', 'Guainía', 'Amazonía', 'Periferia', 'Rural', 28],
    ['95', 'Guaviare', 'Amazonía', 'Periferia', 'Rural', 80], ['97', 'Vaupés', 'Amazonía', 'Periferia', 'Rural', 25],
    ['99', 'Vichada', 'Orinoquía', 'Periferia', 'Rural', 70]
  ];

  // sigla, nombre, color, bloque, logit base por elección [2018, 2022, 2026] (null = no compite)
  const PARTIES = [
    ['FSO', 'Frente Social', '#e05a6d', 'Izquierda', [0.0, 0.5, 0.65]],
    ['PAC', 'Pacto Ciudadano', '#f0a04b', 'Izquierda', [0.2, 0.35, 0.15]],
    ['REN', 'Movimiento Renovación', '#2fa89a', 'Centro', [0.5, 0.3, 0.45]],
    ['COR', 'Coalición Regional', '#9cc77f', 'Centro', [0.35, 0.3, 0.1]],
    ['UNR', 'Unión Republicana', '#4f86c6', 'Derecha', [0.7, 0.45, 0.35]],
    ['TRA', 'Partido Tradición', '#8b6bc4', 'Derecha', [0.6, 0.5, 0.55]],
    ['IND', 'Independientes', '#8d99ae', 'Otros', [-0.6, -0.3, -0.1]],
    ['ALM', 'Alianza Municipal', '#e9c46a', 'Otros', [0.1, -0.1, null]],
    ['NVO', 'Nuevo Horizonte', '#22b8cf', 'Centro', [null, null, 0.2]]
  ];
  const ELECS = [
    { name: 'Cámara (demo) 2018', date: '2018-03-11', turn: 0.0, grow: 0.92 },
    { name: 'Cámara (demo) 2022', date: '2022-03-13', turn: 0.04, grow: 1.0 },
    { name: 'Cámara (demo) 2026', date: '2026-03-08', turn: 0.03, grow: 1.06 }
  ];
  const urbEff = { FSO: .35, PAC: .1, REN: .3, COR: -.3, UNR: .1, TRA: -.05, IND: .1, ALM: -.1, NVO: .25 };
  const regEff = {
    Caribe: { PAC: .5, COR: .3, TRA: .2 }, Pacífica: { FSO: .25, REN: -.1 }, Andina: { UNR: .3, TRA: .2, REN: .2 },
    Orinoquía: { UNR: .3, TRA: .4 }, Amazonía: { IND: .4, COR: .3 }, Insular: { COR: .8 }
  };
  const turnReg = { Andina: .52, Caribe: .43, Pacífica: .40, Orinoquía: .46, Amazonía: .38, Insular: .35 };

  function build(uid) {
    const rnd = mulberry32(20260308);
    const persist = {}; DEPTS.forEach(d => PARTIES.forEach(p => { persist[d[0] + p[0]] = gauss(rnd) * 0.28; }));
    return ELECS.map((E, ei) => {
      const parties = PARTIES.filter(p => p[4][ei] !== null).map(p => ({ id: uid(), sigla: p[0], nombre: p[1], color: p[2], bloque: p[3] }));
      const territories = DEPTS.map(d => {
        const [code, name, reg, cp, ur, censoK] = d;
        const censo = Math.round(censoK * 1000 * E.grow * (1 + gauss(rnd) * 0.01));
        const turn = Math.min(0.9, Math.max(0.2, (turnReg[reg] || 0.45) + E.turn + gauss(rnd) * 0.03));
        const nul = 0.02 + rnd() * 0.015, nm = 0.01 + rnd() * 0.008, bla = (cp === 'Centro' ? 0.035 : 0.025) + rnd() * 0.025;
        const logits = parties.map(pp => {
          const base = PARTIES.find(x => x[0] === pp.sigla)[4][ei];
          const u = ur === 'Urbano' ? 1 : -1;
          return 1.8 * (base + u * (urbEff[pp.sigla] || 0) + ((regEff[reg] || {})[pp.sigla] || 0) + persist[code + pp.sigla] + gauss(rnd) * 0.12);
        });
        const mx = Math.max(...logits), ex = logits.map(l => Math.exp(l - mx)), se = ex.reduce((a, b) => a + b, 0);
        const shares = ex.map(x => x / se);
        const votantes0 = Math.round(censo * turn);
        const validParty = votantes0 * (1 - nul - nm - bla);
        const votes = {}; parties.forEach((p, i) => { votes[p.id] = Math.round(validParty * shares[i]); });
        const t = {
          id: uid(), codigo: code, nombre: name, nivel: 'departamento', padre: '', pob: 0, icld: 0,
          censo, blancos: Math.round(votantes0 * bla), nulos: Math.round(votantes0 * nul), nm: Math.round(votantes0 * nm),
          mesasTot: Math.max(2, Math.round(censo / 350)), mesasInf: 0, escanos: Engine.CURULES_CAMARA[d[0]] || 2, cp, ur, reg, votes
        };
        t.mesasInf = t.mesasTot;
        t.votantes = Object.values(votes).reduce((a, b) => a + b, 0) + t.blancos + t.nulos + t.nm;
        return t;
      });
      if (ei === 2) {   // anomalías sembradas (solo 2026) para ensayar la Auditoría
        const vich = territories.find(t => t.codigo === '99'), unr = parties.find(p => p.sigla === 'UNR');
        const tot = Object.values(vich.votes).reduce((a, b) => a + b, 0);
        Object.keys(vich.votes).forEach(k => { vich.votes[k] = Math.round(tot * 0.014); });
        vich.votes[unr.id] = Math.round(tot * 0.916);
        vich.votantes = Object.values(vich.votes).reduce((a, b) => a + b, 0) + vich.blancos + vich.nulos + vich.nm;
        vich.censo = Math.round(vich.votantes / 0.97);
        const gua = territories.find(t => t.codigo === '94'); gua.votantes += 350;
      }
      return {
        id: uid(), name: E.name, date: E.date, tipo: 'Corporación (proporcional)',
        desc: 'Datos sintéticos de demostración (partidos y cifras ficticios). Reglas de la Cámara: art. 263 C.P. (1 curul → mayoría; 2 curules → cuociente con 30 %; 3 o más → cifra repartidora con umbral de 50 % del cuociente). Escaños por departamento ilustrativos: 2 + 1 por cada 365 mil del censo. La elección 2026 incluye 2 anomalías sembradas (Vichada y Guainía) para ensayar la Auditoría.',
        cfg: { mode: 'distritos', formula: 'colombia', seats: 100, thrType: 'pct_quota', thrValue: 50, blankValid: true, idxBlank: false, circNivel: 'departamento' },
        parties, territories, actas: [], seals: []
      };
    });
  }
  return { build };
})();
