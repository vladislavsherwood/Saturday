/* c12 круг 8: скальп в движке с исполнением заявок дня по убыванию лимита (лесенки и скальп в одной очереди). Контроль — F75p в той же очереди без скальпа.
   Сетка режим × глубина × доля (40 вариантов + контроль), только подбор. */
const B = require('./c12_lib.js'); B.tee('r8'); const { scalp } = require('./c12_sc.js');
B.tuneOnly('контроль: F75p, очередь по лимиту', scalp(B.F75p, []), { pfh1: true, w: 30 });
let n = 1; const rows = [];
for (const mode of ['all', 'win']) for (const k of [0.15, 0.2, 0.25, 0.3, 0.35]) for (const f of [0.25, 0.5, 0.75, 1]) {
  const r = B.tuneOnly(`${mode} −${k * 100}% → ${f * 100}%`, scalp(B.F75p, [[k, f]], { mode }), { pfh1: true, w: 22 }); n++; rows.push([r.tune + r.ph1, r.line]);
}
console.log('\nлучшие по Σ подбора (отбор + h1 + пф-h1):'); rows.sort((a, b) => b[0] - a[0]).slice(0, 10).forEach(([v, l]) => console.log(v.toFixed(3), l));
console.log('вариантов:', n);
