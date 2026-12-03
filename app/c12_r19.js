/* c12 круг 19: усиления лесенок, лучшие в рамке (А), — в рамке (Б) (очередь по цене, база F75p в очереди). */
const B = require('./c12_lib.js'); B.tee('r19'); const W0 = B.W0, CA = B.CA;
const O = (p, o = {}) => ({ ...p, ord: 1, ...o });
const mainM = (p, m) => ({ ...p, wick: { ...p.wick, lv: W0.lv.map(([k, f], q) => [k, +(f * m[q]).toFixed(6)]) } });
const V = [['F100p + осн ×1,5/1/1,5', mainM(CA.F(1), [1.5, 1, 1.5])], ['F75p + осн −60% ×1,5', mainM(B.F75p, [1, 1, 1.5])]];
for (const [nm, p] of V) { B.setBase(B.F75p); B.scr(nm + ' (А)', p, { w: 34 }); B.setBase(O(B.F75p)); B.scr(nm + ' (Б)', O(p), { w: 34 }); B.scr(nm + ' (Б, резерв −40/−60)', O(p, { ear: 1, earK: 0.4 }), { w: 34 }); }
console.log('вариантов: 6');
