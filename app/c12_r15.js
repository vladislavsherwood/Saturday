/* c12 круг 15: одна лесенка (без перерасхода, порядок не важен) с опорной ценой «максимум закрытий последних d дней», обновление каждый день / раз в 3 дня, доли ×m. Подбор. */
const B = require('./c12_lib.js'); B.tee('r15');
const refMax = (d) => (X, j) => { let m = -Infinity; for (let k = 0; k < d; k++) if (j - k >= 0) m = Math.max(m, X.c[j - k]); return m; };
const V = []; for (const ev of [1, 3]) for (const d of [2, 3]) for (const m of [1, 1.5]) V.push([`одна: макс ${d} дн, раз в ${ev}, ×${m}`, B.pv({ wick: { every: ev, ref: refMax(d), lv: B.scl(m) }, wickX: undefined })]);
for (const [nm, p] of V) B.tuneOnly(nm, p, { pfh1: true, w: 34 });
console.log('вариантов:', V.length);
