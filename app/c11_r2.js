/* c11 круг 2: W15 по уровням — какой уровень даёт прибавку и что ломает FARTCOIN (сетка множителей уровней −25/−40/−60). */
const B = require('./c11_lib.js'); B.tee('r2');
const { pv, scr } = B; const lv = B.W0.lv;
const M = (a, b, c) => pv({ wick: { lv: [[lv[0][0], lv[0][1] * a], [lv[1][0], lv[1][1] * b], [lv[2][0], lv[2][1] * c]] } });
const out = [];
for (const a of [1, 1.5, 2]) for (const b of [1, 1.5, 2]) for (const c of [1, 1.5, 2]) { if (a === 1 && b === 1 && c === 1) continue; out.push(scr(`×${a}/${b}/${c}`, M(a, b, c), { w: 14 })); }
console.log(`вариантов ${out.length}`);
