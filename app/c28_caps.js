/* c28: семьи лимитов и наборы портфелей (research/c28_journal.md). mkCap(o) → функция, создающая лимит на прогон: o = { f: 'М'|'Г'|'Мем'|'К'|'С'|'В'|'Р'|'Общ', L, mode, to, th, win, late, perm } */
const Z = require('./c28_lib.js'); const { GL, L: ST, UNIQ, USER, corr, lret, seg0, rng, q } = Z;
const shareIn = (ctx, g, id) => { let a = 0, b = 0; for (let k = 0; k < ctx.coins.length; k++) { if (!ctx.live[k]) continue; b += ctx.coins[k].w; if (g[k] === id) a += ctx.coins[k].w; } return b ? a / b : 1; };
const sigP = (ctx, w = 60) => { // σ дня портфеля по дням ≤ вчера
  const ks = []; for (let k = 0; k < ctx.coins.length; k++) if (ctx.hv[k] > 1e-9 * ctx.V) ks.push(k); let n = 0, s = 0, s2 = 0; for (let d = 1; d <= w; d++) { let x = 0; for (const k of ks) { const X = ctx.coins[k].X, i = ctx.t - d - X.t[0]; if (i > 0 && i < X.n) x += (ctx.hv[k] / ctx.V) * lret(X)[i]; } n++; s += x; s2 += x * x; } return Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)); };
const PCM = new Map(); // средняя парная корреляция портфеля за 60 дн на дату (раз в 7 дней)
const avgC = (ctx, t) => { let s = 0, n = 0; for (let a = 0; a < ctx.coins.length; a++) for (let b = a + 1; b < ctx.coins.length; b++) { const A = ctx.coins[a].X, B = ctx.coins[b].X; if (A.t[0] > t - 60 || B.t[0] > t - 60) continue; const v = corr(A, B, t, 60); if (isFinite(v)) { s += v; n++; } } return n ? s / n : NaN; };
function mkCap(o) { return () => { const c = { mode: o.mode || 'trim', to: o.to || 'R', win: o.win, late: o.late, every: o.every || 7, fee: o.fee }; if (o.age) c.okTo = (k, ctx) => ctx.t - ctx.coins[k].X.t[0] >= o.age;
  if (o.f === 'М') { const g = GL.coin(); c.g = g; c.lim = (id, ctx) => Math.max(o.L, shareIn(ctx, g(ctx), id)); }
  else if (o.f === 'Г') { const g = o.perm ? GL.fix(o.perm) : GL.list(); c.g = g; c.lim = (id, ctx) => Math.max(o.L, shareIn(ctx, g(ctx), id)); }
  else if (o.f === 'Мем') { const g = o.perm ? GL.fix(o.perm.map((x) => (x === 2 ? 2 : -1))) : GL.list([2]); c.g = g; if (o.to === 'O') { const h = o.perm ? o.perm : null, gg = GL.list(); c.g = (ctx) => h || gg(ctx); } c.lim = (id, ctx) => (id !== 2 ? 1 : Math.max(o.L, shareIn(ctx, c.g(ctx), id))); }
  else if (o.f === 'К') { c.g = GL.corr(o.th || 0.6); c.lim = () => o.L; }
  else if (o.f === 'Общ') { c.g = GL.all(); c.lim = () => o.L; }
  else if (o.f === 'С') c.scale = (ctx) => { let m = 0; for (let k = 0; k < ctx.coins.length; k++) { const s = ctx.st[k]; if (!s || !(ctx.hv[k] > 0)) continue; const be = ctx.coins[k].X.ind.beta180[Math.max(0, s.i - 2)]; m += (ctx.hv[k] / ctx.V) * Math.min(0.9, 0.3 * Math.max(0.5, isFinite(be) ? be : 1.5)); } return m > 0 ? o.L / m : 1; };
  else if (o.f === 'В') c.scale = (ctx) => { const s = 1.65 * Math.sqrt(7) * sigP(ctx); return s > 0 ? o.L / s : 1; };
  else if (o.f === 'Р') { let on = false, wk = -1; c.g = GL.all(); c.lim = (id, ctx) => { const w = Math.floor(ctx.t / 7); if (w !== wk) { wk = w; const t = w * 7 - 1, now = avgC(ctx, t), h = []; for (let k = 1; k <= 52; k++) { const v = avgC(ctx, t - 7 * k); if (isFinite(v)) h.push(v); } on = isFinite(now) && h.length >= 26 && now > q(h, 0.8); } return on ? o.L : 1; }; }
  else throw new Error('семья ' + o.f); return c; }; }
const nm = (o) => `${o.f} ${Math.round(o.L * 100)}%${o.th && o.th !== 0.6 ? ' ρ' + o.th : ''} ${(o.mode || 'trim') === 'buy' ? 'д' : 'п'}→${{ R: 'Р', B: 'B', O: 'О' }[o.to || 'R']}`;
const FAMS = []; { const add = (f, Ls, tos, x = {}) => { for (const mode of ['buy', 'trim']) for (const to of tos) for (const L of Ls) FAMS.push({ f, L, mode, to, ...x }); }; add('М', [0.2, 0.25, 0.33], ['R', 'B', 'O']); add('Г', [0.4, 0.5, 0.6], ['R', 'B', 'O']); add('Мем', [0.3, 0.4, 0.5], ['R', 'B', 'O']); add('К', [0.4, 0.5, 0.6], ['R']); for (const th of [0.5, 0.7]) FAMS.push({ f: 'К', L: 0.5, mode: 'trim', to: 'R', th }); add('С', [0.25, 0.3, 0.35], ['R']); add('В', [0.1, 0.15, 0.2], ['R']); add('Р', [0.5, 0.7, 0.85], ['R']); }
// портфели: форма 3 крупных + 6 альтов + 5 мемов, вес 2
const pick = (r, A, n) => { const s = new Set(); while (s.size < Math.min(n, A.length)) s.add(Math.floor(r() * A.length)); return [...s].map((k) => A[k]); };
const byN = (g) => { const o = [], s = new Set(); for (const x of g) for (const X of ST.G[x]) if (!s.has(X.name)) { s.add(X.name); o.push(X); } return o; };
const shaped = (n, seed, big, pool) => { const r = rng(seed), A = pool.filter((X) => seg0(X) === 1), M = pool.filter((X) => seg0(X) === 2); return Array.from({ length: n }, () => [...pick(r, big, 3), ...pick(r, A, 6), ...pick(r, M, 5)].map((X) => ({ X, w: 2 }))); };
const BIG = byN(['sel']).filter((X) => seg0(X) === 0);
const TUNE = shaped(60, 281, BIG, byN(['sel', 'ex'])), SP1 = shaped(200, 282, BIG, byN(['rnd', 'n100']));
const SP2 = []; { const r = rng(26); for (let p = 0; p < 200; p++) { const m = 8 + Math.floor(r() * 8), s = new Set(); while (s.size < m) s.add(Math.floor(r() * UNIQ.length)); SP2.push([...s].map((k) => ({ X: UNIQ[k], w: 2 }))); } }
module.exports = { ...Z, mkCap, nm, FAMS, TUNE, SP1, SP2, shareIn };
