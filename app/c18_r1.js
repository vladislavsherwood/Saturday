/* c18, круг 1: разведка условий депозита (только подбор: портфель пользователя и корзина sel, дни до 2021-07-01), режим res (в резерв).
   По каждому условию: 2 года — медиана / p10 IRR, доля лучше BTC, Δ медианы к безусловному (П4), к равномерному 12 мес в те же дни (П5).
   node app/c18_r1.js; лог scratchpad/c18/r1.txt */
const L = require('./c18_lib.js'); L.tee('r1');
const { T, pct, btcDD, btcSma, btcMvrv, fng, sigA, sigF, reserve, SETS, C } = L;
const CUT = T('2021-07-01'), BTCX = C.BY.BTC;
const share = (set, t, f) => { let n = 0, k = 0; for (const { X } of SETS[set]) { const a = sigA(X, t); if (!isFinite(a)) continue; n++; if (f(X, t)) k++; } return n ? k / n : 0; };
const COND = {
  'всегда': () => true,
  ...Object.fromEntries([30, 40, 50, 60, 70, 80].map((x) => [`BTC −${x}% от макс.`, (t) => btcDD(t) > x])),
  ...Object.fromEntries([0.6, 0.7, 0.8, 0.9, 1.0].map((x) => [`BTC/SMA200 < ${x}`, (t) => btcSma(t, 200) < x])),
  ...Object.fromEntries([0.7, 0.8, 0.9].map((x) => [`BTC/SMA50 < ${x}`, (t) => btcSma(t, 50) < x])),
  ...Object.fromEntries([0.8, 1.0, 1.2, 1.5].map((x) => [`MVRV < ${x}`, (t) => btcMvrv(t) < x])),
  ...Object.fromEntries([10, 15, 20, 25].map((x) => [`страх < ${x}`, (t) => fng(t) < x])),
  'BTC: покупка combo8 (a>1)': (t) => sigA(BTCX, t) > 1,
  'BTC: продажа combo8 (a<0)': (t) => sigA(BTCX, t) < 0,
  ...Object.fromEntries([0.2, 0.4, 0.6].map((x) => [`корзина: покупка у ≥ ${x * 100}% монет`, (t, set) => share(set, t, (X, tt) => sigA(X, tt) > 1) >= x])),
  'корзина: паника у ≥ 1 монеты': (t, set) => share(set, t, (X, tt) => /^pan/.test(sigF(X, tt) || '')) > 0,
  ...Object.fromEntries([0.02, 0.05, 0.1, 0.2].map((x) => [`резерв < ${x * 100}% стоимости`, (t, set) => reserve(SETS[set], t).share < x])),
  ...Object.fromEntries([0.3, 0.5].map((x) => [`резерв > ${x * 100}% стоимости`, (t, set) => reserve(SETS[set], t).share > x])),
  'BTC −50% и резерв < 5%': (t, set) => btcDD(t) > 50 && reserve(SETS[set], t).share < 0.05,
  'BTC −50% и MVRV < 1,2': (t) => btcDD(t) > 50 && btcMvrv(t) < 1.2,
  'BTC −50% и страх < 20': (t) => btcDD(t) > 50 && fng(t) < 20,
  'MVRV < 1 и страх < 20': (t) => btcMvrv(t) < 1 && fng(t) < 20,
};
const res = {}, out = [];
for (const set of ['user', 'sel']) {
  const M = L.allEv(set, 'res'), U = L.allEv(set, 'uni365');
  const all = L.summ(L.pick(M, () => true, -Infinity, CUT), 1);
  for (const [nm, f] of Object.entries(COND)) {
    const E = L.pick(M, (t) => f(t, set), -Infinity, CUT); const s = L.summ(E, 1);
    const Eu = E.map((e) => U.get(e.t)).filter(Boolean); const su = L.summ(Eu, 1, 365);
    (res[nm] = res[nm] || {})[set] = { s, d4: s.med - all.med, d5: s.med - su.med };
  }
}
for (const nm in COND) { const r = res[nm]; const pass = (x) => x.s.n && x.s.med >= 0.3 && x.s.p10 >= 0.04 && x.s.fb >= 2 / 3 && x.d4 >= 0.1 && x.d5 >= 0;
  console.log(`${nm.padEnd(30)} ` + ['user', 'sel'].map((g) => { const x = r[g]; return x.s.n ? `${g}: n ${x.s.n} эп ${x.s.ne} мед ${pct(x.s.med)} p10 ${pct(x.s.p10)} >BTC ${(100 * x.s.fb).toFixed(0)}% П4 ${pct(x.d4)} П5 ${pct(x.d5)}${pass(x) ? ' ✔' : ''}` : `${g}: n 0`; }).join(' | ')); }
console.log(`вариантов: ${Object.keys(COND).length} условий × 2 корзины`);
