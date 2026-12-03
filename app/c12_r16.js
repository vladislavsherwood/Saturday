/* c12 круг 16: рамка (Б) — база F75p в очереди по лимиту; сетка резерв под основную (ear × earK) × доля доп. s × основная, только подбор (отбор + h1 + пф-h1). */
const B = require('./c12_lib.js'); B.tee('r16'); const W0 = B.W0, CA = B.CA;
const O = (p, o = {}) => ({ ...p, ord: 1, ...o });
const FO = O(B.F75p); B.setBase(FO);
const mainM = (p, m) => ({ ...p, wick: { ...p.wick, lv: W0.lv.map(([k, f], q) => [k, +(f * m[q]).toFixed(6)]) } });
const E = [[0, 0], [0.5, 0.25], [1, 0.25], [0.5, 0.4], [1, 0.4], [0.5, 0.6], [1, 0.6]];
const rows = []; let n = 0;
for (const [e, k] of E) for (const s of [0.5, 0.75, 1]) for (const m of [[1, 1, 1], [1.5, 1, 1.5], [1, 1.5, 1.5]]) {
  const r = B.tuneOnly(`ear ${e} ≥${k * 100}% s${s} осн ${m.join('/')}`, O(mainM(CA.F(s), m), { ear: e, earK: k }), { pfh1: true, w: 34, quiet: true }); n++; rows.push([r.tune + r.ph1, r.line]); }
rows.sort((a, b) => b[0] - a[0]); console.log('все по Σ (отбор + h1 + пф-h1):'); rows.forEach(([v, l]) => console.log(v.toFixed(3), l));
console.log('вариантов:', n);
