/* c22 диагностика 1: портфель пользователя F75p — доля резерва по времени (старт 2022-02), по монетам на конец ряда; вклад монет в итог медианного старта. */
const B = require('./c22_lib.js'); B.tee('d1');
const { PF, C, F75p, T } = B; const day = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
const PT = B.PT;
// пошагово: копия port с записью кэша/стоимости по дням
function trace(t0, pol) {
  const coins = PF.USER, st = coins.map(({ X }) => { let a = 0; while (a < X.n && X.t[a] < t0) a++; return a < X.n ? PT.mk(X, C.mini, 0, a, pol) : null; });
  const out = []; const tmax = Math.max(...coins.map(({ X }) => X.t[X.n - 1]));
  for (let t = t0; t <= tmax; t++) { for (let k = 0; k < coins.length; k++) { const s = st[k]; if (!s || s.i >= coins[k].X.n || coins[k].X.t[s.i] !== t) continue; s.step(coins[k].w * 10); }
    if ((t - t0) % 30 === 0 || t === tmax) { let cash = 0, val = 0, inv = 0; for (const s of st) if (s && s.inv) { cash += s.cash; val += s.val; inv += s.inv; } out.push([day(t), cash / val, val / inv]); } }
  return { out, st };
}
for (const s0 of ['2020-01-01', '2022-02-01', '2024-01-01']) {
  const { out, st } = trace(T(s0), F75p);
  console.log(`старт ${s0}: доля резерва / стоимость к вложенному раз в 90 дн:`, out.filter((_, k) => k % 3 === 0 || k === out.length - 1).map(([d, c, v]) => `${d.slice(2, 7)} ${(100 * c).toFixed(0)}%/${v.toFixed(2)}`).join(' '));
  console.log('  на конце по монетам (резерв %, стоимость $):', PF.USER.map(({ X }, k) => st[k] ? `${X.name} ${(100 * st[k].cash / st[k].val).toFixed(0)}%/${st[k].val.toFixed(0)}` : '').join(', '));
}
