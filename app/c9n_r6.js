// c9n, круг 6: прогноз модели walk-forward как множитель долей combo8 (продажи/покупки). Лог scratchpad/c9n/r6.txt
const N = require('./c9n_lib.js'); const M = require('./c9n_mll.js'); N.tee('r6');
const keys = ['gb_90', 'lin_90', 'gb_60', 'gb_90_shuf']; for (const k of keys) console.log(k, M.load(k) ? 'загружен' : 'нет');
// доля дней с прогнозом в днях сделок (BTC)
for (const k of keys) { const X = N.C.BY.ETH, v = X.ind['ml_' + k]; let n = 0, hi = 0, lo = 0; for (let j = 0; j < X.n; j++) if (isFinite(v[j])) { n++; if (v[j] > 0.9) hi++; if (v[j] < 0.1) lo++; } console.log(`ETH ${k}: дней с прогнозом ${n}, > 0,9 — ${hi}, < 0,1 — ${lo}`); }
for (const k of keys) {
  console.log('--- модель', k);
  for (const [hi, lo] of [[0.8, 0.2], [0.9, 0.1]]) {
    N.run(`${k} продажи ×0,5 при прогнозе > ${hi}`, N.pol(M.mult(k, { hi, lo, ms: 0.5 })));
    N.run(`${k} продажи копить при прогнозе > ${hi}`, N.pol(M.mult(k, { hi, lo, ms: 0 })));
    N.run(`${k} продажи ×1,5 при прогнозе < ${lo}`, N.pol(M.mult(k, { hi, lo, ml: 1.5 })));
    N.run(`${k} покупки ×1,5 при прогнозе > ${hi}`, N.pol(M.mult(k, { hi, lo, bh: 1.5 })));
    N.run(`${k} покупки ×0,5 при прогнозе < ${lo}`, N.pol(M.mult(k, { hi, lo, bl: 0.5 })));
    N.run(`${k} всё вместе (0,5 / 1,5 / 1,5 / 0,5) при ${hi}/${lo}`, N.pol(M.mult(k, { hi, lo, ms: 0.5, ml: 1.5, bh: 1.5, bl: 0.5 })));
  }
}
