/* c24: удаление и замена сигналов combo8 + F75p (research/c24_journal.md). Поверх c22_lib.js (данные и движок без изменений).
   V({ drop: [номера правил], off: [слои], add, S, act, win }) → { S, pol } — вариант; run(список) — все варианты в 4 процесса, строки печатаются по порядку и в scratchpad/c24/<имя>.txt.
   Слои множителей: k1 (золото −6% → покупки ×1,5), kv (VVIX > 120 → фандинг выкл.), kd (DVOL внизу → вершины ×1,5), kde (то же для эйфории ×2), hv (волатильная монета ×1,5/2), k4c (золото +3% → страх ×1,5), ux (≥ 3 правил покупки → ×1,5), seg (сегменты).
   Ещё: defer (отложенная паника), boost (докупка сверх долга), wick / wickX (фитили). */
const B = require('./c22_lib.js'); const { C, F75p, N, P, PF, T, L } = B; const K = N.K; const fs = require('fs'); const cp = require('child_process');
const D = B.LOG.replace('c22', 'c24'); fs.mkdirSync(D, { recursive: true });
const S0 = C.mini, RN = ['страх<10', 'обвал ликвидаций', 'вынос OI −28%', 'паника+страх+вынос+сильная', 'паника+страх+вынос', 'паника+страх', 'паника+вынос+сильная', 'паника+вынос', 'паника', 'охрана после разворота', 'удержание у дна MVRV<1', 'страх<40 → продать', 'страх<52 → продать', 'разворот BTC +20%', 'фандинг>2', 'тихая вершина', 'вершина', 'возврат после вершины', 'памп 250', 'памп 275', 'памп 300', 'альтсезон', 'эйфория'];
const ALLX = [...new Set([...Object.values(L.G).flat(), ...PF.USER.map((u) => u.X)])];
function setWin(w) { const a = w ? T(w[0]) : 1, b = w ? T(w[1]) : 0; for (const X of ALLX) X.ind.c24_w = Float64Array.from(X.t, (t) => (t >= a && t <= b ? 1 : 0)); }
setWin(null);
const EPS = { '2020-03': ['2020-02-20', '2020-04-30'], '2021-05': ['2021-04-15', '2021-07-31'], '2022': ['2022-01-01', '2022-12-31'], '2024-08': ['2024-07-20', '2024-09-15'], '2025-10': ['2025-10-01', '2025-11-30'], '2026': ['2026-01-01', '2026-12-31'] };
const KDE = (c, f, a) => (f === 'euph' && c.X.ind.isbig[c.j] < 0.5 && c.X.ind.op_dvp[c.j] < 0.3 ? C.sellAct(a, 2) : a);
const K4C = (c, f, a) => { const I = c.X.ind, j = c.j; return f === 'fear' && I.au_r30[j] > 3 && I.age[j] > 365 && (!(I.isbig[j] > 0.5) || !(I.k4_mvmin180[j] < 1)) ? C.sellAct(a, 1.5) : a; };
function actOf(off = [], seg) { const o = { k4: 0 }, h = (k) => off.includes(k); if (h('k1')) o.k1 = 0; if (h('kv')) o.kv = 0; if (h('kd')) o.kd = 0; if (h('hv')) o.hv = 0;
  o.extra = (c, f, a) => { if (!h('kde')) a = KDE(c, f, a); if (!h('k4c')) a = K4C(c, f, a); return h('ux') ? a : N.UX(c, f, a); };
  return C.polM2(o, seg || (h('seg') ? { rel: 1, relMeme: 1, cbFear: 1, cbQt: 1, cbTop: 1, altTop: 1, euphMeme: 1 } : C.SEG0)).c7_act; }
/* drop — убрать правила; edit(rules) — своя правка списка (правила — объекты с id = номер в S0); act(a, ctx) — множитель поверх; win — окно, где изменение выключено (проверка «без эпизода»);
   pol(p) — своя правка политики. */
function V(o = {}) {
  const w = o.win; let rules = S0.rules.map((r, id) => ({ ...r, conds: r.conds.map((x) => ({ ...x })), id }));
  const inW = (X, j) => w && X.t[j] >= T(w[0]) && X.t[j] <= T(w[1]);
  const base = rules.map((r) => ({ ...r, conds: [{ ind: 'c24_w', op: '>', v: 0.5 }, ...r.conds] }));
  if (o.drop) rules = rules.filter((r) => !o.drop.includes(r.id));
  if (o.edit) rules = o.edit(rules);
  if (w) { setWin(w); rules = [...base, ...rules.map((r) => ({ ...r, conds: [{ ind: 'c24_w', op: '<', v: 0.5 }, ...r.conds] }))]; } else setWin(null);
  const S = { ...S0, rules }; let pol = { ...F75p }; const off = o.off || [], A0 = F75p.c7_act, A1 = off.length || o.seg ? actOf(off, o.seg) : A0;
  pol.c7_act = (c) => { if (inW(c.X, c.j)) return A0(c); let a = A1(c); return o.act ? o.act(a, c) : a; };
  if (off.includes('defer')) { delete pol.buy; delete pol.release; delete pol.extra; }
  if (off.includes('boost')) delete pol.extra;
  if (off.includes('wick')) delete pol.wick; if (off.includes('wickX')) delete pol.wickX;
  if (o.pol) pol = o.pol(pol, inW); return { S, pol };
}
const MODE = { full: (nm, v, o) => B.scr(nm, v.pol, { S: v.S, quiet: true, w: 46, ...o }), tune: (nm, v, o) => B.tuneOnly(nm, v.pol, { S: v.S, quiet: true, w: 46, ...o }) };
function num(r) { return { tune: r.tune, dsel: r.dsel, h1: r.r.hv.h1, ph1: r.p ? r.p.h1 : r.ph1, inc: r.r.dseg.all, seg: r.r.dseg, sx: r.r.sx, n100: r.r.n100, h2: r.r.hv.h2, pf: r.p ? { med: r.p.med, p10: r.p.p10, up: r.p.up, dn: r.p.dn, n: r.p.n, h2: r.p.h2 } : null }; }
// list: [{ nm, o (для V), m: 'full' | 'tune' }]; строится одинаково во всех процессах
async function run(name, list, { np = 4, append = false } = {}) {
  if (process.env.C24_SH) { const [k, n] = process.env.C24_SH.split('/').map(Number); for (let i = k; i < list.length; i += n) { const x = list[i], v = V(x.o), r = MODE[x.m || 'full'](x.nm, v, {}); process.send({ i, line: r.line, x: num(r) }); } process.exit(0); }
  const f = D + name + '.txt'; if (!append) fs.writeFileSync(f, ''); const out = [];
  await Promise.all([...Array(np).keys()].map((k) => new Promise((ok, no) => { const c = cp.fork(process.argv[1], process.argv.slice(2), { env: { ...process.env, C24_SH: `${k}/${np}` }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }); c.on('message', (m) => { out[m.i] = m; }); c.on('exit', (e) => (e ? no(new Error('процесс ' + k)) : ok())); })));
  for (const m of out) { console.log(m.line); fs.appendFileSync(f, m.line + '\n'); } fs.appendFileSync(f, `вариантов ${list.length}\n`); return out.map((m, i) => ({ nm: list[i].nm, ...m.x })); }
const log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
module.exports = { B, C, K, P, PF, T, L, D, S0, RN, ALLX, EPS, V, run, log, setWin, F75p, sg: B.sg, actOf, main: !process.env.C24_SH };
