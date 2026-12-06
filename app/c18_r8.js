/* c18, круг 8: «ступенями» — при условии начать вносить D равными частями N дней через стратегию (uniN, N = 90 / 182 / 365). Только подбор (user, sel; до 2021-07-01).
   П1–П3 по IRR программы, П4 — к той же программе в любой день, П5 — к uni365 с того же дня (у N = 365 совпадает — П5 выполняется тождественно). Справочно разовый взнос res.
   node app/c18_r8.js; лог scratchpad/c18/r8.txt */
const L = require('./c18_lib.js'); L.tee('r8');
const { T, pct, btcDD, btcSma, btcMvrv, fng, sigA, sigF, reserve, SETS, C } = L;
const CUT = T('2021-07-01'), BTCX = C.BY.BTC;
const COND = {
  'всегда': () => true,
  'B1 combo8 покупает BTC': (t) => sigA(BTCX, t) > 1,
  'B2 резерв < 5%': (t, set) => reserve(SETS[set], t).share < 0.05,
  'B3 паника у ≥ 1 монеты': (t, set) => SETS[set].some(({ X }) => /^pan/.test(sigF(X, t) || '')),
  ...Object.fromEntries([30, 40, 50, 60].map((x) => [`B4-${x}: BTC −${x}% и резерв < 5%`, (t, set) => btcDD(t) > x && reserve(SETS[set], t).share < 0.05])),
  ...Object.fromEntries([30, 50, 60, 70].map((x) => [`BTC −${x}% от макс.`, (t) => btcDD(t) > x])),
  ...Object.fromEntries([1.0, 1.2].map((x) => [`MVRV < ${x}`, (t) => btcMvrv(t) < x])),
  ...Object.fromEntries([10, 15, 20].map((x) => [`страх < ${x}`, (t) => fng(t) < x])),
  ...Object.fromEntries([0.8, 1.0].map((x) => [`BTC/SMA200 < ${x}`, (t) => btcSma(t, 200) < x])),
};
let nv = 0; const R = {};
for (const set of ['user', 'sel']) {
  const MM = { res: L.allEv(set, 'res'), uni90: L.allEv(set, 'uni90'), uni182: L.allEv(set, 'uni182'), uni365: L.allEv(set, 'uni365') };
  const base = {}; for (const m in MM) base[m] = L.summ(L.pick(MM[m], () => true, -Infinity, CUT), 1, /^uni/.test(m) ? +m.slice(3) : 0).med;
  for (const [nm, f] of Object.entries(COND)) for (const m of ['uni90', 'uni182', 'uni365']) {
    const u = +m.slice(3), E = L.pick(MM[m], (t) => f(t, set), -Infinity, CUT); if (!E.length) continue; if (set === 'user') nv++;
    const s = L.summ(E, 1, u), su = L.summ(E.map((e) => MM.uni365.get(e.t)), 1, 365), sr = L.summ(E.map((e) => MM.res.get(e.t)), 1);
    const p = [s.med >= 0.3, s.p10 >= 0.04, s.fb >= 2 / 3, s.med - base[m] >= 0.1, s.med >= su.med - 1e-9];
    const loc = L.local(MM[m], (t) => f(t, set), 1, 180, -Infinity, CUT);
    (R[nm + ' ' + m] = R[nm + ' ' + m] || {})[set] = `n ${String(s.n).padStart(3)} эп ${s.ne} мед ${pct(s.med)} p10 ${pct(s.p10)} >BTC ${(100 * s.fb).toFixed(0)}% П4 ${pct(s.med - base[m])} мест ×${isFinite(loc.med) ? Math.exp(loc.med).toFixed(2) : '—'} (разово ${pct(sr.med)}) ${p.map((x) => (x ? '✔' : '✗')).join('')}`;
  }
}
for (const k in R) console.log(`${k.padEnd(38)} user: ${R[k].user} | sel: ${R[k].sel}`);
console.log(`вариантов: ${nv}`);
