/* c10d: честная вселенная «топ-N на дату» с умершими монетами (CoinMarketCap: недельные снимки рейтинга + дневные ряды) и портфельный стенд выхода из умирающих монет.
   Данные — cache/c10d_snap.json и cache/c10d_d/<id>.json (c10d_fetch.py). Монеты строятся как K.makeCoin (c8_lib), но из массивов: индикаторы рынка — окна-представления рядов BTC
   (без копий), ряд монеты непрерывный (пропуски — прошлое закрытие). Минимумы обрезаны до max(L, 0,4 × вчерашнее закрытие) — чистая выборка.
   Новые индикаторы монеты (только прошлое): rank — место в полном рейтинге CMC на последнее воскресенье ≤ дня (вне первых 500 — 999), vmc90 — объём/капитализация (90 дн),
   liq90 — средний объём 90 дн к своему максимуму за 365 дн, rel365 — к BTC за 365 дн (%), lowb — дней с нового 365-дн. минимума к BTC (0 — сегодня минимум), rk52 — худшее место за 52 нед. */
const fs = require('fs');
const N = require('./c9n_lib.js'); const { K, C, L, T } = N;
const PX = require('./panicx_sim.js');
const CACHE = __dirname + '/cache/';
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10d/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const D = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
const B = C.BY.BTC, BT0 = B.t[0], BT1 = B.t[B.n - 1];
const BIG = ['BTC', 'ETH', 'BNB', 'XRP', 'SOL', 'TRX', 'ADA', 'LTC', 'BCH'];
const MEME = ['DOGE', 'PUMP', 'SHIB', 'PEPE', 'BONK', 'WIF', 'FLOKI', 'FARTCOIN', 'ELON', 'NPC', 'PENGU', 'TIBBIR', 'B', 'APEPE', 'MOG', 'BANANAS31', 'JELLYJELLY', 'NOT',
  'BRETT', 'POPCAT', 'MEW', 'BOME', 'TRUMP', 'SPX', 'TURBO', 'NEIRO', 'MOODENG', 'GOAT', 'PNUT', 'BABYDOGE', 'DOGS', 'MEME', 'USELESS', 'WOJAK', 'KISHU', 'AKITA', 'HOGE', 'SAMO', 'CAT', 'MYRO', 'SLERF', 'BOOK'];
const STW = ['usd', 'dai', 'tether', 'stable', 'wrapped', 'staked', 'bridged', 'gold', 'euro', 'eur', 'pax ', 'paxos', 'tusd', 'busd', 'frax', 'lido', 'steth', 'weth', 'wbtc', 'cbbtc', 'binance-peg', 'tokenized'];
const STS = new Set(['USDT', 'USDC', 'DAI', 'TUSD', 'BUSD', 'USDP', 'PAX', 'GUSD', 'UST', 'USDD', 'FDUSD', 'PYUSD', 'USDE', 'USDS', 'XAUT', 'PAXG', 'WBTC', 'STETH', 'WSTETH', 'WEETH', 'CBBTC', 'USD1', 'USDX', 'EURS', 'SUSD', 'HUSD', 'USDK', 'USDN', 'LUSD', 'BSC-USD', 'BTCB', 'DGX', 'USDJ', 'BSV-OLD']);
// снимки
const S = JSON.parse(fs.readFileSync(CACHE + 'c10d_snap.json', 'utf8'));
const SD = Object.keys(S.d).filter((k) => S.d[k].length > 100).sort(), ST = SD.map(T);
const PR = {}; for (const k of SD) for (const r of S.d[k]) (PR[r[0]] = PR[r[0]] || []).push(r[2]);
function isStable(id) { const m = S.meta[id]; if (!m) return true; const low = ((m[1] || '') + ' ' + (m[2] || '')).toLowerCase(); if (STW.some((w) => low.includes(w)) || (m[4] || []).includes('stablecoin') || STS.has((m[0] || '').toUpperCase())) return true;
  const p = (PR[id] || []).filter((x) => x > 0).sort((a, b) => a - b); return p.length >= 5 && p[p.length >> 1] > 0.9 && p[p.length >> 1] < 1.1 && p[Math.floor(p.length * 0.1)] > 0.85 && p[Math.floor(p.length * 0.9)] < 1.15; }
const STAB = {}; for (const id in S.meta) STAB[id] = isStable(id);
// индекс снимка для дня t: последний снимок с датой ≤ t
function snapIdx(t) { let lo = 0, hi = ST.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ST[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
// ранг каждого id на каждом снимке (Int16; 999 — вне первых 500); и «место среди не-стейблов»
const RK = {}; SD.forEach((k, s) => { let q = 0; for (const r of S.d[k]) { const a = RK[r[0]] || (RK[r[0]] = new Int16Array(SD.length).fill(999)); a[s] = r[1] || 999; } });
function topAt(t, n) { const s = snapIdx(t); if (s < 0) return []; const o = []; for (const r of S.d[SD[s]]) { if (STAB[r[0]]) continue; o.push(r[0]); if (o.length >= n) break; } return o; }
const symOf = (id) => (S.meta[id] ? S.meta[id][0] : String(id));
// монета ---------------------------------------------------------------------
const nbuyOf = K.nbuyOf;
function build(id, rows, seg) { // rows: [[t, c, h, l, vol, mcap]] по возрастанию t (дни T), только t в [BT0, BT1]
  const t0 = rows[0][0], t1 = rows[rows.length - 1][0], n = t1 - t0 + 1, a = t0 - BT0;
  const X = { name: symOf(id), id, n, N: n, seg, ind: {} }, I = X.ind;
  for (const k in B.ind) I[k] = B.ind[k].subarray(a, a + n);
  const c = new Float64Array(n), h = new Float64Array(n), l = new Float64Array(n), v = new Float64Array(n), mc = new Float64Array(n);
  let r = 0; for (let i = 0; i < n; i++) { const t = t0 + i; while (r + 1 < rows.length && rows[r + 1][0] <= t) r++; const R = rows[r];
    if (R[0] === t) { c[i] = R[1]; h[i] = Math.max(R[2] || R[1], R[1]); l[i] = Math.min(R[3] || R[1], R[1]); v[i] = R[4] || 0; mc[i] = R[5] || 0; } else { c[i] = c[i - 1]; h[i] = c[i]; l[i] = c[i]; v[i] = 0; mc[i] = mc[i - 1]; } }
  if (!build.noclip) { // чистая выборка: одиночные сбойные закрытия (×5 и назад) — среднее соседей; минимум ≥ 0,4 × вчерашнего закрытия; максимум ≤ 2,5 × max(вчера, сегодня)
    for (let i = 1; i + 1 < n; i++) { const u = c[i] / c[i - 1], d_ = c[i + 1] / c[i]; if ((u > 5 && d_ < 0.25) || (u < 0.2 && d_ > 4)) { c[i] = Math.sqrt(c[i - 1] * c[i + 1]); h[i] = Math.max(c[i], Math.min(h[i], c[i] * 1.2)); l[i] = Math.min(c[i], Math.max(l[i], c[i] / 1.2)); } }
    for (let i = 1; i < n; i++) { l[i] = Math.min(c[i], Math.max(l[i], 0.4 * c[i - 1])); h[i] = Math.max(c[i], Math.min(h[i], 2.5 * Math.max(c[i - 1], c[i]))); } }
  if (process.env.CLEAN2) { // круг 6: «пила» сбойных закрытий у неликвидных монет (±40% и назад, сериями) — закрытие, отклонившееся от медианы 5 дней (i−2…i+2) больше чем в 1,5 раза, заменяется медианой
    const o = Float64Array.from(c); for (let i = 0; i < n; i++) { const a = []; for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) a.push(o[k]); a.sort((x, y) => x - y); const m = a[a.length >> 1];
      if (c[i] > 1.5 * m || c[i] < m / 1.5) { c[i] = m; h[i] = Math.max(m, Math.min(h[i], m * 1.2)); l[i] = Math.min(m, Math.max(l[i], m / 1.2)); } }
    for (let i = 1; i < n; i++) { l[i] = Math.min(c[i], Math.max(l[i], 0.4 * c[i - 1])); h[i] = Math.max(c[i], Math.min(h[i], 2.5 * Math.max(c[i - 1], c[i]))); } }
  if (process.env.NOLOW) for (let i = 0; i < n; i++) { h[i] = c[i]; l[i] = c[i]; } // проверка без внутридневных минимумов/максимумов (круг 9)
  I.t = Float64Array.from({ length: n }, (_, i) => t0 + i); I.c = c; I.h = h; I.l = l; I.vol$ = v; I.mcap = mc; I.btcp = B.c.subarray(a, a + n);
  X.t = I.t; X.c = c; X.h = h; X.l = l;
  const rmx = (w) => Float64Array.from(c, (_, i) => { let m = -Infinity; for (let k = Math.max(0, i - w + 1); k <= i; k++) m = Math.max(m, c[k]); return m; }), rmn = (w) => Float64Array.from(c, (_, i) => { let m = Infinity; for (let k = Math.max(0, i - w + 1); k <= i; k++) m = Math.min(m, c[k]); return m; });
  { const mn = rmn(90); I.up90 = Float64Array.from(c, (x, i) => (x / mn[i] - 1) * 100); const mx = rmx(365); I.dd365 = Float64Array.from(c, (x, i) => (1 - x / mx[i]) * 100); }
  I.hi90 = Float64Array.from(c, (x, i) => { for (let j = Math.max(0, i - 6); j <= i; j++) { let top = j >= 60; for (let q = Math.max(0, j - 89); q < j && top; q++) if (c[q] > c[j]) top = false; if (top) return 1; } return 0; });
  I.lo90 = Float64Array.from(c, (x, i) => { for (let j = Math.max(0, i - 6); j <= i; j++) { let bot = j >= 60; for (let q = Math.max(0, j - 89); q < j && bot; q++) if (c[q] < c[j]) bot = false; if (bot) return 1; } return 0; });
  const b = I.btcp;
  for (const w of [90, 180]) { const beta = new Float64Array(n), vol = new Float64Array(n), corr = new Float64Array(n); let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, k = 0; const q = [];
    for (let i = 0; i < n; i++) { let x = NaN, y = NaN; if (i > 0 && b[i] > 0 && b[i - 1] > 0 && c[i] > 0 && c[i - 1] > 0) { x = Math.log(b[i] / b[i - 1]); y = Math.log(c[i] / c[i - 1]); }
      q.push([x, y]); if (!isNaN(x)) { sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; k++; }
      if (q.length > w) { const [x0, y0] = q.shift(); if (!isNaN(x0)) { sx -= x0; sy -= y0; sxx -= x0 * x0; syy -= y0 * y0; sxy -= x0 * y0; k--; } }
      if (k >= w * 0.8) { const vx = sxx / k - (sx / k) ** 2, vy = syy / k - (sy / k) ** 2, cv = sxy / k - (sx / k) * (sy / k); beta[i] = cv / vx; vol[i] = Math.sqrt(Math.max(vy, 0) * 365) * 100; corr[i] = cv / Math.sqrt(vx * vy); } else { beta[i] = NaN; vol[i] = NaN; corr[i] = NaN; } }
    I['beta' + w] = beta; I['vol' + w] = vol; I['corr' + w] = corr; }
  for (const w of [7, 14, 30, 60, 90, 180, 365, 730]) I['rel' + w] = Float64Array.from(c, (x, i) => (i >= w && b[i] > 0 && b[i - w] > 0 ? ((c[i] / c[i - w]) / (b[i] / b[i - w]) - 1) * 100 : NaN));
  for (const w of [7, 14, 30]) I['r' + w] = Float64Array.from(c, (x, i) => (i >= w ? (c[i] / c[i - w] - 1) * 100 : NaN));
  I.age = Float64Array.from(c, (_, i) => i); I.agei = I.age;
  I.hvv = Float64Array.from(I.vol180, (v_, i) => (isFinite(v_) ? v_ : I.vol90[i]));
  I.isbig = new Float64Array(n).fill(seg === 'big' ? 1 : 0); I.meme = new Float64Array(n).fill(seg === 'meme' ? 1 : 0); I.isalt = new Float64Array(n).fill(seg === 'alt' ? 1 : 0);
  // признаки выживаемости
  const rk = RK[id]; I.rank = Float64Array.from(I.t, (t) => { const s = snapIdx(t); return s >= 0 && rk ? rk[s] : 999; });
  I.rk52 = Float64Array.from(I.t, (t) => { const s = snapIdx(t); if (s < 0 || !rk) return 999; let m = 0; for (let q = Math.max(0, s - 51); q <= s; q++) m = Math.max(m, rk[q]); return m; });
  I.rkbest52 = Float64Array.from(I.t, (t) => { const s = snapIdx(t); if (s < 0 || !rk) return 999; let m = 999; for (let q = Math.max(0, s - 51); q <= s; q++) m = Math.min(m, rk[q]); return m; });
  { const sv = new Float64Array(n), sm = new Float64Array(n); let a1 = 0, a2 = 0; for (let i = 0; i < n; i++) { a1 += v[i]; a2 += mc[i]; if (i >= 90) { a1 -= v[i - 90]; a2 -= mc[i - 90]; } sv[i] = a1 / Math.min(90, i + 1); sm[i] = a2 / Math.min(90, i + 1); }
    I.vmc90 = Float64Array.from(sv, (x, i) => (sm[i] > 0 && i >= 89 ? x / sm[i] : NaN)); I.vol90$ = sv;
    I.liq90 = Float64Array.from(sv, (x, i) => { if (i < 179) return NaN; let m = 0; for (let k = Math.max(0, i - 364); k <= i; k++) m = Math.max(m, sv[k]); return m > 0 ? x / m : NaN; }); }
  { const rb = Float64Array.from(c, (x, i) => (b[i] > 0 ? x / b[i] : NaN)); I.lowb = new Float64Array(n); let last = -1; // дней с последнего 365-дн. минимума цены к BTC
    for (let i = 0; i < n; i++) { let isMin = i >= 180; for (let k = Math.max(0, i - 364); k < i && isMin; k++) if (rb[k] < rb[i]) isMin = false; if (isMin) last = i; I.lowb[i] = last < 0 ? 9999 : i - last; }
    { let m = 0; I.rbdd = Float64Array.from(rb, (x) => { if (x > m) m = x; return m > 0 ? (1 - x / m) * 100 : NaN; }); } } // просадка к BTC от максимума за всю историю, %
  if (process.env.LOWRK) { const R_ = +process.env.LOWRK; for (let i = 0; i < n; i++) if (I.rank[i] > R_) { h[i] = c[i]; l[i] = c[i]; } } // круг 9: внутридневные минимумы/максимумы только пока монета в первых R мест (на дату)
  PX.episodes(X); I.c8_nbuy = nbuyOf(X);
  return X;
}
const SEG = (sym) => (BIG.includes(sym) ? 'big' : MEME.includes(sym) ? 'meme' : 'alt');
const COINS = {}; const FB = new Set();
function coin(id) {
  if (id in COINS) return COINS[id];
  const sym = symOf(id), seg = SEG(sym); let rows = [];
  const fn = CACHE + 'c10d_d/' + id + '.json';
  if (fs.existsSync(fn)) { const d = JSON.parse(fs.readFileSync(fn, 'utf8')); d.t.forEach((s, k) => { const t = T(s), v = d.v[k]; if (t >= BT0 && t <= BT1 && v[3] > 0) rows.push([t, v[3], v[1], v[2], v[4], v[5]]); }); }
  if (rows.length < 30) { // запасной ряд — недельные цены снимков (лог-интерполяция), объём и капитализация оттуда же
    const pts = []; SD.forEach((k, s) => { const r = S.d[k].find((x) => x[0] === id); if (r && r[2] > 0) pts.push([ST[s], r[2], r[3] || 0, r[4] || 0]); });
    rows = []; for (let q = 0; q + 1 < pts.length; q++) { const [ta, pa, va, ma] = pts[q], [tb, pb] = pts[q + 1]; if (tb - ta > 21) { rows.push([ta, pa, pa, pa, va, ma]); continue; }
      for (let t = ta; t < tb; t++) { const p = pa * Math.pow(pb / pa, (t - ta) / (tb - ta)); rows.push([t, p, p, p, va, ma]); } }
    if (pts.length) { const z = pts[pts.length - 1]; rows.push([z[0], z[1], z[1], z[1], z[2], z[3]]); }
    rows = rows.filter((r) => r[0] >= BT0 && r[0] <= BT1); if (rows.length >= 30) FB.add(id);
  }
  // монета, по которой нет снимка-ранга, но есть ряд — ок; без ряда — null
  COINS[id] = rows.length >= 30 ? build(id, rows, seg) : null; return COINS[id];
}
const TEND = BT1;
module.exports = { N, K, C, L, T, D, S, SD, ST, RK, STAB, snapIdx, topAt, symOf, coin, build, COINS, FB, tee, LOG, TEND, BIG, MEME, B };
