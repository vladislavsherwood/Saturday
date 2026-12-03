/* c11: кандидаты (политики поверх POLU) — общий список для стендов. */
const B = require('./c11_lib.js'); const W0 = B.W0;
const X3 = (s, o = {}, lv = W0.lv, phs = [1, 2]) => phs.map((ph) => ({ ...W0, lv: lv.map(([k, f]) => [k, +(f * s).toFixed(6)]), every: 3, phase: ph, pan: 'protect', ...o }));
const F = (s, o = {}, lv, mainPh = 0) => { const phs = [0, 1, 2].filter((p) => p !== mainPh); return B.pv({ wick: { phase: mainPh }, wickX: X3(s, o, lv, phs) }); };
const ALL = { F75p: F(0.75), F50p: F(0.5), F100p: F(1), W15: B.pv({ wick: { lv: B.scl(1.5) } }) };
const pick = (s) => { if (!s) return { F75p: ALL.F75p }; const o = {}; for (const k of s.split(',')) o[k] = ALL[k]; return o; };
module.exports = { X3, F, ALL, pick };
