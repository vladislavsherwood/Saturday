/* c15 круг 12 (без налога): плато по «доле позиции» мельче (0,45…0,7) и устойчивость новой точки B (th 0,25 M, продажа > 1% счёта и > 60% позиции):
   сигнал на день позже, тень со сдвигом 1, кэш 4%, тариф ZERO. */
const L = require('./c15_lib.js'); L.tee('r12');
const { POL, shadow, etf, evalRun, line, trackCfg, ZERO } = L;
let nv = 0;
{ const y = 0, ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' })), sh = (s, lag = 0) => shadow(POL.full, s, { y, lag, key: 'full' });
  const rows = [];
  for (const sell of [0.005, 0.01, 0.02]) for (const rel of [0.45, 0.5, 0.55, 0.6, 0.65, 0.7]) { nv++;
    const r = line(`sell${sell} rel${rel}`, evalRun((s) => etf(trackCfg(10, sh(s), { th: 0.25, sell, sellRel: rel, tax: 0 }), s, { y })), ref, { quiet: true }); rows.push([sell, rel, r.h.dLmed + r.h.dLp10, r.ts.dImed]); }
  for (const sell of [0.005, 0.01, 0.02]) console.log(`sell ${sell}: подбор ` + rows.filter((r) => r[0] === sell).map((r) => `${r[1]}:${r[2].toFixed(3)}`).join(' ') + ' | проверка ΔIRR мед ' + rows.filter((r) => r[0] === sell).map((r) => (r[3] * 100).toFixed(1)).join(' '));
  const Bp = { th: 0.25, sell: 0.01, sellRel: 0.6, tax: 0 };
  const R = (nm, f) => { nv++; line(nm, evalRun(f), ref); };
  R('B лимит 10', (s) => etf(trackCfg(10, sh(s), Bp), s, { y }));
  R('B сигнал на день позже', (s) => etf(trackCfg(10, sh(s), { ...Bp, dayLag: 1 }), s, { y }));
  R('B тень сдвиг 1', (s) => etf(trackCfg(10, sh(s, 1), Bp), s, { y }));
  R('B тариф ZERO', (s) => etf(trackCfg(10, sh(s), Bp), s, { y, fee: ZERO }));
}
{ const y = 0.04, ref = evalRun((s) => shadow(POL.full, s, { y, key: 'full' }));
  nv++; line('B лимит 10, кэш 4%', evalRun((s) => etf(trackCfg(10, shadow(POL.full, s, { y, key: 'full' }), { th: 0.25, sell: 0.01, sellRel: 0.6, tax: 0 }), s, { y })), ref); }
console.log('вариантов', nv);
