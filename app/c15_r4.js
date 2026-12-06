/* c15 круг 4: лимит 10/мес — не больше N сделок в день, темп по месяцу, порог продажи от позиции (подбор — старты 2018–2021 до 2022-12-31). */
const L = require('./c15_lib.js'); L.tee('r4');
const { POL, shadow, etf, evalRun, line, trackCfg } = L;
const y = 0;
const ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
const sh = (s) => shadow(POL.full, s, { y, key: 'full' });
line('без лимита (порог 0)', evalRun((s) => etf(trackCfg(999, sh(s), { th: 0, sell: 0 }), s, { y })), ref);
let nv = 1; const rows = [];
const base = { th: 0.5, sell: 0.06 };
const V = [];
for (const maxDay of [0, 1, 2]) for (const pace of [0, 2, 4]) for (const sellRel of [0, 0.15, 0.3]) V.push({ maxDay, pace, sellRel });
for (const v of V) {
  nv++; const o = { ...base, ...v };
  const r = line(`B10 maxDay${v.maxDay} pace${v.pace} sellRel${v.sellRel}`, evalRun((s) => etf(trackCfg(10, sh(s), o), s, { y })), ref, { quiet: true });
  rows.push([r.h.dLmed + r.h.dLp10, r.s]);
}
rows.sort((a, b) => b[0] - a[0]); for (const [sc, s] of rows) console.log(sc.toFixed(3), s);
console.log('вариантов', nv);
