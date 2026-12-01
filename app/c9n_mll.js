// c9n: прогнозы модели walk-forward (c9n_ml.py) как индикаторы стенда: ml_<модель>_<H>[_shuf] — перцентиль прогноза 0…1 (NaN — нет модели: до 2019 или монеты нет)
const fs = require('fs'); const N = require('./c9n_lib.js'), { L, C } = N;
function load(key) { const f = N.LOG + 'ml_pred_' + key + '.json'; if (!fs.existsSync(f)) return false; const D = JSON.parse(fs.readFileSync(f, 'utf8'));
  const set = (X) => { const a = D[X.name]; X.ind['ml_' + key] = Float64Array.from({ length: X.n }, (_, j) => (a && a[j] != null ? a[j] : NaN)); };
  for (const g in L.G) for (const X of L.G[g]) set(X); for (const nm in C.BY) if (C.BY[nm] && !C.BY[nm].ind['ml_' + key]) set(C.BY[nm]); return true; }
const SELL = ['fear', 'fund', 'qt', 'top', 'pump', 'alt', 'euph'];
// множитель по прогнозу: продажи ×ms при перцентиле > hi (0 — копить), ×ml при < lo; покупки из резерва ×bh при > hi, ×bl при < lo
const mult = (key, { hi = 0.9, lo = 0.1, ms = 1, ml = 1, bh = 1, bl = 1, fams = SELL } = {}) => (ctx, f, a) => {
  const v = ctx.X.ind['ml_' + key][ctx.j]; if (!isFinite(v)) return a;
  if (a < 0 && fams.includes(f)) { if (v > hi && ms !== 1) return ms === 0 ? 1e-6 : N.K.sell(a, ms); if (v < lo && ml !== 1) return N.K.sell(a, ml); }
  if (a > 1 && f === 'buy') { if (v > hi && bh !== 1) return N.K.buy(a, bh); if (v < lo && bl !== 1) return N.K.buy(a, bl); }
  return a; };
module.exports = { load, mult, SELL };
