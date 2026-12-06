/* c18, круг 10: правило C (BTC −50% и резерв < 5% → D равными частями 12 мес через стратегию) — сравнение с альтернативами, риск, свободные деньги.
   Альтернативы для тех же дней: разово в стратегию (res), BTC разово, BTC равными частями 12 мес, равные доли монет корзины разово, 4% годовых. node app/c18_r10.js; лог scratchpad/c18/r10.txt */
const L = require('./c18_lib.js'); L.tee('r10');
const { T, pct, day, btcDD, reserve, SETS, BTC, H } = L;
const CUT = T('2021-07-01'), C = (t, set) => btcDD(t) > 50 && reserve(SETS[set], t).share < 0.05;
const BI = new Map(); BTC.t.forEach((t, i) => BI.set(t, i));
const btcDca = (t, h, N = 365) => { const i = BI.get(t); if (i + h >= BTC.n) return NaN; let v = 0; for (let d = 0; d < N; d++) v += (BTC.c[i + h] / BTC.c[i + d]) * (1 - 0.001) / N; return v; };
const st = (v, days, u) => { const irr = v.map((x) => L.irrOf(x, days, u)); return { med: L.qq(irr, 0.5), p10: L.qq(irr, 0.1), loss: v.filter((x) => x < 1).length / v.length, worst: Math.min(...irr), wv: Math.min(...v) }; };
const cell = (s) => `${pct(s.med)} | ${pct(s.p10)} | ${(100 * s.loss).toFixed(0)}% | ${pct(s.worst)} (×${s.wv.toFixed(2)})`;
let nv = 0;
for (const [set, a, b, nm] of [['user', -Infinity, Infinity, 'портфель, все дни C'], ['user', CUT, Infinity, 'портфель, дни C с 07.2021'], ['ex', -Infinity, Infinity, 'ex'], ['rnd', -Infinity, Infinity, 'rnd'], ['n100', -Infinity, Infinity, 'n100']]) {
  const U = L.allEv(set, 'uni365'), R = L.allEv(set, 'res');
  for (const k of [0, 1, 2]) { const h = H[k]; const E = L.pick(U, (t) => C(t, set), a, b).filter((e) => isFinite(e.hv[k])); if (!E.length) continue; nv++;
    const rows = [['C: стратегия, 12 мес частями', st(E.map((e) => e.hv[k]), h, 365)], ['стратегия разово', st(E.map((e) => R.get(e.t).hv[k]), h, 0)], ['BTC разово', st(E.map((e) => e.btc[k]), h, 0)],
      ['BTC 12 мес частями', st(E.map((e) => btcDca(e.t, h)), h, 365)], ['равные доли монет разово', st(E.map((e) => e.hold[k]), h, 0)]];
    console.log(`## ${nm}, горизонт ${h / 365} г, дней ${E.length} (эп ${L.episodes(E.map((e) => e.t)).length}) — IRR медиана | p10 | доля потерь | худший; 4% годовых = +4%`);
    for (const [n, s] of rows) console.log(`| ${n} | ${cell(s)} |`); }
  const Eall = L.pick(U, (t) => C(t, set), a, b); console.log(`   риск C (${nm}): ${L.risk(Eall, 365).txt}`);
  console.log(`   риск разово (${nm}): ${L.risk(L.pick(R, (t) => C(t, set), a, b)).txt}`);
}
// худшие эпизоды C (портфель) по пути: стоимость к внесённому по неделям
{ const U = L.allEv('user', 'uni365'); for (const t0 of [T('2018-03-11'), T('2018-07-27'), T('2022-11-18'), T('2026-06-06')]) { let t = t0; while (!U.get(t)) t++; const e = U.get(t); const r = [];
    for (let k = 0; k < L.NW; k += 13) { if (!e.okW[k]) break; r.push(`${k * 7}д ${(e.path[k] / Math.min(1, (k * 7 + 1) / 365)).toFixed(2)}`); }
    console.log(`   путь C с ${day(t)} (стоимость / внесено): ${r.join(', ')}`); } }
// свободные деньги: программа «первый день эпизода C (пауза > 60 дн) → бюджет M на 12 мес»; сколько M одновременно в работе / к выплате за 365 дн
{ const days = []; for (let t = T('2018-01-01'); t <= L.TEND; t++) if (C(t, 'user')) days.push(t); const eps = L.episodes(days, 60);
  let mx = 0; for (const e of eps) { const n = eps.filter((f) => f[0] <= e[0] && f[0] > e[0] - 365).length; mx = Math.max(mx, n); }
  console.log(`свободные деньги (портфель): дней C с 2018 — ${days.length}, эпизодов ${eps.length} (${eps.map((e) => day(e[0]) + '…' + day(e[e.length - 1])).join(', ')}); одновременно программ 12 мес — до ${mx} (т. е. до ${mx}·M за 365 дн)`); }
console.log(`вариантов: ${nv} таблиц (без подбора)`);
