/* c26: экзамен «без знания будущего» и хрупкость порогов combo8 + F75p (research/c26_journal.md).
   Свой быстрый движок: ОДНА таблица параметров TH0 (логические пороги) + ACT0 (доли 23 правил) + MUL0 (множители) → решения по дням (dec) → счёт монеты (sim) → портфель (port).
   С параметрами по умолчанию равен c22_px.edge / c22_port.port (проверка c26_r0.js, расхождение 0). Данные и монеты — c22_lib.js.
   Параметры: P = { th, act, mul, on (23 флага) }. mk(over) — копия таблицы с заменами. Один порог двигается сразу везде, где он участвует (правила, эпизоды паники, счётчик согласия, ago_qt, dly20, h2fd15).
   dec(X, P) → решения монеты; stitch(X, [[t0, P], …]) — склейка по годам (решение дня j берётся из набора, действующего в день j); sim(X, D, i0, b, lag, rec) → { v, inv, dca }.
   evalP(D-функция) → портфель (102 старта: med, p10) и «широкая» мера; Логи — scratchpad/c26/.
   Для c27: RND5(seed) — тот же случайный сдвиг ±5%, что в к2; portOf(decF), wideOf(decF) принимают любую функцию X → решения. */
const B = require('./c22_lib.js'); const fs = require('fs'); const cp = require('child_process');
const { C, L, PF, T } = B; const S0 = C.mini;
const D = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c26/'; fs.mkdirSync(D, { recursive: true });
const NaNv = NaN;
// ---------- логические пороги: v — значение, k — 'v' (сдвиг от числа) | '1' (от расстояния до 1), имя, индикатор и направление (для меры «п.п. дней») ----------
const TH = {
  fng10: { v: 10, nm: 'сильный страх fng < 10 (покупка)', ind: 'fng', op: '<' },
  fng40: { v: 40, nm: 'страх fng < 40 (продажа 30%, паника+страх)', ind: 'fng', op: '<' },
  fng52: { v: 52, nm: 'страх fng < 52 (продажа 16%, охрана, возврат)', ind: 'fng', op: '<' },
  usdtd: { v: 7.6, nm: 'доля USDT < 7,6% (разрешает продажу на страхе)', ind: 'usdtd', op: '<' },
  usdt: { v: 1.07, k: '1', nm: 'доля USDT к норме > 1,07 (паника)', ind: 'usdt', op: '>' },
  usdtS: { v: 1.2, k: '1', nm: 'доля USDT к норме > 1,2 (сильная паника)', ind: 'usdt', op: '>' },
  othd: { v: 25, nm: 'доля альтов < 25% (паника)', ind: 'othd', op: '<' },
  oi28: { v: -28, nm: 'вынос OI BTC < −28%', ind: 'oidd30', op: '<' },
  oi8: { v: -8, nm: 'вынос OI BTC < −8% (подтверждение паники)', ind: 'oidd30', op: '<' },
  lsrH: { v: 1, nm: 'обвал ликвидаций: лонг/шорт > 1,0', ind: 'lsr', op: '>' },
  lsrL: { v: 0.9, nm: 'обвал ликвидаций: минимум лонг/шорт < 0,9', ind: 'lsrmin20', op: '<' },
  btcr: { v: 20, nm: 'разворот BTC за 30 дн > 20%', ind: 'btcr30', op: '>' },
  fdD: { v: 60, nm: 'удержание у дна: дней после страха < 15 (60)', ind: null },
  fdF: { v: 15, nm: 'удержание у дна: сам страх < 15', ind: 'fng', op: '<' },
  mvrv: { v: 1, nm: 'удержание у дна: MVRV < 1', ind: 'mvrv', op: '<' },
  ageG: { v: 180, nm: 'удержание у дна: возраст > 180', ind: null },
  fund: { v: 2, nm: 'фандинг 30 дн > 2%', ind: 'fund30', op: '>' },
  qtB: { v: 10, nm: 'тихая вершина: BTC < 10% от максимума', ind: 'btcath', op: '<' },
  qtO: { v: 1.5, nm: 'тихая вершина: альты +1,5 п.п. за 90 дн', ind: 'oth90', op: '>' },
  topB: { v: 15, nm: 'вершина: BTC < 15% от максимума', ind: 'btcath', op: '<' },
  topO: { v: 1, nm: 'вершина: альты +1 п.п. за 90 дн', ind: 'oth90', op: '>' },
  agoD: { v: 45.5, nm: 'возврат: ≤ 45 дн после вершины', ind: null },
  pmpB: { v: 20, nm: 'памп: BTC > 20% от максимума', ind: 'btcath', op: '>' },
  up250: { v: 250, nm: 'памп +250% (очень волатильная)', ind: 'up90', op: '>' },
  up275: { v: 275, nm: 'памп +275% (волатильная)', ind: 'up90', op: '>' },
  up300: { v: 300, nm: 'памп +300%', ind: 'up90', op: '>' },
  hv1: { v: 110, nm: 'волатильность > 110%', ind: 'hvv', op: '>' },
  hv2: { v: 130, nm: 'волатильность > 130%', ind: 'hvv', op: '>' },
  altF: { v: 65, nm: 'альтсезон: fng > 65', ind: 'fng', op: '>' },
  altO: { v: 1, nm: 'альтсезон: альты +1 п.п.', ind: 'oth90', op: '>' },
  euU: { v: 0.9, k: '1', nm: 'эйфория: доля USDT к норме < 0,9', ind: 'usdt', op: '<' },
  euA: { v: 540, nm: 'эйфория: возраст > 540', ind: null },
  euB: { v: 0.9, nm: 'эйфория: бета > 0,9', ind: 'beta180', op: '>' },
  relT: { v: -15, nm: 'слабее BTC за 180 дн: < −15%', ind: 'rel180', op: '<' },
  corT: { v: 0.6, nm: 'как крупная: корреляция > 0,6', ind: 'corr180', op: '>' },
  volT: { v: 90, nm: 'как крупная: волатильность < 90%', ind: 'vol180', op: '<' },
  k1t: { v: -6, nm: 'золото к серебру: < −6% (покупки ×1,5)', ind: 'agau30', op: '<' },
  k1a: { v: 365, nm: 'возраст > 365 (слои золота)', ind: null },
  kvt: { v: 120, nm: 'VVIX > 120 (фандинг выкл.)', ind: 'op_vvix', op: '>' },
  kdt: { v: 0.3, nm: 'DVOL внизу < 0,3 (вершины ×1,5)', ind: 'op_dvp', op: '<' },
  k4t: { v: 3, nm: 'золото +3% (страх ×1,5)', ind: 'au_r30', op: '>' },
  dfT: { v: 0.98, k: '1', nm: 'отложенная паника: у пика ≥ 0,98', ind: 'upk10', op: '>' },
  dfR: { v: 0.965, k: '1', nm: 'отложенная паника: разворот < 0,965', ind: 'upk10', op: '<' },
  wk1: { v: 0.25, nm: 'фитиль −25%', ind: null }, wk2: { v: 0.4, nm: 'фитиль −40%', ind: null }, wk3: { v: 0.6, nm: 'фитиль −60%', ind: null },
};
const TH0 = Object.fromEntries(Object.entries(TH).map(([k, x]) => [k, x.v]));
const ACT0 = S0.rules.map((r) => r.act), FAM = S0.rules.map((r) => r.f);
const MUL0 = { rel: 1.25, relMeme: 2, cbFear: 1.25, cbQt: 1.5, cbTop: 1.5, altTop: 1.25, euphMeme: 2, k1: 1.5, kv: 1, hv1: 1.5, hv2: 2, kd: 1.5, kde: 2, k4: 1.5, ux: 1.5, uk: 2.5, def: 1, boost: 2, w1: 0.15, w2: 0.25, w3: 0.35, wx: 0.75 };
const mk = (o = {}) => ({ th: { ...TH0, ...(o.th || {}) }, act: o.act ? ACT0.map((a, k) => (o.act[k] != null ? o.act[k] : a)) : ACT0.slice(), mul: { ...MUL0, ...(o.mul || {}) }, on: o.on ? o.on.slice() : ACT0.map(() => 1) });
const P0 = mk();
// сдвиг порога на долю x (0,05 = +5%)
const shiftV = (k, x) => (TH[k].k === '1' ? 1 + (TH[k].v - 1) * (1 + x) : TH[k].v * (1 + x));
const shifted = (m) => { const th = {}; for (const k in m) th[k] = shiftV(k, m[k]); return mk({ th }); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const RND5 = (seed, amp = 0.05, keys = Object.keys(TH)) => { const r = rng(1000 + seed), m = {}; for (const k of Object.keys(TH)) { const z = (2 * r() - 1) * amp; if (keys.includes(k)) m[k] = z; } return m; };

// ---------- решения монеты по дням ----------
const r6 = (x) => Math.round(x * 1e6) / 1e6, sellA = (a, m) => r6(Math.max(-1, a * m)), buyA = (a, m) => r6(1 + (a - 1) * m);
/* I — индикаторы монеты (по умолчанию X.ind; можно подставить изменённые: { ...X.ind, othd: … }) */
function dec(X, P, I = X.ind) {
  const n = X.n, t = P.th, A = P.act, M = P.mul, on = P.on;
  const { fng, usdt, usdtd, othd, oidd30, lsr, btcr30, mvrv, age, meme, fund30, btcath, oth90, hi90, up90, hvv, isbig, isalt, beta180, rel180, corr180, vol180, agau30, op_vvix, op_dvp, au_r30, k4_mvmin180, upk10 } = I;
  const btcath2 = I.btcath2, omin = I.oimin20, lmin = I.lsrmin20, usdS = I.usdS || usdt, upkR = I.upkR || upk10; // usdS / upkR — необязательные отдельные ряды для порогов 1,2 и 0,965 (круг 11)
  const a = new Float64Array(n), q = new Int8Array(n), fl = new Uint8Array(n); // fl: 1 — паника, 2 — отложить, 4 — pend, 8 — первый день эпизода, 16 — разворот upk
  let dlyP = 0, fd = -1e9, ago = NaN, st = -1, last = -1e9;
  for (let j = 0; j < n; j++) {
    const f = fng[j], u = usdt[j], od = othd[j], ud = usdtd[j], oi = oidd30[j], br = btcr30[j], ba = btcath[j], o9 = oth90[j], me = meme[j] > 0.5, big = isbig[j] > 0.5;
    const pan = u > t.usdt && od < t.othd;
    let F = 0;
    if (pan) { if (j - last > 10) { st = j; } last = j; }
    if (st >= 0 && j - last <= 10) { if (pan) { if (j === st) F |= 8; } else if (j - last === 10) F |= 4; }
    if (upkR[j] < t.dfR) F |= 16;
    const dn = omin[j] < t.oi28 && oi > t.oi28 && lsr[j] > t.lsrH && lmin[j] < t.lsrL ? 1 : 0, dly = dn && !dlyP; dlyP = dn;
    if (f < t.fdF) fd = j;
    const qt = btcath2[j] < t.qtB && o9 > t.qtO, top = ba < t.topB && o9 > t.topO;
    ago = qt || top ? 0 : ago + 1;
    const f40 = f < t.fng40 && ud < t.usdtd, o8 = oi < t.oi8, uS = usdS[j] > t.usdtS;
    const c0 = f < t.fng10, c1 = dly, c2 = oi < t.oi28, c3 = pan && f40 && o8 && uS, c4 = pan && f40 && o8, c5 = pan && f40, c6 = pan && o8 && uS, c7 = pan && o8, c8 = pan;
    let k = -1;
    if (c0 && on[0]) k = 0; else if (c1 && on[1]) k = 1; else if (c2 && on[2]) k = 2; else if (c3 && on[3]) k = 3; else if (c4 && on[4]) k = 4; else if (c5 && on[5]) k = 5; else if (c6 && on[6]) k = 6; else if (c7 && on[7]) k = 7; else if (c8 && on[8]) k = 8;
    else if (on[9] && br > t.btcr && f < t.fng52) k = 9;
    else if (on[10] && j - fd < t.fdD && mvrv[j] < t.mvrv && age[j] > t.ageG && !me && br < t.btcr) k = 10;
    else if (on[11] && ud < t.usdtd && f < t.fng40) k = 11;
    else if (on[12] && f < t.fng52 && ud < t.usdtd) k = 12;
    else if (on[13] && br > t.btcr) k = 13;
    else if (on[14] && fund30[j] > t.fund) k = 14;
    else if (on[15] && qt) k = 15;
    else if (on[16] && top) k = 16;
    else if (on[17] && ago < t.agoD && f > t.fng52 && hi90[j] > 0.5) k = 17;
    else if (on[18] && ba > t.pmpB && up90[j] > t.up250 && hvv[j] > t.hv2 && !big) k = 18;
    else if (on[19] && ba > t.pmpB && up90[j] > t.up275 && hvv[j] > t.hv1 && !big) k = 19;
    else if (on[20] && ba > t.pmpB && up90[j] > t.up300) k = 20;
    else if (on[21] && isalt[j] > 0.5 && f > t.altF && o9 > t.altO) k = 21;
    else if (on[22] && u < t.euU && age[j] > t.euA && beta180[j] > t.euB) k = 22;
    q[j] = k;
    if (k < 0) { a[j] = 1; fl[j] = F; continue; }
    let x = A[k]; const fm = FAM[k];
    if (x < 0) { // сегменты
      const rel = rel180[j] < t.relT, cb = (corr180[j] > t.corT && vol180[j] < t.volT) || big, mr = rel ? (me ? M.relMeme : M.rel) : 1; let m = 1;
      if (fm === 'fear') m = mr * (cb ? M.cbFear : 1); else if (fm === 'qt') m = mr * (cb ? M.cbQt : 1); else if (fm === 'top') m = mr * (cb ? M.cbTop : 1) * (isalt[j] > 0.5 ? M.altTop : 1);
      else if (fm === 'pump' || fm === 'fund') m = mr; else if (fm === 'euph') m = me ? M.euphMeme : 1;
      if (m !== 1) x = sellA(x, m);
    }
    if (fm === 'buy') { if (M.k1 !== 1 && agau30[j] < t.k1t && age[j] > t.k1a) x = buyA(x, M.k1); }
    else if (fm === 'fund') { if (M.kv && op_vvix[j] > t.kvt) x = 1e-6; }
    else if (fm === 'top' || fm === 'pump' || fm === 'euph') { if (!big) { const h = hvv[j]; if (h > t.hv2) x = sellA(x, M.hv2); else if (h > t.hv1) x = sellA(x, M.hv1); } if (fm !== 'euph' && op_dvp[j] < t.kdt) x = sellA(x, M.kd); }
    if (fm === 'euph' && !big && op_dvp[j] < t.kdt) x = sellA(x, M.kde);
    if (fm === 'fear' && au_r30[j] > t.k4t && age[j] > t.k1a && (!big || !(k4_mvmin180[j] < 1))) x = sellA(x, M.k4);
    if (fm === 'buy' && x > 1 && !me && M.ux !== 1) { const nb = c0 + c1 + c2 + c3 + c4 + c5 + c6 + c7 + c8; if (nb > M.uk) x = buyA(x, M.ux); }
    if (k >= 3 && k <= 8 && x > 1.0001) { F |= 1; if (M.def && !uS && age[j] > 0 && upk10[j] >= t.dfT) F |= 2; }
    a[j] = x; fl[j] = F;
  }
  return { a, q, fl, P, Pi: null };
}
// k4_mvmin180 < 1 внутри слоя «К4» — часть структуры (не двигается отдельно); счётчик согласия uk = 2,5 — структура.
/* склейка: list = [[t0, P], …] по возрастанию t0; решение дня j — по последнему набору с t0 ≤ t[j] */
function stitch(X, list, dc = dec) {
  const n = X.n, a = new Float64Array(n), q = new Int8Array(n), fl = new Uint8Array(n), Pi = new Uint8Array(n); let j = 0;
  for (let s = 0; s < list.length; s++) { const e = s + 1 < list.length ? list[s + 1][0] : Infinity; if (!(j < n && X.t[j] < e)) continue; const d = dc(X, list[s][1]); while (j < n && X.t[j] < e) { a[j] = d.a[j]; q[j] = d.q[j]; fl[j] = d.fl[j]; Pi[j] = s; j++; } }
  return { a, q, fl, P: null, Pi, Ps: list.map((x) => x[1]) };
}
// ---------- счёт монеты (взнос 1 в день) ----------
const FEE = 0.001, W_ = 1 - FEE;
function sim(X, R, i0, b, lag, rec = null) {
  const c = X.c, l = X.l, tt = X.t, age = X.ind.age, { a, fl, Pi, Ps } = R; let P = R.P || Ps[0];
  let cash = 0, units = 0, du = 0, owed = 0, rl = 0, ep = -1;
  // три лестницы фитилей: фазы 0 / 1 / 2 (основная без защиты долга, доп. ×0,75 с защитой)
  const jjw = [NaN, NaN, NaN], ref = [0, 0, 0], am = new Float64Array(9), dn = new Uint8Array(9), lv = new Float64Array(9);
  for (let i = i0; i < b; i++) {
    const p = c[i], j = i - 1 - lag; du += W_ / p;
    const before = cash; cash += 1; let x = 1, F = 0;
    if (j >= 0) { x = a[j]; F = fl[j]; if (Pi) P = Ps[Pi[j]]; if (F & 8 && ep !== j) { owed = 0; rl = 0; ep = j; } }
    if (x < 0) { const amt = -x * units * p; if (amt > 0) { units -= amt / p; cash += amt * W_; } }
    else if (x > 0) {
      let want, rel = 0;
      if (F & 1) { const share = x - 1, fr = F & 2 ? 0 : share; want = 1 + fr * before; owed = Math.min(before + 1 - want, owed + (share - fr) * before); }
      else want = x < 1 ? x : 1 + (x - 1) * before;
      if (owed > 0 && j >= 0) { if (F & 4) { rel = owed; owed = 0; } else if (F & 16) { rl = owed; rel = owed; owed = 0; } }
      if (rl) { const e = ((P.mul.boost - 1) * rl) / Math.max(before, 1e-9); rl = 0; if (e > 0) rel += Math.min(1, e) * before; }
      const amt = Math.min(cash, want + rel); units += (amt * W_) / p; cash -= amt;
    }
    if (j >= 0 && age[j] > 60) for (let w = 0; w < 3; w++) {
      const jj = j - ((tt[j] + w) % 3), o = w * 3;
      if (jj !== jjw[w]) { const M = P.mul, s = w ? M.wx : 1; jjw[w] = jj; ref[w] = c[jj > 0 ? jj : 0]; dn[o] = dn[o + 1] = dn[o + 2] = 0; lv[o] = P.th.wk1; lv[o + 1] = P.th.wk2; lv[o + 2] = P.th.wk3; am[o] = r6(M.w1 * s) * before; am[o + 1] = r6(M.w2 * s) * before; am[o + 2] = r6(M.w3 * s) * before; }
      for (let z = o; z < o + 3; z++) { if (dn[z]) continue; const lim = ref[w] * (1 - lv[z]); if (!(l[i] <= lim && cash > 0)) continue; const amt = Math.min(w ? Math.max(0, cash - owed) : cash, am[z]); if (!(amt > 0)) continue; units += (amt * W_) / lim; cash -= amt; dn[z] = 1; }
    }
    if (F & 4) owed = 0;
    if (rec) { rec.v[i] = units * p + cash; rec.c[i] = cash; }
  }
  const pe = c[b - 1]; return { v: units * pe + cash, inv: b - i0, dca: du * pe };
}
// ---------- меры ----------
const UNIQ = []; { const s = new Set(); for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of L.G[g]) UNIQ.push(X); }
const USER = PF.USER, SF = PF.SF, q = PF.q;
const cutN = (X, end) => { if (end === Infinity) return X.n; let lo = 0, hi = X.n; while (lo < hi) { const m = (lo + hi) >> 1; if (X.t[m] <= end) lo = m + 1; else hi = m; } return lo; };
const at0 = (X, t0) => { let lo = 0, hi = X.n; while (lo < hi) { const m = (lo + hi) >> 1; if (X.t[m] < t0) lo = m + 1; else hi = m; } return lo; };
// портфель: decF(X) → решения; старты starts, конец t1 → [лог(стоимость/вложено)] (худший сдвиг) и то же DCA
function portOf(decF, { coins = USER, starts = SF, t1 = Infinity, lags = [0, 1] } = {}) {
  const Ds = coins.map(({ X }) => decF(X)), Ns = coins.map(({ X }) => cutN(X, t1)); const out = [], dca = [];
  for (const t0 of starts) { let w = Infinity, dv = NaN; for (const lag of lags) { let v = 0, inv = 0, d = 0; for (let k = 0; k < coins.length; k++) { const { X, w: wt } = coins[k], a = at0(X, t0); if (a >= Ns[k]) continue; const r = sim(X, Ds[k], a, Ns[k], lag); v += wt * r.v; inv += wt * r.inv; d += wt * r.dca; } if (inv > 0) { w = Math.min(w, Math.log(v / inv)); dv = Math.log(d / inv); } } out.push(w); dca.push(dv); }
  return { x: out, dca, med: q(out.filter(isFinite), 0.5), p10: q(out.filter(isFinite), 0.1), dmed: q(dca.filter(isFinite), 0.5), dp10: q(dca.filter(isFinite), 0.1) };
}
// широкая мера: лог(итог / DCA) по монетам (вся история или окно [t0, t1])
function wideOf(decF, { coins = UNIQ, t0 = -Infinity, t1 = Infinity, min = 1, lags = [0, 1] } = {}) {
  const r = coins.map((X) => { const a = at0(X, t0), b = cutN(X, t1); if (b - a < min) return NaN; const R = decF(X); let w = Infinity; for (const lag of lags) { const s = sim(X, R, a, b, lag); w = Math.min(w, Math.log(s.v / s.dca)); } return w; });
  const f = r.filter(isFinite); return { r, mean: f.reduce((s, x) => s + x, 0) / f.length, med: q(f, 0.5), n: f.length };
}
const evalP = (P, dc = dec) => { const m = new Map(), f = (X) => { let d = m.get(X); if (!d) m.set(X, (d = dc(X, P))); return d; }; const p = portOf(f), w = wideOf(f); return { med: p.med, p10: p.p10, wide: w.mean, x: p.x }; };
// ---------- служебное ----------
const sg = (x, k = 3) => (x >= 0 ? '+' : '') + x.toFixed(k);
const log = (name) => { const f = D + name + '.txt'; fs.writeFileSync(f, ''); return (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(f, s + '\n'); }; };
// параллельно: list (одинаков во всех процессах) → fn(x, i); результат по порядку
async function pmap(list, fn, np = 4) {
  if (process.env.C26_SH) { const [k, n] = process.env.C26_SH.split('/').map(Number); for (let i = k; i < list.length; i += n) process.send({ i, r: await fn(list[i], i) }); await new Promise((r) => setTimeout(r, 50)); process.exit(0); }
  const out = []; await Promise.all([...Array(Math.min(np, list.length)).keys()].map((k) => new Promise((ok, no) => { const c = cp.fork(process.argv[1], process.argv.slice(2), { env: { ...process.env, C26_SH: `${k}/${np}` }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }); c.on('message', (m) => { out[m.i] = m.r; }); c.on('exit', (e) => (e ? no(new Error('процесс ' + k)) : ok())); })));
  return out;
}
module.exports = { B, C, L, PF, T, D, S0, TH, TH0, ACT0, MUL0, FAM, mk, P0, shiftV, shifted, RND5, rng, dec, stitch, sim, UNIQ, USER, SF, q, cutN, at0, portOf, wideOf, evalP, sg, log, pmap, main: !process.env.C26_SH };
