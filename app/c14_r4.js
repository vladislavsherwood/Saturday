/* c14, круг 4: разведка депозитов на сигналах (мир 0), только подбор: отбор + h1 стенда против U (те же деньги равномерно = основа) и против A (те же деньги заранее в резерв),
   портфель h1 (старты до 2021-07, конец 2021-12-31) против U и A. Депозит — N дней взноса монеты; «раз за эпизод» = не чаще раза в 60 дн; режим res — в резерв до решения дня, buy — сразу купить.
   Лог scratchpad/c14/r4.txt */
const Q = require('./c14_lib.js'); Q.tee('r4');
const { F75p, FAM, isU, sg } = Q; Q.setBase(F75p);
const fam = (c) => FAM.get(c.r);
const SIG = {
  fng: (c) => fam(c) === 'fng', dly: (c) => fam(c) === 'dly', oi: (c) => fam(c) === 'oi', panC: (c) => fam(c) === 'panC', panU: (c) => fam(c) === 'panU',
  pan: (c) => fam(c) === 'panC' || fam(c) === 'panU', rev: (c) => fam(c) === 'rev', 'У': (c) => c.a > 1 && isU(c.X, c.j), dd50: (c) => c.a > 1 && c.X.ind.btcath[c.j] > 50,
  wk25: (c) => c.j >= 1 && c.X.l[c.j] <= 0.75 * c.X.c[c.j - 1],
};
const dep = (sig, N, once, mode) => ({ ...F75p, dep: { mode, amt: (c) => { if (!sig(c)) return 0; if (once) { if (c.i - (c.s.last != null ? c.s.last : -1e9) < 60) return 0; c.s.last = c.i; } return N * c.U; } } });
let nv = 0;
for (const nm in SIG) for (const [N, once] of [[30, true], [90, true], [10, false]]) for (const mode of ['res', 'buy']) {
  const pol = dep(SIG[nm], N, once, mode), polA = { ...pol, dep: { cmpA: pol } };
  const a = Q.tuneOnly('', pol, { quiet: true, pfh1: false }), b = Q.tuneOnly('', polA, { quiet: true, pfh1: false }), h = Q.pfDep(pol, { full: false, quiet: true }).h; nv++;
  const sU = a.dsel + a.h1, sA = sU - (b.dsel + b.h1);
  console.log(`${(nm + ' ' + N + (once ? ' раз/эп' : ' каждый день') + ' ' + mode).padEnd(30)} к U: отб ${sg(a.dsel)} h1 ${sg(a.h1)} пф-h1 ${sg(h.medU)} IRR ${(100 * h.irrU).toFixed(2)} | к A: отб ${sg(a.dsel - b.dsel)} h1 ${sg(a.h1 - b.h1)} пф-h1 ${sg(h.medA)} IRR ${(100 * h.irrA).toFixed(2)} | Σ к U ${sg(sU + h.medU)} к A ${sg(sA + h.medA)} | депозит пф-h1 ${(100 * h.depPct).toFixed(0)}% вложенного`);
}
console.log(`вариантов: ${nv}`);
