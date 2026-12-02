/* c10d: наборы механизмов по кругам (имя → фабрика механизма). PF — c10d_pf.js. */
const T = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const R = (PF) => { const { rkBest, rkAgo } = PF, I = (X, k, i) => X.ind[k][i];
  return {
    // быстрое падение ранга: 13 недель подряд вне первых R мест, а год назад было в первых 100
    drop: (r = 200, w = 13, was = 100) => (X, i) => X.name !== 'BTC' && rkBest(X, i, w) > r && rkAgo(X, i, 52) <= was,
    // глубокая смерть: 13 недель подряд вне первых R мест
    deep: (r = 300, w = 13) => (X, i) => X.name !== 'BTC' && rkBest(X, i, w) > r,
    rkliq: (r = 200, v = 0.25) => (X, i) => X.name !== 'BTC' && rkBest(X, i, 13) > r && I(X, 'liq90', i) < v,
    lagliq: (l = 50, v = 0.25) => (X, i) => X.name !== 'BTC' && I(X, 'age', i) > 365 && I(X, 'rel365', i) < -l && I(X, 'liq90', i) < v,
    ddlow: (d = 95, w = 30) => (X, i) => X.name !== 'BTC' && I(X, 'rbdd', i) > d && I(X, 'lowb', i) <= w,
  }; };
module.exports = {
  base: () => ({}),
  r4: (PF) => { const r = R(PF), E = PF.exitM; return {
    'падение 200 (год назад ≤100) → BTC': E(r.drop(200)),
    'падение 150 (год назад ≤100) → BTC': E(r.drop(150)),
    'вне 300 13 нед → BTC': E(r.deep(300)),
    'вне 200 13 нед и объём < 0,25 → BTC': E(r.rkliq(200)),
    'rel365 < −50 и объём < 0,25 → BTC': E(r.lagliq(50)),
    'к BTC < −95% от макс. + новый мин. → BTC': E(r.ddlow(95)),
    'падение 200: только взнос → BTC': E(r.drop(200), { act: 'stop' }),
    'падение 200: взнос+резерв → BTC (монеты держать)': E(r.drop(200), { act: 'freeze' }),
  }; },
};
module.exports.R = R;
