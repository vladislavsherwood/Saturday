/* c10d: наборы механизмов по кругам (имя → фабрика механизма). PF — c10d_pf.js. */
const T = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const R = (PF) => { const { rkBest, rkAgo } = PF, I = (X, k, i) => X.ind[k][i];
  return {
    // быстрое падение ранга: 13 недель подряд вне первых R мест, а год назад было в первых 100
    drop: (r = 200, w = 13, was = 100) => (X, i) => X.name !== 'BTC' && rkBest(X, i, w) > r && rkAgo(X, i, 52) <= was,
    // глубокая смерть: 13 недель подряд вне первых R мест
    deep: (r = 300, w = 13, was = 100) => (X, i) => X.name !== 'BTC' && rkBest(X, i, w) > r && rkBest(X, i, 104) <= was, // с круга 5: монета была в первых 100 за 2 года (иначе срабатывает на молодых монетах до входа в рейтинг)
    rkliq: (r = 200, v = 0.25) => (X, i) => X.name !== 'BTC' && rkBest(X, i, 13) > r && rkBest(X, i, 104) <= 100 && I(X, 'liq90', i) < v,
    lagliq: (l = 50, v = 0.25) => (X, i) => X.name !== 'BTC' && I(X, 'age', i) > 365 && I(X, 'rel365', i) < -l && I(X, 'liq90', i) < v,
    ddlow: (d = 95, w = 30) => (X, i) => X.name !== 'BTC' && I(X, 'rbdd', i) > d && I(X, 'lowb', i) <= w,
  }; };
module.exports = {
  base: () => ({}),
  r4x: (PF) => { const r = R(PF), E = PF.exitM; return { 'падение 200 → BTC': E(r.drop(200)), 'вне 300 13 нед → BTC': E(r.deep(300)), 'падение 200: только взнос → BTC': E(r.drop(200), { act: 'stop' }) }; },
  r7: (PF) => { const r = R(PF), E = PF.exitM, S = { act: 'stop', dest: 'others' }; return {
    'взнос → остальным: падение 150': E(r.drop(150), S),
    'взнос → остальным: падение 200': E(r.drop(200), S),
    'взнос → остальным: падение 300': E(r.drop(300), S),
    'взнос → остальным: вне 200': E(r.deep(200), S),
    'взнос → остальным: вне 300': E(r.deep(300), S),
    'взнос → остальным: вне 500': E(r.deep(500), S),
    'взнос → остальным: вне 300 26 нед': E(r.deep(300, 26), S),
    'взнос → остальным: rel365 < −50 и объём < 25%': E(r.lagliq(50), S),
  }; },
  r8: (PF) => { const r = R(PF), E = PF.exitM; return { // круг 8: продажа на строгой чистке (CLEAN2 NOLOW)
    'падение 200 → BTC': E(r.drop(200)),
    'вне 300 → BTC': E(r.deep(300)),
    'вне 500 → BTC': E(r.deep(500)),
    'падение 200 → монеты остальных': E(r.drop(200), { dest: 'othersU' }),
    'вне 300 → монеты остальных': E(r.deep(300), { dest: 'othersU' }),
    'вне 500 → монеты остальных': E(r.deep(500), { dest: 'othersU' }),
    'rel365 < −50 и объём < 25% → BTC': E(r.lagliq(50)),
  }; },
  r9: (PF) => { const r = R(PF), E = PF.exitM, S = { act: 'stop', dest: 'others' }; return { // круг 9: устойчивость выводов (с минимумами, N = 50/200, только выжившие)
    'взнос → остальным: вне 200': E(r.deep(200), S),
    'взнос → остальным: падение 150': E(r.drop(150), S),
    'падение 200 → BTC': E(r.drop(200)),
    'вне 300 → монеты остальных': E(r.deep(300), { dest: 'othersU' }),
  }; },
  r5: (PF) => { const r = R(PF), E = PF.exitM; return {
    'падение 200 → резерв (кэш)': E(r.drop(200), { dest: 'cash' }),
    'падение 200 → резервы остальных': E(r.drop(200), { dest: 'others' }),
    'падение 200 → монеты остальных': E(r.drop(200), { dest: 'othersU' }),
    'вне 300 → резерв (кэш)': E(r.deep(300), { dest: 'cash' }),
    'вне 300 → резервы остальных': E(r.deep(300), { dest: 'others' }),
    'вне 300 → монеты остальных': E(r.deep(300), { dest: 'othersU' }),
    'падение 200: только взнос → остальным': E(r.drop(200), { act: 'stop', dest: 'others' }),
    'вне 300: только взнос → остальным': E(r.deep(300), { act: 'stop', dest: 'others' }),
  }; },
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
