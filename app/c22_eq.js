/* c22: проверка равенства движков без новых полей: node c22_eq.js c11 | c22 — печатает контрольные суммы (стенд по всем монетам и сдвигам, портфель) для F75p и combo8. */
const mode = process.argv[2] || 'c22';
let B; if (mode === 'c11') { require('./c22_data.js'); B = require('./c11_lib.js'); } else B = require('./c22_lib.js');
const PT = mode === 'c11' ? require('./c11_port.js') : require('./c22_port.js');
const CA = require('./c11_cands.js');
let s = 0, n = 0; for (const pol of [B.POLU, CA.ALL.F75p]) for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of B.L.G[g]) for (const lag of [0, 1]) { s += Math.log1p(B.P.edge(X, B.C.mini, lag, 'full', false, pol).e / 100); n++; }
let p = 0; for (const pol of [B.POLU, CA.ALL.F75p]) for (const t of B.PF.SF) { const r = PT.port(B.PF.USER, B.C.mini, pol, { t0: t, lag: 0 }); p += Math.log(r.val / r.inv); }
console.log(mode, n, s.toFixed(9), p.toFixed(9));
