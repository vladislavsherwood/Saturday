/* c11 круг 8: семья F + запрет доп. лесенок в зоне пампа (рост от 90-дн. минимума up90 > U% на день выставления). Основная лесенка combo8 не меняется. */
const B = require('./c11_lib.js'); B.tee('r8');
const { pv, scl, scr } = B; const W0 = B.W0;
const F = (s, U = Infinity) => pv({ wickX: [1, 2].map((ph) => ({ ...W0, lv: scl(s), every: 3, phase: ph, mult: (X, j) => (X.ind.up90[j] > U ? 0 : 1) })) });
const res = [];
for (const s of [0.5, 0.75, 1]) for (const U of [150, 200, 300, 400, 600]) { const r = scr(`F s${s} U${U}`, F(s, U), { w: 13 }); res.push({ s, U, tune: r.tune, pfh1: r.p.h1 }); }
console.log('\nподбор (отбор + h1 стенда | h1 портфеля):'); for (const s of [0.5, 0.75, 1]) console.log(`s${s}: ` + res.filter((x) => x.s === s).map((x) => `U${x.U} ${x.tune.toFixed(3)}|${x.pfh1.toFixed(3)}`).join('  '));
module.exports = { F };
