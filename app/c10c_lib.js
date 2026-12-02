/* c10c: календарь разлоков поверх combo8 (research/c10c_journal.md).
   Данные — cache/c10c_unlocks.json (python3 -I c10c_data.py; DefiLlama documentedData + ручные), цены монет вне стенда — cache/c10c_px.json (Binance daily).
   Монеты: стенд (L.G: sel/ex/rnd/n100/mine) + LIT + расширенный набор «bn» (монеты Binance с расписанием) через K.makeCoin.
   Чистая выборка — без монет с badWick (как c9n_pf). Индикаторы разлока (по дате, расписание известно заранее):
     ul_nx{h}   — сумма клиффов (% от разлоченного) в ближайшие h дней, считая с завтра (h = 7, 14, 30, 60);
     ul_pv{h}   — сумма клиффов за прошлые h дней (включая сегодня);
     ul_ov{h}   — навес: рост разлоченного предложения за следующие h дней (клиффы + линейный), % (h = 90, 180);
     ul_has     — 1, если у монеты есть расписание на эту дату (иначе ul_* = NaN).
   Логи — scratchpad/c10c/. */
const fs = require('fs');
const K = require('./c8_lib.js');
const { C, L, P, T } = K;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10c/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const UL = JSON.parse(fs.readFileSync(__dirname + '/cache/c10c_unlocks.json', 'utf8')).coins;
const PX = fs.existsSync(__dirname + '/cache/c10c_px.json') ? JSON.parse(fs.readFileSync(__dirname + '/cache/c10c_px.json', 'utf8')) : {};
const badWick = (X) => { let w = 0; for (let i = 1; i < X.n; i++) if (X.l[i] < 0.4 * X.c[i - 1]) w++; return w > 3; };
// все монеты: стенд + LIT + bn
const ALL = []; const BYN = {};
for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) if (!BYN[X.name]) { X.grp = X.grp || g; BYN[X.name] = X; ALL.push(X); }
{ const X = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt'); X.grp = 'mine'; BYN.LIT = X; ALL.push(X); }
// HYPE / PENGU / FARTCOIN — в стенде? (HYPE в sel, PENGU в rnd, FARTCOIN в ex)
// bn: монеты Binance с расписанием, которых нет в стенде (файл во временный кэш формата makeCoin)
const TMP = LOG + 'px/'; fs.mkdirSync(TMP, { recursive: true });
for (const s in UL) {
  if (BYN[s] || !PX[s] || UL[s].grp !== 'bn') continue;
  const p = PX[s]; if (p.t.length < 120) continue;
  const f = 'c10c_tmp_' + s + '.json'; fs.writeFileSync(__dirname + '/cache/' + f, JSON.stringify({ t: p.t, c: p.c, h: p.h, l: p.l }));
  try { const X = K.makeCoin(s, f, 'alt'); X.grp = 'bn'; if (X.n >= 120) { BYN[s] = X; ALL.push(X); } } catch (e) { console.error('makeCoin', s, e.message); }
  fs.unlinkSync(__dirname + '/cache/' + f);
}
for (const X of ALL) X.bad = badWick(X);
// календарь разлока монеты: день (эпоха, дни) → накопленная доля, клифф %
const DAY = (d) => T(d);
function ulOf(name) {
  const u = UL[name]; if (!u) return null;
  const d0 = DAY(u.d0), cum = u.cum, cl = new Map();
  for (const e of u.ev) cl.set(DAY(e[0]), (cl.get(DAY(e[0])) || 0) + e[1]);
  // начало линейного выпуска: линейный прирост за следующие 30 дн ≥ LTHR% разлоченного, а за прошлые 30 дн < LTHR/3 (первый такой день, дальше пропуск 30 дн)
  const n = cum.length, clT = new Float64Array(n); for (const e of u.ev) { const k = DAY(e[0]) - d0; if (k >= 0 && k < n) clT[k] += e[2] / u.max; }
  const pre = new Float64Array(n + 1); for (let k = 0; k < n; k++) pre[k + 1] = pre[k] + clT[k];
  const lin = (a, b) => { a = Math.max(0, a); b = Math.min(n - 1, b); return b > a ? cum[b] - cum[a] - (pre[b + 1] - pre[a + 1]) : 0; }; // линейный прирост за (a, b]
  const lev = []; let skip = -1;
  for (let k = 30; k < n - 30; k++) { if (k < skip || !(cum[k] > 0)) continue; const f = (lin(k, k + 30) / cum[k]) * 100, b = (lin(k - 30, k) / cum[k]) * 100;
    if (f >= 1 && b < f / 3) { const mix = {}; let tot = 0; for (const q in u.cumT) { const v = Math.max(0, u.cumT[q][Math.min(n - 1, k + 30)] - u.cumT[q][k]); mix[q] = v; tot += v; } for (const q in mix) mix[q] = tot > 0 ? +(mix[q] / tot).toFixed(2) : 0;
      const typ = Object.entries(mix).sort((x, y) => y[1] - x[1])[0]; lev.push({ t: d0 + k + 1, pct: f, typ: typ ? typ[0] : 'unk', mix, lin: 1 }); skip = k + 30; } }
  return { u, d0, cum, cl, lin, lev, ev: u.ev.map((e) => ({ t: DAY(e[0]), pct: e[1], typ: e[3], mix: e[4] })) };
}
const ULC = {}; for (const s in UL) ULC[s] = ulOf(s);
// индикаторы на днях монеты
function addUl(X) {
  const U = ULC[X.name], n = X.n, t = X.ind.t, I = X.ind;
  const mk = () => new Float64Array(n).fill(NaN);
  const o = { ul_has: new Float64Array(n) }; for (const h of [7, 14, 30, 60]) { o['ul_nx' + h] = mk(); o['ul_pv' + h] = mk(); } for (const h of [30, 90, 180]) o['ul_ov' + h] = mk();
  if (U) {
    const cumAt = (tt) => { const k = tt - U.d0; return k < 0 ? 0 : k >= U.cum.length ? U.cum[U.cum.length - 1] : U.cum[k]; };
    const last = U.d0 + U.cum.length - 1;
    for (let i = 0; i < n; i++) {
      const tt = t[i]; if (tt < U.d0 - 400 || tt > last) continue; // до начала расписания (> 400 дн) или после конца ряда — нет данных
      o.ul_has[i] = 1;
      for (const h of [7, 14, 30, 60]) { let s = 0, p = 0; for (let k = 1; k <= h; k++) s += U.cl.get(tt + k) || 0; for (let k = 0; k < h; k++) p += U.cl.get(tt - k) || 0; o['ul_nx' + h][i] = s; o['ul_pv' + h][i] = p; }
      const c0 = cumAt(tt); for (const h of [30, 90, 180]) o['ul_ov' + h][i] = c0 > 0 ? (cumAt(tt + h) / c0 - 1) * 100 : NaN;
    }
  }
  Object.assign(I, o);
}
for (const X of ALL) addUl(X);
// L.addInd для групп стенда (чтобы правила/политика видели ul_* и у копий): уже записано в X.ind — стенд берёт X.ind напрямую
const HAS = (X) => !!ULC[X.name];
module.exports = { K, C, L, P, T, LOG, tee, UL, ULC, PX, ALL, BYN, badWick, addUl, HAS };
