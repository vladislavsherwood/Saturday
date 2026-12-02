/* c10b круг 5: смесь с весами по прошлой точности (теневые счета версий) к combo8 на чистой выборке. Лог scratchpad/c10b/r5.txt */
const B = require('./c10b_lib.js'), { V, rep, BY } = B;
B.tee('r5');
const S = (ks, mx) => ({ Ss: ks.map((k) => V[k]), mx });
let best = null;
for (const ks of [['c6', 'c7', 'c8'], ['c7', 'c8']]) for (const src of ['coin', 'btc']) for (const W of [365, 730]) for (const eta of [5, 20, 100, 1000]) {
  const r = rep(`${ks.join('+')} ${src} W${W} η${eta}`, S(ks, { mode: 'hedge', eta, W, src, btc: BY.BTC }));
  console.log(r.s); if (!best || r.dseg.all > best.dseg.all) best = r;
}
console.log('\nлучший по доходу: ' + best.s);
