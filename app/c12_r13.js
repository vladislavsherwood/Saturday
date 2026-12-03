/* c12 круг 13: в исполнимой очереди резерв только под самые глубокие уровни основной (pol.earK — от какой глубины), и основная с уровнем −75%. Подбор. */
const B = require('./c12_lib.js'); B.tee('r13'); const W0 = B.W0;
const O = (p, o = {}) => ({ ...p, ord: 1, ...o });
const V = [['контроль F75p очередь', O(B.F75p)]];
for (const k of [0.4, 0.6]) for (const e of [0.5, 1]) V.push([`резерв под ≥${k * 100}% ×${e}`, O(B.F75p, { ear: e, earK: k })]);
const deep = (p, f) => ({ ...p, wick: { ...p.wick, lv: [...W0.lv, [0.75, f]] } });
for (const f of [0.2, 0.35]) V.push([`осн +уровень −75% ${f}, резерв ≥60%`, O(deep(B.F75p, f), { ear: 1, earK: 0.6 })]);
const rows = []; for (const [nm, p] of V) { const r = B.tuneOnly(nm, p, { pfh1: true, w: 34 }); rows.push(r); }
console.log('вариантов:', V.length);
