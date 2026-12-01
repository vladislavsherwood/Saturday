/* c9o: подбор параметров combo8 без новых признаков (research/c9o_journal.md).
   Стенд — c8_lib.js (мини-форма combo7 + множитель). Основа сравнения — found/combo8-draft.json (169 правил) + polW.
   P — одна таблица параметров (23 правила, множители семей, отложенная паника, фитили); polOf(P) — политика мини-формы, compile(P) — тот же кандидат списком правил.
   Подбор — только отбор (sel), первая половина истории (h1); проверка — экзамен, 50 случ., 100 новых, h2, 81. Логи — scratchpad/c9o/. */
process.env.C7_BASE = 'combo7-draft.json';
const fs = require('fs');
const K = require('./c8_lib.js');
const { C, L, P: PS, T } = K;
const Z = L.Z, P2 = L.P2;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c9o/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const G = L.G;
const deep = (x) => JSON.parse(JSON.stringify(x));
const S8 = { ...L.clone(), rules: require('./found/combo8-draft.json').rules.map((r) => ({ act: r.act, conds: deep(r.conds) })) };
const polW = C.polW;
const c = (ind, op, v) => ({ ind, op, v });
const sellAct = C.sellAct, buyAct = C.buyAct;

// ---------- таблица параметров ----------
const P0 = {
  rules: C.mini.rules.map((r, k) => ({ id: k, f: r.f, act: r.act, conds: deep(r.conds) })), // 23 правила
  order: C.mini.rules.map((_, k) => k), // порядок и состав (id правил)
  seg: { relT: -15, rel: 1.25, relMeme: 2, corrT: 0.6, volT: 90, cbFear: 1.25, cbQt: 1.5, cbTop: 1.5, altTop: 1.25, euphMeme: 2, relFund: 1, relPump: 1 },
  k1: { m: 1.5, t: -6, age: 365 },
  kv: { on: 1, t: 120 },
  hv: { m1: 1.5, m2: 2, t1: 110, t2: 130 },
  kd: { m: 1.5, t: 0.3 },
  kde: { m: 2, t: 0.3 },
  k4c: { m: 1.5, t: 3, age: 365 },
  u: { m: 1.5, k: 2.5 },
  defer: { m: 2, t: 0.98, rv: 0.965, su: 1.2, k: 0, pk: 'upk10' },
  wick: { lv: [[0.25, 0.15], [0.4, 0.25], [0.6, 0.35]], every: 3, age: 60 },
};
// relFund/relPump: 1 — у фандинга и пампа тот же множитель rel, что и у страха (как в combo8); иначе — свой множитель rel для этих семей (relFund/relPump — множитель)

// ---------- шаги множителей по семье (порядок как в combo8: сегменты → слои → К-D на эйфорию → К4 и цикл → «У») ----------
// шаг: { kind: 'seg' (произведение, только продажа) | 'mul' | 'set', subs: [[{ conds, m }…уровни]…] }
function stepsOf(P, f) {
  const s = P.seg, st = [];
  const relSub = (m) => [{ conds: [c('rel180', '<', s.relT), c('meme', '>', 0.5)], m: s.relMeme }, { conds: [c('rel180', '<', s.relT)], m }];
  const cbSub = (m) => [{ conds: [c('corr180', '>', s.corrT), c('vol180', '<', s.volT)], m }, { conds: [c('isbig', '>', 0.5)], m }];
  const seg = [];
  if (f === 'fear') seg.push(relSub(s.rel), cbSub(s.cbFear));
  else if (f === 'qt') seg.push(relSub(s.rel), cbSub(s.cbQt));
  else if (f === 'top') seg.push(relSub(s.rel), cbSub(s.cbTop), [{ conds: [c('isalt', '>', 0.5)], m: s.altTop }]);
  else if (f === 'pump') seg.push(relSub(s.relPump === 1 ? s.rel : s.relPump));
  else if (f === 'fund') seg.push(relSub(s.relFund === 1 ? s.rel : s.relFund));
  else if (f === 'euph') seg.push([{ conds: [c('meme', '>', 0.5)], m: s.euphMeme }]);
  if (seg.length) st.push({ kind: 'seg', subs: seg });
  if (f === 'buy' && P.k1.m !== 1) st.push({ kind: 'mul', subs: [[{ conds: [c('agau30', '<', P.k1.t), c('age', '>', P.k1.age)], m: P.k1.m }]] });
  if (f === 'fund' && P.kv.on) st.push({ kind: 'set', subs: [[{ conds: [c('op_vvix', '>', P.kv.t)], m: 1e-6 }]] });
  if (f === 'top' || f === 'pump' || f === 'euph') st.push({ kind: 'mul', subs: [[{ conds: [c('hvv', '>', P.hv.t2), c('isbig', '<', 0.5)], m: P.hv.m2 }, { conds: [c('hvv', '>', P.hv.t1), c('isbig', '<', 0.5)], m: P.hv.m1 }]] });
  if ((f === 'top' || f === 'pump') && P.kd.m !== 1) st.push({ kind: 'mul', subs: [[{ conds: [c('op_dvp', '<', P.kd.t)], m: P.kd.m }]] });
  if (f === 'euph' && P.kde.m !== 1) st.push({ kind: 'mul', subs: [[{ conds: [c('isbig', '<', 0.5), c('op_dvp', '<', P.kde.t)], m: P.kde.m }]] });
  if (f === 'fear' && P.k4c.m !== 1) st.push({ kind: 'mul', subs: [[{ conds: [c('au_r30', '>', P.k4c.t), c('age', '>', P.k4c.age), c('isbig', '<', 0.5)], m: P.k4c.m }, { conds: [c('au_r30', '>', P.k4c.t), c('age', '>', P.k4c.age), c('k4_mvmin180', '>', 1)], m: P.k4c.m }]] });
  if (f === 'buy' && P.u.m !== 1) st.push({ kind: 'mul', subs: [[{ conds: [c('c8_nbuy', '>', P.u.k), c('meme', '<', 0.5)], m: P.u.m }]] });
  return st;
}
// применить шаги: ch(si, ui) → индекс выбранного уровня подфактора ui шага si (−1 — нет)
function applySteps(st, a, ch) {
  for (let si = 0; si < st.length; si++) {
    const S = st[si];
    if (S.kind === 'seg') { let m = 1; for (let ui = 0; ui < S.subs.length; ui++) { const k = ch(si, ui); if (k >= 0) m *= S.subs[ui][k].m; } if (m !== 1 && a < 0) a = sellAct(a, m); }
    else if (S.kind === 'set') { const k = ch(si, 0); if (k >= 0) a = S.subs[0][k].m; }
    else { let m = 1; for (let ui = 0; ui < S.subs.length; ui++) { const k = ch(si, ui); if (k >= 0) m *= S.subs[ui][k].m; } if (m !== 1) a = a < 0 ? sellAct(a, m) : a > 1 ? buyAct(a, m) : a; }
  }
  return a;
}
const holds = (I, j, cd) => { const v = I[cd.ind][j]; return cd.op === '<' ? v < cd.v : v > cd.v; };

// ---------- мини-форма и политика ----------
function miniOf(P) { const Q = L.clone(); Q.rules = P.order.map((id) => { const r = P.rules[id]; return { act: r.act, conds: deep(r.conds), f: r.f, id }; }); return Q; }
const FAMS = ['buy', 'guard', 'fear', 'rev', 'fund', 'qt', 'top', 'b60', 'pump', 'alt', 'euph'];
// отложенная паника (как P2.Boost(m, { k, A: 0, t, rv, su })) с параметрами, зависящими от дня (для «без эпизода»): oOf(X, j) → параметры
function deferPol(oOf) {
  return {
    buy: ({ X, j, share }) => { const o = oOf(X, j), I = X.ind; if (I.usdt[j] > o.su) return share; if (!(I.age[j] > 0) || !(I[o.pk][j] >= o.t)) return share; return share * o.k; },
    release: ({ X, j, st }) => { const o = oOf(X, j), I = X.ind; let k = 0; if (I.pend[j]) k = 1; else { if (I[o.pk][j] >= o.t) st.hit = false; if (I[o.pk][j] < o.rv) k = 1; } if (k > 0 && !I.pend[j]) st.rl = k * st.owed; return k; },
    extra: ({ X, j, before, st }) => { if (!st.rl) return 0; const o = oOf(X, j); const e = ((o.m - 1) * st.rl) / Math.max(before, 1e-9); st.rl = 0; return e; },
  };
}
// win: { a, b, P0 } — в окне дат [a, b] (дни решения) действуют параметры P0 (для «без эпизода»)
function polOf(P, win = null, list = false) {
  const tab = (Q) => { const o = {}; for (const f of FAMS) o[f] = stepsOf(Q, f); return o; };
  const ST = tab(P), ST0 = win ? tab(win.P0) : null;
  const inW = win ? (X, j) => { const t = X.ind.t[j]; return t >= win.a && t <= win.b; } : () => false;
  const pol = { ...deferPol((X, j) => (inW(X, j) ? win.P0.defer : P.defer)) };
  const wk = (Q) => ({ lv: Q.wick.lv, age: Q.wick.age, every: Q.wick.every, once: 1, size: 'place' });
  pol.wick = wk(P);
  if (win) { if (win.P0.wick.every !== P.wick.every || win.P0.wick.age !== P.wick.age) pol.wick.every = P.wick.every; const lv1 = P.wick.lv, lv0 = win.P0.wick.lv; pol.wick.lv = (X, jj) => (inW(X, jj) ? lv0 : lv1); }
  if (!list) pol.c7_act = (ctx) => {
    const { X, j, r } = ctx, I = X.ind; const st = (r.p0 ? ST0 : ST)[r.f]; if (!st || !st.length) return ctx.a;
    return applySteps(st, ctx.a, (si, ui) => { const lv = st[si].subs[ui]; for (let k = 0; k < lv.length; k++) { const cs = lv[k].conds; let ok = true; for (let q = 0; q < cs.length; q++) if (!holds(I, j, cs[q])) { ok = false; break; } if (ok) return k; } return -1; });
  };
  return pol;
}
// мини-форма для «без эпизода»: правила P вне окна (c9o_out > 0,5), правила P0 в окне
function miniWin(P, win) {
  L.addInd('c9o_out', (X) => Float64Array.from(X.ind.t, (t) => (t >= win.a && t <= win.b ? 0 : 1)));
  const A = miniOf(P), B = miniOf(win.P0); const Q = L.clone();
  Q.rules = [...A.rules.map((r) => ({ ...r, conds: [...r.conds, c('c9o_out', '>', 0.5)] })), ...B.rules.map((r) => ({ ...r, p0: 1, conds: [...r.conds, c('c9o_out', '<', 0.5)] }))];
  return Q;
}

// ---------- компилятор: мини + политика → список правил ----------
const SEGV = ['big', 'alt', 'meme', 'stable'];
function segOK(conds) { // есть ли сегмент, где все условия на isbig/meme/isalt выполнимы
  return SEGV.some((s) => conds.every((cd) => { const v = { isbig: s === 'big' ? 1 : 0, meme: s === 'meme' ? 1 : 0, isalt: s === 'alt' ? 1 : 0 }[cd.ind]; if (v === undefined) return true; return cd.op === '<' ? v < cd.v : v > cd.v; }));
}
function compile(P) {
  const out = [];
  for (const id of P.order) {
    const r = P.rules[id], st = stepsOf(P, r.f);
    const subs = []; st.forEach((S, si) => S.subs.forEach((lv, ui) => subs.push({ si, ui, n: lv.length })));
    if (!subs.length) { out.push({ act: r.act, conds: deep(r.conds) }); continue; }
    // все клетки: выбор уровня (−1 — нет) для каждого подфактора
    let cells = [[]]; for (const s of subs) cells = cells.flatMap((cl) => [...Array(s.n).keys(), -1].map((k) => [...cl, k]));
    const NONE = 100, key = (cl) => cl.map((k) => (k < 0 ? NONE : k));
    const condsOf = (cl) => { const cs = deep(r.conds); cl.forEach((k, q) => { if (k >= 0) for (const cd of st[subs[q].si].subs[subs[q].ui][k].conds) if (!cs.some((x) => x.ind === cd.ind && x.op === cd.op && x.v === cd.v)) cs.push(deep(cd)); }); return cs; };
    const actOf = (cl) => applySteps(st, r.act, (si, ui) => cl[subs.findIndex((s) => s.si === si && s.ui === ui)]);
    let C2 = cells.map((cl) => ({ cl, k: key(cl), conds: condsOf(cl), act: actOf(cl) })).filter((x) => segOK(x.conds));
    // убрать клетку, если все совместимые клетки «не раньше» её (покомпонентно ≥) дают ту же долю
    C2 = C2.filter((x) => { if (x.cl.every((k) => k < 0)) return true; return !C2.every((y) => y === x || !y.k.every((v, q) => v >= x.k[q]) || y.act === x.act); });
    C2.sort((x, y) => x.k.reduce((s, v) => s + v, 0) - y.k.reduce((s, v) => s + v, 0));
    for (const x of C2) out.push({ act: x.act, conds: x.conds });
  }
  const Q = L.clone(); Q.rules = out; return Q;
}
// наибольшее расхождение итога монеты: список (compile) против мини + политика; и (необязательно) против другого списка S
function eq(P, groups = ['sel', 'ex', 'rnd', 'n100', 'mine'], S = null, polS = polW) {
  const A = compile(P), pa = polOf(P, null, true), M = miniOf(P), pm = polOf(P); let mx = 0, mx2 = 0;
  for (const g of groups) for (const X of G[g]) for (const lag of [0, 1]) {
    const e1 = PS.edge(X, A, lag, 'full', false, pa).e, e2 = PS.edge(X, M, lag, 'full', false, pm).e; mx = Math.max(mx, Math.abs(Math.log1p(e1 / 100) - Math.log1p(e2 / 100)));
    if (S) { const e3 = PS.edge(X, S, lag, 'full', false, polS).e; mx2 = Math.max(mx2, Math.abs(Math.log1p(e3 / 100) - Math.log1p(e2 / 100))); }
  }
  return { list: A.rules.length, mx, mx2 };
}

// ---------- оценка ----------
const E = (X, S, part, pol) => Math.min(PS.edge(X, S, 0, part, false, pol).e, PS.edge(X, S, 1, part, false, pol).e);
const L1 = (m) => Math.log1p(m / 100);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
// подбор: отбор, первая половина истории
function evTune(S, pol) { return G.sel.map((X) => E(X, S, 'h1', pol)); }
let B8 = null; const base = () => { if (!B8) { B8 = { tune: evTune(S8, polW), R: evAll(S8, polW) }; B8.RS = Z.sum(B8.R); } return B8; };
function J(S, pol) { const b = base().tune, x = evTune(S, pol); let t = 0, u = 0, d = 0; const sg = { big: [0, 0], alt: [0, 0], meme: [0, 0] };
  x.forEach((v, i) => { const q = L1(v) - L1(b[i]); t += q; if (q > 0.005) u++; else if (q < -0.005) d++; const s = sg[G.sel[i].seg]; s[0] += q; s[1]++; });
  return { j: t / x.length, u, d, big: sg.big[0] / sg.big[1], alt: sg.alt[0] / sg.alt[1], meme: sg.meme[0] / sg.meme[1], x }; }
const JP = (P) => J(miniOf(P), polOf(P));
// все наборы (full / h1 / h2)
function evAll(S, pol, lists = ['sel', 'ex', 'rnd', 'n100']) { const o = {}; for (const g of lists) o[g] = G[g].map((X) => ({ name: X.name, seg: X.seg, f: E(X, S, 'full', pol), h1: E(X, S, 'h1', pol), h2: E(X, S, 'h2', pol) })); return o; }
const sg = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
// отчёт по непросмотренным наборам
function hold(R) {
  const b = base(), RS = Z.sum(R), BS = b.RS, BR = b.R;
  const inc = (g, s = 'all') => (RS[g][s] && BS[g][s] ? L1(RS[g][s].med) - L1(BS[g][s].med) : 0);
  const strictG = (gs) => { const w = []; for (const s of Z.SEGS) for (const g of gs) { const x = RS[g][s], y = BS[g][s]; if (!x) continue; if (x.pos < y.pos) w.push(`${g}.${s}:плюс`); if (x.hpos < y.hpos) w.push(`${g}.${s}:пол`); if (x.hworst < y.hworst - 1e-9) w.push(`${g}.${s}:хп ${x.hworst.toFixed(1)}<${y.hworst.toFixed(1)}`); if (g !== 'rnd' && x.worst < y.worst - 1e-9) w.push(`${g}.${s}:худш`); } return w; };
  const ml = (gs, part = 'f', s = 'all') => { let t = 0, n = 0, u = 0, d = 0; for (const g of gs) R[g].forEach((x, i) => { if (s !== 'all' && x.seg !== s) return; const q = L1(x[part]) - L1(BR[g][i][part]); t += q; n++; if (q > 0.005) u++; else if (q < -0.005) d++; }); return { m: n ? t / n : 0, u, d, n }; };
  const h2med = ['sel', 'ex', 'rnd'].reduce((t, g) => t + L1(med(R[g].map((x) => x.h2))) - L1(med(BR[g].map((x) => x.h2))), 0);
  const o = {
    ex: inc('ex'), rnd: inc('rnd'), exrnd: inc('ex') + inc('rnd'), seg: Object.fromEntries(['big', 'alt', 'meme'].map((s) => [s, inc('ex', s) + inc('rnd', s)])),
    strict: strictG(['ex', 'rnd']), n100: ml(['n100']), h2: ml(['sel', 'ex', 'rnd'], 'h2'), h2med, m81: ml(['sel', 'ex', 'rnd']), sel: inc('sel'), all3: inc('sel') + inc('ex') + inc('rnd'),
    strictAll: strictG(['sel', 'ex', 'rnd']), n100seg: Object.fromEntries(['big', 'alt', 'meme'].map((s) => [s, ml(['n100'], 'f', s)])),
  };
  o.ok = o.exrnd > 0 && !o.strict.length && o.n100.m > 0 && o.n100.u > o.n100.d && o.h2.m > 0 && o.h2med >= 0 && o.m81.m > 0 && o.m81.u > o.m81.d;
  o.s = `экз ${sg(o.ex)} 50сл ${sg(o.rnd)} (к ${sg(o.seg.big)} а ${sg(o.seg.alt)} м ${sg(o.seg.meme)}) ${o.strict.length ? '✗ ' + o.strict.slice(0, 4).join(',') : '✔'} | 100н ${sg(o.n100.m)} ${o.n100.u}/${o.n100.d} | h2 ${sg(o.h2.m)} ${o.h2.u}/${o.h2.d} Σмед ${sg(o.h2med)} | 81 ${sg(o.m81.m)} ${o.m81.u}/${o.m81.d} | (отбор ${sg(o.sel)}, всё ${sg(o.all3)}${o.strictAll.length ? ' ✗' : ' ✔'})${o.ok ? ' ★' : ''}`;
  return o;
}
const holdP = (P, win = null) => hold(evAll(win ? miniWin(P, win) : miniOf(P), polOf(P, win)));

// ---------- метрики эффективности (сдвиг 0, вся история) ----------
function effCoin(X, S, pol) {
  const tr = []; const p = { ...pol, trace: tr }; const r = PS.edge(X, S, 0, 'full', false, p); const c = X.c; const UNIT = 10;
  let pk = 0, mdd = 0, res = 0, n = 0, spent = 0, ub = 0, dcaU = 0, trades = 0, pc = 0, pu = 0;
  for (let k = 0; k < tr.length; k++) { const [i, cash, units] = tr[k]; const v = cash + units * c[i]; if (v > pk) pk = v; if (pk > 0) mdd = Math.max(mdd, 1 - v / pk); if (v > 0) { res += cash / v; n++; }
    dcaU += UNIT / c[i]; const du = units - pu; if (du > 1e-12) { const sp = pc + UNIT - cash; spent += Math.max(sp, 0); ub += du; if (sp > UNIT * 1.01) trades++; } else if (du < -1e-12) trades++;
    pc = cash; pu = units; }
  const avgBuy = spent / Math.max(ub, 1e-12) / (1 - 0.001), avgDca = (UNIT * tr.length) / dcaU;
  return { e: r.e, res: res / Math.max(n, 1), px: avgBuy / avgDca, mdd: mdd * 100, trades };
}
function eff(S, pol, lists = ['sel', 'ex', 'rnd', 'n100']) {
  const rows = []; for (const g of lists) for (const X of G[g]) rows.push(effCoin(X, S, pol));
  const m = (k) => med(rows.map((x) => x[k])), mean = (k) => rows.reduce((s, x) => s + x[k], 0) / rows.length;
  return { res: m('res') * 100, px: m('px'), mdd: m('mdd'), mddMean: mean('mdd'), trades: m('trades'), rows };
}
const effTxt = (e) => `резерв ${e.res.toFixed(1)}% | цена покупок к DCA ${e.px.toFixed(3)} | просадка счёта мед ${e.mdd.toFixed(1)}% (средн ${e.mddMean.toFixed(1)}%) | сделок мед ${Math.round(e.trades)}`;

// ---------- монеты пользователя ----------
const MINE = ['BTC', 'ETH', 'SOL', 'DOGE', 'PEPE', 'ENA', 'ZEC', 'PENGU', 'HYPE', 'PUMP', 'XMR', 'FARTCOIN', 'USELESS'];
let LIT = null; const lit = () => (LIT || (LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt')));
function mine(P) { const S = miniOf(P), p = polOf(P); return [...MINE.map((nm) => [nm, C.BY[nm]]), ['LIT*', lit()]].map(([nm, X]) => (X ? { nm, b: E(X, S8, 'full', polW), x: E(X, S, 'full', p) } : { nm, miss: 1 })); }
const mineTxt = (rows) => rows.map((r) => (r.miss ? `${r.nm}: нет` : `${r.nm} ${Math.round(r.b)}→${Math.round(r.x)} (${sg(L1(r.x) - L1(r.b))})`)).join(', ');

// ---------- расстояние до P0 (в шагах сетки) ----------
const EPSW = { '2020-03': ['2020-02-20', '2020-04-30'], '2021-05': ['2021-04-15', '2021-07-31'], '2022': ['2022-01-01', '2022-12-31'], '2024-08': ['2024-07-20', '2024-09-15'], '2025-10': ['2025-10-01', '2025-11-30'], '2026': ['2026-01-01', '2026-12-31'] };
const winOf = (k) => ({ a: T(EPSW[k][0]), b: T(EPSW[k][1]), P0 });
// путь к параметру: строка 'seg.rel', 'rules.11.act', 'rules.11.conds.1.v', 'wick.lv.0.1'
const getp = (P, path) => path.split('.').reduce((o, k) => o[k], P);
function setp(P, path, v) { const Q = deep(P); const ks = path.split('.'); let o = Q; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; return Q; }
module.exports = { K, C, L, PS, Z, T, G, LOG, tee, S8, polW, P0, stepsOf, applySteps, miniOf, polOf, miniWin, compile, eq, E, L1, med, evTune, J, JP, evAll, hold, holdP, base, sg, eff, effCoin, effTxt, mine, mineTxt, MINE, lit, EPSW, winOf, getp, setp, deep, c, deferPol };

// ---------- сетка параметров (значения по возрастанию; текущее — в сетке) ----------
const R_ = (k, q) => `rules.${k}.conds.${q}.v`, A_ = (k) => `rules.${k}.act`;
const PARAMS = [
  // покупки
  [A_(0), [1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.5]], [R_(0, 0), [7, 8, 9, 10, 11, 12, 13]],
  [A_(1), [1.3, 1.4, 1.5, 1.6, 1.75]], [A_(2), [1.3, 1.4, 1.5, 1.6, 1.75]], [R_(2, 0), [-32, -30, -28, -26, -24]],
  [A_(3), [1.4, 1.5, 1.625, 1.75, 1.9]], [A_(4), [1.1, 1.15, 1.2, 1.25, 1.3, 1.4]], [A_(5), [1.0, 1.05, 1.1, 1.15, 1.2]],
  [A_(6), [1.6, 1.75, 1.9, 2]], [A_(7), [1.3, 1.4, 1.5, 1.6, 1.75]], [A_(8), [1.0, 1.05, 1.1, 1.15, 1.2]],
  // охрана и удержание
  [R_(9, 0), [15, 17.5, 20, 22.5, 25]], [R_(9, 1), [45, 48, 52, 56, 60]],
  [R_(10, 0), [30, 45, 60, 75, 90]], [R_(10, 1), [0.9, 0.95, 1, 1.05, 1.1]], [R_(10, 2), [90, 135, 180, 270, 365]],
  // страх
  [A_(11), [-0.2, -0.25, -0.3, -0.35, -0.4]], [R_(11, 0), [7, 7.3, 7.6, 7.9, 8.2]], [R_(11, 1), [34, 37, 40, 43, 46]],
  [A_(12), [-0.1, -0.13, -0.16, -0.19, -0.22]], [R_(12, 0), [48, 50, 52, 54, 56]], [R_(12, 1), [7, 7.3, 7.6, 7.9, 8.2]],
  // разворот, фандинг, вершины
  [A_(13), [1.5, 1.75, 2]], [R_(13, 0), [17, 18, 19, 20, 21, 22, 23]],
  [A_(14), [-0.025, -0.04, -0.05, -0.06, -0.075, -0.1]], [R_(14, 0), [1.5, 1.75, 2, 2.25, 2.5]],
  [A_(15), [-0.3, -0.35, -0.4, -0.45, -0.5]],
  [A_(16), [-0.4, -0.45, -0.5, -0.55, -0.6]], [R_(16, 0), [12, 13.5, 15, 16.5, 18]], [R_(16, 1), [0.5, 0.75, 1, 1.25, 1.5]],
  [A_(17), [1, 1.05, 1.1, 1.15, 1.2]], [R_(17, 0), [30, 38, 45.5, 53, 60]], [R_(17, 1), [48, 52, 56]],
  [A_(18), [-0.05, -0.075, -0.1, -0.125, -0.15]], [R_(18, 1), [225, 250, 275]], [A_(19), [-0.05, -0.075, -0.1, -0.125, -0.15]], [R_(19, 1), [250, 275, 300]],
  [A_(20), [-0.05, -0.075, -0.1, -0.125, -0.15]], [R_(20, 1), [250, 275, 300, 325, 350]], [R_(20, 0), [15, 17.5, 20, 22.5, 25]],
  [A_(21), [-0.05, -0.075, -0.1, -0.125, -0.15]], [R_(21, 1), [60, 65, 70]], [R_(21, 2), [0.5, 0.75, 1, 1.25, 1.5]],
  [A_(22), [-0.03, -0.04, -0.05, -0.06, -0.075]], [R_(22, 0), [0.86, 0.88, 0.9, 0.92, 0.94]], [R_(22, 1), [365, 450, 540, 630, 730]], [R_(22, 2), [0.8, 0.85, 0.9, 0.95, 1]],
  // сегменты
  ['seg.relT', [-25, -20, -15, -10, -5]], ['seg.rel', [1, 1.1, 1.25, 1.4, 1.5]], ['seg.relMeme', [1.5, 1.75, 2, 2.25, 2.5]],
  ['seg.corrT', [0.5, 0.55, 0.6, 0.65, 0.7]], ['seg.volT', [70, 80, 90, 100, 110]], ['seg.cbFear', [1, 1.1, 1.25, 1.4, 1.5]],
  ['seg.cbQt', [1.25, 1.4, 1.5, 1.6, 1.75]], ['seg.cbTop', [1.25, 1.4, 1.5, 1.6, 1.75]], ['seg.altTop', [1, 1.1, 1.25, 1.4, 1.5]], ['seg.euphMeme', [1.5, 1.75, 2, 2.5, 3]],
  // слои
  ['k1.m', [1, 1.25, 1.5, 1.75, 2]], ['k1.t', [-10, -8, -6, -4, -2]], ['k1.age', [180, 270, 365, 540, 730]],
  ['kv.t', [100, 110, 120, 130, 140]], ['hv.m1', [1, 1.25, 1.5, 1.75, 2]], ['hv.m2', [1.5, 1.75, 2, 2.5, 3]], ['hv.t1', [90, 100, 110, 120]], ['hv.t2', [120, 130, 140, 150]],
  ['kd.m', [1, 1.25, 1.5, 1.75, 2]], ['kd.t', [0.2, 0.25, 0.3, 0.35, 0.4]], ['kde.m', [1, 1.5, 2, 2.5, 3]], ['kde.t', [0.2, 0.25, 0.3, 0.35, 0.4]],
  ['k4c.m', [1, 1.25, 1.5, 1.75, 2]], ['k4c.t', [2, 2.5, 3, 3.5, 4]], ['k4c.age', [180, 270, 365, 540, 730]], ['u.m', [1, 1.25, 1.5, 1.75, 2]], ['u.k', [1.5, 2.5, 3.5]],
  // отложенная паника
  ['defer.m', [1.5, 1.75, 2, 2.5, 3]], ['defer.t', [0.96, 0.97, 0.98, 0.99, 1.0]], ['defer.rv', [0.94, 0.95, 0.96, 0.965, 0.97, 0.975]],
  ['defer.su', [1.1, 1.15, 1.2, 1.25, 1.3, 9]], ['defer.k', [0, 0.25, 0.5]], ['defer.pk', ['upk5', 'upk7', 'upk10', 'upk14', 'upk20']],
  // фитили
  ['wick.lv.0.0', [0.15, 0.2, 0.25, 0.3, 0.35]], ['wick.lv.1.0', [0.3, 0.35, 0.4, 0.45, 0.5]], ['wick.lv.2.0', [0.5, 0.55, 0.6, 0.65, 0.7]],
  ['wick.lv.0.1', [0.05, 0.1, 0.15, 0.2, 0.25]], ['wick.lv.1.1', [0.15, 0.2, 0.25, 0.3, 0.35]], ['wick.lv.2.1', [0.25, 0.3, 0.35, 0.45, 0.55]],
  ['wick.every', [1, 2, 3, 5, 7]], ['wick.age', [30, 60, 90, 180]],
].map(([path, vals]) => ({ path, vals }));
for (const p of PARAMS) { const v0 = getp(P0, p.path); p.i0 = p.vals.indexOf(v0); if (p.i0 < 0) throw new Error('нет текущего значения в сетке: ' + p.path + ' ' + v0); }
// расстояние до P0 в шагах сетки
const dist = (P) => PARAMS.reduce((s, p) => { const v = getp(P, p.path); const i = p.vals.indexOf(v); return s + (i < 0 ? 1 : Math.abs(i - p.i0)); }, 0);
const NAMES = { 0: 'страх<10', 1: 'отложенная', 2: 'волна OI', 3: 'паника+страх+вынос+сильная', 4: 'паника+страх+вынос', 5: 'паника+страх', 6: 'паника+вынос+сильная', 7: 'паника+вынос', 8: 'паника', 9: 'охрана', 10: 'удержание', 11: 'сильный страх', 12: 'страх', 13: 'разворот', 14: 'фандинг', 15: 'узкая вершина', 16: 'широкая вершина', 17: 'покупка 60', 18: 'памп 250', 19: 'памп 275', 20: 'памп 300', 21: 'альтсезон', 22: 'эйфория' };
const pname = (path) => path.replace(/^rules\.(\d+)\.act$/, (_, k) => `${NAMES[k]}: доля`).replace(/^rules\.(\d+)\.conds\.(\d+)\.v$/, (_, k, q) => `${NAMES[k]}: ${P0.rules[k].conds[q].ind}${P0.rules[k].conds[q].op}`);
Object.assign(module.exports, { PARAMS, dist, NAMES, pname });

// ---------- подбор «по годам до 2023»: монеты отбора, история обрезана по 2022-12-31 ----------
let SELC = null;
const selCut = (to = '2022-12-31') => { if (!SELC) { const tt = T(to); SELC = G.sel.map((X) => { let n = 0; while (n < X.n && X.t[n] <= tt) n++; return n >= 400 ? { ...X, n } : null; }).filter(Boolean); } return SELC; };
let BC = null;
function J23(S, pol) { const xs = selCut(); if (!BC) BC = xs.map((X) => E(X, S8, 'full', polW)); let t = 0, u = 0, d = 0; const sgm = { big: [0, 0], alt: [0, 0], meme: [0, 0] };
  xs.forEach((X, i) => { const q = L1(E(X, S, 'full', pol)) - L1(BC[i]); t += q; if (q > 0.005) u++; else if (q < -0.005) d++; const s = sgm[X.seg]; s[0] += q; s[1]++; });
  return { j: t / xs.length, u, d, big: sgm.big[0] / sgm.big[1], alt: sgm.alt[0] / sgm.alt[1], meme: sgm.meme[1] ? sgm.meme[0] / sgm.meme[1] : 0 }; }
const JP23 = (P) => J23(miniOf(P), polOf(P));
Object.assign(module.exports, { selCut, J23, JP23 });

// ---------- переоценка списка combo8: та же структура копий, доли — из таблицы P (структура множителей P та же, что у P0) ----------
// правило списка → мини-правило (первое по порядку P0, чьи условия все есть в правиле) и уровни множителей (первый уровень P0, чьи условия все есть в правиле);
// доля = applySteps(stepsOf(P), доля мини-правила P, уровни). Копии с уровнем hvv > t2 убираются, если hv.m1 = hv.m2 (их заменяет следующая копия hvv > t1 с той же долей).
const same = (a, b) => a.ind === b.ind && a.op === b.op && a.v === b.v;
function reprice(P, list = S8) {
  const out = [];
  for (const r of list.rules) {
    const id = P0.order.find((k) => P0.rules[k].conds.every((cd) => r.conds.some((x) => same(x, cd)))); if (id == null) throw new Error('нет мини-правила для ' + JSON.stringify(r.conds));
    const f = P0.rules[id].f, st0 = stepsOf(P0, f), st = stepsOf(P, f);
    const lv = st0.map((S) => S.subs.map((sub) => sub.findIndex((l) => l.conds.every((cd) => r.conds.some((x) => same(x, cd))))));
    const ch = (si, ui) => lv[si][ui], act0 = applySteps(st0, P0.rules[id].act, ch);
    const act = act0 === r.act ? applySteps(st, P.rules[id].act, ch) : r.act; // доля не совпала с разбором — копия, которая никогда не срабатывает первой (напр. isbig без «как крупная»): оставить как есть
    const hvi = st0.findIndex((S) => S.subs[0][0].conds.some((cd) => cd.ind === 'hvv'));
    const baseHas130 = P0.rules[id].conds.some((cd) => cd.ind === 'hvv' && cd.v === P0.hv.t2);
    if (hvi >= 0 && lv[hvi][0] === 0 && !baseHas130 && P.hv.m1 === P.hv.m2) continue;
    out.push({ act, conds: deep(r.conds) });
  }
  const Q = L.clone(); Q.rules = out; return Q;
}
function eqList(P, A, groups = ['sel', 'ex', 'rnd', 'n100', 'mine']) { const M = miniOf(P), pm = polOf(P), pa = polOf(P, null, true); let mx = 0;
  for (const g of groups) for (const X of G[g]) for (const lag of [0, 1]) { const e1 = PS.edge(X, A, lag, 'full', false, pa).e, e2 = PS.edge(X, M, lag, 'full', false, pm).e; mx = Math.max(mx, Math.abs(Math.log1p(e1 / 100) - Math.log1p(e2 / 100))); }
  return mx; }
Object.assign(module.exports, { reprice, eqList });
