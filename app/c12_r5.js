/* c12 круг 5 (h1-версия скальпа, старый c12_sc) и круг 7 (движок c12_px, скальп раньше лесенок): скальп одним уровнем — сетка глубина k × доля f × режим (32 варианта), только подбор (отбор + h1 стенда + h1 портфеля). */
const B = require('./c12_lib.js'); B.tee(process.argv[2] || 'r5'); const { scalp } = require('./c12_sc.js');
let n = 0; const rows = [];
for (const mode of ['all', 'win']) for (const k of [0.15, 0.2, 0.25, 0.3]) for (const f of [0.25, 0.5, 0.75, 1]) {
  const r = B.tuneOnly(`${mode} −${k * 100}% → ${f * 100}%`, scalp(B.F75p, [[k, f]], { mode }), { pfh1: true, w: 22 }); n++; rows.push([r.tune + r.ph1, r.line]);
}
console.log('\nлучшие по Σ подбора (отбор + h1 + пф-h1):'); rows.sort((a, b) => b[0] - a[0]).slice(0, 8).forEach(([v, l]) => console.log(v.toFixed(3), l));
console.log('вариантов:', n);
