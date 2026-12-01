/* c9n: новые механизмы поверх черновика combo8 (research/c9n_journal.md).
   Стенд — c8_lib.js (c7_lib → op_lib → au_lib → r4_lib / panicx_sim). Основа сравнения — черновик combo8 списком правил (found/combo8-draft.json, 169):
   P.setBaseline(список, polW). Новые механизмы — K.pol(UX + добавка) в форме «23 правила + множитель» и поле pol.h1 движка (своя сделка резерва).
   Логи — scratchpad/c9n/. */
const fs = require('fs');
const K = require('./c8_lib.js');
const { C, L, P, T } = K;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c9n/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const C8 = { ...L.clone(), rules: require('./found/combo8-draft.json').rules.map(({ act, conds }) => ({ act, conds: conds.map((x) => ({ ...x })) })) };
const UX = (ctx, f, a) => (f === 'buy' && a > 1 && ctx.X.ind.c8_nbuy[ctx.j] > 2.5 && ctx.X.ind.meme[ctx.j] < 0.5 ? K.buy(a, 1.5) : a);
const pol = (extra, o = {}, over = {}) => K.pol(extra ? (ctx, f, a) => extra(ctx, f, UX(ctx, f, a)) : UX, o, over);
const POLU = pol(null);
P.setBaseline(C8, C.polW);
function eqCheck(groups = ['sel', 'ex', 'rnd', 'n100', 'mine']) {
  let mx = 0; for (const g of groups) for (const X of L.G[g]) for (const lag of [0, 1]) { const a = P.edge(X, C8, lag, 'full', false, C.polW).e, b = P.edge(X, C.mini, lag, 'full', false, POLU).e; mx = Math.max(mx, Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100))); }
  return mx;
}
const run = (nm, p, o = {}) => C.run(nm, C.mini, p, o);
const EPS = { ...C.EPS, '2026': ['2026-01-01', '2026-12-31'] };
module.exports = { K, C, L, P, T, LOG, tee, C8, UX, pol, POLU, eqCheck, run, EPS };
