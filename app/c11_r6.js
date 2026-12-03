/* c11 круг 6: «скользящие лесенки» — каждый день новая лесенка −25/−40/−60% от вчерашнего закрытия, живёт D дней (= D ловушек раз в D дней с фазами 0…D−1), доля m/D. Сетка D × m. */
const B = require('./c11_lib.js'); B.tee('r6');
const { pv, scl, scr } = B; const W0 = B.W0;
const roll = (D, m) => { const lv = scl(m / D); return pv({ wick: { lv, every: D, phase: 0 }, wickX: [...Array(D - 1).keys()].map((k) => ({ ...W0, lv, every: D, phase: k + 1 })) }); };
const res = [];
for (const D of [2, 3, 4, 5]) for (const m of [1.5, 2, 2.5, 3]) { const r = scr(`D${D} ×${m}`, roll(D, m), { w: 9 }); res.push({ D, m, tune: r.tune, pfh1: r.p.h1, ok: !r.r.sx.length, n: r.r.n100.m, pf: r.p.med, p10: r.p.p10 }); }
console.log('\nподбор (отбор + h1 стенда | h1 портфеля):'); for (const D of [2, 3, 4, 5]) console.log(`D${D}: ` + res.filter((x) => x.D === D).map((x) => `×${x.m} ${x.tune.toFixed(3)}|${x.pfh1.toFixed(3)}`).join('  '));
module.exports = { roll };
