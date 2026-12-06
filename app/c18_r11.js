/* c18, круг 11: «как сейчас» — дни C, похожие на 05.12.2026 (BTC за 30 дн < −30%, страх < 10/20), против остальных дней C; разовый взнос против 12 мес частями. Справка, без подбора.
   node app/c18_r11.js; лог scratchpad/c18/r11.txt */
const L = require('./c18_lib.js'); L.tee('r11');
const { T, pct, day, btcDD, fng, bInd, reserve, SETS } = L;
const C = (t, set) => btcDD(t) > 50 && reserve(SETS[set], t).share < 0.05;
const SUB = { 'C и BTC 30д < −30%': (t) => bInd('btcr30', t) < -30, 'C и BTC 30д < −20%': (t) => bInd('btcr30', t) < -20, 'C и страх < 20': (t) => fng(t) < 20, 'C и BTC 30д ≥ −20%': (t) => !(bInd('btcr30', t) < -20) };
let nv = 0;
for (const set of ['user', 'ex', 'rnd', 'n100']) { const U = L.allEv(set, 'uni365'), R = L.allEv(set, 'res');
  for (const [nm, f] of Object.entries(SUB)) { nv++; const c = (t) => C(t, set) && f(t); const Eu = L.pick(U, c), Er = L.pick(R, c); if (!Eu.length) { console.log(`${set} ${nm}: n 0`); continue; }
    const su = L.summ(Eu, 1, 365), sr = L.summ(Er, 1), s1u = L.summ(Eu, 0, 365), s1r = L.summ(Er, 0);
    console.log(`${set.padEnd(5)} ${nm.padEnd(22)} n ${Eu.length} (${L.episodes(Eu.map((e) => e.t)).map((e) => day(e[0]).slice(0, 7)).join(',')}) | 2г: 12 мес ${pct(su.med)} (p10 ${pct(su.p10)}) разово ${pct(sr.med)} (p10 ${pct(sr.p10)}) | 1г: 12 мес ${pct(s1u.med)} разово ${pct(s1r.med)} (p10 ${pct(s1r.p10)}, потерь ${(100 * s1r.loss).toFixed(0)}%) | ${L.risk(Er).txt.replace('риск ', 'разово: ')}`); } }
// состояние на конец данных стенда (12.11.2026) и 2026 по дням
{ const ts = []; for (let t = T('2026-01-01'); t <= L.TEND; t++) ts.push(t); const on = ts.filter((t) => C(t, 'user'));
  console.log(`2026 (до ${day(L.TEND)}): дней C ${on.length}: ${L.episodes(on, 5).map((e) => day(e[0]) + '…' + day(e[e.length - 1])).join(', ')}; на ${day(L.TEND)}: BTC от макс. −${btcDD(L.TEND + 1).toFixed(0)}%, резерв портфеля ${(100 * reserve(SETS.user, L.TEND + 1).share).toFixed(1)}% стоимости`); }
console.log(`вариантов: ${nv} (справка)`);
