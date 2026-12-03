/* c11 круг 11: семья F — доп. лесенки только при доле кэша в счёте монеты ≥ x на день выставления (резерв «простаивает»). */
const B = require('./c11_lib.js'); B.tee('r11');
const { pv, scl, scr } = B; const W0 = B.W0;
const F = (s, x) => pv({ wickX: [1, 2].map((ph) => ({ ...W0, lv: scl(s), every: 3, phase: ph, multS: x ? ({ cash, units, p }) => (cash / (cash + units * p) >= x ? 1 : 0) : undefined })) });
const res = [];
for (const s of [0.5, 0.75, 1]) for (const x of [0.2, 0.35, 0.5, 0.65]) { const r = scr(`F s${s} кэш≥${x}`, F(s, x), { w: 16 }); res.push({ s, x, tune: r.tune, pfh1: r.p.h1 }); }
console.log('\nподбор (отбор + h1 стенда | h1 портфеля):'); for (const s of [0.5, 0.75, 1]) console.log(`s${s}: ` + res.filter((r) => r.s === s).map((r) => `x${r.x} ${r.tune.toFixed(3)}|${r.pfh1.toFixed(3)}`).join('  '));
