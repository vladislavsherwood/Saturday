/* c15 круг 2: лимит 10/мес — пороги продаж крупнее, порог покупки от счёта, запас сделок под сильные разрывы (подбор — старты 2018–2021 до 2022-12-31). */
const L = require('./c15_lib.js'); L.tee('r2');
const { POL, shadow, etf, evalRun, line, trackCfg } = L;
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
let nv = 0; const rows = [];
for (const sl of [0.06, 0.1, 0.15, 0.25]) for (const thw of [0, 0.02, 0.05]) for (const keep of [0, 3]) {
  nv++; const o = { th: 0.5, thw, sell: sl, keep, strong: 0.1 };
  const r = line(`B10 sell${sl} thw${thw} keep${keep}`, evalRun((s) => etf(trackCfg(10, sh(s), o), s, { y })), ref, { quiet: true });
  rows.push([r.h.dLmed + r.h.dLp10, r.s]);
}
rows.sort((a, b) => b[0] - a[0]); for (const [sc, s] of rows) console.log(sc.toFixed(3), s);
console.log('вариантов', nv);
