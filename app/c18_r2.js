/* c18, круг 2: куда класть (res / buy / fast) и как часто (каждый день условия / раз за эпизод — первый день, пауза ≥ 60 дн) для лучших условий круга 1; семьи сигнала BTC.
   Только подбор (user, sel; дни до 2021-07-01). Справочно П5' — доля дней, где разовый депозит к 2 годам дал больше стоимости, чем равномерный 12 мес.
   node app/c18_r2.js; лог scratchpad/c18/r2.txt */
const L = require('./c18_lib.js'); L.tee('r2');
const { T, pct, btcDD, fng, sigA, sigF, reserve, SETS, C } = L;
const CUT = T('2021-07-01'), BTCX = C.BY.BTC;
const panAny = (t, set) => SETS[set].some(({ X }) => /^pan/.test(sigF(X, t) || ''));
const COND = {
  'BTC покупка (a>1)': (t) => sigA(BTCX, t) > 1,
  'паника у ≥ 1 монеты': panAny,
  'резерв < 5%': (t, set) => reserve(SETS[set], t).share < 0.05,
  'BTC −50% и резерв < 5%': (t, set) => btcDD(t) > 50 && reserve(SETS[set], t).share < 0.05,
  'BTC −30% и резерв < 5%': (t, set) => btcDD(t) > 30 && reserve(SETS[set], t).share < 0.05,
  'BTC покупка и резерв < 5%': (t, set) => sigA(BTCX, t) > 1 && reserve(SETS[set], t).share < 0.05,
  'страх < 10': (t) => fng(t) < 10,
};
for (const fm of ['fng', 'dly', 'oi', 'panC', 'panU', 'rev', 'b60', 'dd', 'wk']) COND['BTC семья ' + fm] = (t) => sigA(BTCX, t) > 1 && (sigF(BTCX, t) || '').startsWith(fm);
let nv = 0;
const first = (E, gap = 60) => { const o = []; let last = -1e9; for (const e of E) { if (e.t - last > gap) o.push(e); last = e.t; } return o; };
for (const set of ['user', 'sel']) {
  const U = L.allEv(set, 'uni365'), base = {};
  for (const mode of ['res', 'buy', 'fast']) base[mode] = L.summ(L.pick(L.allEv(set, mode), () => true, -Infinity, CUT), 1).med;
  console.log(`== ${set}: безусловно 2г мед res ${pct(base.res)} buy ${pct(base.buy)} fast ${pct(base.fast)}`);
  for (const [nm, f] of Object.entries(COND)) for (const mode of ['res', 'buy', 'fast']) for (const once of [0, 1]) {
    let E = L.pick(L.allEv(set, mode), (t) => f(t, set), -Infinity, CUT); if (once) E = first(E); if (!E.length) continue; nv++;
    const s = L.summ(E, 1), s1 = L.summ(E, 0), s3 = L.summ(E, 2), Eu = E.map((e) => U.get(e.t)), su = L.summ(Eu, 1, 365);
    const fv = E.filter((e, k) => isFinite(e.hv[1]) && e.hv[1] > Eu[k].hv[1]).length / E.filter((e) => isFinite(e.hv[1])).length;
    const ok = s.med >= 0.3 && s.p10 >= 0.04 && s.fb >= 2 / 3 && s.med - base[mode] >= 0.1 && s.med >= su.med;
    console.log(`${(nm + ' ' + mode + (once ? ' раз/эп' : '')).padEnd(36)} n ${String(s.n).padStart(3)} эп ${s.ne} | 2г мед ${pct(s.med)} p10 ${pct(s.p10)} потерь ${(100 * s.loss).toFixed(0)}% >BTC ${(100 * s.fb).toFixed(0)}% П4 ${pct(s.med - base[mode])} П5 ${pct(s.med - su.med)} (по стоимости лучше равномерного ${(100 * fv).toFixed(0)}%) | 1г ${pct(s1.med)} 3г ${pct(s3.med)}${ok ? ' ✔' : ''}`);
  }
}
console.log(`вариантов: ${nv}`);
