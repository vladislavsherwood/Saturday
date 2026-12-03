/* c11 круг 7: семья F — лесенка combo8 (фаза 0) без изменений + доп. лесенки в фазах 1 и 2 (раз в 3 дня) с долями s × 15/25/35; вариант — доп. лесенки только у монет старше A дн. */
const B = require('./c11_lib.js'); B.tee('r7');
const { pv, scl, scr } = B; const W0 = B.W0;
const F = (s, A = 60, D = 3) => pv({ wickX: [...Array(D - 1).keys()].map((k) => ({ ...W0, lv: scl(s), every: D, phase: k + 1, age: A })) });
const res = [];
for (const A of [60, 365]) for (const s of [0.25, 0.5, 0.75, 1]) { const r = scr(`F s${s} A${A}`, F(s, A), { w: 13 }); res.push({ A, s, tune: r.tune, pfh1: r.p.h1 }); }
console.log('\nподбор (отбор + h1 стенда | h1 портфеля):'); for (const A of [60, 365]) console.log(`A${A}: ` + res.filter((x) => x.A === A).map((x) => `s${x.s} ${x.tune.toFixed(3)}|${x.pfh1.toFixed(3)}`).join('  '));
module.exports = { F };
