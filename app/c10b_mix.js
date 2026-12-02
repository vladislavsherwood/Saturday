/* c10b, часть 2: «смесь версий» — решение дня = сочетание решений нескольких списков правил на ОДНОМ счёте монеты (research/c10b_journal.md, круги 4–10).
   Движок — копия panicx_sim.edge (без расширений, которых нет в polW): взнос UNIT в день, решение по вчерашнему дню (сдвиг lag), правило — первое сработавшее в списке,
   act < 0 — продать долю позиции, 0 < act < 1 — купить долю взноса, act ≥ 1 — взнос + (act − 1) резерва; правила паники (act > 1 и условие usdt) — через pol.buy (отложенная паника,
   долг st.owed) и pol.release / pol.extra (выдача долга ×2 на развороте); ловушка для фитилей pol.wick (общая для всех версий, ставится один раз).
   Сочетание версий k = 1…K с весами w_k (сумма 1) — в ДОЛЛАРАХ на общем счёте (а не в act: среднее −0,3 и 1 по act = 0,35 «купить треть взноса» — бессмыслица):
     у каждой версии день раскладывается на u_k — доля взноса к покупке (a < 0 → 0; 0 < a < 1 → a; a ≥ 1 → 1), b_k — доля резерва к покупке сразу (a − 1, у паники — часть pol.buy),
     o_k — доля резерва в долг паники (откладывается), s_k — доля позиции к продаже (−a при a < 0);
     сделка дня: net = Σw·u × UNIT + Σw·b × резерв − Σw·s × позиция × цена; net > 0 — покупка (и выдача долга паники, как у движка в день покупки), net < 0 — продажа.
     При K = 1 совпадает с panicx_sim.edge до бита (проверка — c10b_r4.js).
   Режимы mx.mode:
     'mean'   — веса mx.w (по умолчанию равные);
     'median' — взвешенная медиана по act (порядок act: продажа < доля взноса < взнос < покупка из резерва); при равенстве половин — среднее двух средних;
     'vote'   — класс дня у версии: продажа (a < 0) / ничего (0 ≤ a ≤ 1) / покупка (a > 1); если вес класса продажи или покупки > mx.q (0,5) — среднее версий этого класса, иначе среднее версий класса «ничего»;
     'hedge'  — веса по прошлой точности: у каждой версии «теневой» счёт (та же монета, тот же сдвиг, отдельно), оценка g_k = прирост лог(счёт / DCA) за mx.W дней по вчерашний день
                (только прошлое), w_k ∝ exp(mx.eta · g_k), затем режим mx.inner ('mean' по умолчанию) с этими весами; mx.src = 'coin' (своя монета) | 'btc' (теневые счета BTC по календарю);
     'acct'   — раздельные подсчёта (взнос / K каждой версии, свой резерв): итог = среднее итогов версий (для справки — это не одно решение дня).
   Использование: const MX = require('./c10b_mix.js'); MX.edgeMix(X, [S1, S2, …], lag, part, pol, { mode: 'mean' }).e */
const PX = require('./panicx_sim.js');
const FEE = 0.001, UNIT = 10;
const isP = (r) => r.act > 1.0001 && r.conds.some((c) => c.ind === 'usdt');
const compile = (X, rules) => rules.filter((r) => r.conds.every((cd) => X.ind[cd.ind])).map((r) => ({ act: r.act, p: isP(r), cs: r.conds.map((cd) => [X.ind[cd.ind], cd.op === '<', cd.v]), r }));
function decide(R, j) { for (let q = 0; q < R.length; q++) { const cs = R[q].cs; let ok = true; for (let k = 0; k < cs.length; k++) { const v = cs[k][0][j]; if (!(cs[k][1] ? v < cs[k][2] : v > cs[k][2])) { ok = false; break; } } if (ok) return q; } return -1; }
const RC = new WeakMap(); // кэш компиляции: X → Map(S → R)
function getR(X, S) { let m = RC.get(X); if (!m) { m = new Map(); RC.set(X, m); } let R = m.get(S); if (!R) { R = compile(X, S.rules); m.set(S, R); } return R; }
const ORD = (a) => a; // порядок act монотонен по «агрессии покупки»
// теневые счета: лог(счёт / DCA) на конец каждого дня i (сдвиг lag, часть part) для версии S
const SH = new WeakMap();
function shadow(X, S, lag, part, pol) {
  let m = SH.get(X); if (!m) { m = new Map(); SH.set(X, m); } const key = S; let mm = m.get(key); if (!mm) { mm = {}; m.set(key, mm); }
  const k2 = lag + '|' + part; if (mm[k2]) return mm[k2];
  const tr = []; PX.edge(X, S, lag, part, false, { ...pol, trace: tr });
  let a0 = 0; if (part === 'h2') a0 = Math.floor(X.n / 2);
  const out = new Float64Array(X.n).fill(NaN); let du = 0;
  for (const [i, cash, units] of tr) { du += (UNIT * (1 - FEE)) / X.c[i]; out[i] = Math.log((cash + units * X.c[i]) / (du * X.c[i])); }
  mm[k2] = out; return out;
}
function edgeMix(X, Ss, lag, part = 'full', pol = null, mx = { mode: 'mean' }) {
  const K = Ss.length, mode = mx.mode || 'mean';
  if (mode === 'acct') { let s = 0; for (const S of Ss) s += 1 + PX.edge(X, S, lag, part, false, pol).e / 100; return { e: (s / K - 1) * 100 }; }
  let a0 = 0, b = X.n; if (part === 'h1') b = Math.floor(X.n / 2); if (part === 'h2') a0 = Math.floor(X.n / 2);
  const c = X.c, I = X.ind, Rs = Ss.map((S) => getR(X, S));
  const w0 = mx.w || Ss.map(() => 1 / K);
  let cash = 0, units = 0, du = 0, st = { owed: 0, spent: 0, r0: 0, ep: -1 };
  // ловушка для фитилей (поддержаны поля polW: lv, age, every, once, size 'place', phase)
  const w = pol && pol.wick ? pol.wick : null;
  if (w) for (const k of Object.keys(w)) if (!['lv', 'age', 'every', 'once', 'size', 'phase'].includes(k)) throw new Error('c10b_mix: поле ловушки не поддержано: ' + k);
  const wk = w ? { jj: NaN, done: null, lv: null, amt: null } : null;
  const wickStep = (i, j, before) => {
    if (!(j >= 0 && I.age[j] > (w.age || 60))) return;
    const ev = w.every || 1, jj = ev > 1 ? j - ((I.t[j] + (w.phase || 0)) % ev) : j, j0 = Math.max(0, jj);
    if (jj !== wk.jj) { wk.jj = jj; wk.ref = c[j0]; wk.lv = w.lv; wk.done = new Uint8Array(wk.lv.length); if (w.size === 'place') wk.amt = wk.lv.map(([, fr]) => fr * before); }
    for (let q = 0; q < wk.lv.length; q++) {
      if (w.once && wk.done[q]) continue;
      const k = wk.lv[q][0], fr = wk.lv[q][1], lim = wk.ref * (1 - k);
      if (!(X.l[i] <= lim && cash > 0)) continue;
      const amt = w.size === 'place' ? Math.min(cash, wk.amt[q]) : fr * cash;
      if (!(amt > 0)) continue;
      units += (amt * (1 - FEE)) / lim; cash -= amt; wk.done[q] = 1;
    }
  };
  // веса по прошлой точности
  let shs = null, btcMap = null;
  if (mode === 'hedge') {
    if (mx.src === 'btc') { const B = mx.btc; shs = Ss.map((S) => shadow(B, S, lag, 'full', pol)); btcMap = new Map(); for (let i = 0; i < B.n; i++) btcMap.set(B.t[i], i); }
    else shs = Ss.map((S) => shadow(X, S, lag, part, pol));
  }
  const A = new Float64Array(K), Pn = new Uint8Array(K), Wt = new Float64Array(K);
  for (let i = a0; i < b; i++) {
    const p = c[i], j = i - 1 - lag; du += (UNIT * (1 - FEE)) / p;
    const before = cash;
    for (let k = 0; k < K; k++) { const q = j >= 0 ? decide(Rs[k], j) : -2; A[k] = q >= 0 ? Rs[k][q].act : q === -2 ? 1 : Ss[k].base; Pn[k] = q >= 0 && Rs[k][q].p ? 1 : 0; }
    // веса дня
    let wt = w0;
    if (mode === 'hedge') {
      const ii = i - 1; let ok = false; const g = new Float64Array(K);
      let s0 = ii, s1 = ii - mx.W, arr = shs;
      if (mx.src === 'btc') { const bi = btcMap.get(X.t[ii]); if (bi != null) { s0 = bi; s1 = bi - mx.W; } else s0 = -1; }
      if (s0 >= 0 && s1 >= 0) { ok = true; for (let k = 0; k < K; k++) { const x = arr[k][s0] - arr[k][s1]; if (!isFinite(x)) { ok = false; break; } g[k] = x; } }
      if (ok) { let mxg = -Infinity; for (let k = 0; k < K; k++) mxg = Math.max(mxg, g[k]); let sw = 0; for (let k = 0; k < K; k++) { Wt[k] = w0[k] * Math.exp(mx.eta * (g[k] - mxg)); sw += Wt[k]; } for (let k = 0; k < K; k++) Wt[k] /= sw; wt = Wt; }
    }
    let inner = mode === 'hedge' ? mx.inner || 'mean' : mode;
    if (inner === 'median') { // взвешенная медиана по act
      const idx = [...Array(K).keys()].sort((x, y) => A[x] - A[y]); let cw = 0; const W2 = new Float64Array(K); let lo = -1, hi = -1;
      for (const k of idx) { const prev = cw; cw += wt[k]; if (lo < 0 && cw >= 0.5 - 1e-12) { lo = k; if (cw > 0.5 + 1e-12 || prev >= 0.5 - 1e-12) hi = k; } else if (lo >= 0 && hi < 0) hi = k; }
      if (hi < 0) hi = lo; if (lo === hi) W2[lo] = 1; else { W2[lo] = 0.5; W2[hi] = 0.5; } wt = W2;
    } else if (inner === 'vote') {
      let ws = 0, wb = 0, wh = 0; for (let k = 0; k < K; k++) { if (A[k] < 0) ws += wt[k]; else if (A[k] > 1) wb += wt[k]; else wh += wt[k]; }
      const thr = mx.q != null ? mx.q : 0.5, W2 = new Float64Array(K);
      if (ws > thr) { for (let k = 0; k < K; k++) if (A[k] < 0) W2[k] = wt[k] / ws; }
      else if (wb > thr) { for (let k = 0; k < K; k++) if (A[k] > 1) W2[k] = wt[k] / wb; }
      else if (wh > 0) { for (let k = 0; k < K; k++) if (A[k] >= 0 && A[k] <= 1) W2[k] = wt[k] / wh; } // нет большинства продажи/покупки — среднее «ничего не делающих» версий (взнос / доля взноса)
      else { A.fill(1); Pn.fill(0); W2[0] = 1; }
      wt = W2;
    }
    // разложение решений по долям и сделка дня
    cash += UNIT;
    if (pol && j >= 0 && I.pday[j] === 1 && st.ep !== j) st = { owed: 0, spent: 0, r0: before, ep: j, oo: st.oo || 0 };
    let U = 0, Bq = 0, O = 0, Sf = 0, anyBuy = 0, anySell = 0, anyPan = 0;
    for (let k = 0; k < K; k++) { const wk_ = wt[k]; if (!(wk_ > 0)) continue; const a = A[k];
      if (a < 0) { Sf += wk_ * -a; anySell += wk_; }
      else if (a > 0) { anyBuy += wk_;
        if (Pn[k] && pol && pol.buy) { const share = a - 1, fr = Math.min(share, Math.max(0, pol.buy({ X, j, share, before, st }))); U += wk_; Bq += wk_ * fr; O += wk_ * (share - fr); anyPan = 1; }
        else if (a < 1) U += wk_ * a; else { U += wk_; Bq += wk_ * (a - 1); } } }
    const net = U * UNIT + Bq * before - Sf * units * p;
    if (net < 0 || (anySell > 0 && anyBuy === 0)) { const amt = Math.min(-net, units * p); if (amt > 0) { units -= amt / p; cash += amt * (1 - FEE); } }
    else if (anyBuy > 0) {
      const want = net; let rel = 0;
      if (anyPan) st.owed = Math.min(before + UNIT - want, st.owed + O * before);
      if (pol && pol.release && st.owed > 0 && j >= 0) { const k = pol.release({ X, j, before, st }); if (k > 0) { rel = Math.min(1, k) * st.owed; st.owed -= rel; } }
      if (pol && pol.extra && j >= 0) { const k = pol.extra({ X, j, before, st }); if (k > 0) rel += Math.min(1, k) * before; }
      const amt = Math.min(cash, want + rel); units += (amt * (1 - FEE)) / p; cash -= amt;
    }
    if (wk) wickStep(i, j, before);
    if (pol && j >= 0 && I.pend[j]) st.owed = 0;
    if (mx.trace) mx.trace.push([i, cash, units]);
  }
  const dca = du * c[b - 1], fin = units * c[b - 1] + cash;
  return { e: (fin / dca - 1) * 100 };
}
// худший из сдвигов 0/1
const Emix = (X, Ss, part, pol, mx) => Math.min(edgeMix(X, Ss, 0, part, pol, mx).e, edgeMix(X, Ss, 1, part, pol, mx).e);
// оценка по группам: { g: [{ name, seg, f, h1, h2 }] } (как panicx_sim.evc)
function evc(G, Ss, pol, mx, lists = ['sel', 'ex', 'rnd'], parts = ['full', 'h1', 'h2']) {
  const o = {}; for (const g of lists) o[g] = G[g].map((X) => { const r = { name: X.name, seg: X.seg }; for (const pt of parts) r[pt === 'full' ? 'f' : pt] = Emix(X, Ss, pt, pol, mx); return r; }); return o;
}
module.exports = { edgeMix, Emix, evc, compile, decide, shadow, FEE, UNIT };
