/* c32: меры «силы» монеты и панель «монета × неделя» (research/c32_journal.md).
   strength(X, i, W) → { d1…d4, r1…r4, i1, i2, i4 } по ценам ≤ i (i3 — по группе — считает panel). panel() → { dates, rows } с мерами по 4 окнам и будущими доходами; кэш scratchpad/c32/panel.json.
   Вселенная — первые 100 CMC на дату, с умершими (c28_cmc.js, только чтение). */
const C = require('./c28_cmc.js'); const { Z, T, coin, decOf, sim, q } = C; const fs = require('fs'); const D = C.D.replace('c28', 'c32'); fs.mkdirSync(D, { recursive: true });
const WS = [30, 90, 180, 365], MS = ['d1', 'd2', 'd3', 'd4', 'r1', 'r2', 'r3', 'r4', 'i1', 'i2', 'i3', 'i4'], HS = [30, 90, 180];
const NM = { d1: 'красные дни сверх беты', d2: 'спад BTC сверх беты', d3: 'просадка в своих σ', d4: 'не обновила минимум', r1: 'зелёные дни сверх беты', r2: 'доля больших зелёных', r3: 'захват роста / падения', r4: 'лучшие 5% дней', i1: 'импульс без беты', i2: 'импульс к BTC', i3: 'импульс к своей группе', i4: 'восстановление от минимума', D: 'сборная Д (держится)', R: 'сборная Р (скачки)', I: 'сборная И (импульс)', A: 'сборная ВСЕ' };
const mean = (a) => { let s = 0; for (const x of a) s += x; return a.length ? s / a.length : NaN; };
const RT = new Map(); // лог-доходы монеты и BTC
const rets = (X) => { let z = RT.get(X); if (!z) { const n = X.n, r = new Float64Array(n), b = new Float64Array(n), P = X.ind.btcp || X._b; for (let i = 1; i < n; i++) { r[i] = Math.log(X.c[i] / X.c[i - 1]); b[i] = Math.log(P[i] / P[i - 1]); } RT.set(X, (z = { r, b, P })); } return z; };
// ряд BTC для монет биржевого стенда (у них нет btcp)
const BX = coin(1); const withB = (X) => { if (!X.ind.btcp && !X._b) { X._b = new Float64Array(X.n); for (let i = 0; i < X.n; i++) X._b[i] = BX.c[X.t[i] - BX.t[0]]; } return X; };
function ols(r, b, a, e) { let n = 0, sx = 0, sy = 0, xx = 0, xy = 0, yy = 0; for (let k = a; k <= e; k++) { n++; sx += b[k]; sy += r[k]; xx += b[k] * b[k]; xy += b[k] * r[k]; yy += r[k] * r[k]; } const vx = xx / n - (sx / n) ** 2, vy = yy / n - (sy / n) ** 2, cv = xy / n - (sx * sy) / n / n, be = cv / vx; return { be, se: Math.sqrt(Math.max(1e-12, vy - be * cv)), sr: Math.sqrt(vy), n }; }
function strength(X, i, W) {
  const { r, b, P } = rets(withB(X)), a = i - W + 1; if (a < 1) return null; const { be, se, sr } = ols(r, b, a, i); if (!(sr > 1e-5) || !(se > 1e-5)) return null; const o = { be, se, sr };
  const E = new Float64Array(W), bb = new Float64Array(W); for (let k = 0; k < W; k++) { bb[k] = b[a + k]; E[k] = r[a + k] - be * bb[k]; }
  const srt = Float64Array.from(bb).sort(), lo = srt[Math.floor(W / 3)], hi = srt[Math.floor((2 * W) / 3)];
  let nr = 0, er = 0, rr = 0, br = 0, ng = 0, eg = 0, rg = 0, bg = 0, big = 0; for (let k = 0; k < W; k++) { if (bb[k] < lo) { nr++; er += E[k]; rr += r[a + k]; br += bb[k]; } else if (bb[k] > hi) { ng++; eg += E[k]; rg += r[a + k]; bg += bb[k]; if (E[k] > se) big++; } }
  // при симметричной регрессии средний остаток красных и зелёных зависит от среднего e = 0: α не вычитается (e = r − β·b)
  o.d1 = (er / nr / se) * Math.sqrt(nr); o.r1 = (eg / ng / se) * Math.sqrt(ng); o.r2 = big / ng;
  { const up = rg / bg, dn = rr / br; o.r3 = Math.log(Math.max(up, 0.05) / Math.max(dn, 0.05)); }
  { const s = Float64Array.from(E).sort(), m = Math.max(2, Math.round(W * 0.05)); let x = 0; for (let k = W - m; k < W; k++) x += s[k]; o.r4 = x / m / se; }
  { let pk = a, bp = a, bt = a, dd = 0, pi = a; for (let k = a; k <= i; k++) { if (P[k] > P[pi]) pi = k; const d = 1 - P[k] / P[pi]; if (d > dd) { dd = d; bp = pi; bt = k; } } o.d2 = dd >= 0.1 ? (Math.log(X.c[bt] / X.c[bp]) - be * Math.log(P[bt] / P[bp])) / (se * Math.sqrt(bt - bp)) : NaN; }
  { let mx = X.c[a - 1], dd = 0; for (let k = a; k <= i; k++) { if (X.c[k] > mx) mx = X.c[k]; dd = Math.max(dd, Math.log(mx / X.c[k])); } o.d3 = -dd / (sr * Math.sqrt(W)); }
  if (W >= 90) { let n = 0, h = 0; for (let k = a + 30; k <= i; k++) { let m = true, z = true; for (let v = k - 29; v < k && m; v++) if (P[v] <= P[k]) m = false; if (!m) continue; n++; for (let v = k - 29; v < k && z; v++) if (X.c[v] <= X.c[k]) z = false; if (!z) h++; } o.d4 = n >= 3 ? h / n : NaN; } else o.d4 = NaN;
  { let s = 0, s2 = 0, x = 0, y2 = 0; for (let k = 0; k < W; k++) { s += E[k]; const y = r[a + k] - bb[k]; x += y; y2 += y * y; } o.i1 = s / (se * Math.sqrt(W)); const sd = Math.sqrt(Math.max(1e-12, y2 / W - (x / W) ** 2)); o.i2 = x / (sd * Math.sqrt(W)); }
  { let m = a; for (let k = a; k <= i; k++) if (P[k] < P[m]) m = k; const L = i - m; o.i4 = L >= 7 ? (Math.log(X.c[i] / X.c[m]) - be * Math.log(P[i] / P[m])) / (se * Math.sqrt(L)) : NaN; }
  return o;
}
const segOf = (X) => (X.seg === 'big' ? 0 : X.seg === 'meme' ? 2 : 1);
/* i3: доход окна минус медиана своей группы (среди переданных), в своих σ; list — [{X, i}] */
function addGroup(list, W, out) { const g = [[], [], []], v = list.map(({ X, i }, k) => { if (!out[k]) return NaN; const { r } = rets(X); let s = 0; for (let j = i - W + 1; j <= i; j++) s += r[j]; g[segOf(X)].push(s); return s; }); const all = q([].concat(...g), 0.5), md = g.map((x) => (x.length >= 5 ? q(x, 0.5) : all)); list.forEach(({ X }, k) => { if (out[k]) out[k].i3 = (v[k] - md[segOf(X)]) / (out[k].sr * Math.sqrt(W)); }); }
/* перцентили по дате: мера → ранг в [−0,5; 0,5] (средний ранг у равных), NaN остаётся */
function pct(v) { const ix = []; for (let k = 0; k < v.length; k++) if (isFinite(v[k])) ix.push(k); ix.sort((a, b) => v[a] - v[b]); const o = new Float64Array(v.length).fill(NaN), n = ix.length; if (n < 5) return o; for (let s = 0; s < n; ) { let e = s; while (e + 1 < n && v[ix[e + 1]] === v[ix[s]]) e++; const p = ((s + e) / 2 + 0.5) / n - 0.5; for (let k = s; k <= e; k++) o[ix[k]] = p; s = e + 1; } return o; }
const GRP = { D: ['d1', 'd2', 'd3', 'd4'], R: ['r1', 'r2', 'r3', 'r4'], I: ['i1', 'i2', 'i3', 'i4'] };
const avgN = (a) => { let s = 0, n = 0; for (const x of a) if (isFinite(x)) { s += x; n++; } return n ? s / n : NaN; };
// ранги всех 16 мер на списке монет в один день для окна W
function ranks(list, W) { const o = list.map(({ X, i }) => (i >= 0 && !Z.FB.has(X.id) ? strength(X, i, W) : null)); addGroup(list, W, o); const R = {}; for (const m of MS) R[m] = pct(o.map((x) => (x ? x[m] : NaN))); for (const g in GRP) R[g] = pct(list.map((_, k) => (o[k] ? avgN(GRP[g].map((m) => R[m][k])) : NaN))); R.A = pct(list.map((_, k) => (o[k] ? avgN(['D', 'R', 'I'].map((g) => R[g][k])) : NaN))); return { R, o }; }
const ALL = [...MS, 'D', 'R', 'I', 'A'];
function panel(force) {
  const f = D + 'panel.json'; if (!force && fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'), (k, v) => v);
  const BC = BX.c, tb = (t) => t - BX.t[0], TE = BX.t[BX.n - 1], out = []; let d0 = T('2018-01-07');
  const SFW = (X, i0, h) => { const b = Math.min(X.n, i0 + h); if (b - i0 < h * 0.5) return NaN; const s = sim(X, decOf(X), i0, b, 0); return Math.log(s.v / s.inv); };
  for (let t = d0; t + 31 <= TE; t += 7) {
    const list = []; for (const id of Z.topAt(t, 100)) { const X = coin(id); if (!X || X.t[0] > t - 2 || X.t[X.n - 1] < t + 1) continue; list.push({ X, id, i: t - 2 - X.t[0] }); }
    const e = { t, id: list.map((x) => x.id), seg: list.map((x) => segOf(x.X)), age: list.map((x) => x.i), m: {}, y: {}, b: {}, s: {}, be: [], vol: [], cap: [] };
    for (const W of WS) { const { R } = ranks(list, W); e.m[W] = {}; for (const m of ALL) e.m[W][m] = Array.from(R[m], (x) => (isFinite(x) ? +x.toFixed(4) : null)); }
    for (const { X, i } of list) { let be = 1, v = NaN; const W = Math.min(180, i); if (W >= 60) { const { r, b } = rets(X), o = ols(r, b, i - W + 1, i); be = Math.min(2.5, Math.max(0, 0.5 + 0.5 * o.be)); v = o.sr; } e.be.push(be); e.vol.push(v); e.cap.push(X.ind.mcap[i]); }
    for (const h of HS) { if (t + 1 + h > TE) continue; const br = Math.log(BC[tb(t + 1 + h)] / BC[tb(t + 1)]); e.b[h] = br; e.y[h] = list.map(({ X, i }) => { const a = i + 3, z = Math.min(X.n - 1, a + h); return +Math.log(X.c[z] / X.c[a]).toFixed(5); }); }
    for (const h of [180, 365]) if (t + 1 + h <= TE) e.s[h] = list.map(({ X, i }) => +SFW(X, i + 3, h).toFixed(5));
    out.push(e);
  }
  fs.writeFileSync(f, JSON.stringify(out)); return out;
}
module.exports = { ...C, C, D, WS, MS, ALL, HS, NM, GRP, strength, ranks, pct, panel, rets, ols, withB, segOf, BX, mean, avgN };
if (require.main === module) { console.time('panel'); const p = panel(true); console.timeEnd('panel'); console.log(p.length, p[0].id.length, p[p.length - 1].id.length); }
