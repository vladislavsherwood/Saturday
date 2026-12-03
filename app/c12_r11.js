/* c12 круг 11: какие лесенки лучше при исполнимом порядке (очередь по убыванию лимита, pol.ord). Только подбор; база — F75p (движок c11). */
const B = require('./c12_lib.js'); B.tee('r11'); const W0 = B.W0, CA = B.CA;
const O = (p, o = {}) => ({ ...p, ord: 1, ...o });
const mainM = (p, m) => ({ ...p, wick: { ...p.wick, lv: W0.lv.map(([k, f], q) => [k, +(f * m[q]).toFixed(6)]) } });
const V = [['F75p очередь (контроль)', O(B.F75p)]];
for (const s of [0.25, 0.5, 0.75]) for (const e of [0, 1]) for (const m of [[1, 1, 1], [1.5, 1, 1.5]]) V.push([`F${s * 100}p e${e} осн ${m.join('/')}`, O(mainM(CA.F(s), m), { ear: e })]);
for (const s of [0.5, 1]) for (const e of [0, 1]) V.push([`доп. только −25% s${s} e${e}`, O(CA.F(s, {}, [[0.25, 0.15]]), { ear: e })]);
for (const s of [0.75, 1.5]) V.push([`доп. одна ежедневная s${s}`, O(B.pv({ wickX: [{ ...W0, lv: W0.lv.map(([k, f]) => [k, f * s]), every: 1, pan: 'protect' }] }))]);
for (const m of [1.25, 1.5]) V.push([`без доп., осн ×${m}`, B.pv({ wick: { lv: B.scl(m) } })]);
const rows = []; for (const [nm, p] of V) { const r = B.tuneOnly(nm, p, { pfh1: true, w: 30 }); rows.push([r.tune + r.ph1, r.line]); }
console.log('\nпо Σ подбора:'); rows.sort((a, b) => b[0] - a[0]).slice(0, 8).forEach(([v, l]) => console.log(v.toFixed(3), l));
console.log('вариантов:', V.length);
