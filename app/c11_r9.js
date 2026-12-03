/* c11 круг 9: семья F — какие уровни нужны в доп. лесенках (все три / только −40, −60 / только −60), доля s. */
const B = require('./c11_lib.js'); B.tee('r9');
const { pv, scr } = B; const W0 = B.W0;
const F = (s, idx) => pv({ wickX: [1, 2].map((ph) => ({ ...W0, lv: idx.map((q) => [W0.lv[q][0], +(W0.lv[q][1] * s).toFixed(6)]), every: 3, phase: ph })) });
const res = [];
for (const [nm, idx] of [['−40/−60', [1, 2]], ['−60', [2]], ['−25/−40', [0, 1]]]) for (const s of [0.5, 0.75, 1, 1.5]) { const r = scr(`F ${nm} s${s}`, F(s, idx), { w: 16 }); res.push({ nm, s, tune: r.tune, pfh1: r.p.h1 }); }
console.log('\nподбор (отбор + h1 стенда | h1 портфеля):'); for (const nm of ['−40/−60', '−60', '−25/−40']) console.log(`${nm}: ` + res.filter((x) => x.nm === nm).map((x) => `s${x.s} ${x.tune.toFixed(3)}|${x.pfh1.toFixed(3)}`).join('  '));
