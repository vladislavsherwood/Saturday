/* c14: полная проверка точки (плечо или депозит) по критерию журнала. Использование из скриптов кругов:
   const K = require('./c14_chk.js'); K.lev(имя, mk) / K.dep(имя, mk); mk(o) → политика, o = { win: [a, b] — механизм выключен в окне дат, rate — ставка }. */
const Q = require('./c14_lib.js');
const { sg, T } = Q;
const EPS = Q.EPS;
const inW = (X, j, w) => { if (!w) return false; const t = X.ind.t[Math.max(0, j)]; return t >= T(w[0]) && t <= T(w[1]); };
function lev(nm, mk, o = {}) {
  const pol = mk({});
  const s = Q.scr(nm, pol);
  const ls = Q.levStats(pol); console.log(`   займы: ${ls.txt}`);
  if (o.r15 !== false) { const p15 = mk({ rate: 0.15 }); const s15 = Q.scr(nm + ' | 15%', p15, { quiet: true }); console.log(`   ставка 15%: доход ${sg(s15.r.dseg.all)} 100н ${sg(s15.r.n100.m)} ПФ ${sg(s15.p.med)} p10 ${sg(s15.p.p10)} ${s15.p.up}/${s15.p.dn}`); }
  if (o.eps !== false) for (const e in EPS) { const pe = mk({ win: EPS[e] }); const se = Q.scr(nm + ' без ' + e, pe, { quiet: true }); console.log(`   без ${e}: доход ${sg(se.r.dseg.all)} 100н ${sg(se.r.n100.m)} строгая ${se.r.sx.length ? '✗' : '✔'} h2 ${sg(se.r.hv.h2)} ПФ ${sg(se.p.med)} ${se.p.up}/${se.p.dn}`); }
  return s;
}
function dep(nm, mk, o = {}) {
  const pol = mk({}), polA = { ...pol, dep: { cmpA: pol } };
  const s = Q.scr(nm + ' к U', pol, { nopf: true });
  const a = Q.scr(nm + ' (A к U)', polA, { nopf: true, quiet: true });
  console.log(`   к A: доход ${sg(s.r.dseg.all - a.r.dseg.all)} 100н ${sg(s.r.n100.m - a.r.n100.m)} h2 ${sg(s.r.hv.h2 - a.r.hv.h2)} (A к U: доход ${sg(a.r.dseg.all)} 100н ${sg(a.r.n100.m)})`);
  const p = Q.pfDep(pol); console.log('   ' + p.txt);
  if (o.eps !== false) for (const e in EPS) { const pe = mk({ win: EPS[e] }); const se = Q.scr(nm + ' без ' + e, pe, { nopf: true, quiet: true }); const pp = Q.pfDep(pe, { h1: false, quiet: true });
    console.log(`   без ${e}: к U доход ${sg(se.r.dseg.all)} 100н ${sg(se.r.n100.m)} строгая ${se.r.sx.length ? '✗' : '✔'} | ПФ к U ${sg(pp.f.medU)} к A ${sg(pp.f.medA)} ΔIRR к U ${(100 * pp.f.irrU).toFixed(2)} к A ${(100 * pp.f.irrA).toFixed(2)}`); }
  return { s, p };
}
module.exports = { lev, dep, inW, EPS };
