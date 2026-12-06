/* c18, круг 3: плато вокруг «разворота» (единственная семья с ≥ 3 эпизодами, прошедшая П1–П5 на подборе в круге 2): BTC за 30 дн > x%, с / без сигнала combo8,
   с условием на просадку от максимума и резерв; режимы res / fast. Только подбор (user, sel; дни до 2021-07-01).
   node app/c18_r3.js; лог scratchpad/c18/r3.txt */
const L = require('./c18_lib.js'); L.tee('r3');
const { T, pct, btcDD, bInd, sigA, sigF, reserve, SETS, C } = L;
const CUT = T('2021-07-01'), BTCX = C.BY.BTC;
const r30 = (t) => bInd('btcr30', t), noSell = (t) => !(sigA(BTCX, t) < 0);
const COND = {};
for (const x of [10, 15, 20, 25, 30, 40]) COND[`BTC 30д > ${x}%`] = (t) => r30(t) > x;
for (const x of [10, 15, 20, 25, 30, 40]) COND[`BTC 30д > ${x}% и нет продажи`] = (t) => r30(t) > x && noSell(t);
COND['сигнал rev combo8'] = (t) => sigF(BTCX, t) === 'rev';
for (const d of [20, 30, 50]) COND[`BTC 30д > 20% и −${d}% от макс.`] = (t) => r30(t) > 20 && btcDD(t) > d;
for (const d of [20, 30]) COND[`BTC 30д > 20% и не ниже −${d}% от макс.`] = (t) => r30(t) > 20 && btcDD(t) <= d;
COND['rev и резерв < 5%'] = (t, set) => sigF(BTCX, t) === 'rev' && reserve(SETS[set], t).share < 0.05;
COND['rev и резерв ≥ 5%'] = (t, set) => sigF(BTCX, t) === 'rev' && reserve(SETS[set], t).share >= 0.05;
let nv = 0; const R = {};
for (const set of ['user', 'sel']) {
  const U = L.allEv(set, 'uni365'), base = {};
  for (const mode of ['res', 'fast']) base[mode] = L.summ(L.pick(L.allEv(set, mode), () => true, -Infinity, CUT), 1).med;
  for (const [nm, f] of Object.entries(COND)) for (const mode of ['res', 'fast']) {
    const E = L.pick(L.allEv(set, mode), (t) => f(t, set), -Infinity, CUT); if (!E.length) continue; if (set === 'user') nv++;
    const s = L.summ(E, 1), Eu = E.map((e) => U.get(e.t)), su = L.summ(Eu, 1, 365);
    const fv = E.filter((e, k) => isFinite(e.hv[1]) && e.hv[1] > Eu[k].hv[1]).length / E.filter((e) => isFinite(e.hv[1])).length;
    const p = [s.med >= 0.3, s.p10 >= 0.04, s.fb >= 2 / 3, s.med - base[mode] >= 0.1, s.med >= su.med];
    (R[nm + ' ' + mode] = R[nm + ' ' + mode] || {})[set] = `n ${String(s.n).padStart(3)} эп ${s.ne} мед ${pct(s.med)} p10 ${pct(s.p10)} >BTC ${(100 * s.fb).toFixed(0)}% П4 ${pct(s.med - base[mode])} П5 ${pct(s.med - su.med)} (стоим. ${(100 * fv).toFixed(0)}%) ${p.map((x) => (x ? '✔' : '✗')).join('')}`;
  }
}
for (const k in R) console.log(`${k.padEnd(40)} user: ${R[k].user} | sel: ${R[k].sel}`);
console.log(`вариантов: ${nv}`);
