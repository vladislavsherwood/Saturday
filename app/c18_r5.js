/* c18, круг 5: A под лупой. (1) П4 «местный» — к безусловным дням ±180 дн (без перекоса по годам), горизонты 1/2/3 г; (2) режимы res/buy/fast/uni182/uni365;
   (3) график взносов по эпизоду (пауза > 60 дн): каждый день условия / первый день / первые 5 / 10 дней — IRR программы эпизода к 2 г после последнего взноса;
   (4) свободные деньги: дней условия в эпизоде и за 365 дн (календарь); (5) точная разница «портфель с депозитом − без» на выборке дней A. node app/c18_r5.js; лог scratchpad/c18/r5.txt */
const L = require('./c18_lib.js'); L.tee('r5');
const { T, pct, day, bInd, PT, S, POL, SETS, BTC } = L;
const CUT = T('2021-07-01'); const A = (t) => bInd('btcr30', t) > 20;
let nv = 0;
// (1) местный П4
for (const set of ['user', 'sel', 'ex', 'rnd', 'n100']) {
  const M = L.allEv(set, 'res'), all = [...M.values()]; const out = [];
  for (const k of [0, 1, 2]) { const d = [], pos = []; for (const e of all) { if (!A(e.t) || !isFinite(e.hv[k])) continue;
      const loc = all.filter((x) => Math.abs(x.t - e.t) <= 180 && isFinite(x.hv[k])).map((x) => Math.log(x.hv[k])); const ml = L.qq(loc, 0.5); d.push(Math.log(e.hv[k]) - ml); }
    out.push(`${['1г', '2г', '3г'][k]}: лог к местной медиане мед ${L.qq(d, 0.5).toFixed(3)} (×${Math.exp(L.qq(d, 0.5)).toFixed(2)}) p10 ${L.qq(d, 0.1).toFixed(3)} лучше ${(100 * d.filter((x) => x > 0).length / d.length).toFixed(0)}% n ${d.length}`); }
  console.log(`(1) ${set.padEnd(5)} ${out.join(' | ')}`);
}
// (2) режимы (портфель, все дни / с 07.2021)
for (const mode of ['res', 'buy', 'fast', 'uni182', 'uni365']) { nv++; const u = /^uni/.test(mode) ? +mode.slice(3) : 0; const M = L.allEv('user', mode);
  const a = L.summ(L.pick(M, A), 1, u), b = L.summ(L.pick(M, A, CUT), 1, u); console.log(`(2) ${mode.padEnd(6)} все: мед ${pct(a.med)} p10 ${pct(a.p10)} потерь ${(100 * a.loss).toFixed(0)}% | с 07.2021: мед ${pct(b.med)} p10 ${pct(b.p10)} | 1г ${pct(L.summ(L.pick(M, A), 0, u).med)}`); }
// (3) график взносов по эпизодам (портфель, res); значение каждого взноса на дату T_end = последний взнос + 730 (по недельному пути)
const M = L.allEv('user', 'res');
const valAt = (e, tEnd) => { const d = tEnd - e.t, k = Math.round(d / 7); return k < L.NW && e.okW[k] ? e.path[k] : NaN; };
const epsA = L.episodes([...M.values()].filter((e) => A(e.t)).map((e) => e.t), 60);
const prog = (ts) => { const E = ts.map((t) => M.get(t)); const tEnd = ts[ts.length - 1] + 730; if (tEnd > L.TEND) return NaN; let v = 0; const fl = []; for (const e of E) { const x = valAt(e, tEnd); if (!isFinite(x)) return NaN; v += x / ts.length; fl.push([e.t - ts[0], 1 / ts.length]); } return L.irrFlows(fl, v, tEnd - ts[0]); };
const SCH = { 'каждый день условия': (ep) => ep, 'первый день': (ep) => ep.slice(0, 1), 'первые 5 дней': (ep) => ep.slice(0, 5), 'первые 10 дней': (ep) => ep.slice(0, 10) };
for (const [nm, f] of Object.entries(SCH)) { nv++; const r = epsA.map((ep) => [ep[0], prog(f(ep))]).filter(([, x]) => isFinite(x));
  console.log(`(3) ${nm.padEnd(20)} эпизодов ${r.length}: IRR мед ${pct(L.qq(r.map((x) => x[1]), 0.5))} p10 ${pct(L.qq(r.map((x) => x[1]), 0.1))} худш ${pct(Math.min(...r.map((x) => x[1])))} | ${r.map(([t, x]) => day(t).slice(0, 7) + ' ' + pct(x)).join(', ')}`); }
// (4) календарь условия A (каждый день)
{ const days = []; for (let t = T('2018-01-01'); t <= L.TEND; t++) if (A(t)) days.push(t); const eps = L.episodes(days, 60); let mx = 0, a = 0; for (let b = 0; b < days.length; b++) { while (days[b] - days[a] >= 365) a++; mx = Math.max(mx, b - a + 1); }
  const perY = {}; for (const t of days) { const y = day(t).slice(0, 4); perY[y] = (perY[y] || 0) + 1; }
  console.log(`(4) дней условия A с 2018: ${days.length} (${(days.length / ((L.TEND - T('2018-01-01')) / 365)).toFixed(0)} в год в среднем), эпизодов ${eps.length}, дней в эпизоде мед ${L.qq(eps.map((e) => e.length), 0.5)} макс ${Math.max(...eps.map((e) => e.length))}, макс. за 365 дн ${mx} | по годам ${Object.entries(perY).map(([y, n]) => y + ':' + n).join(' ')}`); }
// (5) точная разница на портфеле (монеты со взносом с 2018-01-01 или с начала ряда; депозит по весам) против отклика отдельным счётом
{ const ts = [...M.values()].filter((e) => A(e.t) && isFinite(e.hv[1])).map((e) => e.t).filter((_, k) => k % 6 === 0); let mx = 0, s = 0; const rows = [];
  for (const t of ts) { let W = 0, ex = 0; const parts = []; for (const { X, w } of SETS.user) { const i = L.alive(X, t); if (i < 0) continue; parts.push({ X, w, i }); W += w; }
    for (const { X, w, i } of parts) { const i0 = Math.max(0, T('2018-01-01') - X.t[0]), end = Math.min(X.n - 1, i + 730), D = 1000 * w / W;
      const run = (pol) => { const m = PT.mk(X, S, 0, i0, pol); for (let k = i0; k <= end; k++) m.step(10); return m.val; };
      ex += (run({ ...POL, dep: { mode: 'res', amt: (c) => (c.i === i ? D : 0) } }) - run(POL)) / 1000; }
    const r = M.get(t).hv[1], d = Math.log(ex / r); mx = Math.max(mx, Math.abs(d)); s += d; rows.push(`${day(t)} ×${ex.toFixed(2)}/×${r.toFixed(2)}`); }
  console.log(`(5) точная разница портфеля против отклика, 2 г, ${ts.length} дней A: средн. лог ${(s / ts.length).toFixed(4)}, макс |лог| ${mx.toFixed(4)} | ${rows.slice(0, 8).join(', ')}`); }
console.log(`вариантов: ${nv}`);
