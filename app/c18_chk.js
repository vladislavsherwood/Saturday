/* c18: полная проверка правила депозита по порогу журнала (П1–П5, наборы, плато — отдельно, эпизоды, сдвиг 1 дн, риск).
   K.chk(имя, cond(t, set), mode, { lag1 }) — печатает строки и возвращает сводку. */
const L = require('./c18_lib.js');
const { T, pct, day } = L;
const CUT = T('2021-07-01');
const P = (s, base, su, need) => { const p = { 1: s.med >= 0.3, 2: s.p10 >= 0.04, 3: s.fb >= 2 / 3, 4: s.med - base >= 0.1, 5: su == null ? null : s.med >= su.med }; return need.map((k) => (p[k] == null ? '·' : p[k] ? '✔' : '✗')).join(''); };
function part(set, cond, mode, a, b, need, lag = 0) {
  const u = /^uni/.test(mode) ? +mode.slice(3) : 0;
  const M = L.allEv(set, mode, lag), E = L.pick(M, (t) => cond(t, set), a, b), base = L.summ(L.pick(M, () => true, a, b), 1, u).med;
  const s = L.summ(E, 1, u); if (!s.n) return { s, txt: `${set}: n 0`, ok: false };
  let su = null; if (need.includes(5)) { const U = L.allEv(set, 'uni365', lag); su = L.summ(E.map((e) => U.get(e.t)).filter(Boolean), 1, 365); }
  const flags = P(s, base, su, need), s1 = L.summ(E, 0, u), s3 = L.summ(E, 2, u), se = L.summ(E, 'end', u);
  const loc = L.local(M, (t) => cond(t, set), 1, 180, a, b);
  const txt = `${set.padEnd(5)} ${a === -Infinity ? 'до' : 'с '} ${day(a === -Infinity ? b : a)}: n ${s.n} эп ${s.ne} | 2г мед ${pct(s.med)} p10 ${pct(s.p10)} потерь ${(100 * s.loss).toFixed(0)}% худш ${pct(s.worst)} | >BTC ${(100 * s.fb).toFixed(0)}% >равн.долей ${(100 * s.fh).toFixed(0)}% | безусл. ${pct(base)} П4 ${pct(s.med - base)}` +
    (su ? ` | равн.12м ${pct(su.med)}` : '') + ` | 1г ${pct(s1.med)} (p10 ${pct(s1.p10)}) 3г ${pct(s3.med)} конец ${pct(se.med)} | мест. ×${isFinite(loc.med) ? Math.exp(loc.med).toFixed(2) : '—'} (${(100 * loc.up).toFixed(0)}%) | ${flags}`;
  return { s, su, base, flags, ok: !flags.includes('✗'), txt, E };
}
function chk(nm, cond, mode = 'res', o = {}) {
  console.log(`=== ${nm} [${mode}]`);
  const rows = [
    ['user', -Infinity, CUT, [1, 2, 3, 4, 5]], ['sel', -Infinity, CUT, [1, 2, 3, 4, 5]],
    ['user', CUT, Infinity, [1, 2, 3, 4, 5]], ['user', -Infinity, Infinity, [1, 2, 3, 4, 5]],
    ['ex', -Infinity, Infinity, [1, 2, 3, 4]], ['rnd', -Infinity, Infinity, [1, 2, 3, 4]], ['n100', -Infinity, Infinity, [1, 4]],
  ];
  const out = {};
  for (const [set, a, b, need] of rows) { const r = part(set, cond, mode, a, b, need); console.log('  ' + (a === -Infinity && b === Infinity ? r.txt.replace(/до \S+/, 'все      ') : r.txt)); out[set + (a === -Infinity ? (b === Infinity ? ':all' : ':pre') : ':post')] = r; }
  // эпизоды (портфель, все дни): ≥ 3 и без любого одного медиана ≥ 30%
  const A = out['user:all'], uu = /^uni/.test(mode) ? +mode.slice(3) : 0;
  if (A.E && A.E.length) { const ts = A.E.filter((e) => isFinite(e.hv[1])).map((e) => e.t), eps = L.episodes(ts, 60); const lo = [];
    for (const ep of eps) { const set = new Set(ep); const s = L.summ(A.E.filter((e) => !set.has(e.t)), 1, uu); lo.push(`${day(ep[0])}…${day(ep[ep.length - 1])} (${ep.length}): ${pct(s.med)}`); }
    const mins = eps.map((ep) => { const set = new Set(ep); return L.summ(A.E.filter((e) => !set.has(e.t)), 1, uu).med; });
    console.log(`  эпизоды (портфель, 2г): ${eps.length}; без эпизода — медиана: ${lo.join('; ')} | ${eps.length >= 3 && Math.min(...mins) >= 0.3 ? '✔' : '✗'}`); }
  if (o.lag1 !== false) { const r = part('user', cond, mode, -Infinity, Infinity, [1, 2, 3], 1); console.log('  сдвиг 1 дн: ' + r.txt.replace(/до \S+/, 'все      ')); out.lag1 = r; }
  if (A.E && A.E.length) console.log('  ' + L.risk(A.E).txt);
  return out;
}
module.exports = { chk, part, CUT };
