/* c11 круг 12: семья F — (а) доп. лесенки не тратят долг отложенной паники (pan 'protect'); (б) доли уровней доп. лесенок раздельно: −25% × s25, −40/−60% × s. */
const B = require('./c11_lib.js'); B.tee('r12');
const { pv, scr } = B; const W0 = B.W0;
const F = (s25, s, o = {}) => pv({ wickX: [1, 2].map((ph) => ({ ...W0, lv: W0.lv.map(([k, f], q) => [k, +(f * (q === 0 ? s25 : s)).toFixed(6)]), every: 3, phase: ph, ...o })) });
for (const s of [0.5, 0.75, 1]) scr(`F s${s} protect`, F(s, s, { pan: 'protect' }), { w: 18 });
for (const s25 of [0.25, 0.5]) for (const s of [0.75, 1, 1.5]) scr(`F −25×${s25} −40/60×${s}`, F(s25, s), { w: 18 });
