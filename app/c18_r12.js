/* c18, круг 12: устойчивость C. (1) порог резерва 2 / 5 / 10 / 20% (плато по второму параметру); (2) практичная форма — раз в месяц D/12 в резерв (m12res) или сразу купить (m12buy) против ежедневно (uni365);
   (3) работает ли выбор момента без стратегии: BTC и равные доли монет — дни C против всех дней (тот же период). node app/c18_r12.js; лог scratchpad/c18/r12.txt */
const L = require('./c18_lib.js'); L.tee('r12'); const K = require('./c18_chk.js');
const { T, pct, btcDD, reserve, SETS } = L;
const CUT = T('2021-07-01');
const Cr = (r, d = 50) => (t, set) => btcDD(t) > d && reserve(SETS[set], t).share < r;
let nv = 0;
// (1) порог резерва — коротко: подбор и проверка, 12 мес
for (const r of [0.02, 0.1, 0.2]) { nv++; console.log(`--- резерв < ${r * 100}%`);
  for (const [set, a, b, need] of [['user', -Infinity, CUT, [1, 2, 3, 4, 5]], ['sel', -Infinity, CUT, [1, 2, 3, 4, 5]], ['user', CUT, Infinity, [1, 2, 3, 4, 5]], ['ex', -Infinity, Infinity, [1, 2, 3, 4]], ['rnd', -Infinity, Infinity, [1, 2, 3, 4]], ['n100', -Infinity, Infinity, [1, 4]]])
    console.log('  ' + K.part(set, Cr(r), 'uni365', a, b, need).txt); }
// (2) форма взноса
for (const mode of ['uni365', 'm12res', 'm12buy']) { nv++; const u = mode === 'uni365' ? 365 : 'm12';
  const cells = ['user', 'ex', 'rnd', 'n100'].map((set) => { const M = L.allEv(set, mode), E = L.pick(M, (t) => Cr(0.05)(t, set)), s = L.summ(E, 1, u), base = L.summ([...M.values()], 1, u).med; return `${set} ${pct(s.med)} p10 ${pct(s.p10)} П4 ${pct(s.med - base)}`; });
  const Mu = L.allEv('user', mode), Eu = L.pick(Mu, (t) => Cr(0.05)(t, 'user'), CUT), su = L.summ(Eu, 1, u);
  console.log(`(2) ${mode.padEnd(7)} 2г: ${cells.join(' | ')} | user с 07.2021 ${pct(su.med)} p10 ${pct(su.p10)}`); }
// (3) без стратегии
for (const set of ['user', 'ex', 'rnd', 'n100']) { const M = L.allEv(set, 'res'); const all = [...M.values()], E = L.pick(M, (t) => Cr(0.05)(t, set));
  const s = L.summ(E, 1), b = L.summ(all, 1); const loc = (key) => { const d = []; for (const e of E) { const x = key(e); if (!isFinite(x)) continue; const nb = all.filter((y) => Math.abs(y.t - e.t) <= 180 && !Cr(0.05)(y.t, set) && isFinite(key(y))).map((y) => Math.log(key(y))); if (nb.length >= 5) d.push(Math.log(x) - L.qq(nb, 0.5)); } return Math.exp(L.qq(d, 0.5)); };
  console.log(`(3) ${set.padEnd(5)} 2г, дни C / все дни: BTC разово ${pct(s.btcMed)} / ${pct(b.btcMed)} (мест. ×${loc((e) => e.btc[1]).toFixed(2)}) | равные доли ${pct(s.holdMed)} / ${pct(b.holdMed)} (мест. ×${loc((e) => e.hold[1]).toFixed(2)}) | стратегия разово ${pct(s.med)} / ${pct(b.med)} (мест. ×${loc((e) => e.hv[1]).toFixed(2)})`); }
console.log(`вариантов: ${nv}`);
