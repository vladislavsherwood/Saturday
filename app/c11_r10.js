/* c11 круг 10: семья F — доп. лесенки не ставятся, если combo8 продавал монету в последние N дней (до дня выставления включительно). Основная лесенка combo8 — как есть. */
const B = require('./c11_lib.js'); B.tee('r10');
const { pv, scl, scr } = B; const W0 = B.W0;
const PT = B.PT;
// индикатор: день продажи по правилам combo8 (знак доли сработавшего правила)
const ALLX = new Set([...Object.values(B.L.G).flat(), ...B.PF.USER.map((u) => u.X)]);
for (const X of ALLX) { const R = PT.compile(X, B.C.mini.rules), o = new Float64Array(X.n); for (let j = 0; j < X.n; j++) { const q = PT.decide(R, j); o[j] = q >= 0 && (R[q].act < 0 || R[q].r.sellU) ? 1 : 0; } X.ind.c11_sell = o; }
const lastSell = (X, j, N) => { const s = X.ind.c11_sell; for (let k = Math.max(0, j - N + 1); k <= j; k++) if (s[k] > 0) return true; return false; };
const F = (s, N) => pv({ wickX: [1, 2].map((ph) => ({ ...W0, lv: scl(s), every: 3, phase: ph, mult: N ? (X, j) => (lastSell(X, j, N) ? 0 : 1) : undefined })) });
const res = [];
for (const s of [0.5, 0.75, 1]) for (const N of [1, 3, 7, 14, 30]) { const r = scr(`F s${s} N${N}`, F(s, N), { w: 12 }); res.push({ s, N, tune: r.tune, pfh1: r.p.h1 }); }
console.log('\nподбор (отбор + h1 стенда | h1 портфеля):'); for (const s of [0.5, 0.75, 1]) console.log(`s${s}: ` + res.filter((x) => x.s === s).map((x) => `N${x.N} ${x.tune.toFixed(3)}|${x.pfh1.toFixed(3)}`).join('  '));
module.exports = { F, lastSell };
